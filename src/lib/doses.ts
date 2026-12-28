import { readJSON, removeKey, writeJSON } from '@/lib/storage';

/**
 * Which of today's doses are taken, when the list itself cannot be trusted to know.
 *
 * The list can be a copy saved yesterday (no signal), come from a server whose
 * day has not turned yet, or not have a tick that still waits to be sent. A tick
 * from another day must never look like today's, or a dose is skipped; and a dose
 * ticked on this phone must never come back as due, or it is taken twice.
 */
type Marks = { date: string; ticks: Record<string, boolean> };
export type Dose = { id: string; slot: string; taken: boolean };

const KEY = 'amruni_doses';
const key = (d: { id: string; slot: string }) => `${d.id} ${d.slot}`;
let marks: Marks | null = null;

export async function loadMarks(): Promise<Marks> {
  marks ??= await readJSON<Marks>(KEY, { date: '', ticks: {} });
  return marks;
}

/** Remembers what was ticked or unticked on this phone. Only the newest day is kept. */
export async function markDose(id: string, slot: string, date: string, taken: boolean) {
  const old = await loadMarks();
  marks = { date, ticks: { ...(old.date === date ? old.ticks : {}), [key({ id, slot })]: taken } };
  await writeJSON(KEY, marks);
}

export async function clearMarks() {
  marks = null;
  await removeKey(KEY);
}

export function settleDoses<T extends Dose>(list: T[], o: { today: string; listDate: string; fresh: boolean; marks: Marks; waiting: Set<string>; ended?: (id: string) => boolean }): T[] {
  const sameDay = o.listDate === o.today;
  const mine = o.marks.date === o.today ? o.marks.ticks : {};
  return list.filter((d) => sameDay || !o.ended?.(d.id)).map((d) => {
    const own = mine[key(d)];
    // A new list for today already has everything that was sent, also from another phone.
    if (own !== undefined && (!sameDay || !o.fresh || o.waiting.has(d.id))) return { ...d, taken: own };
    return sameDay ? d : { ...d, taken: false };
  });
}
