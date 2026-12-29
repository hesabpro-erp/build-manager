import { one, all } from './db.js';
import { isCode } from './enums.js';
import { cairoDay } from './format.js';

export function kpis() {
  const projects = one('SELECT count(*) AS n FROM projects').n;
  const avg = Math.round(one('SELECT coalesce(avg(progress),0) AS a FROM projects').a);
  const month = one("SELECT coalesce(sum(amount),0) AS s FROM expenses WHERE spent_on >= date('now','localtime','start of month')").s;
  const tasks = one("SELECT count(*) AS n FROM tasks WHERE status <> 'done'").n;
  return { projects, avg, month, openTasks: tasks };
}

export function series(days = 14) {
  const rows = all(
    `SELECT d, sum(done) AS done, sum(exp) AS exp FROM (
       SELECT done_on AS d, 1 AS done, 0 AS exp FROM tasks WHERE done_on IS NOT NULL
       UNION ALL
       SELECT spent_on AS d, 0 AS done, amount AS exp FROM expenses
     ) GROUP BY d`
  );
  const map = new Map(rows.map((r) => [r.d, r]));
  const out = [];
  for (let i = days - 1; i >= 0; i--) {
    const key = cairoDay(new Date(Date.now() - i * 86400000));
    const hit = map.get(key);
    out.push({ day: key, tasks: hit ? hit.done : 0, spend: hit ? hit.exp : 0 });
  }
  return out;
}

export function projectCount({ status = '', q = '' } = {}) {
  const where = ['1=1'];
  const params = [];
  if (status && isCode('project.status', status)) { where.push('status = ?'); params.push(status); }
  if (q) { where.push('(name LIKE ? OR client LIKE ? OR code LIKE ?)'); params.push(`%${q}%`, `%${q}%`, `%${q}%`); }
  return one(`SELECT count(*) AS n FROM projects WHERE ${where.join(' AND ')}`, ...params).n;
}

export function projectList({ status = '', q = '', limit = 24, offset = 0 } = {}) {
  const where = ['1=1'];
  const params = [];
  // a value that is not one of this build's codes is not a filter: showing nothing would
  // look like "no matches" when the truth is "that value means nothing here"
  if (status && isCode('project.status', status)) { where.push('status = ?'); params.push(status); }
  if (q) { where.push('(name LIKE ? OR client LIKE ? OR code LIKE ?)'); params.push(`%${q}%`, `%${q}%`, `%${q}%`); }
  return all(`SELECT * FROM projects WHERE ${where.join(' AND ')} ORDER BY featured DESC, id LIMIT ? OFFSET ?`, ...params, limit, offset);
}

export function featured(limit = 6) {
  return all('SELECT * FROM projects WHERE featured = 1 ORDER BY id LIMIT ?', limit);
}

export function projectDetail(id) {
  const project = one('SELECT * FROM projects WHERE id = ?', id);
  if (!project) return null;
  return {
    project,
    tasks: all('SELECT * FROM tasks WHERE project_id = ? ORDER BY due_on LIMIT 10', id),
    diary: all('SELECT * FROM diary WHERE project_id = ? ORDER BY day DESC LIMIT 6', id),
    expenses: all('SELECT * FROM expenses WHERE project_id = ? ORDER BY spent_on DESC LIMIT 8', id),
    requests: all(`SELECT r.*, m.name AS material, m.unit FROM material_requests r JOIN materials m ON m.id = r.material_id WHERE r.project_id = ? ORDER BY r.requested_at DESC LIMIT 6`, id),
    payments: all('SELECT * FROM payments WHERE project_id = ? ORDER BY due_on DESC LIMIT 6', id),
    progress: all('SELECT * FROM progress_reports WHERE project_id = ? ORDER BY day DESC LIMIT 6', id),
    documents: all('SELECT * FROM documents WHERE project_id = ? ORDER BY uploaded_at DESC LIMIT 6', id),
    workers: all('SELECT * FROM workers WHERE project_id = ? ORDER BY id LIMIT 8', id),
    spent: one('SELECT coalesce(sum(amount),0) AS s FROM expenses WHERE project_id = ?', id).s,
  };
}

// how many tasks the filters really match, so the capped list never reads as the whole set
export function taskCount({ status = '', projectId = 0 } = {}) {
  const where = ['1=1'];
  const params = [];
  if (status && isCode('task.status', status)) { where.push('t.status = ?'); params.push(status); }
  if (projectId) { where.push('t.project_id = ?'); params.push(projectId); }
  return one(`SELECT count(*) AS n FROM tasks t WHERE ${where.join(' AND ')}`, ...params).n;
}

export function taskList({ status = '', projectId = 0, limit = 24, offset = 0 } = {}) {
  const where = ['1=1'];
  const params = [];
  if (status && isCode('task.status', status)) { where.push('t.status = ?'); params.push(status); }
  if (projectId) { where.push('t.project_id = ?'); params.push(projectId); }
  return all(
    `SELECT t.*, p.name AS project FROM tasks t JOIN projects p ON p.id = t.project_id
     WHERE ${where.join(' AND ')} ORDER BY t.due_on LIMIT ? OFFSET ?`, ...params, limit, offset
  );
}

export function taskMix() {
  return all('SELECT status, count(*) AS n FROM tasks GROUP BY status ORDER BY n DESC');
}

export function diaryList(limit = 14) {
  return all('SELECT d.*, p.name AS project FROM diary d JOIN projects p ON p.id = d.project_id ORDER BY d.day DESC, d.id DESC LIMIT ?', limit);
}

export function materials() {
  return all('SELECT * FROM materials ORDER BY (stock < min_level) DESC, name LIMIT 20');
}

export function materialRequests(limit = 12) {
  return all(`SELECT r.*, m.name AS material, m.unit, p.name AS project FROM material_requests r
    JOIN materials m ON m.id = r.material_id JOIN projects p ON p.id = r.project_id ORDER BY r.requested_at DESC LIMIT ?`, limit);
}

export function expenses(limit = 20) {
  return all('SELECT e.*, p.name AS project FROM expenses e JOIN projects p ON p.id = e.project_id ORDER BY e.spent_on DESC, e.id DESC LIMIT ?', limit);
}

export function expenseMix() {
  return all('SELECT category, count(*) AS n, coalesce(sum(amount),0) AS total FROM expenses GROUP BY category ORDER BY total DESC');
}

export function payments(limit = 16) {
  return all('SELECT py.*, p.name AS project FROM payments py JOIN projects p ON p.id = py.project_id ORDER BY py.due_on DESC LIMIT ?', limit);
}

export function paymentSummary() {
  const paid = one("SELECT coalesce(sum(amount),0) AS s FROM payments WHERE status = 'paid'").s;
  const due = one("SELECT coalesce(sum(amount),0) AS s FROM payments WHERE status = 'due'").s;
  const late = one("SELECT coalesce(sum(amount),0) AS s FROM payments WHERE status = 'late'").s;
  return { paid, due, late };
}

export function progressList(limit = 14) {
  return all('SELECT pr.*, p.name AS project FROM progress_reports pr JOIN projects p ON p.id = pr.project_id ORDER BY pr.day DESC LIMIT ?', limit);
}

export function documents(limit = 16) {
  return all('SELECT d.*, p.name AS project FROM documents d JOIN projects p ON p.id = d.project_id ORDER BY d.uploaded_at DESC LIMIT ?', limit);
}

export function reports() {
  const byProject = all('SELECT p.name, p.budget, p.progress, coalesce(sum(e.amount),0) AS spent FROM projects p LEFT JOIN expenses e ON e.project_id = p.id GROUP BY p.id ORDER BY p.budget DESC LIMIT 10');
  const byTrade = all("SELECT trade, count(*) AS n FROM tasks GROUP BY trade ORDER BY n DESC LIMIT 8");
  const byDay = all("SELECT day, count(*) AS n FROM attendance WHERE status = 'present' GROUP BY day ORDER BY day DESC LIMIT 7");
  return { byProject, byTrade, byDay };
}

export function platformStats() {
  return {
    workers: one('SELECT count(*) AS n FROM workers').n,
    tasks: one('SELECT count(*) AS n FROM tasks').n,
    done: one("SELECT count(*) AS n FROM tasks WHERE status = 'done'").n,
    diary: one('SELECT count(*) AS n FROM diary').n,
    docs: one('SELECT count(*) AS n FROM documents').n,
    budget: one('SELECT coalesce(sum(budget),0) AS s FROM projects').s,
    spent: one('SELECT coalesce(sum(amount),0) AS s FROM expenses').s,
  };
}

export function engineerHome(engineerId) {
  const projects = all('SELECT * FROM projects WHERE engineer_id = ? ORDER BY id LIMIT 4', engineerId);
  const todayTasks = all(`SELECT t.*, p.name AS project FROM tasks t JOIN projects p ON p.id = t.project_id
    WHERE p.engineer_id = ? AND t.status <> 'done' ORDER BY t.due_on LIMIT 5`, engineerId);
  const crew = one("SELECT count(*) AS n FROM workers WHERE status = 'onsite'").n;
  return { projects, todayTasks, crew };
}

export function workerHome(workerId) {
  const worker = one('SELECT w.*, p.name AS project, p.district FROM workers w LEFT JOIN projects p ON p.id = w.project_id WHERE w.id = ?', workerId);
  const tasks = all('SELECT t.* FROM tasks t WHERE t.project_id = ? AND t.status <> ? ORDER BY t.due_on LIMIT 4', worker ? worker.project_id : 0, 'done');
  const days = one('SELECT count(*) AS n FROM attendance WHERE worker_id = ?', workerId).n;
  const attendance = all('SELECT * FROM attendance WHERE worker_id = ? ORDER BY day DESC LIMIT 5', workerId);
  return { worker, tasks, days, attendance };
}
