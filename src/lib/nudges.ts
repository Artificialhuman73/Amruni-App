import { addDays, dayNum } from './dates';

/** How often to be nudged to write. `since` is the day it was chosen. */
export type Nudge = { pace: 'off' | 'few' | 'daily'; at: '19:00' | '20:30' | '22:00'; since: string };
export type Planned = { date: string; body: string; key: string };

/**
 * Playful, but it is read on a lock screen by whoever is near: no line says journal, diary, health or a
 * feeling. No guilt, no streaks, nothing about food, and no "last words".
 */
export const PLAYFUL = [
  'Psst. Today would like a word.',
  'One line. Even “meh” counts.',
  'Did today have a plot twist? Do tell.',
  'Your thoughts called. They want to sit down.',
  'Tell me one thing about today. Tea optional.',
  'Nothing happened today? That can be the whole story.',
  'Three words about today. Go.',
  'If today were a film, what would it be called?',
  'Two minutes. No spelling check, promise.',
  'Today is packing its bags. Anything to add?',
];
/** After a hard day nobody wants a joke. */
export const GENTLE = ['A quiet minute, if you want one.', 'No need to say much. One line is plenty.', 'Only if you feel like it. No rush.'];
export const WEEKLY = 'Still here. Still not judging.';
export const GOODBYE = 'I will go quiet now. Come by whenever you like.';

/** A self-check that came out heavy, from what is kept of it: its short summary, and the score where the summary is only a count. */
export const heavyCheck = (r: { tool: string; score: number; summary?: string | null }) => /severe|highest|support advised|31 or above/i.test(r.summary ?? '') || (r.tool === 'srq20' && r.score >= 8);

/** Tuesday, Thursday, Saturday. The weekly check-in has Sunday. */
const FEW = [2, 4, 6];
const weekday = (d: string) => new Date(`${d}T12:00:00Z`).getUTCDay();

/**
 * The evenings to nudge on, worked out ahead because the phone may not open the app again.
 * Never on a day with an entry. A week without writing and it drops to once a week; after four it says
 * goodbye and stops. Writing, or choosing again, starts it over.
 * `low` is a hard time lately: only quiet lines then, and it stops without a word.
 */
export function planNudges({ nudge, today, written, low, sundayTaken }: { nudge?: Nudge; today: string; written: string[]; low: boolean; sundayTaken: boolean }): Planned[] {
  if (!nudge || nudge.pace === 'off') return [];
  const past = written.filter((d) => d <= today).sort();
  const last = past[past.length - 1];
  const from = last && last > nudge.since ? last : nudge.since;
  const out: Planned[] = [];
  for (let n = 0; n <= 28; n++) {
    const date = addDays(from, n);
    if (date < today || written.includes(date)) continue;
    if (n === 28) { if (!low) out.push({ date, body: GOODBYE, key: 'bye' }); }
    else if (n === 14 || n === 21) out.push({ date, body: low ? GENTLE[0] : WEEKLY, key: low ? 'week-soft' : 'week' });
    else if (n <= 7) {
      const w = weekday(date);
      if (nudge.pace === 'few' ? !FEW.includes(w) : w === 0 && sundayTaken) continue;
      // By the day itself, so a line stays put each time the plan is made, and two evenings running are never the same.
      const set = low ? GENTLE : PLAYFUL;
      const i = dayNum(date) % set.length;
      out.push({ date, body: set[i], key: `${low ? 'soft' : 'play'}${i}` });
    }
  }
  return out;
}
