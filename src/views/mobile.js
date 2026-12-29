import { esc, icon, doc, logoMark, getLang } from './layout.js';
import { num, money, pct, arDayMonth } from '../format.js';
import { labelOf } from '../db.js';

function frame({ role, rows, cta, tabs, note }) {
  return `<div class="mobile-stage"><div class="mobile-wrap">
    <div class="mobile-note">${esc(note)}</div>
    <div class="phone-device"><div class="phone-screen">
      <div class="phone-head"><span class="phone-brand">${logoMark(20)}<span>Build <em>Manager</em></span></span><span class="phone-role">${esc(role)}</span></div>
      <div class="phone-rows">
        ${rows.map(([ico, label, value]) => `<div class="phone-row">
          <span class="phone-item-ico">${icon(ico, 16)}</span>
          <span class="phone-item-main">${esc(label)}</span><b>${esc(value)}</b></div>`).join('')}
      </div>
      <div class="phone-cta">${esc(cta)}</div>
      <nav class="phone-tabs">${tabs.map(([ico, label, on]) => `<span class="${on ? 'on' : ''}">${icon(ico, 18)}<em>${esc(label)}</em></span>`).join('')}</nav>
    </div></div>
  </div></div>`;
}

export function workerAppPage({ worker, tasks, days, attendance }) {
  const t = tasks[0];
  const body = frame({
    role: 'العامل',
    rows: [
      ['wrench', t ? `مهمتي: ${t.title.split(' — ')[0]}` : 'مهمتي اليوم', worker ? labelOf('worker.trade', worker.trade) : '—'],
      ['building', 'الموقع', worker ? `${worker.project || '—'}` : '—'],
      ['shield', 'تعليمات السلامة', 'مقروءة'],
      ['calendar', 'أيام العمل', `${num(days)} يوم`],
    ],
    cta: 'تسجيل حضور',
    tabs: [['gauge', 'مهمتي', true], ['calendar', 'الحضور', false], ['doc', 'التعليمات', false], ['user', 'حسابي', false]],
    note: `${worker ? worker.name : ''} · ${attendance[0] ? labelOf('attendance.status', attendance[0].status) : '—'} اليوم · ${worker ? money(worker.daily_rate) : ''} يومية`,
  });
  return doc({ title: 'تطبيق العامل · Build Manager', description: 'تطبيق العامل', body: `<div class="mobile-page">${body}</div>` });
}

export function engineerAppPage({ engineerName, projects, todayTasks, crew }) {
  const p = projects[0];
  const body = frame({
    role: 'مهندس الموقع',
    rows: [
      ['building', p ? p.name : 'المشروع', p ? pct(p.progress) : '—'],
      ['camera', 'صور التقدم', `${num(projects.length)} ${getLang() === 'en' ? 'projects' : 'مشروع'}`],
      ['box', 'طلب مواد', 'جاهز'],
      ['doc', 'مهام اليوم', `${num(todayTasks.length)} ${getLang() === 'en' ? 'tasks' : 'مهمة'}`],
    ],
    cta: 'تقرير يومي',
    tabs: [['gauge', 'المشروع', true], ['camera', 'التقدم', false], ['box', 'المواد', false], ['user', 'حسابي', false]],
    note: `${engineerName} · ${num(crew)} ${getLang() === 'en' ? 'workers on site' : 'عامل على الموقع'}`,
  });
  return doc({ title: 'تطبيق مهندس الموقع · Build Manager', description: 'تطبيق مهندس الموقع', body: `<div class="mobile-page">${body}</div>` });
}
