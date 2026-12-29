import { db, run } from './db.js';
import { hashPassword } from './auth.js';
import { isoDay } from './format.js';
import { codeOf } from './enums.js';

function lcg(seed) {
  let s = seed % 2147483647;
  if (s <= 0) s += 2147483646;
  return () => (s = (s * 16807) % 2147483647) / 2147483647;
}
const rnd = lcg(5150261);
const bi = (ar, en) => `${ar}\u241F${en}`;
const EN = {'نجارة': 'Carpentry', 'محارة': 'Plastering', 'حدادة': 'Steel fixing', 'كهرباء': 'Electrical', 'سباكة': 'Plumbing', 'دهانات': 'Painting', 'تبليط': 'Tiling', 'عزل': 'Waterproofing', 'محارة الحوائط': 'Plastering walls', 'تركيب مواسير السباكة': 'Plumbing pipework', 'تأسيس الكهرباء': 'Electrical first fix', 'صب سقف الدور': 'Slab pour', 'تركيب الحديد': 'Steel fixing', 'دهان الواجهة': 'Facade painting', 'تركيب السيراميك': 'Tiling', 'عزل السطح': 'Roof waterproofing', 'تركيب الأبواب': 'Door installation', 'تشطيب المداخل': 'Entrance finishing', 'تركيب التكييفات': 'AC installation', 'تسليم المرحلة الأولى': 'Phase one handover', 'صافي': 'Clear', 'حار': 'Hot', 'غائم': 'Cloudy', 'رياح': 'Windy', 'ممطر': 'Rainy', 'أسمنت بورتلاندي': 'Portland cement', 'حديد تسليح 12مم': 'Rebar 12mm', 'رمل': 'Sand', 'زلط': 'Gravel', 'طوب طفلي': 'Clay bricks', 'سيراميك أرضيات': 'Floor tiles', 'دهان بلاستيك': 'Plastic paint', 'مواسير PVC': 'PVC pipes', 'كابل كهرباء 3×2': 'Power cable 3x2', 'عزل بيتوميني': 'Bitumen membrane', 'شيكارة': 'bag', 'طن': 'ton', 'متر مكعب': 'm3', 'ألف طوبة': 'thousand bricks', 'متر مربع': 'm2', 'جالون': 'gallon', 'ماسورة': 'pipe', 'لفة': 'roll', 'أسمنت النيل': 'Nile Cement', 'حديد المصريين': 'Egyptian Steel', 'مواد الشرق': 'East Materials', 'تجهيزات الدلتا': 'Delta Supplies', 'مواد بناء': 'Building materials', 'عمالة': 'Labour', 'معدات': 'Equipment', 'نقل': 'Transport', 'مقاول باطن': 'Subcontractor', 'تصاريح': 'Permits', 'مورد الأسمنت': 'Cement supplier', 'مقاول الكهرباء': 'Electrical contractor', 'شركة النقل': 'Transport Co.', 'مورد الحديد': 'Steel supplier', 'ورشة النجارة': 'Carpentry workshop', 'هيئة الطرق': 'Roads authority', 'مقاول السباكة': 'Plumbing contractor', 'ورشة الألوميتال': 'Aluminium workshop', 'دفعة مقاول': 'Contractor payment', 'توريد مواد': 'Material supply', 'خدمة معدات': 'Equipment service', 'عقد': 'Contract', 'مخطط': 'Drawing', 'تصريح': 'Permit', 'فاتورة': 'Invoice', 'تقرير': 'Report', 'صب خرسانة الدور الثالث ومراجعة الحدادة.': 'Third-floor concrete pour and steel check.', 'تركيب مواسير السباكة في الدور الثاني.': 'Plumbing pipework on the second floor.', 'استلام حديد التسليح وفحص المقاسات.': 'Rebar delivery and size check.', 'دهان الواجهة الخارجية بعد المعالجة.': 'External facade painting after treatment.', 'تركيب السيراميك في المداخل.': 'Tiling the entrances.', 'تجهيز الموقع وترتيب المخزن.': 'Site preparation and store tidy-up.', 'تم صب سقف الدور الثالث.': 'Third-floor slab poured.', 'انتهت أعمال المحارة بالدور الثاني.': 'Second-floor plastering finished.', 'تركيب الحديد جاهز للمراجعة.': 'Steel fixing ready for review.', 'تسليم مرحلة العزل.': 'Waterproofing stage handed over.', 'الدور الأول': 'First floor', 'الدور الثاني': 'Second floor', 'الدور الثالث': 'Third floor', 'الدور الرابع': 'Fourth floor'};
const bi2 = (ar) => `${ar}\u241F${EN[ar] || ar}`;

const pick = (a) => a[Math.floor(rnd() * a.length)];
const int = (a, b) => a + Math.floor(rnd() * (b - a + 1));

const FIRST = ['أحمد', 'محمود', 'مصطفى', 'كريم', 'هشام', 'عمرو', 'سيف', 'ياسين', 'إسلام', 'طارق', 'شريف', 'وليد', 'منى', 'هبة', 'سارة', 'نورهان', 'دعاء', 'رانيا', 'ياسمين', 'مروة'];
const LAST = ['شعبان', 'الزيات', 'الطحاوي', 'عطية', 'السدوسي', 'بدوي', 'منصور', 'سليم', 'الشريف', 'الجندي', 'فؤاد', 'رمضان', 'النجار', 'الشرقاوي', 'قنديل', 'حمودة'];
const name = () => `${pick(FIRST)} ${pick(LAST)}`;
const phone = () => `01${pick(['0', '1', '2', '5'])}${int(10000000, 99999999)}`;

const TRADES = ['نجارة', 'محارة', 'حدادة', 'كهرباء', 'سباكة', 'دهانات', 'تبليط', 'عزل'];
const KINDS = ['سكني', 'تجاري', 'إداري', 'صناعي'];
const CITIES = ['القاهرة', 'الجيزة', 'الإسكندرية', 'أسيوط', 'المنصورة', 'طنطا'];
const DISTRICTS = ['التجمع الخامس', 'الشيخ زايد', 'أكتوبر', 'المعادي', 'مدينة نصر', 'سموحة', 'حي غرب', 'الجلاء'];
const CATS = ['مواد بناء', 'عمالة', 'معدات', 'نقل', 'مقاول باطن', 'تصاريح'];

// 14 projects: progress values average exactly 68%
const PROJECTS = [
  ['برج النيل', 'Nile Tower', 'شركة النيل للتطوير', 'Nile Development Co.', 'القاهرة', 'Cairo', 'التجمع الخامس', 'Fifth Settlement', 'سكني', 'Residential', 48000000, 72, 'جارٍ', 'In progress', 'p-01.jpg'],
  ['فيلا التجمع', 'Tagamoa Villa', 'م. سارة عطية', 'Eng. Sara Attia', 'القاهرة', 'Cairo', 'التجمع الخامس', 'Fifth Settlement', 'سكني', 'Residential', 9500000, 45, 'جارٍ', 'In progress', 'p-02.jpg'],
  ['تشطيب مكتب النخبة', 'Elite Office Fit-out', 'النخبة للاستشارات', 'Elite Consulting', 'القاهرة', 'Cairo', 'المعادي', 'Maadi', 'إداري', 'Administrative', 4200000, 90, 'تسليم', 'Handover', 'p-03.jpg'],
  ['كمبوند النخيل', 'Palm Compound', 'النخيل العقارية', 'Palm Real Estate', 'الجيزة', 'Giza', 'الشيخ زايد', 'Sheikh Zayed', 'سكني', 'Residential', 62000000, 95, 'جارٍ', 'In progress', 'p-04.jpg'],
  ['صالة مصنع الدلتا', 'Delta Factory Hall', 'مصنع الدلتا', 'Delta Factory', 'المنصورة', 'Mansoura', 'الدقهلية', 'Dakahlia', 'صناعي', 'Industrial', 18000000, 88, 'جارٍ', 'In progress', 'p-05.jpg'],
  ['جراج تحت الأرض', 'Underground Garage', 'مول أكتوبر', 'October Mall', 'الجيزة', 'Giza', 'أكتوبر', 'October', 'تجاري', 'Commercial', 12000000, 81, 'جارٍ', 'In progress', 'p-06.jpg'],
  ['عمارة الأربعين', 'Arbaeen Building', 'م. إبراهيم قنديل', 'Eng. Ibrahim Qandil', 'أسيوط', 'Asyut', 'حي غرب', 'West district', 'سكني', 'Residential', 7600000, 74, 'جارٍ', 'In progress', ''],
  ['مخزن طنطا', 'Tanta Warehouse', 'شركة الجلاء', 'Al Galaa Co.', 'طنطا', 'Tanta', 'الجلاء', 'Al Galaa', 'صناعي', 'Industrial', 5400000, 70, 'جارٍ', 'In progress', ''],
  ['فيلا سموحة', 'Smooha Villa', 'م. هدى الشامي', 'Eng. Hoda El Shamy', 'الإسكندرية', 'Alexandria', 'سموحة', 'Smooha', 'سكني', 'Residential', 8800000, 68, 'جارٍ', 'In progress', ''],
  ['مدرسة النور', 'Al Nour School', 'جمعية النور', 'Al Nour Association', 'أسيوط', 'Asyut', 'حي غرب', 'West district', 'تجاري', 'Commercial', 15000000, 66, 'جارٍ', 'In progress', ''],
  ['مكاتب المعادي الجديدة', 'New Maadi Offices', 'شركة رؤية', 'Roya Co.', 'القاهرة', 'Cairo', 'المعادي', 'Maadi', 'إداري', 'Administrative', 6900000, 62, 'جارٍ', 'In progress', ''],
  ['مطعم كورنيش', 'Corniche Restaurant', 'مطاعم البحر', 'Sea Restaurants', 'الإسكندرية', 'Alexandria', 'سموحة', 'Smooha', 'تجاري', 'Commercial', 3800000, 58, 'متوقف', 'On hold', ''],
  ['محطة وقود الشيخ زايد', 'Sheikh Zayed Fuel Station', 'بترو مصر', 'Petro Egypt', 'الجيزة', 'Giza', 'الشيخ زايد', 'Sheikh Zayed', 'صناعي', 'Industrial', 21000000, 52, 'جارٍ', 'In progress', ''],
  ['سور ومباني أكتوبر', 'October Walls and Buildings', 'م. يوسف الجندي', 'Eng. Youssef El Gendy', 'الجيزة', 'Giza', 'أكتوبر', 'October', 'سكني', 'Residential', 2600000, 31, 'متوقف', 'On hold', ''],
];

export function seed() {
  db.exec(`DELETE FROM attendance; DELETE FROM documents; DELETE FROM progress_reports; DELETE FROM payments;
    DELETE FROM expenses; DELETE FROM material_requests; DELETE FROM materials; DELETE FROM diary; DELETE FROM tasks;
    DELETE FROM workers; DELETE FROM projects; DELETE FROM users; DELETE FROM settings;`);
  db.exec('BEGIN');

  const insUser = db.prepare('INSERT INTO users (id, name, email, password_hash, role, job_title, phone, engineer_id, worker_id) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)');
  insUser.run(1, 'هند الشريف', 'admin@buildmanager.app', hashPassword('admin1234'), 'admin', 'مدير المشاريع', '01004452211', null, null);
  insUser.run(2, 'كريم شعبان', 'engineer@buildmanager.app', hashPassword('engineer1234'), 'engineer', 'مهندس موقع', '01122334455', 1, null);
  insUser.run(3, 'مصطفى الطحاوي', 'worker@buildmanager.app', hashPassword('worker1234'), 'worker', 'عامل موقع', '01233445566', null, null);
  // two more engineers, so every project's engineer_id names a person who exists
  insUser.run(4, 'سارة منصور', 'sara@buildmanager.app', hashPassword('engineer1234'), 'engineer', 'مهندس موقع', '01001112223', 4, null);
  insUser.run(5, 'أحمد فؤاد', 'ahmed@buildmanager.app', hashPassword('engineer1234'), 'engineer', 'مهندس موقع', '01009998887', 5, null);

  const insEng = db.prepare('INSERT INTO projects (id, code, name, client, city, district, kind, budget, spent, progress, status, engineer_id, starts_on, ends_on, photo, featured, description) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)');
  PROJECTS.forEach((p, i) => {
    const [nm, nmEn, client, clientEn, city, cityEn, district, districtEn, kind, kindEn, budget, progress, status, statusEn, photo] = p;
    insEng.run(i + 1, `BM-${2100 + i}`, bi(nm, nmEn), bi(client, clientEn), bi(city, cityEn), bi(district, districtEn), codeOf('project.kind', kind),
      budget, Math.round(budget * (progress / 100) * (0.85 + rnd() * 0.2)), progress, codeOf('project.status', status),
      (i % 5) + 1, isoDay(-int(120, 520)), isoDay(int(20, 400)), photo, photo ? 1 : 0,
      bi(`${kind} بمساحة إجمالية كبيرة في ${district}، ${city}. المشروع تحت إشراف مكتب ${client}، ونسبة الإنجاز الحالية ${progress}%.`,
         `${kindEn} with a large total area in ${districtEn}, ${cityEn}. Supervised by ${clientEn}, current progress ${progress}%.`));
  });

  const insWorker = db.prepare('INSERT INTO workers (id, name, trade, phone, daily_rate, project_id, status, joined_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)');
  insWorker.run(1, 'مصطفى الطحاوي', codeOf('worker.trade', 'محارة'), '01233445566', 420, 1, codeOf('worker.status', 'على الموقع'), isoDay(-210));
  for (let i = 2; i <= 96; i++) {
    insWorker.run(i, name(), codeOf('worker.trade', pick(TRADES)), phone(), int(300, 650), int(1, 14), codeOf('worker.status', pick(['على الموقع', 'على الموقع', 'على الموقع', 'إجازة', 'منتهي'])), isoDay(-int(20, 600)));
  }

  run("UPDATE users SET worker_id = 1 WHERE id = 3");

  const insTask = db.prepare('INSERT INTO tasks (id, project_id, title, trade, assignee, status, priority, starts_on, due_on, done_on, floor) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)');
  const TASK_TITLES = ['محارة الحوائط', 'تركيب مواسير السباكة', 'تأسيس الكهرباء', 'صب سقف الدور', 'تركيب الحديد', 'دهان الواجهة', 'تركيب السيراميك', 'عزل السطح', 'تركيب الأبواب', 'تشطيب المداخل', 'تركيب التكييفات', 'تسليم المرحلة الأولى'];
  let tid = 1;
  for (let i = 0; i < 620; i++) {
    const projectId = int(1, 14);
    const trade = pick(TRADES);
    const status = i < 60 ? 'جديد' : i < 190 ? 'جارٍ' : i < 520 ? 'منجز' : i < 580 ? 'متأخر' : 'جارٍ';
    const start = isoDay(-int(0, 120));
    const due = isoDay(int(-20, 40));
    const ttl = pick(TASK_TITLES);
    const flr = `الدور ${pick(['الأول', 'الثاني', 'الثالث', 'الرابع'])}`;
    insTask.run(tid, projectId, `${bi2(ttl)} — ${pick(DISTRICTS)}`, codeOf('task.trade', trade), name(), codeOf('task.status', status), codeOf('task.priority', pick(['عادية', 'عادية', 'متوسطة', 'عاجلة'])),
      start, due, status === 'منجز' ? isoDay(-int(0, 60)) : null, bi2(flr));
    tid++;
  }

  const insDiary = db.prepare('INSERT INTO diary (project_id, day, weather, crew, note, engineer_id, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)');
  const WEATHER = ['صافي', 'حار', 'غائم', 'رياح', 'ممطر'];
  const NOTES = ['صب خرسانة الدور الثالث ومراجعة الحدادة.', 'تركيب مواسير السباكة في الدور الثاني.', 'استلام حديد التسليح وفحص المقاسات.', 'دهان الواجهة الخارجية بعد المعالجة.', 'تركيب السيراميك في المداخل.', 'تجهيز الموقع وترتيب المخزن.'];
  for (let d = 13; d >= 0; d--) {
    const count = 2 + (13 - d) % 3;
    for (let k = 0; k < count; k++) {
      insDiary.run(int(1, 14), isoDay(-d), bi2(pick(WEATHER)), int(8, 34), bi2(pick(NOTES)), int(1, 5), `${isoDay(-d)} 17:${pick(['10', '25', '40'])}:00`);
    }
  }

  const insMat = db.prepare('INSERT INTO materials (id, name, unit, stock, min_level, price, supplier) VALUES (?, ?, ?, ?, ?, ?, ?)');
  const MATERIALS = [['أسمنت بورتلاندي', 'شيكارة', 180, 250, 105], ['حديد تسليح 12مم', 'طن', 4.5, 6, 38500], ['رمل', 'متر مكعب', 32, 20, 260], ['زلط', 'متر مكعب', 18, 25, 320], ['طوب طفلي', 'ألف طوبة', 12, 15, 2400], ['سيراميك أرضيات', 'متر مربع', 240, 150, 190], ['دهان بلاستيك', 'جالون', 26, 30, 780], ['مواسير PVC', 'ماسورة', 140, 100, 95], ['كابل كهرباء 3×2', 'لفة', 22, 30, 1250], ['عزل بيتوميني', 'لفة', 40, 20, 620]];
  MATERIALS.forEach(([nm, unit, stock, min, price], i) => insMat.run(i + 1, bi2(nm), codeOf('material.unit', unit), stock, min, price, bi2(pick(['أسمنت النيل', 'حديد المصريين', 'مواد الشرق', 'تجهيزات الدلتا']))));

  const insReq = db.prepare('INSERT INTO material_requests (code, project_id, material_id, qty, status, requested_at, note) VALUES (?, ?, ?, ?, ?, ?, ?)');
  for (let i = 0; i < 42; i++) {
    insReq.run(`MR-${6100 + i}`, int(1, 14), int(1, 10), int(2, 60), codeOf('request.status', pick(['جديد', 'معتمد', 'تم التوريد', 'مرفوض'])), `${isoDay(-int(0, 20))} 10:${pick(['05', '30'])}:00`, 'طلب توريد للمرحلة الحالية.');
  }

  const insExp = db.prepare('INSERT INTO expenses (project_id, category, vendor, amount, spent_on, note) VALUES (?, ?, ?, ?, ?, ?)');
  let monthTotal = 0;
  for (let i = 0; i < 480; i++) {
    const daysAgo = int(0, 89);
    const amount = int(8000, 240000);
    if (daysAgo < 29) monthTotal += amount;
    insExp.run(int(1, 14), codeOf('expense.category', pick(CATS)), bi2(pick(['مورد الأسمنت', 'مقاول الكهرباء', 'شركة النقل', 'مورد الحديد', 'ورشة النجارة', 'هيئة الطرق'])), amount, isoDay(-daysAgo), 'مصروف تشغيلي على المشروع.');
  }
  // pin this calendar month's spend to exactly 2.4M
  const mSum = db.prepare("SELECT coalesce(sum(amount),0) AS s FROM expenses WHERE spent_on >= date('now','localtime','start of month')").get().s;
  const mRow = db.prepare("SELECT id, amount FROM expenses WHERE spent_on >= date('now','localtime','start of month') ORDER BY id DESC LIMIT 1").get();
  if (mRow) db.prepare('UPDATE expenses SET amount = ? WHERE id = ?').run(mRow.amount + (2400000 - mSum), mRow.id);

  const insPay = db.prepare('INSERT INTO payments (code, project_id, payee, kind, amount, status, due_on, paid_on) VALUES (?, ?, ?, ?, ?, ?, ?, ?)');
  for (let i = 0; i < 36; i++) {
    const status = i < 22 ? 'مدفوع' : i < 30 ? 'مستحق' : 'متأخر';
    insPay.run(`PY-${7300 + i}`, int(1, 14), bi2(pick(['مقاول الكهرباء', 'مقاول السباكة', 'شركة النقل', 'ورشة الألوميتال', 'مورد الحديد'])), codeOf('payment.kind', pick(['دفعة مقاول', 'توريد مواد', 'خدمة معدات'])), int(20000, 420000), codeOf('payment.status', status), isoDay(int(-30, 20)), status === 'مدفوع' ? isoDay(-int(0, 30)) : null);
  }

  const insProg = db.prepare('INSERT INTO progress_reports (project_id, day, percent, note, engineer_id) VALUES (?, ?, ?, ?, ?)');
  for (let i = 0; i < 70; i++) {
    insProg.run(int(1, 14), isoDay(-int(0, 40)), int(10, 98), bi2(pick(['تم صب سقف الدور الثالث.', 'انتهت أعمال المحارة بالدور الثاني.', 'تركيب الحديد جاهز للمراجعة.', 'تسليم مرحلة العزل.'])), int(1, 5));
  }

  const insDoc = db.prepare('INSERT INTO documents (project_id, name, kind, size_kb, uploaded_at) VALUES (?, ?, ?, ?, ?)');
  // the document type follows the document name, never a separate random pick
  const DOCS = [
    ['عقد المقاولة', 'عقد', 'Contract'],
    ['المخطط المعماري', 'مخطط', 'Drawing'],
    ['تصريح البناء', 'تصريح', 'Permit'],
    ['فاتورة توريد', 'فاتورة', 'Invoice'],
    ['تقرير فحص التربة', 'تقرير', 'Report'],
    ['جدول الكميات', 'جدول', 'Bill of quantities'],
  ];
  for (let i = 0; i < 48; i++) {
    const [docName, docKindAr, docKindEn] = pick(DOCS);
    insDoc.run(int(1, 14), `${bi2(docName)} ${int(1, 9)}.pdf`, codeOf('document.kind', docKindAr), int(120, 8400), `${isoDay(-int(0, 90))} 12:00:00`);
  }

  const insAtt = db.prepare('INSERT INTO attendance (worker_id, project_id, day, status, hours) VALUES (?, ?, ?, ?, ?)');
  for (let d = 6; d >= 0; d--) {
    for (let w = 1; w <= 96; w++) {
      insAtt.run(w, int(1, 14), isoDay(-d), codeOf('attendance.status', rnd() < 0.9 ? 'حضور' : 'غياب'), 8);
    }
  }

  const insSet = db.prepare('INSERT INTO settings (key, value) VALUES (?, ?)');
  insSet.run('company_name', bi('شركة البناء الحديث', 'Modern Construction Co.'));
  insSet.run('support_phone', '0100 445 2211');
  insSet.run('support_email', 'support@buildmanager.app');
  insSet.run('support_hours', bi('السبت إلى الخميس، ٨ ص إلى ٦ م', 'Saturday to Thursday, 8am to 6pm'));
  insSet.run('footer_note', 'بيانات تجريبية للعرض.');
  insSet.run('hq_address', bi('١٢ شارع التسعين الشمالي، التجمع الخامس، القاهرة', '12 North 90th St, Fifth Settlement, Cairo'));

  db.exec('COMMIT');
}
