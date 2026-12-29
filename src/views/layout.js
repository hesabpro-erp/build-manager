import { getSetting } from '../db.js';
import { translateHtml, dirFor, setLangState, pick } from '../i18n.js';

export function esc(value) {
  return String(pick(value))
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

let CURRENT_LANG = 'ar';
export function setLang(lang) { CURRENT_LANG = lang === 'en' ? 'en' : 'ar'; setLangState(CURRENT_LANG); }
export function getLang() { return CURRENT_LANG; }

// One page for every failure: a title, a sentence, and a way back. Never an exception,
// never a database string, never a bare <p>.
export function errorPage({ code = 500, title, body }) {
  const lang = getLang();
  const home = lang === 'en' ? 'Back to the dashboard' : 'العودة إلى لوحة التحكم';
  const back = lang === 'en' ? 'Back to the site' : 'العودة إلى الموقع';
  const html = `<div class="err-wrap">
  <div class="err-card">
    <div class="err-brand"><a class="brand" href="/">${brand()}</a></div>
    <div class="err-code">${code}</div>
    <h1>${esc(title)}</h1>
    <p>${esc(body)}</p>
    <div class="err-actions">
      <a class="btn btn-cta" href="/app">${esc(home)}</a>
      <a class="btn btn-outline" href="/">${esc(back)}</a>
    </div>
  </div>
</div>`;
  return doc({ title: `${title} · ${getLang() === 'en' ? 'Build Manager' : 'مدير البناء'}`, description: title, body: html });
}

export function doc({ title, description = '', body, lang = CURRENT_LANG, head = '' }) {
  const html = `<!doctype html>
<html lang="${lang}" dir="${dirFor(lang)}">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<title>${esc(title)}</title>
<meta name="description" content="${esc(description)}" />
<link rel="preload" href="/fonts/Tajawal-700.woff2" as="font" type="font/woff2" crossorigin />
<link rel="stylesheet" href="/styles.css" />
<link rel="icon" href="/favicon.svg" type="image/svg+xml" />
${head}
</head>
<body class="lang-${lang}">
${body}
</body>
</html>`;
  return translateHtml(html, lang);
}

const ICONS = {
  truck: '<path d="M3 16V6h11v10"/><path d="M14 9h4l3 3v4h-7"/><circle cx="7" cy="18" r="2"/><circle cx="17" cy="18" r="2"/>',
  box: '<path d="M12 3l8 4v10l-8 4-8-4V7z"/><path d="M4 7l8 4 8-4M12 11v10"/>',
  route: '<circle cx="6" cy="6" r="2.5"/><circle cx="18" cy="18" r="2.5"/><path d="M8.5 6H14a4 4 0 0 1 0 8h-4a4 4 0 0 0 0 8h5.5"/>',
  pin: '<path d="M12 21s7-5.6 7-11a7 7 0 1 0-14 0c0 5.4 7 11 7 11z"/><circle cx="12" cy="10" r="2.5"/>',
  cash: '<rect x="3" y="6" width="18" height="12" rx="2"/><circle cx="12" cy="12" r="3"/><path d="M6 9v6M18 9v6"/>',
  wrench: '<path d="M15 3a5 5 0 0 0-4.6 7L4 16.4V20h3.6l6.4-6.4A5 5 0 1 0 15 3z"/>',
  gauge: '<path d="M4 18a8 8 0 1 1 16 0"/><path d="M12 14l4-4"/><circle cx="12" cy="18" r="1.4"/>',
  calendar: '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/>',
  users: '<circle cx="9" cy="8" r="3.4"/><path d="M2.5 20a6.5 6.5 0 0 1 13 0"/><path d="M16 5.2a3.4 3.4 0 0 1 0 6.6M17.5 20a6.6 6.6 0 0 0-2-4.7"/>',
  chart: '<path d="M4 20V4"/><path d="M4 20h16"/><rect x="7" y="12" width="3" height="5"/><rect x="12" y="8" width="3" height="9"/><rect x="17" y="5" width="3" height="12"/>',
  shield: '<path d="M12 3l8 3v6c0 5-3.4 8-8 9-4.6-1-8-4-8-9V6z"/><path d="M9 12l2 2 4-4"/>',
  bell: '<path d="M18 8a6 6 0 1 0-12 0c0 6-2 7-2 7h16s-2-1-2-7"/><path d="M10.5 20a2 2 0 0 0 3 0"/>',
  user: '<circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/>',
  search: '<circle cx="11" cy="11" r="7"/><path d="M20 20l-4-4"/>',
  check: '<path d="M4 12l5 5L20 6"/>',
  clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
  phone: '<rect x="6" y="2.5" width="12" height="19" rx="2.5"/><path d="M10.5 5h3"/><path d="M11 18.5h2"/>',
  doc: '<path d="M6 3h8l4 4v14H6z"/><path d="M14 3v4h4"/><path d="M9 13h6M9 17h6"/>',
  flag: '<path d="M5 21V4"/><path d="M5 4h11l-1.5 4L16 12H5z"/>',
  arrow: '<path d="M14 6l-6 6 6 6"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  globe: '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c2.5 2.6 2.5 15.4 0 18M12 3c-2.5 2.6-2.5 15.4 0 18"/>',
  spark: '<path d="M12 3v4M12 17v4M3 12h4M17 12h4M6 6l2.5 2.5M15.5 15.5L18 18M18 6l-2.5 2.5M8.5 15.5L6 18"/>',
  grid: '<rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/>',
  building: '<path d="M4 21V6l8-3v18"/><path d="M12 9h8v12"/><path d="M7 9h2M7 13h2M7 17h2M16 12h1M16 16h1"/>',
  receipt: '<path d="M6 3h12v18l-3-2-3 2-3-2-3 2z"/><path d="M9 8h6M9 12h6"/>',
  camera: '<path d="M4 8h3.2l1.6-2.4h6.4L16.8 8H20v11H4z"/><circle cx="12" cy="13.2" r="3.2"/>',
};

export function icon(name, size = 20) {
  return `<svg class="ico-svg" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICONS[name] || ''}</svg>`;
}

export function globeIcon() {
  return `<svg class="globe" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c2.5 2.6 2.5 15.4 0 18M12 3c-2.5 2.6-2.5 15.4 0 18"/></svg>`;
}

export function logoMark(size = 30) {
  return `<svg class="logo-mark" width="${size}" height="${size}" viewBox="0 0 48 48" aria-hidden="true"><rect width="48" height="48" rx="11" fill="#171717"/><path d="M9 39V16l10-6v29" fill="none" stroke="#e2621b" stroke-width="3.4" stroke-linejoin="round"/><path d="M19 22h20v17H19" fill="none" stroke="#e2621b" stroke-width="3.4" stroke-linejoin="round"/><path d="M24 28h3M31 28h3M24 34h3M31 34h3" stroke="#ffc2a1" stroke-width="2.6" stroke-linecap="round"/></svg>`;
}

export function brand() {
  return `${logoMark(28)}<span class="brand-text"><span class="brand-word">Build<span class="brand-dot"> Manager</span></span><span class="brand-sub">${getLang() === 'en' ? 'Construction project management' : 'إدارة مشاريع البناء'}</span></span>`;
}

export function langSwitch(lang = 'ar') {
  const other = lang === 'en' ? 'ar' : 'en';
  const label = lang === 'en' ? 'عربي' : 'EN';
  return `<a class="lang-pill" href="/lang/${other}" aria-label="Switch language">${globeIcon()}<span>${label}</span></a>`;
}

export function publicNav({ active = '', lang = CURRENT_LANG } = {}) {
  const links = [
    ['/', 'الرئيسية'],
    ['/#projects', 'المشاريع'],
    ['/#tasks', 'المهام'],
    ['/#progress', 'التقدم'],
  ];
  return `<header class="nav">
  <div class="nav-inner">
    <a class="brand" href="/" aria-label="Build Manager">${brand()}</a>
    <nav class="nav-links">
      ${links.map(([href, label]) => `<a href="${href}"${active === label ? ' class="on"' : ''}>${label}</a>`).join('\n      ')}
    </nav>
    <div class="nav-actions">
      ${langSwitch(lang)}
      <a class="btn btn-primary btn-sm" href="/login">دخول</a>
    </div>
  </div>
</header>`;
}

export function publicFooter({ lang = CURRENT_LANG } = {}) {
  return `<footer class="footer">
  <div class="footer-inner">
    <div class="footer-brand">
      <a class="brand" href="/">${brand()}</a>
      <p>نظام إدارة مشاريع البناء: مهام الموقع، يوميات، مواد، مصروفات ومدفوعات، وتقدم كل مشروع على شاشة واحدة.</p>
      <div class="footer-badges">
        <span>${icon('check', 15)} تقدم محدّث لكل مشروع</span>
        <span>${icon('check', 15)} مصروفات ومدفوعات مربوطة بالمشروع</span>
      </div>
    </div>
    <div>
      <h4>المنصة</h4>
      <ul>
        <li><a href="/#projects">المشاريع</a></li>
        <li><a href="/#tasks">المهام</a></li>
        <li><a href="/login">تسجيل الدخول</a></li>
      </ul>
    </div>
    <div>
      <h4>الدعم</h4>
      <ul>
        <li dir="ltr" style="text-align:right">${esc(getSetting('support_phone', '0100 445 2211'))}</li>
        <li dir="ltr" style="text-align:right">${esc(getSetting('support_email', 'support@fleetos.app'))}</li>
        <li>${esc(getSetting('support_hours', 'يوميًا من ٨ ص إلى ١٠ م'))}</li>
        <li>مركز المساعدة</li>
      </ul>
    </div>
    <div>
      <h4>للمقاولين</h4>
      <ul>
        <li>أضف مشروعك</li>
        <li>شروط الاستخدام</li>
        <li>سياسة الخصوصية</li>
      </ul>
    </div>
  </div>
  <div class="note">© 2026 Build Manager</div>
</footer>`;
}

const NAV = [
  ['/app', 'لوحة التحكم', 'gauge'],
  ['/app/projects', 'المشاريع', 'building'],
  ['/app/tasks', 'المهام', 'doc'],
  ['/app/diary', 'يوميات الموقع', 'calendar'],
  ['/app/materials', 'المواد', 'box'],
  ['/app/expenses', 'المصروفات', 'cash'],
  ['/app/payments', 'المدفوعات', 'receipt'],
  ['/app/progress', 'التقدم', 'chart'],
  ['/app/documents', 'المستندات', 'doc'],
  ['/app/staff', 'الموظفون', 'users'],
  ['/app/reports', 'التقارير', 'chart'],
  ['/app/admin', 'الإدارة', 'shield'],
];

function confirmModal() {
  const en = getLang() === 'en';
  return `
<div class="modal-back" id="cmodal" hidden>
  <div class="modal-card" role="dialog" aria-modal="true">
    <h3>${en ? 'Please confirm' : 'تأكيد العملية'}</h3>
    <p id="cmodal-text"></p>
    <div class="modal-actions">
      <button class="btn btn-outline" type="button" id="cmodal-cancel">${en ? 'Cancel' : 'إلغاء'}</button>
      <button class="btn btn-danger" type="button" id="cmodal-ok">${en ? 'Delete' : 'حذف'}</button>
    </div>
  </div>
</div>
<script>
(function () {
  var back = document.getElementById('cmodal');
  if (!back) return;
  var text = document.getElementById('cmodal-text');
  var ok = document.getElementById('cmodal-ok');
  var cancel = document.getElementById('cmodal-cancel');
  var pending = null;
  document.addEventListener('submit', function (e) {
    var form = e.target;
    if (!form.dataset || !form.dataset.confirm) return;
    if (form.dataset.confirmed === '1') return;
    e.preventDefault();
    pending = form;
    text.textContent = form.dataset.confirm;
    back.hidden = false;
    ok.focus();
  });
  function close() { back.hidden = true; pending = null; }
  ok.addEventListener('click', function () {
    if (!pending) return close();
    var form = pending;
    form.dataset.confirmed = '1';
    close();
    form.submit();
  });
  cancel.addEventListener('click', close);
  back.addEventListener('click', function (e) { if (e.target === back) close(); });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && !back.hidden) close(); });
})();
</script>`;
}

export function appShell({ user, title, active, content, flash = '', error = '', subtitle = '', lang = CURRENT_LANG }) {
  const shell = `<div class="shell">
  <aside class="sidebar">
    <a class="side-brand" href="/app">${brand()}</a>
    <nav class="side-nav">
      ${NAV.map(([href, label, ico]) => `<a href="${href}" class="${href === active ? 'active' : ''}">${label}</a>`).join('\n      ')}
    </nav>
    <div class="side-foot">
      <div class="who">${esc(user.name)}</div>
      <div>${esc(user.job_title)}</div>
      <form method="post" action="/logout" style="margin-top:10px">
        <button class="btn btn-sm btn-outline btn-block" type="submit">تسجيل الخروج</button>
      </form>
    </div>
  </aside>
  <div class="main">
    <header class="topbar">
      <button class="icon-btn topbar-toggle" type="button" onclick="document.body.classList.toggle('drawer-open')" aria-label="القائمة">${icon('grid', 18)}</button>
      <div class="topbar-title">
        <h1>${esc(title)}</h1>
        ${subtitle ? `<span class="topbar-sub">${esc(subtitle)}</span>` : ''}
      </div>
      ${langSwitch(lang)}
      <button class="icon-btn" type="button" title="التنبيهات">${icon('bell', 18)}<span class="dot">3</span></button>
      <span class="user-chip"><span class="avatar">${icon('user', 15)}</span>${esc(user.name)}</span>
    </header>
    <div class="content">
      ${flash ? `<div class="alert alert-ok">${esc(flash)}</div>` : ''}
      ${error ? `<div class="alert alert-error">${esc(error)}</div>` : ''}
      ${content}
    </div>
  </div>
</div>`;
  return doc({ title: `${title} · Build Manager`, description: title, body: shell + confirmModal(), lang });
}

const TRADE_ICON = { 'نجارة': 'doc', 'محارة': 'wrench', 'حدادة': 'wrench', 'كهرباء': 'spark', 'سباكة': 'wrench', 'دهانات': 'box', 'تبليط': 'box', 'عزل': 'shield' };
export function tradeIcon(trade, size = 16) {
  return icon(TRADE_ICON[trade] || 'wrench', size);
}
