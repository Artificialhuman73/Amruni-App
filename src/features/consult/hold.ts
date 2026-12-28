/**
 * When a payment is cancelled and tried again, may the booking already made be used?
 * Only if nothing she chose has changed since, and the time is still safely held.
 */
const MIN = 60_000;
/** The server lets go of an unpaid time after 10 minutes. Paying takes a while too, so ours is shorter. */
const REUSE = 5 * MIN;
/** Up to here the time is surely still ours. Later it may belong to someone else, and cancelling would open theirs. */
const OURS = 9 * MIN;

export type Held = { choices: string; at: number };

export const choicesOf = (x: { reason: string; anonymous: boolean; share: { mode: string; categories?: string[]; documentIds?: (string | number)[] } }) =>
  JSON.stringify([x.reason.trim(), x.anonymous, x.share.mode,
    x.share.mode === 'selected' ? [...(x.share.categories ?? [])].sort() : [], x.share.mode === 'selected' ? (x.share.documentIds ?? []).map(String).sort() : []]);

/** `keep` it, `swap` it (cancel, then book again) or `fresh`: book again and leave the old one to run out. */
export function retry(held: Held, choices: string, now: number): 'keep' | 'swap' | 'fresh' {
  const age = now - held.at;
  if (age < 0 || age >= OURS) return 'fresh';
  return held.choices === choices && age < REUSE ? 'keep' : 'swap';
}
