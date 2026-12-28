/**
 * The words and reasons offered after she places her mood. Twelve words per
 * named state, running cool to warm alongside the bloom; pregnancy swaps a few
 * (the fear has a specific object then, and naming it is most of the relief).
 * Her own most-used words rise to the front; words she writes herself are kept.
 */
export const WORDS: Record<string, string[]> = {
  '-3': ['Overwhelmed', 'Exhausted', 'Frightened', 'Alone', 'Hopeless', 'Panicked', 'Numb', 'Desperate', 'Ashamed', 'Trapped', 'Grieving', 'Furious'],
  '-2': ['Drained', 'Irritable', 'Anxious', 'Achy', 'Worried', 'Restless', 'Angry', 'Lonely', 'Discouraged', 'Guilty', 'Resentful', 'Stretched thin'],
  '-1': ['Tired', 'Uneasy', 'Sensitive', 'Low', 'Distracted', 'Impatient', 'Flat', 'Unsettled', 'Self-conscious', 'Homesick', 'Bored', 'Wistful'],
  '0': ['Calm', 'Steady', 'Quiet', 'Reflective', 'Unsure', 'Waiting', 'Even', 'Patient', 'Detached', 'Ordinary', 'Watchful', 'In between'],
  '1': ['Content', 'Hopeful', 'Relieved', 'Comfortable', 'Grateful', 'Rested', 'Settled', 'Encouraged', 'Curious', 'Lighthearted', 'Cared for', 'Capable'],
  '2': ['Peaceful', 'Joyful', 'Connected', 'Energised', 'Warm', 'Confident', 'Proud', 'Affectionate', 'Playful', 'Focused', 'Generous', 'Safe'],
  '3': ['Radiant', 'Elated', 'Amazed', 'Overjoyed', 'Powerful', 'Carefree', 'Alive', 'Blessed', 'Fearless', 'In love', 'Unstoppable', 'Complete'],
};

export const PREGNANCY_WORDS: Record<string, string[]> = {
  '-3': ['Frightened for the baby', 'Overwhelmed', 'Exhausted', 'Nauseous', 'Alone', 'Panicked', 'Numb', 'Desperate', 'Ashamed', 'Trapped', 'Grieving', 'Furious'],
  '-2': ['Uncomfortable', 'Drained', 'Anxious', 'Achy', 'Worried', 'Restless', 'Angry', 'Lonely', 'Discouraged', 'Guilty', 'Resentful', 'Stretched thin'],
  '2': ['Peaceful', 'Joyful', 'Connected', 'Energised', 'Glowing', 'Confident', 'Proud', 'Affectionate', 'Playful', 'Focused', 'Generous', 'Safe'],
  '3': ['Radiant', 'Elated', 'Blessed', 'Amazed', 'Overjoyed', 'Powerful', 'Alive', 'Carefree', 'Fearless', 'In love', 'Unstoppable', 'Complete'],
};

export type FactorGroup = { label: string; items: string[] };

export const FACTOR_GROUPS: FactorGroup[] = [
  { label: 'Your body', items: ['Sleep', 'Energy', 'Pain', 'Health', 'Appetite', 'Hormones', 'Cycle', 'Exercise', 'Skin', 'Weight'] },
  { label: 'People', items: ['Partner', 'Family', 'In-laws', 'Children', 'Friends', 'Being alone', 'Community'] },
  { label: 'Daily life', items: ['Work', 'Studies', 'Money', 'Chores', 'Commute', 'Travel', 'Appointments', 'Weather', 'News'] },
  { label: 'You', items: ['Time for myself', 'Rest', 'Faith', 'How I look', 'An achievement', 'A decision', 'Plans ahead'] },
];

export const PREGNANCY_FACTOR_GROUPS: FactorGroup[] = [
  { label: 'Your body', items: ['Sleep', 'Energy', 'Nausea', 'Pain', 'Body changes', 'Baby movement', 'Appetite', 'Heartburn', 'Breathlessness'] },
  { label: 'People', items: ['Baby', 'Partner', 'Family', 'In-laws', 'Children', 'Friends', 'Being alone'] },
  { label: 'Daily life', items: ['Work', 'Money', 'Chores', 'Commute', 'Travel', 'Appointments', 'Weather', 'News'] },
  { label: 'You', items: ['Time for myself', 'Rest', 'Faith', 'How I look', 'The birth', 'A decision', 'Plans ahead'] },
];

export const CUSTOM_MAX = 24;

export type Usage = { words: Record<string, Record<string, number>>; factors: Record<string, number> };
const byCount = (u: Record<string, number>) => (a: string, b: string) => (u[b] || 0) - (u[a] || 0);

export function orderedWords(band: number, opts: { pregnancy?: boolean; usage?: Usage['words'] } = {}): string[] {
  const key = String(band);
  const canonical = (opts.pregnancy && PREGNANCY_WORDS[key]) || WORDS[key] || [];
  const counts = opts.usage?.[key] ?? {};
  const used = Object.keys(counts).filter((w) => counts[w] > 0).sort(byCount(counts));
  const seen = new Set(used);
  return [...used, ...canonical.filter((w) => !seen.has(w))];
}

export function orderedFactorGroups(opts: { pregnancy?: boolean; cycles?: boolean; usage?: Usage['factors']; extra?: string[] } = {}): FactorGroup[] {
  const usage = opts.usage ?? {};
  const groups = opts.pregnancy ? PREGNANCY_FACTOR_GROUPS : opts.cycles === false ? FACTOR_GROUPS.map((g) => ({ ...g, items: g.items.filter((x) => x !== 'Cycle') })) : FACTOR_GROUPS;
  const known = new Set(groups.flatMap((g) => g.items));
  const ordered = groups.map((g) => {
    const used = g.items.filter((f) => usage[f] > 0).sort(byCount(usage));
    const seen = new Set(used);
    return { label: g.label, items: [...used, ...g.items.filter((f) => !seen.has(f))] };
  });
  const mine = [
    ...Object.keys(usage).filter((f) => !known.has(f) && usage[f] > 0).sort(byCount(usage)),
    ...(opts.extra ?? []).filter((f) => !known.has(f) && !usage[f]),
  ];
  return mine.length ? [...ordered, { label: 'Yours', items: [...new Set(mine)] }] : ordered;
}

/** Trimmed, length-capped, single-spaced; null when empty. */
export function cleanCustom(raw: string): string | null {
  const v = String(raw || '').trim().replace(/\s+/g, ' ');
  return v ? v.slice(0, CUSTOM_MAX) : null;
}
