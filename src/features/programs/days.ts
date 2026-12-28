import { useCallback, useEffect } from 'react';
import { readJSON, removeKey } from '@/lib/storage';
import { today } from '@/lib/dates';
import { useDay } from '@/lib/useDay';
import { useApp } from '@/store/app';

/** Where the days were kept before they moved to the account. */
const OLD = 'amruni_program_days';
const NONE: Record<string, string[]> = {};
/** Program id → the date each day was ticked. A missed day never costs anyone their place, and neither does a new phone. */
export function useProgramDays(id: string) {
  const all = useApp((s) => s.profile.programDays) ?? NONE;
  useEffect(() => {
    void readJSON<Record<string, string[]> | null>(OLD, null).then((old) => {
      if (!old) return;
      const s = useApp.getState();
      s.patchProfile({ programDays: { ...old, ...s.profile.programDays } });
      void removeKey(OLD);
    });
  }, []);
  const done = all[id] ?? [];
  const day = useDay();
  const write = useCallback((next: string[]) => {
    const s = useApp.getState();
    s.patchProfile({ programDays: { ...s.profile.programDays, [id]: next } });
  }, [id]);
  return { ready: true, all, done, doneToday: done[done.length - 1] === day, tick: () => write([...done, today()]), undo: () => write(done.slice(0, -1)), restart: () => write([]), restore: write };
}
