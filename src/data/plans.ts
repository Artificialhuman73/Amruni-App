/** The plans the owner priced. The server holds the prices that are charged; these must match PLANS in routes_wellness.py. */
export type Plan = { id: 'free' | 'plus' | 'premium' | 'bliss-plus'; name: string; monthly: number; yearly?: number; line: string; has: string[] };
export const PLANS: Plan[] = [
  { id: 'free', name: 'Free', monthly: 0, line: 'The everyday basics', has: ['Cycle, mood, medicine and weight tracking', 'Self-checks and crisis support', 'Free Samadhana counselling', 'Student Mental Wellness program', 'Book any doctor'] },
  { id: 'plus', name: 'Plus', monthly: 199, line: 'Four guided programs', has: ['Everything in Free', '21-Day Menopause Wellness', '30-Day Stress Reset', '21-Day Better Sleep', 'Healthy Ageing'] },
  { id: 'bliss-plus', name: 'Harmony Bliss Plus', monthly: 399, yearly: 2999, line: 'Every guided program', has: ['Everything in Plus', 'Postnatal, New Mother, PCOS and Weight programs', 'Priority replies to support messages'] },
  { id: 'premium', name: 'Premium', monthly: 499, line: 'With a person beside you', has: ['Everything in Harmony Bliss Plus', 'A personal wellness plan, arranged with our team by phone'] },
];
/** Must match PLAN_PROGRAMS in routes_wellness.py, which is what decides the price. */
const PLUS = ['menopause-21', 'stress-30', 'sleep-21', 'healthy-ageing'];
export const planCovers = (plan: string | undefined, program: string) => plan === 'premium' || plan === 'bliss-plus' || (plan === 'plus' && PLUS.includes(program));
export const planName = (id?: string | null) => PLANS.find((p) => p.id === id)?.name ?? 'Free';
