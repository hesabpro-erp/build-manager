import { doc, esc, icon, publicNav, publicFooter, getLang } from './layout.js';
import { num, money, pct, arDayMonth } from '../format.js';

export function landingPage({ kpis, series, projects }) {
  const max = Math.max(...series.map((s) => s.tasks), 1);
  const body = `${publicNav()}
<main class="pub">
  <section class="hero">
    <div class="hero-inner">
      <div class="hero-copy">
        <span class="hero-eyebrow">${icon('building', 15)} نظام إدارة مشاريع البناء</span>
        <h1>كل مشروع تحت السيطرة من الموبايل</h1>
        <p>${getLang() === 'en' ? 'Site tasks, engineer diaries, materials, expenses, payments and progress, all tied to one project. Arabic and English on every screen.' : 'مهام الموقع، يوميات المهندس، المواد، المصروفات والمدفوعات، ونسبة التقدم، كلها مربوطة بالمشروع. بالعربي والإنجليزي على كل شاشة.'}</p>
        <div class="hero-actions">
          <a class="btn btn-primary btn-lg" href="/login">دخول</a>
          <a class="btn btn-outline btn-lg" href="#projects">شاهد العرض</a>
        </div>
        <div class="hero-proof">
          <span>${icon('check', 15)} ميزانية مقابل مصروف فعلي</span>
          <span>${icon('check', 15)} تقدم موثّق يوميًا</span>
          <span>${icon('check', 15)} تطبيق للعامل والمهندس</span>
        </div>
      </div>
      <div class="hero-card">
        <div class="mini-kpis">
          <div><b>${num(kpis.projects)}</b><span>${getLang() === 'en' ? 'projects' : 'مشروع'}</span></div>
          <div><b>${pct(kpis.avg)}</b><span>متوسط الإنجاز</span></div>
          <div><b>${money(kpis.month).replace(' ج.م', '')}</b><span>مصروفات الشهر</span></div>
        </div>
        <div class="mini-bars">
          ${series.map((s) => `<div class="mini-col"><i style="height:${Math.max(8, Math.round((s.tasks / max) * 100))}%"></i></div>`).join('')}
        </div>
      </div>
    </div>
  </section>

  <section class="section" id="projects">
    <div class="section-head">
      <div>
        <h2>مشاريع شغّالة الآن</h2>
        <p>نسبة الإنجاز والميزانية لكل مشروع، بنفس الأرقام اللي في لوحة التحكم.</p>
      </div>
      <a class="link-more" href="/login">دخول لوحة التحكم ${icon('arrow', 15)}</a>
    </div>
    <div class="prop-grid">
      ${projects.map((p) => `<article class="prop-card">
        <div class="prop-photo"><img src="/img/${esc(p.photo)}" alt="${esc(p.name)}" /></div>
        <div class="prop-body">
          <div class="prop-top"><b>${esc(p.name)}</b><span class="chip">${pct(p.progress)}</span></div>
          <div class="prop-meta">${icon('pin', 14)} ${esc(p.district)}، ${esc(p.city)}</div>
          <div class="prop-price">${money(p.budget)}</div>
        </div>
      </article>`).join('')}
    </div>
  </section>

  <section class="section" id="tasks">
    <div class="section-head">
      <div>
        <h2>من الحفر للتسليم</h2>
        <p>كل مرحلة لها مهام ومسؤول ومواد ومصروف، والتقدم بيتحسب من الشغل الفعلي.</p>
      </div>
    </div>
    <div class="feature-grid">
      <div class="feature"><div class="cat-emoji">${icon('doc', 20)}</div><h3>مهام الموقع</h3><p>كل مهمة مربوطة بمشروع ودور ومسؤول وموعد، ومحدد لها الأولوية.</p></div>
      <div class="feature"><div class="cat-emoji">${icon('calendar', 20)}</div><h3>يوميات الموقع</h3><p>تقرير يومي بالطقس وعدد العمال والأعمال المنفذة.</p></div>
      <div class="feature"><div class="cat-emoji">${icon('box', 20)}</div><h3>المواد والمخزن</h3><p>أرصدة المواد وحد الطلب، وطلبات التوريد من الموقع.</p></div>
      <div class="feature"><div class="cat-emoji">${icon('cash', 20)}</div><h3>المصروفات والمدفوعات</h3><p>كل مصروف على بند ومشروع، ومدفوعات المقاولين ومستحقاتهم.</p></div>
    </div>
  </section>

  <section class="section trio" id="progress">
    <div class="card">
      <div class="card-head"><h3>تقدم موثّق بالصورة والتقرير</h3></div>
      <p class="muted">مهندس الموقع بيرفع تقرير تقدم كل يوم بنسبة الإنجاز والملاحظات، والإدارة بتشوف المشروع كله من غير ما تروح الموقع.</p>
      <ul class="tick-list">
        <li>${icon('check', 15)} تقارير تقدم بنسب مئوية</li>
        <li>${icon('check', 15)} ميزانية مقابل مصروف فعلي</li>
        <li>${icon('check', 15)} مستندات المشروع في مكان واحد</li>
        <li>${icon('check', 15)} تطبيق العامل للحضور والمهام</li>
      </ul>
    </div>
    <div class="photo-tile"><img src="/img/sec-cement.jpg" alt="${getLang() === 'en' ? 'Concrete pour with a pump on site' : 'صب خرسانة بمضخة في موقع بناء'}" /></div>
    <div class="photo-tile"><img src="/img/sec-workers.jpg" alt="${getLang() === 'en' ? 'Site workers in safety helmets' : 'عمال موقع بناء بخوذ السلامة'}" /></div>
  </section>

  <section class="section">
    <div class="cta-band">
      <div><h2>جاهز تدير مشاريعك من مكان واحد؟</h2><p>افتح حساب، ضيف أول مشروع، وشوف التقدم والمصروف قبل ما العميل يسأل.</p></div>
      <a class="btn btn-primary btn-lg" href="/login">دخول</a>
    </div>
  </section>
</main>
${publicFooter()}`;
  return doc({ title: 'Build Manager — إدارة مشاريع البناء', description: 'نظام إدارة مشاريع البناء بالعربي: مهام الموقع، يوميات، مواد، مصروفات ومدفوعات وتقدم المشاريع.', body });
}
