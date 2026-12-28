import { create } from 'zustand';
import { readJSON, removeKey, writeJSON } from '@/lib/storage';
import type { Gender, GoalId, Stage } from '@/lib/lifeStage';

/**
 * Answers collected across the onboarding steps. Kept on this phone so a call
 * or an app switch does not lose them, and sent to the account only from the
 * last screen. Signing out clears them.
 */
type Fields = {
  name: string; gender: Gender | null; periods: 'yes' | 'stopped' | 'never' | null;
  day: string; month: string; year: string; guardianOk: boolean; student: boolean;
  conditions: string[]; stage: Stage | null; goals: GoalId[];
  agreed: { account: boolean; health_data: boolean };
  optional: { research: boolean; analytics: boolean };
};
type Draft = Fields & { set: (p: Partial<Fields>) => void; reset: () => void; load: () => Promise<void> };

const KEY = 'amruni_onboarding';
const empty: Fields = {
  name: '', gender: null, periods: null, day: '', month: '', year: '', guardianOk: false, student: false,
  conditions: [], stage: null, goals: [], agreed: { account: false, health_data: false }, optional: { research: false, analytics: false },
};

export const useDraft = create<Draft>((set, get) => ({
  ...empty,
  set: (p) => {
    set(p);
    const { set: _s, reset: _r, load: _l, ...fields } = get();
    void writeJSON(KEY, fields);
  },
  reset: () => { set({ ...empty }); void removeKey(KEY); },
  load: async () => { const saved = await readJSON<Partial<Fields> | null>(KEY, null); if (saved) set({ ...empty, ...saved }); },
}));

/** Does this person have, or could they have, periods? Decides which steps and tools exist for them. */
export const draftCycles = (d: { gender: Gender | null; periods: Fields['periods'] }) =>
  d.gender === 'male' ? false : d.gender === 'other' ? d.periods === 'yes' || d.periods === 'stopped' : true;

/** 'YYYY-MM-DD' when the three boxes hold a real calendar date, else null. */
export function draftDob(d: { day: string; month: string; year: string }): string | null {
  const day = Number(d.day), month = Number(d.month), year = Number(d.year);
  if (!day || !month || d.year.length !== 4) return null;
  const dt = new Date(year, month - 1, day);
  if (dt.getFullYear() !== year || dt.getMonth() !== month - 1 || dt.getDate() !== day || dt.getTime() > Date.now()) return null;
  return `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
}
