import { SHELF, type Read } from '@/data/learn';
import { useContent } from '@/features/queries';
import { useWho } from '@/lib/who';
import { useApp } from '@/store/app';

/** What the clinic has published first, then the starter shelf, with this person's stage at the top. */
export function useReading() {
  const q = useContent();
  const who = useWho();
  const stage = useApp((s) => s.prefs.stage);
  const mine = (a: { stages?: string[] }) => Number(!!stage && !!a.stages?.includes(stage));
  const server: Read[] = (q.data ?? []).map((a) => ({ ...a, topic: a.kind ?? 'From the clinic' }));
  const ids = new Set(server.map((a) => a.id));
  const shelf = SHELF.filter((a) => !ids.has(a.id) && (!a.cycles || who.cycles) && (!a.minAge || (who.age ?? 99) >= a.minAge));
  const all = [...server.sort((a, b) => mine(b) - mine(a)), ...[...shelf].sort((a, b) => mine(b) - mine(a))];
  return { all, find: (id: string) => server.find((a) => a.id === id) ?? SHELF.find((a) => a.id === id), refetch: q.refetch, loading: q.isLoading };
}
