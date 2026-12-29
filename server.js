import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { one, all, run, getSetting, isSeeded, labelOf } from './src/db.js';
import { codeOf, isCode, valuesOf } from './src/enums.js';
import { seed } from './src/seed.js';
import { verifyPassword, signSession, readSession, hashPassword } from './src/auth.js';
import { langFromReq } from './src/i18n.js';
import { setLang as setShellLang, errorPage, getLang } from './src/views/layout.js';
import * as q from './src/queries.js';
import { landingPage } from './src/views/landing.js';
import { loginPage } from './src/views/login.js';
import * as app from './src/views/app.js';
import { workerAppPage, engineerAppPage } from './src/views/mobile.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PUBLIC_DIR = path.join(__dirname, 'public');
const PORT = Number(process.env.PORT || 3600);

if (!isSeeded()) { seed(); console.log('seeded demo database'); }

const MIME = { '.css': 'text/css; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.ico': 'image/x-icon', '.json': 'application/json; charset=utf-8' };

function parseCookies(header = '') {
  const out = {};
  for (const part of header.split(';')) {
    const idx = part.indexOf('=');
    if (idx > -1) out[part.slice(0, idx).trim()] = decodeURIComponent(part.slice(idx + 1).trim());
  }
  return out;
}

function currentUser(req) {
  const session = readSession(parseCookies(req.headers.cookie || '').bm_session);
  if (!session) return null;
  return one('SELECT * FROM users WHERE id = ?', session.uid) || null;
}

function readBody(req) {
  return new Promise((resolve, reject) => {
    let raw = '';
    req.on('data', (c) => { raw += c; if (raw.length > 1e6) req.destroy(); });
    req.on('end', () => resolve(new URLSearchParams(raw)));
    req.on('error', reject);
  });
}

function redirect(res, location, headers = {}) { res.writeHead(302, { Location: location, ...headers }); res.end(); }
let LAST_LANG_COOKIE = null;
function sendHtml(res, html, status = 200) {
  const headers = { 'Content-Type': 'text/html; charset=utf-8' };
  if (LAST_LANG_COOKIE) headers['Set-Cookie'] = LAST_LANG_COOKIE;
  res.writeHead(status, headers);
  res.end(html);
}

function serveStatic(req, res, pathname) {
  const file = path.join(PUBLIC_DIR, pathname.replace(/^\/+/, ''));
  if (!file.startsWith(PUBLIC_DIR) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) return false;
  const ext = path.extname(file);
  const body = fs.readFileSync(file);
  res.writeHead(200, { 'Content-Type': MIME[ext] || 'application/octet-stream', 'Cache-Control': ext === '.woff2' ? 'public, max-age=31536000, immutable' : 'public, max-age=120', 'Content-Length': body.length });
  res.end(body);
  return true;
}

function homeFor(user) {
  if (!user) return '/login';
  if (user.role === 'worker') return '/m/worker';
  if (user.role === 'engineer') return '/m/engineer';
  return '/app';
}

function setSession(user) {
  const token = signSession({ uid: user.id, exp: Date.now() + 7 * 86400000 });
  return `bm_session=${token}; Path=/; HttpOnly; SameSite=Lax; Max-Age=604800`;
}

function requireRole(res, user, roles, next) {
  if (!user) return redirect(res, '/login');
  if (!roles.includes(user.role)) return redirect(res, homeFor(user));
  return next();
}

// A last line of defence: an unexpected throw must never take the process down and leave
// the operator with a dead app. The request itself is answered by the handler below.
process.on('uncaughtException', (error) => { console.error('uncaught', error); });
process.on('unhandledRejection', (error) => { console.error('unhandled', error); });

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, `http://${req.headers.host || 'localhost'}`);
  const pathname = decodeURIComponent(url.pathname);
  const msg = url.searchParams.get('msg') || '';
  const err = url.searchParams.get('err') || '';
  const lang = langFromReq(req, url);
  setShellLang(lang);
  LAST_LANG_COOKIE = `lang=${lang}; Path=/; SameSite=Lax; Max-Age=31536000`;

  if (pathname === '/api/health') {
    res.writeHead(200, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({ ok: true, projects: one('SELECT count(*) AS n FROM projects').n }));
    return;
  }
  if (serveStatic(req, res, pathname)) return;

  const user = currentUser(req);

  try {
    if (pathname === '/' && req.method === 'GET') {
      sendHtml(res, landingPage({
        kpis: q.kpis(), series: q.series(14), projects: q.featured(6),
      }));
      return;
    }

    if (pathname === '/login' && req.method === 'GET') {
      if (user) return redirect(res, homeFor(user));
      sendHtml(res, loginPage({ kpis: q.kpis() }));
      return;
    }

    if (pathname === '/login' && req.method === 'POST') {
      const body = await readBody(req);
      const email = String(body.get('email') || '').trim().toLowerCase();
      const password = String(body.get('password') || '');
      const found = one('SELECT * FROM users WHERE lower(email) = ?', email);
      if (!found || !verifyPassword(password, found.password_hash)) {
        sendHtml(res, loginPage({ error: 'البريد الإلكتروني أو كلمة المرور غير صحيحة', kpis: q.kpis(), email }), 401);
        return;
      }
      redirect(res, homeFor(found), { 'Set-Cookie': setSession(found) });
      return;
    }

    if (pathname.startsWith('/login/demo/') && req.method === 'GET') {
      const role = pathname.split('/').pop();
      const email = role === 'admin' ? 'admin@buildmanager.app' : role === 'engineer' ? 'engineer@buildmanager.app' : role === 'worker' ? 'worker@buildmanager.app' : '';
      const found = email ? one('SELECT * FROM users WHERE email = ?', email) : null;
      if (!found) return redirect(res, '/login');
      redirect(res, homeFor(found), { 'Set-Cookie': setSession(found) });
      return;
    }

    if (pathname.startsWith('/lang/')) {
      const code = pathname.split('/').pop() === 'en' ? 'en' : 'ar';
      const back = url.searchParams.get('next') || req.headers.referer || '/';
      redirect(res, back, { 'Set-Cookie': `lang=${code}; Path=/; SameSite=Lax; Max-Age=31536000` });
      return;
    }

    if (pathname === '/logout') { redirect(res, '/login', { 'Set-Cookie': 'bm_session=; Path=/; Max-Age=0' }); return; }

    if (pathname === '/m/worker') {
      if (!user) return redirect(res, `/login?next=${encodeURIComponent(pathname)}`);
      if (user.role !== 'admin' && user.role !== 'worker') return redirect(res, homeFor(user));
      const wid = user.worker_id ? user.worker_id : 1;
      sendHtml(res, workerAppPage(q.workerHome(wid)));
      return;
    }

    if (pathname === '/m/engineer') {
      if (!user) return redirect(res, `/login?next=${encodeURIComponent(pathname)}`);
      if (user.role !== 'admin' && user.role !== 'engineer') return redirect(res, homeFor(user));
      const eid = user.engineer_id ? user.engineer_id : 1;
      const home = q.engineerHome(eid);
      sendHtml(res, engineerAppPage({ engineerName: user ? user.name : 'مهندس الموقع', ...home }));
      return;
    }

    if (pathname === '/app' || pathname.startsWith('/app/')) {
      return requireRole(res, user, ['admin'], async () => {
        if (pathname === '/app') {
          sendHtml(res, app.dashboardPage({
            user, kpis: q.kpis(), series: q.series(14), projects: q.projectList({ limit: 6 }),
            tasks: q.taskList({ limit: 5 }), mix: q.taskMix(), flash: msg, error: err,
          }));
          return;
        }

        if (pathname === '/app/projects' && req.method === 'POST') {
          const body = await readBody(req);
          const name = String(body.get('name') || '').trim();
          const client = String(body.get('client') || '').trim();
          const city = String(body.get('city') || '').trim();
          const district = String(body.get('district') || '').trim();
          const kindWanted = String(body.get('kind') || '');
          const kind = isCode('project.kind', kindWanted) ? kindWanted : 'residential';
          const budget = Number(body.get('budget') || 0);
          const starts = String(body.get('starts_on') || '').slice(0, 10);
          const ends = String(body.get('ends_on') || '').slice(0, 10);
          if (!name || !client || !budget) return redirect(res, '/app/projects?err=' + encodeURIComponent('اكتب اسم المشروع'));
          const nextId = one('SELECT coalesce(max(id),0) + 1 AS n FROM projects').n;
          run('INSERT INTO projects (id, code, name, client, city, district, kind, budget, spent, progress, status, engineer_id, starts_on, ends_on, photo, featured, description) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)',
            nextId, `BM-${2100 + nextId}`, name, client, city, district, kind, budget, 0, 0, 'active', 1, starts, ends, '', 0,
            `${labelOf('project.kind', kind, 'ar')} في ${district}، ${city}.`);
          return redirect(res, '/app/projects?msg=' + encodeURIComponent('تم إنشاء المشروع'));
        }

        const delProjectGet = pathname.match(/^\/app\/projects\/(\d+)\/delete$/);
        if (delProjectGet && req.method === 'GET') {
          const id = Number(delProjectGet[1]);
          const p = one('SELECT * FROM projects WHERE id = ?', id);
          const en = getLang() === 'en';
          if (!p) return sendHtml(res, errorPage({ code: 404, title: en ? 'Project not found' : 'المشروع غير موجود', body: en ? 'This project no longer exists.' : 'هذا المشروع غير موجود.' }), 404);
          const shown = String(p.name).includes('\u241F') ? String(p.name).split('\u241F')[0] : String(p.name);
          return sendHtml(res, app.confirmDeletePage({
            user, active: '/app/projects',
            heading: en ? 'Delete project' : 'حذف المشروع',
            name: shown,
            detail: en
              ? 'Deletion is permanent. If other records point at this project, the delete is refused and the linked records are named.'
              : 'الحذف نهائي. إذا كانت سجلات أخرى مرتبطة بهذا المشروع، سيُرفض الحذف ويُذكر ما يرتبط به.',
            action: `/app/projects/${id}/delete`,
            back: '/app/projects',
          }));
        }

        const delProject = pathname.match(/^\/app\/projects\/(\d+)\/delete$/);
        if (delProject && req.method === 'POST') {
          const id = Number(delProject[1]);
          const project = one('SELECT * FROM projects WHERE id = ?', id);
          if (!project) return redirect(res, '/app/projects?err=' + encodeURIComponent('هذا المشروع غير موجود'));
          // a project that other records point at is refused, never cascaded: the person
          // deleting it cannot see the tasks, expenses and reports that would disappear
          const n = (table) => one(`SELECT count(*) AS n FROM ${table} WHERE project_id = ?`, id).n;
          const attached = { tasks: n('tasks'), expenses: n('expenses'), payments: n('payments'), progress_reports: n('progress_reports') };
          const total = Object.values(attached).reduce((a, b) => a + b, 0);
          const shown = String(project.name).includes('\u241F') ? String(project.name).split('\u241F')[0] : String(project.name);
          if (total) {
            const names = { tasks: 'مهمة', expenses: 'مصروف', payments: 'دفعة', progress_reports: 'تقرير تقدم' };
            const list = Object.entries(attached).filter(([, v]) => v).map(([k, v]) => `${v} ${names[k]}`).join(' و');
            return redirect(res, '/app/projects?err=' + encodeURIComponent(`لا يمكن حذف ${shown}: عليه ${list}. أوقفه بدلًا من حذفه.`));
          }
          run('DELETE FROM projects WHERE id = ?', id);
          return redirect(res, '/app/projects?msg=' + encodeURIComponent('تم حذف المشروع'));
        }

        if (pathname === '/app/tasks' && req.method === 'POST') {
          const body = await readBody(req);
          const projectId = Number(body.get('project_id') || 0);
          const title = String(body.get('title') || '').trim();
          if (!projectId || !title) return redirect(res, `/app/project/${projectId}?err=` + encodeURIComponent('اكتب اسم المهمة'));
          const nextId = one('SELECT coalesce(max(id),0) + 1 AS n FROM tasks').n;
          const today = new Date().toISOString().slice(0, 10);
          const tradeWanted = String(body.get('trade') || '');
          const trade = isCode('task.trade', tradeWanted) ? tradeWanted : 'plastering';
          run('INSERT INTO tasks (id, project_id, title, trade, assignee, status, priority, starts_on, due_on, done_on, floor) VALUES (?,?,?,?,?,?,?,?,?,?,?)',
            nextId, projectId, title, trade, String(body.get('assignee') || ''), 'new', 'medium', today,
            String(body.get('due_on') || today).slice(0, 10), null, String(body.get('floor') || 'الدور الأول'));
          return redirect(res, `/app/project/${projectId}?msg=` + encodeURIComponent('تمت إضافة المهمة'));
        }

        const delTaskGet = pathname.match(/^\/app\/tasks\/(\d+)\/delete$/);
        if (delTaskGet && req.method === 'GET') {
          const id = Number(delTaskGet[1]);
          const t = one('SELECT * FROM tasks WHERE id = ?', id);
          const en = getLang() === 'en';
          if (!t) return sendHtml(res, errorPage({ code: 404, title: en ? 'Task not found' : 'المهمة غير موجودة', body: en ? 'This task no longer exists.' : 'هذه المهمة غير موجودة.' }), 404);
          const shown = String(t.title).includes('\u241F') ? String(t.title).split('\u241F')[0] : String(t.title);
          return sendHtml(res, app.confirmDeletePage({
            user, active: '/app/tasks',
            heading: en ? 'Delete task' : 'حذف المهمة',
            name: shown,
            detail: en ? 'Deletion is permanent. This cannot be undone.' : 'الحذف نهائي. لا يمكن التراجع عن هذا الإجراء.',
            action: `/app/tasks/${id}/delete`,
            back: `/app/project/${t.project_id}`,
          }));
        }

        const delTask = pathname.match(/^\/app\/tasks\/(\d+)\/delete$/);
        if (delTask && req.method === 'POST') {
          const id = Number(delTask[1]);
          const task = one('SELECT project_id FROM tasks WHERE id = ?', id);
          if (!task) return redirect(res, '/app/tasks?err=' + encodeURIComponent('هذه المهمة غير موجودة'));
          run('DELETE FROM tasks WHERE id = ?', id);
          return redirect(res, `/app/project/${task.project_id}?msg=` + encodeURIComponent('تم حذف المهمة'));
        }

        if (pathname === '/app/staff') {
          if (req.method === 'POST') {
            const body = await readBody(req);
            const name = String(body.get('name') || '').trim();
            const email = String(body.get('email') || '').trim().toLowerCase();
            const password = String(body.get('password') || '');
            const wanted = String(body.get('role') || '');
            // a role the schema does not know is refused with the allowed ones named: guessing
            // what the sender meant would create an account with powers nobody granted
            if (!['admin', 'engineer', 'worker'].includes(wanted)) {
              const allowed = getLang() === 'en'
                ? 'Allowed roles: project manager, site engineer, site worker.'
                : 'الصلاحيات المسموحة: مدير المشاريع، مهندس موقع، عامل موقع.';
              return redirect(res, '/app/staff?err=' + encodeURIComponent((getLang() === 'en' ? 'That role is not one of the roles this app has. ' : 'هذه الصلاحية غير موجودة في التطبيق. ') + allowed));
            }
            const role = wanted;
            if (!name || !email || password.length < 6) return redirect(res, '/app/staff?err=' + encodeURIComponent('كلمة المرور قصيرة'));
            if (one('SELECT id FROM users WHERE lower(email) = ?', email)) return redirect(res, '/app/staff?err=' + encodeURIComponent('هذا البريد مستخدم بالفعل'));
            const titles = { admin: 'مدير المشاريع', engineer: 'مهندس موقع', worker: 'عامل موقع' };
            const phone = String(body.get('phone') || '').trim();
            const nextId = one('SELECT coalesce(max(id),0) + 1 AS n FROM users').n;
            let engineerId = null;
            let workerId = null;
            if (role === 'engineer') {
              engineerId = nextId; // their own projects only; starts empty
            } else if (role === 'worker') {
              const wId = one('SELECT coalesce(max(id),0) + 1 AS n FROM workers').n;
              run("INSERT INTO workers (id, name, trade, phone, daily_rate, project_id, status, joined_at) VALUES (?,?,?,?,?,NULL,?,date('now'))",
                wId, name, 'general', phone, 0, 'onsite');
              workerId = wId; // their own worker record, no project assigned yet
            }
            run('INSERT INTO users (id, name, email, password_hash, role, job_title, phone, engineer_id, worker_id) VALUES (?,?,?,?,?,?,?,?,?)',
              nextId, name, email, hashPassword(password), role, titles[role] || 'مهندس موقع', phone, engineerId, workerId);
            return redirect(res, '/app/staff?msg=' + encodeURIComponent('تمت إضافة الموظف'));
          }
          sendHtml(res, app.staffPage({ user, rows: all('SELECT * FROM users ORDER BY id'), flash: msg, error: err }));
          return;
        }

        const delStaffGet = pathname.match(/^\/app\/staff\/(\d+)\/delete$/);
        if (delStaffGet && req.method === 'GET') {
          const id = Number(delStaffGet[1]);
          const u = one('SELECT * FROM users WHERE id = ?', id);
          const en = getLang() === 'en';
          if (!u) return sendHtml(res, errorPage({ code: 404, title: en ? 'Account not found' : 'الحساب غير موجود', body: en ? 'This account no longer exists.' : 'هذا الحساب غير موجود.' }), 404);
          return sendHtml(res, app.confirmDeletePage({
            user, active: '/app/staff',
            heading: en ? 'Delete staff account' : 'حذف حساب الموظف',
            name: `${u.name} · ${u.email}`,
            detail: en
              ? 'Deletion is permanent. If projects or tasks still point at this person, the delete is refused and the linked records are named.'
              : 'الحذف نهائي. إذا كانت مشاريع أو مهام ما زالت مرتبطة بهذا الشخص، سيُرفض الحذف ويُذكر ما يرتبط به.',
            action: `/app/staff/${id}/delete`,
            back: '/app/staff',
          }));
        }

        const delStaff = pathname.match(/^\/app\/staff\/(\d+)\/delete$/);
        if (delStaff && req.method === 'POST') {
          const id = Number(delStaff[1]);
          if (id === user.id) return redirect(res, '/app/staff?err=' + encodeURIComponent('لا يمكنك حذف حسابك الحالي'));
          const projects = one('SELECT count(*) AS n FROM projects WHERE engineer_id = ?', id).n;
          const tasks = one('SELECT count(*) AS n FROM tasks WHERE assignee = (SELECT name FROM users WHERE id = ?)', id).n;
          if (projects || tasks) {
            // name each link and the way out of it, in the reader's language
            const en = getLang() === 'en';
            // Arabic drops the numeral for two: «مشروعان», not «2 مشروعان»
            const arCount = (n, one, two, few, many) => (n === 1 ? one : n === 2 ? two : `${n} ${n >= 3 && n <= 10 ? few : many}`);
            const parts = [
              projects ? (en ? `${projects} project${projects === 1 ? '' : 's'}` : arCount(projects, 'مشروع واحد', 'مشروعان', 'مشاريع', 'مشروع')) : '',
              tasks ? (en ? `${tasks} task${tasks === 1 ? '' : 's'}` : arCount(tasks, 'مهمة واحدة', 'مهمتان', 'مهام', 'مهمة')) : '',
            ].filter(Boolean);
            const list = parts.length > 1 ? parts.join(en ? ' and ' : ' و') : parts[0];
            const msg = en
              ? `This person is responsible for ${list}. Move the projects to another engineer and reassign the tasks, then delete the account.`
              : `هذا الموظف مسؤول عن ${list}. انقل المشاريع إلى مهندس آخر وأعد تعيين المهام، ثم احذف الحساب.`;
            return redirect(res, '/app/staff?err=' + encodeURIComponent(msg));
          }
          const target = one('SELECT * FROM users WHERE id = ?', id);
          if (!target) return redirect(res, '/app/staff?err=' + encodeURIComponent('الموظف غير موجود'));
          if (target.role === 'admin' && one("SELECT count(*) AS n FROM users WHERE role = 'admin'").n <= 1) {
            return redirect(res, '/app/staff?err=' + encodeURIComponent('لا يمكن حذف آخر مدير'));
          }
          run('DELETE FROM users WHERE id = ?', id);
          return redirect(res, '/app/staff?msg=' + encodeURIComponent('تم حذف الموظف'));
        }

        if (pathname === '/app/projects') {
          const filters = { status: url.searchParams.get('status') || '', q: url.searchParams.get('q') || '' };
          // a filter value this build does not know is said out loud, never silently dropped:
          // an unfiltered list that looks filtered is worse than an empty one
          let filterNote = err;
          // a filter value is accepted in either language as well as by code
          if (filters.status && !isCode('project.status', filters.status)) {
            const hit = valuesOf('project.status').find(([code, ar, en]) =>
              [ar, en].some((label) => label && label.toLowerCase() === filters.status.toLowerCase()));
            if (hit) filters.status = hit[0];
          }
          if (filters.status && !isCode('project.status', filters.status)) {
            filterNote = getLang() === 'en' ? 'That status is not one this app has, so the list is unfiltered.' : 'هذه الحالة غير موجودة في التطبيق، لذلك القائمة غير مصفّاة.';
            filters.status = '';
          }
          const ptotal = q.projectCount(filters);
          const ppages = Math.max(1, Math.ceil(ptotal / 24));
          const ppage = Math.min(ppages, Math.max(1, Number(url.searchParams.get('page') || 1) || 1));
          sendHtml(res, app.projectsPage({ user, rows: q.projectList({ ...filters, limit: 24, offset: (ppage - 1) * 24 }), total: ptotal, page: ppage, pages: ppages, filters, flash: msg, error: filterNote }));
          return;
        }

        const pm = pathname.match(/^\/app\/project\/(\d+)$/);
        if (pm) {
          const detail = q.projectDetail(Number(pm[1]));
          if (!detail) return sendHtml(res, errorPage({ code: 404, title: getLang() === 'en' ? 'Project not found' : 'المشروع غير موجود', body: getLang() === 'en' ? 'This project may have been deleted. Open the projects list to find the one you want.' : 'ربما حُذف هذا المشروع. افتح قائمة المشاريع للوصول إلى المشروع المطلوب.' }), 404);
          sendHtml(res, app.projectPage({ user, ...detail, flash: msg, error: err }));
          return;
        }

        if (pathname === '/app/tasks') {
          const filters = { status: url.searchParams.get('status') || '' };
          let filterNote = err;
          if (filters.status && !isCode('task.status', filters.status)) {
            const hit = valuesOf('task.status').find(([code, ar, en]) =>
              [ar, en].some((label) => label && label.toLowerCase() === filters.status.toLowerCase()));
            if (hit) filters.status = hit[0];
          }
          if (filters.status && !isCode('task.status', filters.status)) {
            filterNote = getLang() === 'en' ? 'That status is not one this app has, so the list is unfiltered.' : 'هذه الحالة غير موجودة في التطبيق، لذلك القائمة غير مصفّاة.';
            filters.status = '';
          }
          const total = q.taskCount(filters);
          const pages = Math.max(1, Math.ceil(total / 24));
          const page = Math.min(pages, Math.max(1, Number(url.searchParams.get('page') || 1) || 1));
          sendHtml(res, app.tasksPage({ user, rows: q.taskList({ ...filters, limit: 24, offset: (page - 1) * 24 }), total, page, pages, mix: q.taskMix(), filters, flash: msg, error: filterNote }));
          return;
        }

        if (pathname === '/app/diary') { sendHtml(res, app.diaryPage({ user, rows: q.diaryList(16), flash: msg, error: err })); return; }
        if (pathname === '/app/materials') { sendHtml(res, app.materialsPage({ user, rows: q.materials(), requests: q.materialRequests(12), flash: msg, error: err })); return; }
        if (pathname === '/app/expenses') { sendHtml(res, app.expensesPage({ user, rows: q.expenses(20), mix: q.expenseMix(), flash: msg, error: err })); return; }
        if (pathname === '/app/payments') { sendHtml(res, app.paymentsPage({ user, rows: q.payments(16), summary: q.paymentSummary(), flash: msg, error: err })); return; }
        if (pathname === '/app/progress') { sendHtml(res, app.progressPage({ user, rows: q.progressList(14), projects: q.projectList({ limit: 14 }), flash: msg, error: err })); return; }
        if (pathname === '/app/documents') { sendHtml(res, app.documentsPage({ user, rows: q.documents(16), flash: msg, error: err })); return; }
        if (pathname === '/app/reports') { const r = q.reports(); sendHtml(res, app.reportsPage({ user, ...r, flash: msg, error: err })); return; }

        if (pathname === '/app/admin') {
          if (req.method === 'POST') {
            const body = await readBody(req);
            const set = (k, v) => run('INSERT INTO settings (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value', k, String(v));
            set('company_name', body.get('company_name') || '');
            set('support_phone', body.get('support_phone') || '');
            set('support_email', body.get('support_email') || '');
            set('hq_address', body.get('hq_address') || '');
            return redirect(res, '/app/admin?msg=' + encodeURIComponent('تم حفظ الإعدادات'));
          }
          sendHtml(res, app.adminPage({
            user, rows: all('SELECT * FROM users ORDER BY id'), stats: q.platformStats(),
            settings: {
              company_name: getSetting('company_name', ''), support_phone: getSetting('support_phone', ''),
              support_email: getSetting('support_email', ''), hq_address: getSetting('hq_address', ''),
            },
            flash: msg, error: err,
          }));
          return;
        }

        sendHtml(res, errorPage({ code: 404, title: getLang() === 'en' ? 'Page not found' : 'الصفحة غير موجودة', body: getLang() === 'en' ? 'The address you opened does not exist in this app.' : 'العنوان الذي فتحته غير موجود في هذا التطبيق.' }), 404);
      });
    }

    sendHtml(res, errorPage({ code: 404, title: getLang() === 'en' ? 'Page not found' : 'الصفحة غير موجودة', body: getLang() === 'en' ? 'The address you opened does not exist in this app.' : 'العنوان الذي فتحته غير موجود في هذا التطبيق.' }), 404);
  } catch (error) {
    // never print the exception: it is a database string, not a sentence for an operator
    console.error(error);
    // a constraint the database enforced is a refusal, not a crash: the record is still in use
    const refused = /constraint failed|FOREIGN KEY/i.test(String(error && error.message));
    const linked = refused;
    const status = refused ? 409 : 500;
    sendHtml(res, errorPage({
      code: status,
      title: linked ? (getLang() === 'en' ? 'That action is blocked' : 'لا يمكن إتمام العملية') : (getLang() === 'en' ? 'Something went wrong' : 'حصل خطأ غير متوقع'),
      body: linked
        ? (getLang() === 'en' ? 'This record is still linked to other records, so it was not deleted. Remove the link and try again.' : 'السجل مرتبط بسجلات أخرى، لذلك لم يُحذف. أزل الارتباط أولًا ثم أعد المحاولة.')
        : (getLang() === 'en' ? 'The action did not finish. Try again, and tell the platform team if it keeps happening.' : 'لم تكتمل العملية. جرّب مرة أخرى، وإذا تكرر الأمر فأبلغ فريق المنصة.'),
    }), status);
  }
});

server.listen(PORT, () => { console.log(`Build Manager on http://localhost:${PORT}`); });
