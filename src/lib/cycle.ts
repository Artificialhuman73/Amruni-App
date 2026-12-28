import { addDays, diffDays, today } from './dates';

export type Phase = 'menstrual' | 'follicular' | 'ovulation' | 'luteal';

export type CycleState = {
  lastPeriodStart: string | null;
  cycleLength: number;
  periodLength: number;
  loggedDays: Record<string, { flow?: string | null; symptoms?: string[] }>;
};

export type CycleView = {
  periodDays: string[];
  fertileDays: string[];
  predictedDays: string[];
  ovulationDate: string | null;
  cycleDay: number | null;
  phase: Phase | null;
  nextPeriod: string | null;
  /** Days past the expected start, 0 when it is not late. */
  late: number;
  /** So long past due that the dates say nothing any more: ask, do not predict. */
  stale: boolean;
};

/** Six weeks past due is a gap in the log far more often than a late period. */
const STALE = 42;

const none: CycleView = {
  periodDays: [], fertileDays: [], predictedDays: [], ovulationDate: null, cycleDay: null, phase: null, nextPeriod: null, late: 0, stale: false,
};

const run = (from: string, n: number, offset = 0) => Array.from({ length: n }, (_, i) => addDays(from, offset + i));

/**
 * Calendar maths from her last period start. The ML predictions
 * (/me/cycle/predictions) refine the window; this is what she sees instantly
 * and offline.
 */
export function cycleView(c: CycleState, now: string = today()): CycleView {
  if (!c.lastPeriodStart) return none;
  const { lastPeriodStart: start, cycleLength: len, periodLength: plen } = c;

  const cycleDay = diffDays(start, now) + 1;
  // Past the due date the count keeps going: she is late, not on day 3 of a period that never came.
  const over = Math.max(0, cycleDay - len - 1);
  const stale = over > STALE;
  const normalized = cycleDay > len ? cycleDay : ((((cycleDay - 1) % len) + len) % len) + 1;
  const ovulationDate = addDays(start, len - 14);
  const nextPeriod = addDays(start, len);

  let phase: Phase = 'luteal';
  if (normalized <= plen) phase = 'menstrual';
  else if (normalized <= len - 14 - 5) phase = 'follicular';
  else if (normalized <= len - 14 + 1) phase = 'ovulation';

  return {
    periodDays: run(start, plen),
    fertileDays: run(ovulationDate, 6, -5),
    predictedDays: run(nextPeriod, plen),
    ovulationDate,
    cycleDay: stale ? null : normalized,
    phase: stale ? null : phase,
    nextPeriod,
    late: stale ? 0 : over,
    stale,
  };
}

export const PHASES: Record<Phase, { name: string; desc: string }> = {
  menstrual: { name: 'Menstrual phase', desc: 'Rest and gentle movement. Iron-rich foods help.' },
  follicular: { name: 'Follicular phase', desc: 'Energy rising. A good time for new starts.' },
  ovulation: { name: 'Ovulation window', desc: 'Peak fertility. You may feel your best today.' },
  luteal: { name: 'Luteal phase', desc: 'Wind down. Magnesium and sleep support mood.' },
};

export type PregnancyState = {
  lastPeriodStart: string | null;
  dueDateOverride: string | null;
  prePregnancyWeightKg: number | null;
  heightCm: number | null;
  trustedContacts: { id?: string; name: string; phone: string }[];
  weightLogs: { date: string; weightKg: number }[];
  kickCounts: Record<string, number>;
  loggedDays: Record<string, { mood?: string | null; valence?: number | null; symptoms?: string[] }>;
};

export type PregnancyView =
  | { known: false }
  | { known: true; weeks: number; dueDate: string; daysToGo: number; trimester: 1 | 2 | 3; progress: number };

/**
 * Weeks are never stored: a saved integer is stale by tomorrow. The anchor
 * (LMP, or a doctor-given due date) is stored and everything else is derived
 * on read.
 */
export function pregnancyView(p: PregnancyState, now: string = today()): PregnancyView {
  if (!p.lastPeriodStart && !p.dueDateOverride) return { known: false };
  const lmp = p.lastPeriodStart ?? addDays(p.dueDateOverride as string, -280);
  const dueDate = p.dueDateOverride ?? addDays(lmp, 280);
  const days = diffDays(lmp, now);
  const weeks = Math.max(0, Math.min(42, Math.floor(days / 7)));
  const trimester = weeks <= 13 ? 1 : weeks <= 27 ? 2 : 3;
  return {
    known: true, weeks, dueDate, trimester,
    daysToGo: Math.max(0, diffDays(now, dueDate)),
    progress: Math.max(0, Math.min(1, days / 280)),
  };
}

export const TRIMESTER = { 1: 'First trimester', 2: 'Second trimester', 3: 'Third trimester' } as const;
