import type { Href } from 'expo-router';
import type { Appointment, Camp, HistoryRequest, MedsToday } from '@/services/endpoints';
import type { Tone } from '@/ui/Rows';
import { doctorName, minutesUntil, whenLabel } from '@/lib/appointments';
import { specLabel } from '@/lib/specialty';
import { fmt } from '@/lib/dates';

/**
 * Home answers one question: what matters right now? Everything that could ask
 * for attention is scored here, the top one gets the card, and the next few
 * become quiet rows. Pure, so the order can be read and tested in one place.
 */
export type Kind = 'join' | 'request' | 'dose' | 'visit' | 'form' | 'notes' | 'period' | 'postnatal' | 'camp' | 'pregnancy' | 'program' | 'care';
export type Thing = { kind: Kind; score: number; tone: Tone; title: string; body: string; action: string; href: Href; dose?: MedsToday };
export type Facts = {
  now: Date; date: string; next?: Appointment; formSent: boolean; requests: HistoryRequest[]; doses: MedsToday[]; notes?: Appointment;
  period?: { date: string; inDays: number } | null; postnatal: boolean; camp?: Camp; pregnancy?: { week: number; daysToGo: number } | null; program?: { id: string; name: string; day: number; task: string } | null; unread: number;
};

const minutes = (t: string) => { const m = /^(\d{1,2}):(\d{2})$/.exec(t); return m ? Number(m[1]) * 60 + Number(m[2]) : null; };
const clock = (t: string) => { const m = minutes(t); if (m == null) return t; const h = Math.floor(m / 60); return `${h % 12 || 12}:${String(m % 60).padStart(2, '0')} ${h < 12 ? 'am' : 'pm'}`; };

export function things(f: Facts): Thing[] {
  const out: Thing[] = [];
  const put = (kind: Kind, score: number, tone: Tone, title: string, body: string, action: string, href: Href, dose?: MedsToday) => out.push({ kind, score, tone, title, body, action, href, dose });
  const at = f.now.getHours() * 60 + f.now.getMinutes();
  if (f.next) {
    const m = minutesUntil(f.next, f.now.getTime()); const href = { pathname: '/waiting/[id]' as const, params: { id: f.next.appointmentId } };
    const name = doctorName(f.next);
    if (m == null || m <= 10) put('join', 100, 'success', m == null ? `Your chat with ${name} is open` : m > 0 ? `${name} in ${m} minutes` : `${name} is expecting you`, 'You can join now', f.next.consultMode === 'chat' ? 'Open' : 'Join', href);
    else {
      if (m < 1440 && !f.formSent) put('form', 75, 'sky', `Get ready for ${name}`, `${whenLabel(f.next)}. A short health form saves time on the call.`, 'Get ready', href);
      else put('visit', m < 1440 ? 74 : 40, 'sky', name, whenLabel(f.next), 'Open', href);
    }
  }
  const r = f.requests[0];
  if (r) put('request', 90, 'warning', `${r.doctorName ?? 'Your doctor'} asks to see more`, 'You choose what to share, or keep it private.', 'Choose', '/record');
  const left = f.doses.filter((d) => !d.taken);
  const late = left.filter((d) => { const m = minutes(d.slot); return m != null && m <= at; });
  if (late.length) put('dose', 80, 'mauve', late.length === 1 ? `Time for ${late[0].name}` : `${late.length} medicines to take`, [late[0].dose, `due ${clock(late[0].slot)}`].filter(Boolean).join(', '), late.length === 1 ? 'I took it' : 'Open', '/medicines', late.length === 1 ? late[0] : undefined);
  else if (left.length) put('dose', 30, 'mauve', `${left.length} dose${left.length === 1 ? '' : 's'} left today`, `Next at ${clock([...left].sort((a, b) => a.slot.localeCompare(b.slot))[0].slot)}`, 'Open', '/medicines');
  if (f.notes) put('notes', 70, 'sky', 'Your visit notes are ready', `${doctorName(f.notes)}, ${specLabel(f.notes.doctor?.specialty).toLowerCase()}`, 'Read', { pathname: '/summary/[id]', params: { id: f.notes.appointmentId } });
  if (f.period && f.period.inDays <= 2) put('period', 60, 'brand', f.period.inDays < 0 ? `Period ${-f.period.inDays} day${f.period.inDays === -1 ? '' : 's'} late` : f.period.inDays === 0 ? 'Period may start today' : `Period may start in ${f.period.inDays} day${f.period.inDays === 1 ? '' : 's'}`, 'Tap when it does, and the dates stay right.', 'Track', '/(app)/(tabs)/track');
  if (f.postnatal) put('postnatal', 58, 'brand', 'How are you doing, really?', 'Ten short questions about life after the baby.', 'Check in', { pathname: '/screening/[tool]', params: { tool: 'epds' } });
  if (f.camp) put('camp', 57, 'warning', f.camp.title, `${f.camp.startsOn === f.date ? 'Today' : fmt(f.camp.startsOn, { weekday: 'long', day: 'numeric', month: 'short' })}, ${f.camp.venue}`, 'Open', { pathname: '/camps/[id]', params: { id: f.camp.id } });
  if (f.pregnancy) put('pregnancy', 55, 'brand', `Week ${f.pregnancy.week}`, f.pregnancy.daysToGo > 0 ? `${f.pregnancy.daysToGo} days to go. See what is new this week.` : 'Any day now. Keep your hospital bag close.', 'Open', '/(app)/(tabs)/track');
  if (f.program) put('program', 48, 'success', f.program.task, `${f.program.name}, day ${f.program.day}`, 'Open', { pathname: '/programs/[id]', params: { id: f.program.id } });
  if (f.unread) put('care', 45, 'sky', `${f.unread} new note${f.unread === 1 ? '' : 's'} from your family`, 'In the care you share', 'Read', '/care');
  return out.sort((a, b) => b.score - a.score);
}
/** Below this, nothing is urgent enough to stand above the mood card. */
export const LEAD = 50;
