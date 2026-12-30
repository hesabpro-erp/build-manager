import { langState } from './i18n.js';

const MONTHS_EN = ['January','February','March','April','May','June','July','August','September','October','November','December'];
const DAYS_EN = ['Sunday','Monday','Tuesday','Wednesday','Thursday','Friday','Saturday'];
const MONTHS = [
  'يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو',
  'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر',
];

const DAYS = ['الأحد', 'الاثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت'];

const nf = new Intl.NumberFormat('en-US', { maximumFractionDigits: 0 });

export function num(value) {
  return nf.format(Number(value || 0));
}

export function money(value) {
  const amount = nf.format(Math.round(Number(value || 0)));
  return langState() === 'en' ? `${amount} EGP` : `${amount} ج.م`;
}

export function pct(value) {
  return `${nf.format(Math.round(Number(value || 0)))}%`;
}

// Moments are stored as UTC without a zone ("2026-12-29 09:00:00"). Read them as UTC and
// print them through Intl with an explicit zone, or the same row shows a different hour on
// every host. Calendar days (a due date, a deadline) are not moments and never shift.
export const SITE_TZ = 'Africa/Cairo';

export function parseInstant(value) {
  if (value instanceof Date) return value;
  const text = String(value ?? '').trim();
  if (!text) return new Date(NaN);
  if (/^\d{4}-\d{2}-\d{2}$/.test(text)) return new Date(`${text}T00:00:00Z`);
  if (/^\d{4}-\d{2}-\d{2}[ T]\d{2}:\d{2}(:\d{2}(\.\d+)?)?$/.test(text)) {
    return new Date(`${text.replace(' ', 'T')}Z`);
  }
  return new Date(text);
}

const partsIn = (value, opts) => new Intl.DateTimeFormat('en-GB', { ...opts, timeZone: SITE_TZ }).formatToParts(parseInstant(value));

export function cairoDay(value) {
  const p = partsIn(value, { year: 'numeric', month: '2-digit', day: '2-digit' });
  const get = (t) => p.find((x) => x.type === t).value;
  return `${get('year')}-${get('month')}-${get('day')}`;
}

export function isoDay(offset = 0) {
  return cairoDay(new Date(Date.now() + offset * 86400000));
}

export function arDayMonth(iso) {
  const [y, m, d] = String(iso).slice(0, 10).split('-').map(Number);
  return `${d} ${langState() === 'en' ? MONTHS_EN[m - 1] : MONTHS[m - 1]}`;
}

export function arWeekday(iso) {
  const [y, m, d] = String(iso).slice(0, 10).split('-').map(Number);
  const i = new Date(y, m - 1, d).getDay();
  return langState() === 'en' ? DAYS_EN[i] : DAYS[i];
}

export function arDate(input) {
  const p = partsIn(input, { day: 'numeric', month: 'numeric', year: 'numeric' });
  const get = (t) => Number(p.find((x) => x.type === t).value);
  return `${get('day')} ${langState() === 'en' ? MONTHS_EN[get('month') - 1] : MONTHS[get('month') - 1]} ${get('year')}`;
}

export function arTime(input) {
  const p = partsIn(input, { hour: '2-digit', minute: '2-digit', hour12: false });
  const get = (t) => p.find((x) => x.type === t).value;
  const h = Number(get('hour'));
  const mm = get('minute');
  const hour = h % 12 === 0 ? 12 : h % 12;
  const suffix = langState() === 'en' ? (h < 12 ? 'AM' : 'PM') : (h < 12 ? 'ص' : 'م');
  return `${hour}:${mm} ${suffix}`;
}

export function arDateTime(input) {
  return `${arDayMonth(cairoDay(input))} · ${arTime(input)}`;
}

export function minutesAgo(input) {
  const diff = Math.max(1, Math.round((Date.now() - parseInstant(input).getTime()) / 60000));
  if (langState() === 'en') {
    if (diff < 60) return `${diff} minutes ago`;
    const h = Math.round(diff / 60);
    if (h < 24) return `${h} hours ago`;
    return `${Math.round(h / 24)} days ago`;
  }
  if (diff < 60) return `قبل ${diff} دقيقة`;
  const h = Math.round(diff / 60);
  if (h < 24) return `قبل ${h} ساعة`;
  return `قبل ${Math.round(h / 24)} يوم`;
}

export { MONTHS, DAYS };

// file size from the value: the unit is chosen by language, never by the dictionary
export function fileSize(kb) {
  return `${nf.format(Number(kb || 0))} ${langState() === 'en' ? 'KB' : 'ك.ب'}`;
}

// Arabic agrees with the number in four ways, not two: one, the dual, the 3-to-10
// plural and the 11-and-up singular. The dual already means two, so it stands on
// its own without a number in front of it.
export function arCount(n, one, two, few, many) {
  const v = Math.abs(Number(n) || 0);
  if (v === 2) return two;
  return `${v} ${v >= 3 && v <= 10 ? few : v === 1 ? one : many}`;
}
