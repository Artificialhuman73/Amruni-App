import { ageFromDob } from './dates';

/**
 * Life stages from the SRS (FR-020), plus the ones men and people who skip the
 * question need. The server and the clinician console know five; the fine
 * stage travels in the profile and drives what the person sees.
 */
export type Gender = 'female' | 'male' | 'other';
export type Stage =
  | 'adolescence' | 'reproductive' | 'pregnancy' | 'postnatal' | 'perimenopause' | 'menopause' | 'ageing'
  | 'youth' | 'adult' | 'newparent' | 'midlife';
export type ServerStage = 'adolescent' | 'reproductive' | 'postpartum' | 'menopause' | 'elderly';

type StageDef = { id: Stage; label: string; desc: string };
export const STAGES: StageDef[] = [
  { id: 'adolescence', label: 'Adolescence', desc: 'First periods, a changing body, PCOS signs' },
  { id: 'reproductive', label: 'Reproductive years', desc: 'Cycles, fertility and sexual health' },
  { id: 'pregnancy', label: 'Pregnancy', desc: 'Week by week, gently guided' },
  { id: 'postnatal', label: 'After having a baby', desc: 'Recovery, feeding and low moods after birth' },
  { id: 'perimenopause', label: 'Perimenopause', desc: 'Changing cycles, sleep and hot flushes' },
  { id: 'menopause', label: 'Menopause', desc: 'Hormones, mood and bone health' },
  { id: 'youth', label: 'Growing up', desc: 'Mood, sleep, study and body changes' },
  { id: 'adult', label: 'Everyday health', desc: 'Energy, stress, weight and check-ups' },
  { id: 'newparent', label: 'New parent', desc: 'Sleep, mood and settling in with a baby' },
  { id: 'midlife', label: 'Midlife', desc: 'Heart, blood pressure, sugar and strength' },
  { id: 'ageing', label: 'Healthy ageing', desc: 'Appointments and care, kept simple' },
];
export const stageLabel = (s: Stage | null | undefined) => STAGES.find((x) => x.id === s)?.label ?? 'Everyday health';

/** The saved stage, or the nearest one that can be true of this person. An account made on the web may hold one that cannot. */
export function fittingStage(s: Stage | null | undefined, who: { gender?: Gender | null; age: number | null; cycles: boolean }): Stage {
  const ok = stagesFor(who.gender, who.age, who.cycles);
  return s && ok.some((x) => x.id === s) ? s : ok[0].id;
}

/** Only the stages that can apply to this person, so nobody reads past ones that cannot. */
export function stagesFor(gender: Gender | null | undefined, age: number | null, cycles: boolean): StageDef[] {
  const a = age ?? 30;
  const ids: Stage[] = !cycles
    ? a < 20 ? ['youth'] : a < 40 ? ['adult', 'newparent'] : a < 60 ? ['midlife', 'newparent'] : ['ageing', 'midlife']
    : a < 20 ? ['adolescence', 'reproductive', 'pregnancy', 'postnatal']
      : a < 40 ? ['reproductive', 'pregnancy', 'postnatal', 'perimenopause']
        : a < 55 ? ['perimenopause', 'menopause', 'reproductive', 'pregnancy', 'postnatal']
          : ['menopause', 'ageing', 'perimenopause'];
  if (gender === 'other' && !ids.includes('adult')) ids.push(a < 40 ? 'adult' : 'midlife');
  return ids.map((id) => STAGES.find((s) => s.id === id)!);
}

/** A starting suggestion from age, never a diagnosis. */
export function suggestStage(dob?: string | null, cycles = true, periods?: 'yes' | 'stopped' | 'never'): Stage {
  const age = ageFromDob(dob);
  if (!cycles) return age == null ? 'adult' : age < 20 ? 'youth' : age < 40 ? 'adult' : age < 60 ? 'midlife' : 'ageing';
  if (age == null) return 'reproductive';
  if (age <= 19) return 'adolescence';
  if (age >= 65) return 'ageing';
  if (periods === 'stopped' && age >= 40) return 'menopause';
  if (age <= 44) return 'reproductive';
  if (periods === 'yes' || age <= 50) return 'perimenopause';
  return 'menopause';
}

/** What the clinician console can show. Null where none of its five is true of this person. */
export function toServerStage(s: Stage): ServerStage | null {
  switch (s) {
    case 'adolescence': case 'youth': return 'adolescent';
    case 'reproductive': case 'pregnancy': return 'reproductive';
    case 'postnatal': return 'postpartum';
    case 'perimenopause': case 'menopause': return 'menopause';
    case 'ageing': return 'elderly';
    default: return null;
  }
}

/** Back from the server's five, for an account created on the web. */
export function stageFromServer(s: string | null | undefined, dob?: string | null): Stage {
  switch (s) {
    case 'adolescent': return 'adolescence';
    case 'postpartum': return 'postnatal';
    case 'elderly': return 'ageing';
    case 'menopause': { const age = ageFromDob(dob); return age != null && age <= 50 ? 'perimenopause' : 'menopause'; }
    case 'reproductive': return 'reproductive';
    default: return suggestStage(dob);
  }
}

export type GoalId = 'cycle' | 'conceive' | 'pcos' | 'mental' | 'weight' | 'learn' | 'yoga' | 'family' | 'student' | 'doctor';
type GoalDef = { id: GoalId; label: string; desc: string; cycles?: boolean; adult?: boolean };
export const GOALS: GoalDef[] = [
  { id: 'cycle', label: 'Track my cycle', desc: 'Periods and predictions', cycles: true },
  { id: 'mental', label: 'Feel better', desc: 'Mood, stress and support' },
  { id: 'doctor', label: 'Talk to a doctor', desc: 'Video or chat, from home' },
  { id: 'pcos', label: 'PCOD / PCOS', desc: 'Signs and a specialist', cycles: true },
  { id: 'conceive', label: 'Trying to conceive', desc: 'Fertile window', cycles: true, adult: true },
  { id: 'weight', label: 'Weight', desc: 'Log and see the trend' },
  { id: 'yoga', label: 'Yoga and nutrition', desc: 'Guided programs' },
  { id: 'student', label: 'Cope with studies', desc: 'Exams, sleep and stress' },
  { id: 'learn', label: 'Understand my body', desc: 'Short, plain reading' },
  { id: 'family', label: 'Care for family', desc: 'Help someone else stay well' },
];
export const goalsFor = (cycles: boolean, age: number | null, stage: Stage, student = false) => GOALS.filter((g) =>
  (!g.cycles || cycles) && (!g.adult || (age ?? 30) >= 18)
  && !(['menopause', 'ageing'].includes(stage) && ['cycle', 'conceive', 'pcos'].includes(g.id))
  && !(stage === 'pregnancy' && ['cycle', 'conceive'].includes(g.id))
  // Offered to anyone who said they study, and to everyone of school age.
  && (g.id !== 'student' || (student && (age ?? 20) <= 35) || (age != null && age < 18)));

/** What a set of goals switches on. Choosing a goal is the opt-in; each stays one switch to turn off. */
export function settingsFromGoals(stage: Stage, goals: GoalId[]) {
  return { pregnancyMode: stage === 'pregnancy', conceiveMode: goals.includes('conceive'), weightTracking: goals.includes('weight') || stage === 'pregnancy' };
}
