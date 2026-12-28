import type { MoodLog } from '@/services/endpoints';
import { addDays, dayNum, daysInMonth, fromDayNum, pad } from '@/lib/dates';
import { newestFirst } from './handoff';

export type MoodDay = { date: string; logs: MoodLog[]; value: number | null };

/** One honest value a day: her own summing-up if she gave one, otherwise the middle of the moments she logged. */
export function moodDays(logs: MoodLog[], dates: string[]): MoodDay[] {
  const by = new Map<string, MoodLog[]>();
  for (const l of logs) by.set(l.date, [...(by.get(l.date) ?? []), l]);
  return dates.map((date) => {
    const all = (by.get(date) ?? []).sort(newestFirst);
    const day = all.find((l) => l.scope === 'day');
    const of = (l: MoodLog) => l.intensity ?? l.valence;
    return { date, logs: all, value: day ? of(day) : all.length ? all.reduce((n, l) => n + of(l), 0) / all.length : null };
  });
}

/** Weeks start on Monday, as calendars here do. */
export function weekDates(now: string, back: number): string[] {
  const n = dayNum(now); const monday = n - ((n + 3) % 7) - back * 7;
  return Array.from({ length: 7 }, (_, i) => fromDayNum(monday + i));
}
export function monthDates(now: string, back: number): string[] {
  const [y, m] = now.split('-').map(Number);
  const first = new Date(Date.UTC(y, m - 1 - back, 1));
  const yy = first.getUTCFullYear(); const mm = first.getUTCMonth();
  return Array.from({ length: daysInMonth(yy, mm) }, (_, i) => `${yy}-${pad(mm + 1)}-${pad(i + 1)}`);
}
export const lastDates = (now: string, n: number) => Array.from({ length: n }, (_, i) => addDays(now, i - n + 1));

export type MoodStats = { logged: number; moments: number; average: number | null; best: MoodDay | null; words: { word: string; n: number }[]; lifts: string[]; weighs: string[] };

export function moodStats(days: MoodDay[]): MoodStats {
  const had = days.filter((d) => d.value !== null);
  const average = had.length ? had.reduce((n, d) => n + d.value!, 0) / had.length : null;
  const words = new Map<string, number>(); const factors = new Map<string, number[]>();
  for (const l of days.flatMap((d) => d.logs)) {
    for (const w of l.words?.length ? l.words : l.word ? [l.word] : []) words.set(w, (words.get(w) ?? 0) + 1);
    for (const f of l.factors ?? []) factors.set(f, [...(factors.get(f) ?? []), l.intensity ?? l.valence]);
  }
  // Said only of things she named at least twice, and only when they sit clearly to one side.
  const seen = [...factors].filter(([, v]) => v.length >= 2).map(([f, v]) => ({ f, m: v.reduce((a, b) => a + b, 0) / v.length }));
  return {
    logged: had.length, moments: days.reduce((n, d) => n + d.logs.length, 0), average,
    best: had.length > 1 ? had.reduce((a, b) => (b.value! > a.value! ? b : a)) : null,
    words: [...words].map(([word, n]) => ({ word, n })).sort((a, b) => b.n - a.n).slice(0, 5),
    lifts: seen.filter((s) => s.m >= 0.75).sort((a, b) => b.m - a.m).slice(0, 4).map((s) => s.f),
    weighs: seen.filter((s) => s.m <= -0.75).sort((a, b) => a.m - b.m).slice(0, 4).map((s) => s.f),
  };
}

export function compareLine(now: number | null, before: number | null, span: 'week' | 'month'): string | null {
  if (now === null || before === null) return null;
  const d = now - before;
  return Math.abs(d) < 0.4 ? `About the same as the ${span} before.` : d > 0 ? `Lighter than the ${span} before.` : `Heavier than the ${span} before.`;
}

/** Small things to do for their own sake. Chosen by how the days have been, never as treatment. */
export type Idea = { title: string; body: string; for: 'low' | 'even' | 'high' };
export const IDEAS: Idea[] = [
  { for: 'low', title: 'Water one plant', body: 'Or buy one small tulsi. Something that needs you for two minutes a day.' },
  { for: 'low', title: 'One old song, all the way through', body: 'Sit down for it. Nothing else in your hands.' },
  { for: 'low', title: 'Step outside for ten minutes', body: 'The terrace counts. Morning light helps the most.' },
  { for: 'low', title: 'Draw badly', body: 'A rangoli on paper, a leaf, your cup. Nobody has to see it.' },
  { for: 'low', title: 'Message one person', body: 'It can be three words. You do not have to explain anything.' },
  { for: 'even', title: 'Pick up something you left', body: 'The knitting, the guitar, the half-read book. Ten minutes is a start.' },
  { for: 'even', title: 'Cook one thing you have never made', body: 'Ask someone older for their version.' },
  { for: 'even', title: 'Walk a street you do not know', body: 'Leave the phone in your bag.' },
  { for: 'even', title: 'Learn one song or one raga', body: 'A few minutes a day is enough to hear yourself get better.' },
  { for: 'high', title: 'Make a standing plan', body: 'A weekly class or a walk with a friend, booked while you feel like it.' },
  { for: 'high', title: 'Teach someone your thing', body: 'A recipe, a stitch, a song. It is a good way to enjoy it twice.' },
  { for: 'high', title: 'Write down what made it good', body: 'A few lines in your journal, for a day that needs reminding.' },
];
export function ideasFor(average: number | null, seed: number): Idea[] {
  const k = average === null ? 'even' : average <= -0.75 ? 'low' : average >= 1.25 ? 'high' : 'even';
  const l = IDEAS.filter((i) => i.for === k);
  return [l[seed % l.length], l[(seed + 1) % l.length]];
}
