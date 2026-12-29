import { DatabaseSync } from 'node:sqlite';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { DOMAINS, DOMAIN_KEYS, valuesOf, codeOf } from './enums.js';
import { langState } from './i18n.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
export const ROOT = path.resolve(__dirname, '..');
const DB_DIR = path.join(ROOT, 'data');
export const DB_PATH = process.env.BUILD_DB || path.join(DB_DIR, 'build.db');

fs.mkdirSync(DB_DIR, { recursive: true });

export const db = new DatabaseSync(DB_PATH);
db.exec('PRAGMA journal_mode = WAL;');
db.exec('PRAGMA foreign_keys = ON;');

export const SCHEMA = `
CREATE TABLE IF NOT EXISTS users (
  id INTEGER PRIMARY KEY,
  name TEXT NOT NULL,
  email TEXT NOT NULL UNIQUE,
  password_hash TEXT NOT NULL,
  role TEXT NOT NULL CHECK (role IN ('admin','engineer','worker')),
  job_title TEXT NOT NULL,
  phone TEXT NOT NULL DEFAULT '',
  engineer_id INTEGER REFERENCES users(id),
  worker_id INTEGER REFERENCES workers(id)
);

CREATE TABLE IF NOT EXISTS projects (
  id INTEGER PRIMARY KEY,
  code TEXT NOT NULL,
  name TEXT NOT NULL,
  client TEXT NOT NULL,
  city TEXT NOT NULL,
  district TEXT NOT NULL,
  kind TEXT NOT NULL CHECK (kind IN ('residential','commercial','admin','industrial','unknown')),
  budget INTEGER NOT NULL,
  spent INTEGER NOT NULL DEFAULT 0,
  progress INTEGER NOT NULL DEFAULT 0,
  status TEXT NOT NULL CHECK (status IN ('active','paused','complete','handover','unknown')),
  engineer_id INTEGER NOT NULL REFERENCES users(id),
  starts_on TEXT NOT NULL,
  ends_on TEXT NOT NULL,
  photo TEXT NOT NULL DEFAULT '',
  featured INTEGER NOT NULL DEFAULT 0,
  description TEXT NOT NULL DEFAULT ''
);

CREATE TABLE IF NOT EXISTS workers (
  id INTEGER PRIMARY KEY,
  name TEXT NOT NULL,
  trade TEXT NOT NULL CHECK (trade IN ('carpentry','plastering','steel','electrical','plumbing','painting','tiling','waterproofing','unknown')),
  phone TEXT NOT NULL,
  daily_rate INTEGER NOT NULL,
  project_id INTEGER REFERENCES projects(id),
  status TEXT NOT NULL CHECK (status IN ('onsite','leave','left','unknown')),
  joined_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS tasks (
  id INTEGER PRIMARY KEY,
  project_id INTEGER NOT NULL REFERENCES projects(id),
  title TEXT NOT NULL,
  trade TEXT NOT NULL CHECK (trade IN ('carpentry','plastering','steel','electrical','plumbing','painting','tiling','waterproofing','unknown')),
  assignee TEXT NOT NULL,
  status TEXT NOT NULL CHECK (status IN ('new','active','done','late','unknown')),
  priority TEXT NOT NULL CHECK (priority IN ('normal','medium','urgent','unknown')),
  starts_on TEXT NOT NULL,
  due_on TEXT NOT NULL,
  done_on TEXT,
  floor TEXT NOT NULL DEFAULT ''
);

CREATE TABLE IF NOT EXISTS diary (
  id INTEGER PRIMARY KEY,
  project_id INTEGER NOT NULL REFERENCES projects(id),
  day TEXT NOT NULL,
  weather TEXT NOT NULL,
  crew INTEGER NOT NULL,
  note TEXT NOT NULL,
  engineer_id INTEGER NOT NULL REFERENCES users(id),
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS materials (
  id INTEGER PRIMARY KEY,
  name TEXT NOT NULL,
  unit TEXT NOT NULL CHECK (unit IN ('bag','ton','m3','thousand_bricks','m2','gallon','pipe','roll','unknown')),
  stock REAL NOT NULL,
  min_level REAL NOT NULL,
  price INTEGER NOT NULL,
  supplier TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS material_requests (
  id INTEGER PRIMARY KEY,
  code TEXT NOT NULL,
  project_id INTEGER NOT NULL REFERENCES projects(id),
  material_id INTEGER NOT NULL REFERENCES materials(id),
  qty REAL NOT NULL,
  status TEXT NOT NULL CHECK (status IN ('new','approved','supplied','rejected','unknown')),
  requested_at TEXT NOT NULL,
  note TEXT NOT NULL DEFAULT ''
);

CREATE TABLE IF NOT EXISTS expenses (
  id INTEGER PRIMARY KEY,
  project_id INTEGER NOT NULL REFERENCES projects(id),
  category TEXT NOT NULL CHECK (category IN ('materials','labour','equipment','transport','subcontractor','permits','unknown')),
  vendor TEXT NOT NULL,
  amount INTEGER NOT NULL,
  spent_on TEXT NOT NULL,
  note TEXT NOT NULL DEFAULT ''
);

CREATE TABLE IF NOT EXISTS payments (
  id INTEGER PRIMARY KEY,
  code TEXT NOT NULL,
  project_id INTEGER NOT NULL REFERENCES projects(id),
  payee TEXT NOT NULL,
  kind TEXT NOT NULL CHECK (kind IN ('contractor','supply','equipment_service','unknown')),
  amount INTEGER NOT NULL,
  status TEXT NOT NULL CHECK (status IN ('paid','due','late','unknown')),
  due_on TEXT NOT NULL,
  paid_on TEXT
);

CREATE TABLE IF NOT EXISTS progress_reports (
  id INTEGER PRIMARY KEY,
  project_id INTEGER NOT NULL REFERENCES projects(id),
  day TEXT NOT NULL,
  percent INTEGER NOT NULL,
  note TEXT NOT NULL,
  engineer_id INTEGER NOT NULL REFERENCES users(id)
);

CREATE TABLE IF NOT EXISTS documents (
  id INTEGER PRIMARY KEY,
  project_id INTEGER NOT NULL REFERENCES projects(id),
  name TEXT NOT NULL,
  kind TEXT NOT NULL CHECK (kind IN ('contract','drawing','permit','invoice','report','boq','unknown')),
  size_kb INTEGER NOT NULL,
  uploaded_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS attendance (
  id INTEGER PRIMARY KEY,
  worker_id INTEGER NOT NULL REFERENCES workers(id),
  project_id INTEGER NOT NULL REFERENCES projects(id),
  day TEXT NOT NULL,
  status TEXT NOT NULL CHECK (status IN ('present','absent','unknown')),
  hours REAL NOT NULL DEFAULT 8
);

CREATE TABLE IF NOT EXISTS settings (
  key TEXT PRIMARY KEY,
  value TEXT NOT NULL
);

-- both labels for every code, per language: the only place a label is stored
CREATE TABLE IF NOT EXISTS enum_labels (
  domain TEXT NOT NULL,
  code TEXT NOT NULL,
  lang TEXT NOT NULL CHECK (lang IN ('ar','en')),
  label TEXT NOT NULL,
  PRIMARY KEY (domain, code, lang)
);

-- a value this build does not recognise is kept here, verbatim, before anything else
CREATE TABLE IF NOT EXISTS legacy_values (
  id INTEGER PRIMARY KEY,
  table_name TEXT NOT NULL,
  column_name TEXT NOT NULL,
  row_id INTEGER NOT NULL,
  raw TEXT NOT NULL,
  found_at TEXT NOT NULL
);
`;

export function isSeeded() {
  try {
    const row = db.prepare("SELECT count(*) AS n FROM sqlite_master WHERE type='table' AND name='projects'").get();
    if (!row || !row.n) return false;
    return db.prepare('SELECT count(*) AS n FROM projects').get().n > 0;
  } catch {
    return false;
  }
}

// The table definition this build declares, taken from the schema text above. A rebuild
// must never copy the old database's stored definition: that one has no constraints.
export function declaredDDL(table) {
  const re = new RegExp(`CREATE TABLE IF NOT EXISTS ${table} \\([\\s\\S]*?\\n\\);`);
  const hit = SCHEMA.match(re);
  return hit ? hit[0] : '';
}

// sqlite stores a table definition without its IF NOT EXISTS, so drop it on both sides
const flat = (sql) => String(sql || '').replace(/IF NOT EXISTS /g, '').replace(/\s+/g, ' ').replace(/;\s*$/, '').trim();

// Rows written before codes existed hold labels. Each table whose stored definition
// differs from this build's is rebuilt from the declared definition and its rows are
// rewritten as codes; a value nobody declared becomes 'unknown', kept and logged.
function migrateToCodes() {
  const byTable = new Map();
  for (const domain of DOMAIN_KEYS) {
    const { table, column } = DOMAINS[domain];
    if (!byTable.has(table)) byTable.set(table, []);
    byTable.get(table).push({ domain, column });
  }
  for (const [table, cols] of byTable) {
    const stored = one("SELECT sql FROM sqlite_master WHERE type='table' AND name = ?", table);
    if (!stored) continue;
    const declared = declaredDDL(table);
    if (!declared || flat(stored.sql) === flat(declared)) continue;
    const before = one(`SELECT count(*) AS n FROM ${table}`).n;
    db.exec('PRAGMA foreign_keys = OFF');
    db.exec('PRAGMA legacy_alter_table = ON');
    db.exec(`ALTER TABLE ${table} RENAME TO ${table}__old`);
    db.exec(declared);
    const names = all(`PRAGMA table_info(${table}__old)`).map((c) => c.name);
    const insert = db.prepare(`INSERT INTO ${table} (${names.join(', ')}) VALUES (${names.map(() => '?').join(', ')})`);
    let kept = 0;
    for (const row of all(`SELECT * FROM ${table}__old`)) {
      const values = names.map((n) => {
        const hit = cols.find((c) => c.column === n);
        if (!hit) return row[n];
        const code = codeOf(hit.domain, row[n]);
        if (code) return code;
        kept += 1;
        run('INSERT INTO legacy_values (table_name, column_name, row_id, raw, found_at) VALUES (?, ?, ?, ?, ?)',
          table, n, Number(row.id || 0), String(row[n] ?? ''), new Date().toISOString());
        console.log(`[migrate] ${table}.${n} row ${row.id}: unrecognised value kept as 'unknown' (raw: ${String(row[n] ?? '')})`);
        return 'unknown';
      });
      insert.run(...values);
    }
    db.exec(`DROP TABLE ${table}__old`);
    db.exec('PRAGMA legacy_alter_table = OFF');
    db.exec('PRAGMA foreign_keys = ON');
    const after = one(`SELECT count(*) AS n FROM ${table}`).n;
    console.log(`[migrate] ${table}: ${before} rows -> ${after}, codes now in ${cols.map((c) => c.column).join(', ')}${kept ? `, ${kept} unrecognised value(s) kept and logged` : ''}`);
  }
}

// every column that points at another table's id, declared here so a dangling row can be
// found on a database that was written before the constraints existed
const FOREIGN_KEYS = [
  ['users', 'engineer_id', 'users', 'id'],
  ['users', 'worker_id', 'workers', 'id'],
  ['projects', 'engineer_id', 'users', 'id'],
  ['workers', 'project_id', 'projects', 'id'],
  ['tasks', 'project_id', 'projects', 'id'],
  ['diary', 'project_id', 'projects', 'id'],
  ['diary', 'engineer_id', 'users', 'id'],
  ['material_requests', 'project_id', 'projects', 'id'],
  ['material_requests', 'material_id', 'materials', 'id'],
  ['expenses', 'project_id', 'projects', 'id'],
  ['payments', 'project_id', 'projects', 'id'],
  ['progress_reports', 'project_id', 'projects', 'id'],
  ['progress_reports', 'engineer_id', 'users', 'id'],
  ['documents', 'project_id', 'projects', 'id'],
  ['attendance', 'worker_id', 'workers', 'id'],
  ['attendance', 'project_id', 'projects', 'id'],
];

function tableExists(name) {
  return !!one("SELECT 1 AS x FROM sqlite_master WHERE type = 'table' AND name = ?", name);
}

// A row that points at an id no row has is not silently kept: it is repointed to a real
// owner and logged, so the constraint can be enforced afterwards.
function repairOrphans() {
  for (const [child, column, parent, parentColumn] of FOREIGN_KEYS) {
    if (!tableExists(child) || !tableExists(parent)) continue;
    const orphans = all(`SELECT id, ${column} AS v FROM ${child} WHERE ${column} IS NOT NULL
      AND ${column} NOT IN (SELECT ${parentColumn} FROM ${parent})`);
    if (!orphans.length) continue;
    const fallback = one(`SELECT min(${parentColumn}) AS v FROM ${parent}`);
    for (const row of orphans) {
      if (fallback && fallback.v != null) {
        run(`UPDATE ${child} SET ${column} = ? WHERE id = ?`, fallback.v, row.id);
        console.log(`[repair] ${child}.${column} row ${row.id} pointed at ${row.v}, which does not exist; now points at ${fallback.v}`);
      } else {
        run(`UPDATE ${child} SET ${column} = NULL WHERE id = ?`, row.id);
        console.log(`[repair] ${child}.${column} row ${row.id} pointed at ${row.v}, which does not exist; cleared`);
      }
    }
  }
}

const LABELS = new Map();

function loadLabels() {
  for (const domain of DOMAIN_KEYS) {
    for (const [code, ar, en] of valuesOf(domain)) {
      run("INSERT INTO enum_labels (domain, code, lang, label) VALUES (?, ?, 'ar', ?) ON CONFLICT(domain, code, lang) DO UPDATE SET label = excluded.label", domain, code, ar);
      run("INSERT INTO enum_labels (domain, code, lang, label) VALUES (?, ?, 'en', ?) ON CONFLICT(domain, code, lang) DO UPDATE SET label = excluded.label", domain, code, en);
    }
  }
  LABELS.clear();
  for (const r of all('SELECT domain, code, lang, label FROM enum_labels')) LABELS.set(`${r.domain}|${r.code}|${r.lang}`, r.label);
}

export function labelOf(domain, code, lang) {
  const want = lang || langState();
  return LABELS.get(`${domain}|${code}|${want}`)
    || LABELS.get(`${domain}|${code}|ar`)
    || (code === 'unknown' ? (want === 'en' ? 'Unknown' : 'غير معروف') : String(code ?? ''));
}

db.exec(SCHEMA);
repairOrphans();
migrateToCodes();
migrateShapes();
loadLabels();
checkForeignKeys();

function migrateShapes() {
  for (const [table, declared] of declaredTables()) {
    const stored = one("SELECT sql FROM sqlite_master WHERE type = 'table' AND name = ?", table);
    if (!stored || flat(stored.sql) === flat(declared)) continue;
    const before = one(`SELECT count(*) AS n FROM ${table}`).n;
    db.exec('PRAGMA foreign_keys = OFF');
    db.exec('PRAGMA legacy_alter_table = ON');
    db.exec(`ALTER TABLE ${table} RENAME TO ${table}__old`);
    db.exec(declared);
    const names = all(`PRAGMA table_info(${table}__old)`).map((c) => c.name);
    run(`INSERT INTO ${table} (${names.join(', ')}) SELECT ${names.join(', ')} FROM ${table}__old`);
    db.exec(`DROP TABLE ${table}__old`);
    db.exec('PRAGMA legacy_alter_table = OFF');
    db.exec('PRAGMA foreign_keys = ON');
    const after = one(`SELECT count(*) AS n FROM ${table}`).n;
    console.log(`[migrate] ${table}: rebuilt from this build's definition, ${before} rows -> ${after}`);
  }
}

function checkForeignKeys() {
  const bad = all('PRAGMA foreign_key_check');
  if (!bad.length) { console.log('[migrate] foreign keys: no row points at a missing record'); return; }
  for (const row of bad) console.log(`[migrate] foreign key violation: ${row.table} row ${row.rowid} -> ${row.parent}`);
}

export function declaredTables() {
  const out = [];
  const re = /CREATE TABLE IF NOT EXISTS (\w+) \(/g;
  let m;
  while ((m = re.exec(SCHEMA))) out.push([m[1], declaredDDL(m[1])]);
  return out;
}

export function one(sql, ...params) {
  return db.prepare(sql).get(...params);
}

export function all(sql, ...params) {
  return db.prepare(sql).all(...params);
}

export function run(sql, ...params) {
  return db.prepare(sql).run(...params);
}

export function getSetting(key, fallback = '') {
  const row = one('SELECT value FROM settings WHERE key = ?', key);
  return row ? row.value : fallback;
}
