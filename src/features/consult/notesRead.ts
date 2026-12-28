import { useCallback, useState } from 'react';
import { useFocusEffect } from 'expo-router';
import { readJSON, writeJSON } from '@/lib/storage';

const KEY = 'amruni_notes_read';
/** Which visit notes have been opened on this phone, so Home stops offering them. Null until known. */
export function useNotesRead() {
  const [ids, setIds] = useState<string[] | null>(null);
  useFocusEffect(useCallback(() => { void readJSON<string[]>(KEY, []).then(setIds); }, []));
  return ids;
}
export const markNotesRead = async (id: string) => { const ids = await readJSON<string[]>(KEY, []); if (!ids.includes(id)) await writeJSON(KEY, [...ids.slice(-40), id]); };
