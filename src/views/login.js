import { doc, esc, icon, brand, getLang } from './layout.js';
import { num, pct, money } from '../format.js';

const DEMOS = [
  ['مدير المشاريع', 'admin@buildmanager.app', 'admin1234', 'كل الشاشات: مشاريع، مهام، مواد، مصروفات، تقارير'],
  ['مهندس موقع', 'engineer@buildmanager.app', 'engineer1234', 'تطبيق المهندس: تقدم، طلب مواد، تقرير يومي'],
  ['عامل موقع', 'worker@buildmanager.app', 'worker1234', 'تطبيق العامل: مهمتي والحضور'],
];

export function loginPage({ kpis, error = '', email = '' }) {
  const body = `<div class="auth-wrap">
  <aside class="auth-side">
    <a class="brand brand-light" href="/">${brand()}</a>
    <h2>مشاريعك وميزانيتك<br />في شاشة واحدة</h2>
    <p>مهام الموقع، يوميات المهندس، المواد، المصروفات والمدفوعات، ونسبة التقدم لكل مشروع.</p>
    <div class="stats">
      <div><b>${num(kpis.projects)}</b><span>${getLang() === 'en' ? 'Projects' : 'مشروع'}</span></div>
      <div><b>${pct(kpis.avg)}</b><span>متوسط الإنجاز</span></div>
      <div><b>${money(kpis.month).replace(' ج.م', '')}</b><span>مصروفات الشهر</span></div>
    </div>
    <ul class="auth-list">
      <li>${icon('check', 16)} ثلاث صلاحيات: مدير، مهندس موقع، عامل</li>
      <li>${icon('check', 16)} ${getLang() === 'en' ? 'Every project on one screen, with its budget and progress' : 'كل مشروع في شاشة واحدة بميزانيته ونسبة تقدمه'}</li>
      <li>${icon('check', 16)} تطبيقين للموبايل: المهندس والعامل</li>
    </ul>
  </aside>
  <main class="auth-main">
    <div class="auth-card">
      <h1>تسجيل الدخول</h1>
      <p class="sub">ادخل بحسابك أو جرّب واحد من حسابات العرض.</p>
      ${error ? `<div class="alert alert-error">${esc(error)}</div>` : ''}
      <form method="post" action="/login">
        <div class="field"><label for="email">البريد الإلكتروني</label>
          <input id="email" name="email" type="email" dir="ltr" value="${esc(email)}" placeholder="admin@buildmanager.app" required /></div>
        <div class="field"><label for="password">كلمة المرور</label>
          <input id="password" name="password" type="password" dir="ltr" placeholder="••••••••" required /></div>
        <button class="btn btn-primary btn-block" type="submit">دخول</button>
      </form>
      <div class="demo-accounts">
        <h4>حسابات العرض</h4>
        ${DEMOS.map(([role, mail, pass, note], i) => `<a class="demo-btn" href="/login/demo/${['admin', 'engineer', 'worker'][i]}">
          <b>${esc(role)}</b><span class="demo-cred">${esc(mail)}</span><span class="demo-cred">${esc(pass)}</span><em>${esc(note)}</em></a>`).join('')}
      </div>
      <p class="auth-note">الصلاحيات مفروضة على السيرفر: كل دور بيشوف شاشته وبس.</p>
    </div>
  </main>
</div>`;
  return doc({ title: 'تسجيل الدخول · Build Manager', description: 'دخول Build Manager', body });
}
