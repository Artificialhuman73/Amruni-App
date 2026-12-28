import type { Appointment } from '@/services/endpoints';
import { addDays, dayNum, fmt, fromDayNum, isYmd } from './dates';

/** The clinic keeps India time, all year round. Someone abroad reads the same clock time as the doctor. */
const INDIA = 330 * 60_000;
export const indiaToday = (now = Date.now()) => fromDayNum(Math.floor((now + INDIA) / 86_400_000));
/** True when the phone's own clock is not on India time, so a time needs to say which one it is. */
export const abroad = (now = new Date()) => now.getTimezoneOffset() !== -330;

/** "11:30 AM" → minutes since midnight, or null for an instant chat. */
export function minutesOf(time: string | undefined | null): number | null {
  const m = (time ?? '').trim().match(/^(\d{1,2}):(\d{2})\s*(AM|PM)$/i);
  if (!m) return null;
  let h = Number(m[1]) % 12;
  if (m[3].toUpperCase() === 'PM') h += 12;
  return h * 60 + Number(m[2]);
}

/** The moment an appointment starts, wherever the phone is, or null when it has no fixed time. */
export function startOf(a: Pick<Appointment, 'date' | 'time'>): Date | null {
  const mins = minutesOf(a.time);
  if (mins == null || !isYmd(a.date)) return null;
  return new Date(dayNum(a.date) * 86_400_000 + mins * 60_000 - INDIA);
}

const HOUR = 3_600_000;

/** Scheduled consults stay "upcoming" until two hours after they start, instant chats for one hour. */
export function isUpcoming(a: Appointment, now = Date.now()): boolean {
  if (a.status !== 'confirmed') return false;
  const s = startOf(a);
  if (s) return s.getTime() + 2 * HOUR > now;
  if (a.time === 'Instant') return new Date(a.createdAt).getTime() + HOUR > now;
  return false;
}

export const isPast = (a: Appointment) => !isUpcoming(a) && a.status !== 'pending_payment' && a.status !== 'cancelled';

/** "Tomorrow · 11:30 am · Video" */
export function whenLabel(a: Pick<Appointment, 'date' | 'time' | 'consultMode'>): string {
  const mode = a.consultMode === 'chat' ? 'Chat' : 'Video';
  if (a.time === 'Instant') return `Now · ${mode}`;
  const t = indiaToday();
  const day = a.date === t ? 'Today' : a.date === addDays(t, 1) ? 'Tomorrow' : fmt(a.date, { weekday: 'short', day: 'numeric', month: 'short' });
  return `${day} · ${a.time.toLowerCase()}${abroad() ? ' India time' : ''} · ${mode}`;
}

/** Minutes until the start, negative when it has begun. Null for instant chats. */
export function minutesUntil(a: Pick<Appointment, 'date' | 'time'>, now = Date.now()): number | null {
  const s = startOf(a);
  return s ? Math.round((s.getTime() - now) / 60000) : null;
}

export const doctorName = (a: Appointment) => a.doctor?.name ?? 'Your doctor';

const MONTHS = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec'];
/** The server's "Today, 4:00 PM" or "Sat, 02 Jan, 9:00 AM" as something that sorts. It leaves the year out, so a month already gone is next year's. */
export function slotOrder(label: string | null | undefined, now = new Date()): number {
  if (!label) return Infinity;
  const parts = label.split(', ');
  const mins = minutesOf(parts[parts.length - 1]) ?? 0;
  const day = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  if (/^tomorrow/i.test(label)) day.setDate(day.getDate() + 1);
  else if (!/^today/i.test(label)) {
    const m = /(\d{1,2}) ([a-z]{3})/i.exec(label); const month = m ? MONTHS.indexOf(m[2].toLowerCase()) : -1;
    if (!m || month < 0) return Number.MAX_SAFE_INTEGER;
    day.setMonth(month, Number(m[1]));
    if (day.getTime() < now.getTime() - 864e5) day.setFullYear(day.getFullYear() + 1);
  }
  return day.getTime() + mins * 60_000;
}
