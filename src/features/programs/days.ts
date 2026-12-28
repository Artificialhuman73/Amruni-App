import { useCallback, useState } from 'react';
import { useFocusEffect } from 'expo-router';
import { readJSON, writeJSON } from '@/lib/storage';
import { today } from '@/lib/dates';

const KEY = 'amruni_program_days';
/** Program id → the date each day was ticked. A missed day never costs anyone their place. */
export function useProgramDays(id: string) {
  const [all, setAll] = useState<Record<string, string[]> | null>(null);
  useFocusEffect(useCallback(() => { void readJSON<Record<string, string[]>>(KEY, {}).then(setAll); }, []));
  const done = all?.[id] ?? [];
  const write = useCallback((next: string[]) => {
    void readJSON<Record<string, string[]>>(KEY, {}).then((now) => { const x = { ...now, [id]: next }; setAll(x); return writeJSON(KEY, x); });
  }, [id]);
  return { ready: !!all, all: all ?? {}, done, doneToday: done[done.length - 1] === today(), tick: () => write([...done, today()]), undo: () => write(done.slice(0, -1)), restart: () => write([]) };
}
