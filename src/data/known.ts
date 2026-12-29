import type { Profile } from '@/services/endpoints';
import type { CycleState } from '@/lib/cycle';
import { addDays, diffDays, today } from '@/lib/dates';
import { answered, fieldsFor, type Answers, type Ctx, type SectionDef } from './caseHistory';

/**
 * What the app has already been told, as answers to the health forms, so nobody
 * types the same thing twice. Each one is shown with where it came from, can be
 * changed, and is read back before it is sent.
 *
 * Left for the person to say themselves: conditions of the mind and HIV. The
 * form goes to a doctor, and those are not to be passed on by a default.
 */
export type Known = Record<string, { value: unknown; from: string }>;
export type KnownInput = {
  cycles: boolean; pregnant: boolean; cycle: CycleState;
  /** The length learned from logged cycles, once there is one. */
  learned?: number | null;
  /** She has set the two lengths herself. Until then 28 and 5 are only where Track starts, not something to tell a doctor. */
  told?: boolean;
  pregnancyStart?: string | null; profile: Profile; conditions: string[]; allergies: string[];
  meds: { name: string; dose?: string | null }[]; family?: string[]; operations?: string[];
};

const LOG = 'From your period log'; const RECORD = 'From your health record'; const PROFILE = 'From your profile'; const MEDS = 'From your medicines';

type Ticks = Record<string, string[]>;
const cancers = ['breast_cancer', 'cervical_cancer', 'ovarian_cancer', 'other_cancer'];
/** Question id → the tick a condition in the record stands for. */
export const TICKS: Record<string, Ticks> = {
  illnesses: {
    Diabetes: ['diabetes_t1', 'diabetes_t2'], 'High blood pressure': ['hypertension'], 'Heart disease': ['heart_disease', 'arrhythmia'], 'Asthma or COPD': ['asthma', 'copd'],
    'Thyroid problem': ['hypothyroid', 'hyperthyroid'], 'Kidney disease': ['ckd'], 'Liver disease': ['fatty_liver'], Cancer: cancers, 'Epilepsy or stroke': ['stroke'],
    'Autoimmune disease': ['rheumatoid', 'lupus', 'coeliac', 'psoriasis'], 'TB or another long infection': ['tb'],
  },
  heartRisk: { 'High blood pressure': ['hypertension'], Diabetes: ['diabetes_t1', 'diabetes_t2'], 'High cholesterol': ['high_cholesterol'], 'Earlier stroke': ['stroke'] },
  lungHistory: { Asthma: ['asthma'], COPD: ['copd'], TB: ['tb'] },
  pastIllness: { Tuberculosis: ['tb'], 'Thyroid disorder': ['hypothyroid', 'hyperthyroid'], Anaemia: ['anaemia'] },
};
const FAMILY: [string, RegExp][] = [
  ['Diabetes', /diabet|\bsugar\b/i], ['High blood pressure', /blood pressure|\bbp\b|hypertension/i], ['Heart disease', /\bheart\b|cardiac/i],
  ['Cancer', /cancer/i], ['Thyroid problem', /thyroid/i], ['Kidney disease', /kidney/i],
];
const NOT = /\b(no|not|none|nil|never|without)\b/i;

const bleeds = (flow?: string | null) => !!flow && flow !== 'none' && flow !== 'spotting';
/** The days her last periods began, newest first, from what she logged. */
export function periodStarts(c: CycleState): string[] {
  const days = Object.keys(c.loggedDays).filter((d) => bleeds(c.loggedDays[d].flow)).sort();
  const out: string[] = [];
  days.forEach((d, i) => { const last = out[out.length - 1]; if (!last || (diffDays(days[i - 1], d) > 7 && diffDays(last, d) >= 15)) out.push(d); });
  const s = c.lastPeriodStart;
  if (s && !out.some((d) => Math.abs(diffDays(d, s)) < 15)) out.push(s);
  return out.sort().reverse();
}

export function knownFor(k: KnownInput, now: string = today()): Known {
  const out: Known = {}; const p = k.profile;
  const put = (id: string, value: unknown, from: string) => { if (answered(value)) out[id] = { value, from }; };

  if (k.cycles) {
    if (k.pregnant) { put('periodState', 'Pregnant now', PROFILE); put('lmp', k.pregnancyStart, LOG); }
    else {
      if (p.periods === 'stopped') put('periodState', 'Stopped', PROFILE);
      if (p.periods === 'never') put('periodState', 'Never started', PROFILE);
      const lmp = k.cycle.lastPeriodStart;
      // Long past due is a gap in the log more often than a late period, so an old date is asked, not assumed.
      if (lmp && lmp <= now && diffDays(lmp, now) <= k.cycle.cycleLength + 42) put('lmp', lmp, LOG);
      // A start that is not a logged day was entered in the set-up sheet, where she also saw and saved both lengths.
      const told = k.told || k.cycle.cycleLength !== 28 || k.cycle.periodLength !== 5 || !bleeds(k.cycle.loggedDays[lmp ?? '']?.flow);
      const len = k.learned ?? (told ? k.cycle.cycleLength : null);
      if (lmp && len) put('cycleLen', String(len), LOG);
      if (lmp && told) put('bleedDays', String(k.cycle.periodLength), LOG);
      const starts = periodStarts(k.cycle).filter((d) => d <= now && d >= addDays(now, -365)).slice(0, 6);
      if (starts.length > 1) put('irregularDates', starts, LOG);
    }
  }

  for (const [id, ticks] of Object.entries(TICKS)) put(id, Object.keys(ticks).filter((t) => ticks[t].some((c) => k.conditions.includes(c))), RECORD);
  put('medAllergy', k.allergies.join(', '), RECORD);
  const meds = k.meds.map((m) => [m.name, m.dose].filter(Boolean).join(' ')).join(', ');
  put('medsNow', meds, MEDS); put('currentMedicines', meds, MEDS);
  put('operations', [p.surgeries, p.hospitalisations, ...(k.operations ?? [])].map((x) => x?.trim()).filter(Boolean).join('. '), RECORD);
  // Read phrase by phrase: "diabetes, no cancer" is one yes and one no.
  const said = [p.familyHistory ?? '', ...(k.family ?? [])].flatMap((x) => x.split(/[,.;\n]|\bbut\b/)).filter((x) => !NOT.test(x));
  put('familyIll', FAMILY.filter(([, re]) => said.some((x) => re.test(x))).map(([t]) => t), RECORD);

  put('smoke', ({ Never: 'Never', 'Used to': 'Used to', Sometimes: 'Now', Daily: 'Now' } as Record<string, string>)[p.smoking ?? ''], PROFILE);
  put('drink', ({ Never: 'Never', Sometimes: 'Sometimes', Weekly: 'Weekly or more', Daily: 'Weekly or more' } as Record<string, string>)[p.alcohol ?? ''], PROFILE);
  put('move', p.activity, PROFILE);
  if (p.sleepHours) put('sleepHrs', String(p.sleepHours), PROFILE);
  put('dietKind', p.diet, PROFILE); put('diet', p.diet === 'Eggs' ? 'Eggetarian' : p.diet, PROFILE);
  put('occupation', p.occupation, PROFILE);
  return out;
}

/** Adds what is known to the parts still to come. An answer already there, or a part already gone through, is left as it is. */
export function fillIn(sections: SectionDef[], a: Answers, c: Ctx, known: Known): Answers {
  const out = { ...a };
  for (const s of sections) for (const f of fieldsFor({ ...s, fields: s.fields.map((x) => ({ ...x, when: undefined })) }, a, c)) {
    const k = known[f.id]; if (!k || answered(out[f.id])) continue;
    const opts = f.options?.map((o) => (typeof o === 'string' ? o : o.label));
    const fits = !opts || (Array.isArray(k.value) ? (k.value as string[]).every((x) => opts.includes(x)) : opts.includes(String(k.value)));
    if (fits) out[f.id] = k.value;
  }
  return out;
}

/** Where an answer came from, for as long as it is still the one we filled in. */
export const sourceOf = (known: Known, id: string, v: unknown): string | undefined => (known[id] && JSON.stringify(known[id].value) === JSON.stringify(v) ? known[id].from : undefined);

/** What a doctor must not read an old version of. */
const FRESH = ['medsNow', 'currentMedicines', 'medAllergy', 'periodState'];
/** Last time's answers that the app now knows better: these are filled in anew and shown again before anything is sent. */
export const movedOn = (a: Answers, known: Known): string[] => FRESH.filter((id) => known[id] && answered(a[id]) && JSON.stringify(a[id]) !== JSON.stringify(known[id].value));
