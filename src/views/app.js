import { esc, icon, appShell, tradeIcon, getLang } from './layout.js';
import { num, money, pct, arDayMonth, arDateTime, fileSize, arCount } from '../format.js';
import { labelOf } from '../db.js';
import { optionsOf } from '../enums.js';

function kpiGrid(items) {
  return `<div class="kpi-grid">${items.map(([label, value, note]) => `<div class="kpi">
    <span class="kpi-label">${esc(label)}</span><b class="kpi-value">${value}</b>
    ${note ? `<span class="kpi-note">${esc(note)}</span>` : ''}</div>`).join('')}</div>`;
}

function bars(series) {
  const maxTasks = Math.max(...series.map((s) => s.tasks), 1);
  const maxSpend = Math.max(...series.map((s) => s.spend), 1);
  return `<div class="ch">
    <div class="ch-line">
      ${series.map((s) => `<div class="ch-col"><div class="ch-pair">
        <i class="ch-a" style="height:${Math.max(4, Math.round((s.tasks / maxTasks) * 100))}%"></i>
        <i class="ch-b" style="height:${Math.max(3, Math.round((s.spend / maxSpend) * 100))}%"></i>
      </div></div>`).join('')}
    </div>
    <div class="ch-axis">${[...new Set([0, Math.floor((series.length - 1) / 2), series.length - 1])]
      .map((i, n) => `<span${n === 1 ? ' class="mid"' : ''}>${arDayMonth(series[i].day)}</span>`).join('')}</div>
    <div class="ch-legend"><span><i class="ch-swatch ch-a"></i> ${getLang() === 'en' ? 'Tasks done' : 'مهام منجزة'}</span><span><i class="ch-swatch ch-b"></i> ${getLang() === 'en' ? 'Spend (EGP)' : 'مصروفات (ج.م)'}</span></div>
  </div>`;
}

// the code decides the colour, the label is only what the reader sees
const STATUS_CLASS = { active: 'info', complete: 'ok', handover: 'ok', paused: 'bad', done: 'ok', new: 'soft', late: 'bad', paid: 'ok', due: 'warn', approved: 'info', supplied: 'ok', rejected: 'bad', present: 'ok', absent: 'bad', onsite: 'ok', leave: 'warn', normal: 'soft', medium: 'warn', urgent: 'bad', unknown: 'soft' };
const badge = (domain, code) => `<span class="badge badge-${STATUS_CLASS[code] || 'soft'}">${esc(labelOf(domain, code))}</span>`;

// A pager that carries the filters and the language, so page 3 is still page 3 of the
// same filtered list. It shows the page it is on and how many there are, and never
// pads the last page to look full.
export function pager({ page, pages, makeHref }) {
  if (!(pages > 1)) return '';
  const en = getLang() === 'en';
  const cell = (target, label, off) => (off
    ? `<span class="page-btn is-off">${label}</span>`
    : `<a class="page-btn" href="${esc(makeHref(target))}">${label}</a>`);
  return `<div class="pager">
    ${cell(page - 1, en ? 'Previous' : 'السابق', page <= 1)}
    <span class="page-info">${en ? `Page ${page} of ${pages}` : `صفحة ${page} من ${pages}`}</span>
    ${cell(page + 1, en ? 'Next' : 'التالي', page >= pages)}
  </div>`;
}

function table(headers, rows) {
  return `<div class="table-wrap"><table class="table"><thead><tr>${headers.map((h) => `<th>${esc(h)}</th>`).join('')}</tr></thead><tbody>${rows.join('')}</tbody></table></div>`;
}

export function dashboardPage({ user, kpis, series, projects, tasks, mix, flash, error }) {
  const content = `
  ${kpiGrid([[getLang() === 'en' ? 'Projects' : 'مشروع', num(kpis.projects), 'تحت التنفيذ والتسليم'], ['متوسط الإنجاز', pct(kpis.avg), 'من تقارير التقدم'], ['مصروفات الشهر', money(kpis.month), 'هذا الشهر'], ['مهام مفتوحة', num(kpis.openTasks), 'لم تُنجز بعد']])}
  <div class="card">
    <div class="card-head"><h3>${getLang() === 'en' ? 'Performance over 14 days' : 'الأداء خلال ١٤ يوم'}</h3><span class="muted">${getLang() === 'en' ? 'Tasks done and daily spend' : 'مهام منجزة ومصروفات يومية'}</span></div>
    ${bars(series)}
  </div>
  <div class="grid-2">
    <div class="card">
      <div class="card-head"><h3>آخر النشاط</h3><a class="link-more" href="/app/projects">${getLang() === 'en' ? 'All projects' : 'كل المشاريع'} <span class="arrow-dir">${icon('arrow', 14)}</span></a></div>
      ${table(['المشروع', 'الإنجاز', 'الحالة'], projects.slice(0, 6).map((p) => `<tr>
        <td><a href="/app/project/${p.id}"><b>${esc(p.name)}</b></a><div class="cell-muted">${esc(p.district)}، ${esc(p.city)}</div></td>
        <td>${pct(p.progress)}</td><td>${badge('project.status', p.status)}</td></tr>`))}
    </div>
    <div class="card">
      <div class="card-head"><h3>المهام حسب الحالة</h3></div>
      ${mix.map((m) => `<div class="stat-line"><span>${esc(labelOf('task.status', m.status))}</span><b>${num(m.n)}</b></div>`).join('')}
      <div class="card-head" style="margin-top:18px"><h3>مهام قريبة</h3></div>
      ${tasks.filter((t, i, arr) => arr.findIndex((x) => x.due_on === t.due_on) === i).slice(0, 5)
        .map((t) => `<div class="stat-line"><span>${esc(t.title.split(' — ')[0])} · ${esc(t.project)}</span><b>${arDayMonth(t.due_on)}</b></div>`).join('')}
    </div>
  </div>`;
  return appShell({ user, title: 'لوحة التحكم', subtitle: 'نظرة على المشاريع والتقدم', active: '/app', content, flash, error });
}

export function projectsPage({ user, rows, total = 0, page = 1, pages = 1, filters, flash, error }) {
  const content = `
  <div class="card">
    <div class="card-head"><h3>${num(rows.length)} مشروع</h3>
      <form class="filters" method="get" action="/app/projects">
        <div class="search-box">${icon('search', 16)}<input name="q" value="${esc(filters.q)}" placeholder="ابحث باسم المشروع أو العميل" /></div>
        <select name="status"><option value="">كل الحالات</option>${optionsOf('project.status', getLang()).map(([code, label]) => `<option value="${code}"${filters.status === code ? ' selected' : ''}>${label}</option>`).join('')}</select>
        <button class="btn btn-primary btn-sm" type="submit">تطبيق</button>
      </form>
    </div>
    ${table(['المشروع', 'العميل', 'النوع', 'الميزانية', 'المصروف', 'الإنجاز', 'الحالة', ''], rows.map((p) => `<tr>
      <td><a href="/app/project/${p.id}"><b>${esc(p.name)}</b></a><div class="cell-muted">${esc(p.code)} · ${esc(p.district)}</div></td>
      <td>${esc(p.client)}</td><td>${esc(labelOf('project.kind', p.kind))}</td>
      <td class="money">${money(p.budget)}</td><td class="money">${money(p.spent)}</td>
      <td>${pct(p.progress)}</td><td>${badge('project.status', p.status)}</td>
      <td><a class="btn btn-sm btn-outline" href="/app/projects/${p.id}/delete">حذف</a></td></tr>`))}
    ${pager({ page, pages, makeHref: (p) => `/app/projects?${new URLSearchParams({ ...(filters.status ? { status: filters.status } : {}), ...(filters.q ? { q: filters.q } : {}), page: String(p), lang: getLang() })}` })}
  </div>
  <div class="card">
    <div class="card-head"><h3>إضافة مشروع جديد</h3></div>
    <form method="post" action="/app/projects" class="form-grid">
      <label class="field"><span>اسم المشروع</span><input name="name" required /></label>
      <label class="field"><span>العميل</span><input name="client" required /></label>
      <label class="field"><span>النوع</span><select name="kind">${optionsOf('project.kind', getLang()).map(([code, label]) => `<option value="${code}">${label}</option>`).join('')}</select></label>
      <label class="field"><span>المدينة</span><input name="city" value="القاهرة" required /></label>
      <label class="field"><span>الحي</span><input name="district" value="التجمع الخامس" required /></label>
      <label class="field"><span>الميزانية (ج.م)</span><input name="budget" type="number" min="1000" step="1000" value="5000000" required /></label>
      <label class="field"><span>تاريخ البداية</span><input name="starts_on" type="date" required /></label>
      <label class="field"><span>تاريخ التسليم</span><input name="ends_on" type="date" required /></label>
      <button class="btn btn-primary" type="submit">إضافة</button>
    </form>
  </div>`;
  return appShell({ user, title: 'المشاريع', subtitle: 'الميزانية والتقدم لكل مشروع', active: '/app/projects', content, flash, error });
}

export function projectPage({ user, project, tasks, diary, expenses, requests, payments, progress, documents, workers, spent, flash, error }) {
  const content = `
  ${kpiGrid([['الميزانية', money(project.budget), ''], ['المصروف', money(spent), ''], ['الإنجاز', pct(project.progress), ''], ['الحالة', badge('project.status', project.status), '']])}
  <div class="grid-2">
    <div class="card">
      <div class="card-head"><h3>بيانات المشروع</h3></div>
      <div class="detail-meta">
        <div><span>العميل</span><b>${esc(project.client)}</b></div>
        <div><span>الموقع</span><b>${esc(project.district)}، ${esc(project.city)}</b></div>
        <div><span>النوع</span><b>${esc(labelOf('project.kind', project.kind))}</b></div>
        <div><span>البداية</span><b>${arDayMonth(project.starts_on)}</b></div>
        <div><span>التسليم</span><b>${arDayMonth(project.ends_on)}</b></div>
        <div><span>الكود</span><b>${esc(project.code)}</b></div>
      </div>
      <p class="muted">${esc(project.description)}</p>
    </div>
    <div class="card">
      <div class="card-head"><h3>تقارير التقدم</h3></div>
      ${progress.map((p) => `<div class="stat-line"><span>${esc(p.note)}</span><b>${pct(p.percent)} · ${arDayMonth(p.day)}</b></div>`).join('')}
      <div class="card-head" style="margin-top:16px"><h3>طلبات المواد</h3></div>
      ${requests.map((r) => `<div class="stat-line"><span>${esc(r.material)} — ${num(r.qty)} ${esc(labelOf('material.unit', r.unit))}</span>${badge('request.status', r.status)}</div>`).join('')}
    </div>
  </div>
  <div class="grid-2">
    <div class="card">
      <div class="card-head"><h3>المهام</h3><span class="muted">${total && total !== rows.length ? (getLang() === 'en' ? `${num(rows.length)} of ${num(total)}` : `${num(rows.length)} من ${num(total)}`) : num(rows.length)}</span></div>
      ${table(['المهمة', 'المسؤول', 'الموعد', 'الحالة', ''], tasks.map((t) => `<tr><td>${esc(t.title)}<div class="cell-muted">${esc(labelOf('task.trade', t.trade))} · ${esc(t.floor)}</div></td><td>${esc(t.assignee)}</td><td>${arDayMonth(t.due_on)}</td><td>${badge('task.status', t.status)}</td>
        <td><a class="btn btn-sm btn-outline" href="/app/tasks/${t.id}/delete">حذف</a></td></tr>`))}
      <form method="post" action="/app/tasks" class="form-grid" style="margin-top:12px">
        <input type="hidden" name="project_id" value="${project.id}" />
        <label class="field"><span>اسم المهمة</span><input name="title" required /></label>
        <label class="field"><span>الصنعة</span><select name="trade">${optionsOf('task.trade', getLang()).map(([code, label]) => `<option value="${code}">${label}</option>`).join('')}</select></label>
        <label class="field"><span>المسؤول</span><input name="assignee" required /></label>
        <label class="field"><span>الموعد</span><input name="due_on" type="date" required /></label>
        <button class="btn btn-primary" type="submit">إضافة مهمة</button>
      </form>
    </div>
    <div class="card">
      <div class="card-head"><h3>يوميات الموقع</h3></div>
      ${diary.map((d) => `<div class="stat-line"><span>${esc(d.note)}<div class="cell-muted">${esc(d.weather)} · ${num(d.crew)} عامل</div></span><b>${arDayMonth(d.day)}</b></div>`).join('')}
    </div>
  </div>
  <div class="grid-2">
    <div class="card">
      <div class="card-head"><h3>المصروفات</h3></div>
      ${table(['البند', 'المورد', 'المبلغ', 'التاريخ'], expenses.map((e) => `<tr><td>${esc(labelOf('expense.category', e.category))}</td><td>${esc(e.vendor)}</td><td class="money">${money(e.amount)}</td><td>${arDayMonth(e.spent_on)}</td></tr>`))}
    </div>
    <div class="card">
      <div class="card-head"><h3>المدفوعات والمستندات</h3></div>
      ${payments.map((p) => `<div class="stat-line"><span>${esc(p.payee)} · ${esc(labelOf('payment.kind', p.kind))}</span><b>${money(p.amount)} ${badge('payment.status', p.status)}</b></div>`).join('')}
      ${documents.map((d) => `<div class="stat-line"><span>${icon('doc', 14)} ${esc(d.name)}</span><b>${fileSize(d.size_kb)}</b></div>`).join('')}
    </div>
  </div>`;
  return appShell({ user, title: project.name, subtitle: project.code, active: '/app/projects', content, flash, error });
}

export function tasksPage({ user, rows, total = 0, page = 1, pages = 1, mix, filters, flash, error }) {
  const content = `
  ${kpiGrid(mix.map((m) => [labelOf('task.status', m.status), num(m.n), getLang() === 'en' ? 'tasks' : 'مهمة']))}
  <div class="card">
    <div class="card-head"><h3>المهام</h3><span class="muted">${total && total !== rows.length ? (getLang() === 'en' ? `${num(rows.length)} of ${num(total)}` : `${num(rows.length)} من ${num(total)}`) : num(rows.length)}</span>
      <form class="filters" method="get" action="/app/tasks">
        <select name="status"><option value="">كل الحالات</option>${optionsOf('task.status', getLang()).map(([code, label]) => `<option value="${code}"${filters.status === code ? ' selected' : ''}>${label}</option>`).join('')}</select>
        <button class="btn btn-primary btn-sm" type="submit">تصفية</button>
      </form>
    </div>
    ${table(['المهمة', 'المشروع', 'الصنعة', 'المسؤول', 'الموعد', 'الأولوية', 'الحالة'], rows.map((t) => `<tr>
      <td><b>${esc(t.title)}</b><div class="cell-muted">${esc(t.floor)}</div></td>
      <td>${esc(t.project)}</td><td>${tradeIcon(labelOf('task.trade', t.trade, 'ar'), 14)} ${esc(labelOf('task.trade', t.trade))}</td><td>${esc(t.assignee)}</td>
      <td>${arDayMonth(t.due_on)}</td><td>${esc(labelOf('task.priority', t.priority))}</td><td>${badge('task.status', t.status)}</td></tr>`))}
    ${pager({ page, pages, makeHref: (p) => `/app/tasks?${new URLSearchParams({ ...(filters.status ? { status: filters.status } : {}), page: String(p), lang: getLang() })}` })}
  </div>`;
  return appShell({ user, title: 'المهام', subtitle: 'مهام الموقع وتوزيعها', active: '/app/tasks', content, flash, error });
}

export function diaryPage({ user, rows, flash, error }) {
  const content = `<div class="card">
    <div class="card-head"><h3>يوميات الموقع</h3><span class="muted">${num(rows.length)} تقرير</span></div>
    ${table(['اليوم', 'المشروع', 'الطقس', 'العمالة', 'الأعمال'], rows.map((d) => `<tr>
      <td>${arDayMonth(d.day)}</td><td>${esc(d.project)}</td><td>${esc(d.weather)}</td><td>${num(d.crew)}</td><td>${esc(d.note)}</td></tr>`))}
  </div>`;
  return appShell({ user, title: 'يوميات الموقع', subtitle: 'تقارير المهندسين اليومية', active: '/app/diary', content, flash, error });
}

export function materialsPage({ user, rows, requests, flash, error }) {
  const low = rows.filter((m) => m.stock < m.min_level).length;
  const content = `
  ${kpiGrid([['أصناف', num(rows.length), 'في المخزن'], ['أصناف تحت الحد', num(low), 'تحتاج توريد'], ['طلبات مفتوحة', num(requests.filter((r) => r.status === 'new').length), 'بانتظار الاعتماد']])}
  <div class="grid-2">
    <div class="card">
      <div class="card-head"><h3>أرصدة المواد</h3></div>
      ${table(['الصنف', 'الرصيد', 'حد الطلب', 'السعر', 'المورد'], rows.map((m) => `<tr>
        <td><b>${esc(m.name)}</b></td><td>${num(m.stock)} ${esc(labelOf('material.unit', m.unit))}</td>
        <td>${num(m.min_level)}${m.stock < m.min_level ? ' <span class="badge badge-bad">تحت الحد</span>' : ''}</td>
        <td class="money">${money(m.price)}</td><td class="cell-muted">${esc(m.supplier)}</td></tr>`))}
    </div>
    <div class="card">
      <div class="card-head"><h3>طلبات التوريد</h3></div>
      ${table(['الطلب', 'المشروع', 'الصنف', 'الكمية', 'الحالة'], requests.map((r) => `<tr>
        <td><b>${esc(r.code)}</b></td><td>${esc(r.project)}</td><td>${esc(r.material)}</td>
        <td>${num(r.qty)} ${esc(labelOf('material.unit', r.unit))}</td><td>${badge('request.status', r.status)}</td></tr>`))}
    </div>
  </div>`;
  return appShell({ user, title: 'المواد', subtitle: 'المخزن وطلبات التوريد', active: '/app/materials', content, flash, error });
}

export function expensesPage({ user, rows, mix, flash, error }) {
  const total = mix.reduce((a, b) => a + b.total, 0);
  const content = `
  ${kpiGrid([['إجمالي المصروفات', money(total), 'كل الفترات'], ...mix.slice(0, 3).map((m) => [m.category, money(m.total), `${num(m.n)} مصروف`])])}
  <div class="grid-2">
    <div class="card">
      <div class="card-head"><h3>المصروفات حسب البند</h3></div>
      ${mix.map((m) => `<div class="stat-line"><span>${esc(labelOf('expense.category', m.category))}</span><b>${money(m.total)}</b></div>`).join('')}
    </div>
    <div class="card">
      <div class="card-head"><h3>آخر المصروفات</h3></div>
      ${table(['البند', 'المشروع', 'المبلغ', 'التاريخ'], rows.map((e) => `<tr>
        <td>${esc(labelOf('expense.category', e.category))}<div class="cell-muted">${esc(e.vendor)}</div></td><td>${esc(e.project)}</td>
        <td class="money">${money(e.amount)}</td><td>${arDayMonth(e.spent_on)}</td></tr>`))}
    </div>
  </div>`;
  return appShell({ user, title: 'المصروفات', subtitle: 'مصروفات المشاريع حسب البند', active: '/app/expenses', content, flash, error });
}

export function paymentsPage({ user, rows, summary, flash, error }) {
  const content = `
  ${kpiGrid([['مدفوع', money(summary.paid), ''], ['مستحق', money(summary.due), ''], ['متأخر', money(summary.late), '']])}
  <div class="card">
    <div class="card-head"><h3>مدفوعات المقاولين والموردين</h3></div>
    ${table(['الكود', 'المشروع', 'المستفيد', 'النوع', 'المبلغ', 'الاستحقاق', 'الحالة'], rows.map((p) => `<tr>
      <td><b>${esc(p.code)}</b></td><td>${esc(p.project)}</td><td>${esc(p.payee)}</td><td>${esc(labelOf('payment.kind', p.kind))}</td>
      <td class="money">${money(p.amount)}</td><td>${arDayMonth(p.due_on)}</td><td>${badge('payment.status', p.status)}</td></tr>`))}
  </div>`;
  return appShell({ user, title: 'المدفوعات', subtitle: 'المستحقات والمدفوعات', active: '/app/payments', content, flash, error });
}

export function progressPage({ user, rows, projects, flash, error }) {
  const content = `
  <div class="card">
    <div class="card-head"><h3>تقدم المشاريع</h3></div>
    ${projects.map((p) => `<div class="prog-row">
      <div class="prog-name"><b>${esc(p.name)}</b><span>${esc(p.district)}، ${esc(p.city)}</span></div>
      <div class="prog-bar"><i style="width:${p.progress}%"></i></div>
      <div class="prog-val">${pct(p.progress)}</div>
    </div>`).join('')}
  </div>
  <div class="card">
    <div class="card-head"><h3>آخر تقارير التقدم</h3></div>
    ${table(['المشروع', 'التاريخ', 'النسبة', 'الملاحظة'], rows.map((p) => `<tr>
      <td>${esc(p.project)}</td><td>${arDayMonth(p.day)}</td><td>${pct(p.percent)}</td><td class="cell-muted">${esc(p.note)}</td></tr>`))}
  </div>`;
  return appShell({ user, title: 'التقدم', subtitle: 'نسب الإنجاز وتقاريرها', active: '/app/progress', content, flash, error });
}

export function documentsPage({ user, rows, flash, error }) {
  const content = `<div class="card">
    <div class="card-head"><h3>مستندات المشاريع</h3><span class="muted">${num(rows.length)} ${getLang() === 'en' ? 'documents' : 'مستند'}</span></div>
    ${table(['المستند', 'المشروع', 'النوع', 'الحجم', 'الرفع'], rows.map((d) => `<tr>
      <td>${icon('doc', 15)} <b>${esc(d.name)}</b></td><td>${esc(d.project)}</td><td>${esc(labelOf('document.kind', d.kind))}</td>
      <td>${fileSize(d.size_kb)}</td><td>${arDayMonth(d.uploaded_at)}</td></tr>`))}
  </div>`;
  return appShell({ user, title: 'المستندات', subtitle: 'عقود ومخططات وتصاريح', active: '/app/documents', content, flash, error });
}

export function reportsPage({ user, byProject, byTrade, byDay, flash, error }) {
  const content = `
  <div class="card">
    <div class="card-head"><h3>الميزانية مقابل المصروف</h3></div>
    ${table(['المشروع', 'الميزانية', 'المصروف', 'الإنجاز'], byProject.map((p) => `<tr>
      <td>${esc(p.name)}</td><td class="money">${money(p.budget)}</td><td class="money">${money(p.spent)}</td><td>${pct(p.progress)}</td></tr>`))}
  </div>
  <div class="grid-2">
    <div class="card">
      <div class="card-head"><h3>المهام حسب الصنعة</h3></div>
      ${byTrade.map((t) => `<div class="stat-line"><span>${tradeIcon(labelOf('task.trade', t.trade, 'ar'), 14)} ${esc(labelOf('task.trade', t.trade))}</span><b>${num(t.n)}</b></div>`).join('')}
    </div>
    <div class="card">
      <div class="card-head"><h3>الحضور اليومي</h3></div>
      ${byDay.map((d) => `<div class="stat-line"><span>${arDayMonth(d.day)}</span><b>${num(d.n)} عامل</b></div>`).join('')}
    </div>
  </div>`;
  return appShell({ user, title: 'التقارير', subtitle: 'الميزانية والعمالة والمهام', active: '/app/reports', content, flash, error });
}

export function adminPage({ user, rows, stats, settings, flash, error }) {
  const content = `
  ${kpiGrid([['مشاريع', num(14), ''], ['عمال', num(stats.workers), ''], ['مهام', num(stats.tasks), `${num(stats.done)} منجزة`], ['مستندات', num(stats.docs), '']])}
  <div class="grid-2">
    <div class="card">
      <div class="card-head"><h3>إعدادات الشركة</h3></div>
      <form method="post" action="/app/admin" class="form-grid">
        <label class="field"><span>اسم الشركة</span><input name="company_name" value="${esc(settings.company_name)}" /></label>
        <label class="field"><span>هاتف الدعم</span><input name="support_phone" value="${esc(settings.support_phone)}" /></label>
        <label class="field"><span>بريد الدعم</span><input name="support_email" value="${esc(settings.support_email)}" /></label>
        <label class="field"><span>عنوان المقر</span><input name="hq_address" value="${esc(settings.hq_address)}" /></label>
        <button class="btn btn-primary" type="submit">حفظ الإعدادات</button>
      </form>
    </div>
    <div class="card">
      <div class="card-head"><h3>المستخدمون</h3></div>
      ${table(['الاسم', 'البريد', 'الصلاحية'], rows.map((u) => `<tr><td>${esc(u.name)}</td><td dir="ltr" style="text-align:right">${esc(u.email)}</td><td>${esc(u.job_title)}</td></tr>`))}
      <div class="card-head" style="margin-top:16px"><h3>إجماليات</h3></div>
      <div class="stat-line"><span>إجمالي الميزانيات</span><b>${money(stats.budget)}</b></div>
      <div class="stat-line"><span>إجمالي المصروفات</span><b>${money(stats.spent)}</b></div>
      <div class="stat-line"><span>تقارير اليوميات</span><b>${num(stats.diary)}</b></div>
    </div>
  </div>`;
  return appShell({ user, title: 'الإدارة', subtitle: 'إعدادات النظام والمستخدمين', active: '/app/admin', content, flash, error });
}

export function staffPage({ user, rows, flash, error }) {
  const content = `
  <div class="card">
    <div class="card-head"><h3>الموظفون</h3><span class="muted">${getLang() === 'en' ? `${num(rows.length)} accounts` : esc(arCount(rows.length, 'حساب', 'حسابان', 'حسابات', 'حساب'))}</span></div>
    ${table(['الاسم', 'البريد', 'الصلاحية', ''], rows.map((u) => `<tr>
      <td><b>${esc(u.name)}</b>${u.id === user.id ? ' <span class="badge badge-info">أنت</span>' : ''}</td>
      <td dir="ltr" style="text-align:right">${esc(u.email)}</td><td>${esc(u.job_title)}</td>
      <td>${u.id === user.id ? '' : `<a class="btn btn-sm btn-outline" href="/app/staff/${u.id}/delete">حذف</a>`}</td>
    </tr>`))}
  </div>
  <div class="card">
    <div class="card-head"><h3>إضافة موظف</h3></div>
    <form method="post" action="/app/staff" class="form-grid">
      <label class="field"><span>الاسم</span><input name="name" required /></label>
      <label class="field"><span>البريد</span><input name="email" type="email" dir="ltr" required /></label>
      <label class="field"><span>كلمة المرور (٦ أحرف على الأقل)</span><input name="password" type="password" dir="ltr" minlength="6" required /></label>
      <label class="field"><span>الصلاحية</span><select name="role"><option value="admin">مدير المشاريع</option><option value="engineer">مهندس موقع</option><option value="worker">عامل موقع</option></select></label>
      <button class="btn btn-primary" type="submit">إضافة</button>
    </form>
  </div>`;
  return appShell({ user, title: 'الموظفون', subtitle: 'حسابات الفريق والصلاحيات', active: '/app/staff', content, flash, error });
}


export function confirmDeletePage({ user, heading, name, detail, action, back, active }) {
  const en = getLang() === 'en';
  const content = `
  <div class="card confirm-card">
    <div class="card-head"><h3>${esc(heading)}</h3></div>
    <p class="confirm-name"><b>${esc(name)}</b></p>
    <p class="muted">${esc(detail)}</p>
    <p class="muted">${en ? 'This cannot be undone.' : 'لا يمكن التراجع عن هذا الإجراء.'}</p>
    <form method="post" action="${esc(action)}" class="confirm-actions">
      <button class="btn btn-primary" type="submit">${en ? 'Yes, delete' : 'نعم، احذف'}</button>
      <a class="btn btn-outline" href="${esc(back)}">${en ? 'Cancel' : 'رجوع'}</a>
    </form>
  </div>`;
  return appShell({ user, title: heading, subtitle: name, active, content });
}
