// Every coded column in the product, declared once: the stable code that goes in the
// row, and the Arabic and English labels that live in enum_labels. A row never holds a
// label, so a query can compare codes and a screen can print either language.

// A value nobody declared is never guessed at: it is stored as this code, its original
// text is kept in legacy_values, and the log names the table, the row and the column.
export const UNKNOWN = ['unknown', 'غير معروف', 'Unknown'];

export const DOMAINS = {
  'project.status': {
    table: 'projects',
    column: 'status',
    values: [
      ['active', 'جارٍ', 'In progress'],
      ['paused', 'متوقف', 'Paused'],
      ['complete', 'مكتمل', 'Completed'],
      ['handover', 'تسليم', 'Handover'],
    ],
  },
  'worker.status': {
    table: 'workers',
    column: 'status',
    values: [
      ['onsite', 'على الموقع', 'On site'],
      ['leave', 'إجازة', 'On leave'],
      ['left', 'منتهي', 'Finished'],
    ],
  },
  'task.status': {
    table: 'tasks',
    column: 'status',
    values: [
      ['new', 'جديد', 'New'],
      ['active', 'جارٍ', 'In progress'],
      ['done', 'منجز', 'Done'],
      ['late', 'متأخر', 'Late'],
    ],
  },
  'task.priority': {
    table: 'tasks',
    column: 'priority',
    values: [
      ['normal', 'عادية', 'Normal'],
      ['medium', 'متوسطة', 'Medium'],
      ['urgent', 'عاجلة', 'Urgent'],
    ],
  },
  'request.status': {
    table: 'material_requests',
    column: 'status',
    values: [
      ['new', 'جديد', 'New'],
      ['approved', 'معتمد', 'Approved'],
      ['supplied', 'تم التوريد', 'Supplied'],
      ['rejected', 'مرفوض', 'Rejected'],
    ],
  },
  'payment.status': {
    table: 'payments',
    column: 'status',
    values: [
      ['paid', 'مدفوع', 'Paid'],
      ['due', 'مستحق', 'Due'],
      ['late', 'متأخر', 'Late'],
    ],
  },
  'attendance.status': {
    table: 'attendance',
    column: 'status',
    values: [
      ['present', 'حضور', 'Present'],
      ['absent', 'غياب', 'Absent'],
    ],
  },
  'project.kind': {
    table: 'projects',
    column: 'kind',
    values: [
      ['residential', 'سكني', 'Residential'],
      ['commercial', 'تجاري', 'Commercial'],
      ['admin', 'إداري', 'Administrative'],
      ['industrial', 'صناعي', 'Industrial'],
    ],
  },
  'document.kind': {
    table: 'documents',
    column: 'kind',
    values: [
      ['contract', 'عقد', 'Contract'],
      ['drawing', 'مخطط', 'Drawing'],
      ['permit', 'تصريح', 'Permit'],
      ['invoice', 'فاتورة', 'Invoice'],
      ['report', 'تقرير', 'Report'],
      ['boq', 'جدول', 'Bill of quantities'],
    ],
  },
  'expense.category': {
    table: 'expenses',
    column: 'category',
    values: [
      ['materials', 'مواد بناء', 'Building materials'],
      ['labour', 'عمالة', 'Labour'],
      ['equipment', 'معدات', 'Equipment'],
      ['transport', 'نقل', 'Transport'],
      ['subcontractor', 'مقاول باطن', 'Subcontractor'],
      ['permits', 'تصاريح', 'Permits'],
    ],
  },
  'material.unit': {
    table: 'materials',
    column: 'unit',
    values: [
      ['bag', 'شيكارة', 'bag'],
      ['ton', 'طن', 'ton'],
      ['m3', 'متر مكعب', 'm3'],
      ['thousand_bricks', 'ألف طوبة', 'thousand bricks'],
      ['m2', 'متر مربع', 'm2'],
      ['gallon', 'جالون', 'gallon'],
      ['pipe', 'ماسورة', 'pipe'],
      ['roll', 'لفة', 'roll'],
    ],
  },
  'payment.kind': {
    table: 'payments',
    column: 'kind',
    values: [
      ['contractor', 'دفعة مقاول', 'Contractor payment'],
      ['supply', 'توريد مواد', 'Material supply'],
      ['equipment_service', 'خدمة معدات', 'Equipment service'],
    ],
  },
  'task.trade': {
    table: 'tasks',
    column: 'trade',
    values: [
      ['carpentry', 'نجارة', 'Carpentry'],
      ['plastering', 'محارة', 'Plastering'],
      ['steel', 'حدادة', 'Steel fixing'],
      ['electrical', 'كهرباء', 'Electrical'],
      ['plumbing', 'سباكة', 'Plumbing'],
      ['painting', 'دهانات', 'Painting'],
      ['tiling', 'تبليط', 'Tiling'],
      ['waterproofing', 'عزل', 'Waterproofing'],
    ],
  },
  'worker.trade': {
    table: 'workers',
    column: 'trade',
    values: [
      ['carpentry', 'نجارة', 'Carpentry'],
      ['plastering', 'محارة', 'Plastering'],
      ['steel', 'حدادة', 'Steel fixing'],
      ['electrical', 'كهرباء', 'Electrical'],
      ['plumbing', 'سباكة', 'Plumbing'],
      ['painting', 'دهانات', 'Painting'],
      ['tiling', 'تبليط', 'Tiling'],
      ['waterproofing', 'عزل', 'Waterproofing'],
      ['general', 'عامل موقع', 'Site worker'],
    ],
  },
};

export const DOMAIN_KEYS = Object.keys(DOMAINS);

export function valuesOf(domain) {
  return [...DOMAINS[domain].values, UNKNOWN];
}

export function codesOf(domain) {
  return valuesOf(domain).map((v) => v[0]);
}

// A row written before this build held the label itself, or "Arabic␟English" for the
// columns that carried both. Either side maps to its code. Anything else returns null so
// the caller keeps the original text instead of inventing a meaning for it.
export function codeOf(domain, raw) {
  const text = String(raw ?? '').trim();
  const head = text.split('\u241F')[0].trim();
  for (const [code, ar, en] of DOMAINS[domain].values) {
    if (head === ar || head === en || text === ar || text === en) return code;
  }
  return null;
}

// Dropdown options: the value posted is the code, the words shown are the label.
export function optionsOf(domain, lang) {
  return DOMAINS[domain].values.map(([code, ar, en]) => [code, lang === 'en' ? en : ar]);
}

export function isCode(domain, value) {
  return codesOf(domain).includes(String(value ?? ''));
}
