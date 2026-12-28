/**
 * Date-only arithmetic on 'YYYY-MM-DD' strings.
 *
 * Everything here works in whole UTC days, never in local-midnight Dates. The
 * web client built period and fertile days with `toISOString()` after local
 * midnight maths, which in India (UTC+5:30) lands a day early: her cycle day
 * read one behind. A calendar date has no time zone, so it never becomes a
 * Date until it is shown.
 */
const MS = 86_400_000;

export const pad = (n: number) => String(n).padStart(2, '0');

export function ymd(d: Date = new Date()): string {
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}
export const today = () => ymd();
/**
 * The day a moment fell on, for the person looking. The server keeps moments in UTC, so cutting off the
 * first ten letters gives yesterday for anything between midnight and 5:30 in the morning in India.
 */
export function dayFrom(iso: string): string {
  if (iso.length <= 10) return iso;
  const s = iso.replace(' ', 'T');
  const d = new Date(/(Z|[+-]\d{2}:?\d{2})$/.test(s) ? s : `${s}Z`);
  return Number.isNaN(d.getTime()) ? iso.slice(0, 10) : ymd(d);
}

export function dayNum(s: string): number {
  const [y, m, d] = s.split('-').map(Number);
  return Math.round(Date.UTC(y, (m || 1) - 1, d || 1) / MS);
}
export function fromDayNum(n: number): string {
  const d = new Date(n * MS);
  return `${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}-${pad(d.getUTCDate())}`;
}
export const addDays = (s: string, n: number) => fromDayNum(dayNum(s) + n);
/** Whole days from a to b (positive when b is later). */
export const diffDays = (a: string, b: string) => dayNum(b) - dayNum(a);
export const isYmd = (s: unknown): s is string => typeof s === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(s);

/** A calendar date shown to a person, in her language. */
export function fmt(s: string, opts: Intl.DateTimeFormatOptions = { day: 'numeric', month: 'short' }, locale = 'en-IN'): string {
  const [y, m, d] = s.split('-').map(Number);
  return new Date(y, m - 1, d).toLocaleDateString(locale, opts);
}

/** "30 Dec to 1 Jan", or "3 to 5 Jan" inside one month: a bare "30–1 Jan" reads backwards. */
export const fmtRange = (a: string, b: string) => (a === b ? fmt(a) : `${a.slice(0, 7) === b.slice(0, 7) ? fmt(a, { day: 'numeric' }) : fmt(a)} to ${fmt(b)}`);
export const weekdayShort = (s: string) => fmt(s, { weekday: 'short' });
export const monthYear = (s: string) => fmt(s, { month: 'long', year: 'numeric' });

export function ageFromDob(dob?: string | null, on: string = today()): number | null {
  if (!isYmd(dob)) return null;
  const [by, bm, bd] = dob.split('-').map(Number);
  const [y, m, d] = on.split('-').map(Number);
  let age = y - by;
  if (m < bm || (m === bm && d < bd)) age -= 1;
  return age;
}

export function timeLabel(iso: string): string {
  return new Date(iso).toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit' }).toLowerCase();
}

export function greeting(h = new Date().getHours()) {
  return h < 5 ? 'Good night' : h < 12 ? 'Good morning' : h < 17 ? 'Good afternoon' : 'Good evening';
}

export function daysInMonth(year: number, month0: number) {
  return new Date(year, month0 + 1, 0).getDate();
}

/** "21:00" → "9:00 pm" */
export const clock = (t: string) => { const m = /^(\d{1,2}):(\d{2})$/.exec(t); if (!m) return t; const h = Number(m[1]); return `${h % 12 || 12}:${m[2]} ${h < 12 ? 'am' : 'pm'}`; };
