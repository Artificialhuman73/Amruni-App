import { AYURVEDA, HOMEOPATHY } from './intake';
import { COUNSELLING } from './counselling';

/**
 * Case-history questions, from the clinical questionnaire the owner supplied.
 * A form is universal sections (safety, complaint, background) around one
 * specialty module. Question sets are a starting point for clinicians to
 * review, not a validated instrument; bump VERSION when wording changes, since
 * each submission records which version was asked.
 */
export const VERSION = '2026-12';
export type Answers = Record<string, unknown>;
export type Ctx = { cycles: boolean; gender: string | null; age: number | null; periods?: string };
export type Kind = 'text' | 'long' | 'choice' | 'multi' | 'scale' | 'bool' | 'number' | 'date' | 'dates' | 'files' | 'bmi';
export type Option = string | { label: string; trait?: string; dosha?: string };
export type FieldDef = {
  id: string; kind: Kind; label: string; sub?: string; hint?: string; placeholder?: string; options?: Option[]; exclusive?: string;
  /** Choices offered only where cycle questions apply. */
  cycleOptions?: string[]; min?: number; max?: number;
  /** For a number: how far apart the rows of its wheel are, and where the wheel waits before it is rolled. */
  step?: number; rest?: number; ends?: [string, string]; unit?: string; optional?: boolean; required?: boolean; when?: (a: Answers, c: Ctx) => boolean;
};
export type SectionDef = {
  id: string; title: string; note?: string; fields: FieldDef[]; sensitive?: boolean; gated?: boolean;
  gate?: { title?: string; body?: string; who?: string; enter?: string; skip?: string }; when?: (a: Answers, c: Ctx) => boolean; urgent?: boolean;
};
export type FormDef = { id: string; label: string; specialties: string[]; minutes: number; intro: string; sections: SectionDef[]; bilingual?: boolean };

const NONE = 'None of these';
const has = (a: Answers, id: string, v: string) => Array.isArray(a[id]) && (a[id] as string[]).includes(v);
const any = (a: Answers, id: string) => Array.isArray(a[id]) && (a[id] as string[]).some((x) => x !== NONE);
const multi = (id: string, label: string, options: string[], x: Partial<FieldDef> = {}): FieldDef => ({ id, kind: 'multi', label, options: [...options, NONE], exclusive: NONE, ...x });
const choice = (id: string, label: string, options: string[], x: Partial<FieldDef> = {}): FieldDef => ({ id, kind: 'choice', label, options, ...x });
const yes = (id: string, label: string, x: Partial<FieldDef> = {}): FieldDef => ({ id, kind: 'bool', label, ...x });
const long = (id: string, label: string, x: Partial<FieldDef> = {}): FieldDef => ({ id, kind: 'long', label, ...x });
const num = (id: string, label: string, min: number, max: number, x: Partial<FieldDef> = {}): FieldDef => ({ id, kind: 'number', label, min, max, optional: true, ...x });
const scale = (id: string, label: string, ends: [string, string], x: Partial<FieldDef> = {}): FieldDef => ({ id, kind: 'scale', label, min: 0, max: 10, ends, ...x });

/* ───────────── shared around every specialty ───────────── */

const safety = (extra: string[] = []): SectionDef => ({
  id: 'safety', title: 'First, is this an emergency?', note: 'These need care now, not a booked visit.', urgent: true,
  fields: [multi('redFlags', 'Is any of this happening right now?', [...extra, 'Severe trouble breathing', 'Severe chest pain', 'Fainting or passing out', 'Sudden weakness, face drooping or slurred speech', 'Heavy bleeding that does not stop', 'A severe allergic reaction', 'A serious injury', 'Thoughts of ending my life'], { required: true }),
    long('otherProblem', 'What problem are you experiencing?', { when: (a) => has(a, 'redFlags', NONE), placeholder: 'Describe it in your own words' })],
});
const complaint: SectionDef = {
  id: 'complaint', title: 'What brings you here',
  fields: [
    long('complaint', 'What is troubling you most?', { placeholder: 'In your own words', required: true }),
    choice('duration', 'How long has it been?', ['Less than a week', 'One to four weeks', 'One to six months', 'More than six months'], { required: true }),
    choice('onset', 'How did it begin?', ['Suddenly', 'Slowly', 'Not sure']),
    choice('progress', 'Which way is it going?', ['Getting worse', 'About the same', 'Getting better', 'Comes and goes']),
    yes('before', 'Has it happened before?'),
    scale('severity', 'How bad is it at its worst?', ['Barely there', 'Worst ever']),
    long('worse', 'What makes it worse?', { optional: true }),
    long('better', 'What makes it better?', { optional: true }),
    multi('affects', 'Does it get in the way of anything?', ['Sleep', 'Work or studies', 'Housework', 'Time with people'], { optional: true }),
  ],
};
const pain: SectionDef = {
  id: 'pain', title: 'Pain', fields: [
    yes('hasPain', 'Is there pain?', { required: true }),
    { id: 'painWhere', kind: 'text', label: 'Where?', when: (a) => a.hasPain === true },
    choice('painKind', 'What does it feel like?', ['Sharp', 'Dull', 'Burning', 'Stabbing', 'Pressure', 'Cramping', 'Throbbing'], { when: (a) => a.hasPain === true }),
    scale('painScore', 'How strong?', ['No pain', 'Worst pain'], { when: (a) => a.hasPain === true }),
    { id: 'painSpread', kind: 'text', label: 'Does it spread anywhere?', optional: true, when: (a) => a.hasPain === true },
  ],
};
const background: SectionDef = {
  id: 'background', title: 'Your background', note: 'What is already in your health record is filled in for you. Take out anything you would rather not share.',
  fields: [
    multi('illnesses', 'Have you ever had any of these?', ['Diabetes', 'High blood pressure', 'Heart disease', 'Asthma or COPD', 'Thyroid problem', 'Kidney disease', 'Liver disease', 'Cancer', 'Epilepsy or stroke', 'Mental health condition', 'Autoimmune disease', 'TB or another long infection']),
    long('medsNow', 'What are you taking now?', { optional: true, hint: 'Tablets, vitamins, herbal, ayurvedic or homeopathic. The strip is fine if you do not know the name.' }),
    long('medAllergy', 'Any medicine or food that gave you a reaction?', { optional: true }),
    long('operations', 'Operations or hospital stays?', { optional: true }),
    multi('familyIll', 'Does anyone in your close family have these?', ['Diabetes', 'High blood pressure', 'Heart disease', 'Cancer', 'Thyroid problem', 'Mental health condition', 'Kidney disease']),
  ],
};
const lifestyle: SectionDef = {
  id: 'lifestyle', title: 'Everyday life', fields: [
    choice('smoke', 'Smoking or tobacco', ['Never', 'Used to', 'Now']), choice('drink', 'Alcohol', ['Never', 'Sometimes', 'Weekly or more']),
    num('sleepHrs', 'Sleep on most nights', 0, 24, { unit: 'hours', step: 0.5, rest: 7 }), choice('move', 'How active are you?', ['Mostly sitting', 'A little', 'Moderate', 'Very active']),
    scale('stressNow', 'Stress these days', ['Settled', 'Overwhelming']),
  ],
};
const tests = (options: string[]): SectionDef => ({
  id: 'tests', title: 'Tests and reports', fields: [
    multi('testsDone', 'Have you had any of these lately?', options, { optional: true }),
    { id: 'testsNote', kind: 'long', label: 'What did they show, if you know?', optional: true, when: (a) => any(a, 'testsDone') },
    { id: 'reports', kind: 'files', label: 'Add reports to your record', optional: true, hint: 'A photo or PDF. You choose what the doctor sees when you book.' },
  ],
});

/** The last few cycles, asked only when they are irregular: the owner's rule, and what a gynaecologist asks first. */
const cycles: SectionDef = {
  id: 'cycles', title: 'Your periods', when: (_a, c) => c.cycles, fields: [
    choice('periodState', 'How are they these days?', ['Regular', 'Irregular', 'Stopped', 'Pregnant now', 'Never started'], { required: true }),
    { id: 'lmp', kind: 'date', label: 'First day of your last period', optional: true, when: (a) => a.periodState !== 'Never started' },
    { id: 'irregularDates', kind: 'dates', label: 'When did your last few periods start?', hint: 'Three to six dates, as close as you remember. This helps most when they are irregular.', max: 6, optional: true, when: (a) => a.periodState === 'Irregular' },
    num('cycleLen', 'Days from one period to the next', 10, 120, { unit: 'days', rest: 28, when: (a) => a.periodState === 'Regular' }),
    num('bleedDays', 'Days of bleeding', 1, 30, { unit: 'days', rest: 5, when: (a) => ['Regular', 'Irregular'].includes(String(a.periodState)) }),
    multi('periodSigns', 'Do any of these happen?', ['Heavy bleeding', 'Clots', 'Severe cramps', 'Bleeding between periods', 'Bleeding after sex', 'Low mood before a period', 'Headaches', 'Breast pain'], { when: (a) => !['Never started', 'Pregnant now'].includes(String(a.periodState)) }),
    num('menarche', 'Age at your first period', 7, 25, { unit: 'years', rest: 13, when: (a) => a.periodState !== 'Never started' }),
  ],
};

const wrap = (specialty: SectionDef[], o: { flags?: string[]; pain?: boolean; tests?: string[]; cycles?: boolean; light?: boolean } = {}): SectionDef[] => [
  safety(o.flags), complaint, ...(o.pain === false ? [] : [pain]), ...specialty, ...(o.cycles ? [{ ...cycles, title: 'Periods and pregnancy' }] : []),
  background, ...(o.light ? [] : [lifestyle]), tests(o.tests ?? ['Blood test', 'Urine test', 'X-ray', 'Ultrasound', 'CT or MRI', 'ECG']),
];

/* ───────────── specialty modules ───────────── */

export const GENERAL: FormDef = {
  id: 'general', label: 'General health', specialties: ['General Medicine', 'General Physician', 'Paediatrics', 'Dermatology', 'Endocrinology', 'Neurology', 'Gastroenterology', 'ENT', 'Dentistry'], minutes: 6,
  intro: 'What a doctor asks in the first ten minutes, done at your own pace.', sections: wrap([], { cycles: true }),
};
const GYNAE: FormDef = {
  id: 'gynaecology', label: 'Gynaecology', specialties: ['Gynaecology', 'Pregnancy', 'Fertility', 'Menopause', 'Obstetrics'], minutes: 8,
  intro: 'Periods, pregnancy and pelvic health. Skip anything you would rather say in person.',
  sections: [
    safety(['Heavy bleeding while pregnant', 'Severe belly pain while pregnant', 'Baby moving much less than usual']), complaint, pain, cycles,
    { id: 'pregnancy', title: 'Pregnancy', fields: [
      yes('everPregnant', 'Have you ever been pregnant?'),
      num('pregnancies', 'How many times?', 1, 20, { when: (a) => a.everPregnant === true }), num('births', 'How many births?', 0, 20, { rest: 1, when: (a) => a.everPregnant === true }),
      multi('pregHistory', 'Did any of these happen?', ['Miscarriage', 'Stillbirth', 'Ectopic pregnancy', 'Caesarean', 'Diabetes in pregnancy', 'High blood pressure in pregnancy', 'Low mood after birth'], { when: (a) => a.everPregnant === true }),
      yes('trying', 'Are you trying to conceive?', { optional: true }),
      choice('tryingFor', 'For how long?', ['Less than 6 months', '6 to 12 months', 'More than a year'], { when: (a) => a.trying === true }),
      multi('fertilityCare', 'Have you had any of these?', ['Fertility tests', 'Medicines to ovulate', 'IUI', 'IVF', 'Partner tested'], { when: (a) => a.trying === true }),
    ] },
    { id: 'pelvic', title: 'Pelvic and breast health', sensitive: true, fields: [
      multi('pelvicSigns', 'Have you noticed any of these?', ['Pelvic pain', 'Unusual discharge', 'Unusual smell', 'Itching', 'Burning', 'Dryness', 'Pain during sex', 'Trouble passing urine', 'Leaking urine']),
      choice('contraception', 'Contraception', ['None', 'Condoms', 'Pills', 'Copper T or IUD', 'Injection or implant', 'Sterilisation', 'Rather say in person'], { optional: true }),
      multi('breastSigns', 'Any changes in your breasts?', ['A lump', 'Pain', 'Nipple discharge', 'Skin changes']),
    ] },
    { id: 'menopause', title: 'Around menopause', when: (a, c) => a.periodState === 'Stopped' || (c.age ?? 0) >= 40, fields: [
      multi('menoSigns', 'Which of these are you living with?', ['Hot flushes', 'Night sweats', 'Broken sleep', 'Mood changes', 'Brain fog', 'Joint pain', 'Dryness', 'Low desire']),
    ] },
    background, tests(['Pelvic ultrasound', 'Thyroid test', 'Haemoglobin', 'Pap smear or HPV test', 'Mammogram', 'Hormone tests']),
  ],
};
const PULMO: FormDef = {
  id: 'pulmonology', label: 'Breathing and lungs', specialties: ['Pulmonology'], minutes: 7, intro: 'Cough, breath and the air around you.',
  sections: wrap([
    { id: 'breath', title: 'Cough and breathing', fields: [
      choice('cough', 'Do you have a cough?', ['No', 'Dry', 'With phlegm'], { required: true }),
      choice('sputum', 'What colour is the phlegm?', ['Clear or white', 'Yellow or green', 'Brown', 'With blood'], { when: (a) => a.cough === 'With phlegm' }),
      multi('breathless', 'When do you feel breathless?', ['At rest', 'Climbing stairs or walking', 'Lying flat', 'At night']),
      multi('breathSigns', 'Do you also have any of these?', ['Wheezing', 'Tight chest', 'Fever', 'Weight loss', 'Night sweats']),
      multi('triggers', 'What sets it off?', ['Dust', 'Smoke', 'Perfume', 'Cold air', 'Exercise', 'Season change']),
    ] },
    { id: 'lungPast', title: 'Before now', fields: [
      multi('lungHistory', 'Have you ever had any of these?', ['Asthma', 'COPD', 'Pneumonia', 'TB', 'COVID', 'Blood clot in the lung', 'Lung surgery', 'ICU stay']),
      multi('exposure', 'Are you often around any of these?', ['Someone else smoking', 'Dust or silica', 'Chemicals or fumes', 'Kitchen smoke', 'Mould', 'Birds or farm animals']),
      num('cigs', 'If you smoke, how many a day?', 0, 100, { rest: 5 }),
      multi('sleepBreath', 'While you sleep', ['Loud snoring', 'Someone has seen you stop breathing', 'Morning headache', 'Sleepy in the day']),
    ] },
  ], { flags: ['Coughing up a lot of blood', 'Blue lips or fingertips'], tests: ['Chest X-ray', 'CT scan', 'Lung function test', 'Sputum test', 'Oxygen reading'] }),
};
const CARDIO: FormDef = {
  id: 'cardiology', label: 'Heart', specialties: ['Cardiology'], minutes: 7, intro: 'Chest, heartbeat and the things that raise risk.',
  sections: wrap([
    { id: 'chest', title: 'Your chest', fields: [
      yes('chestPain', 'Do you get chest pain or tightness?', { required: true }),
      choice('chestFeel', 'What is it like?', ['Pressure', 'Tightness', 'Heaviness', 'Sharp', 'Burning'], { when: (a) => a.chestPain === true }),
      multi('chestSpread', 'Does it spread?', ['Arm', 'Jaw', 'Back'], { when: (a) => a.chestPain === true }),
      yes('chestEffort', 'Does it come with effort and ease with rest?', { when: (a) => a.chestPain === true }),
      multi('chestWith', 'What comes with it?', ['Sweating', 'Nausea', 'Breathlessness', 'Dizziness'], { when: (a) => a.chestPain === true }),
      multi('heartSigns', 'Do you notice any of these?', ['Racing heart', 'Skipped or uneven beats', 'Fainting', 'Nearly fainting', 'Swollen legs', 'Breathless lying down', 'Waking up breathless']),
    ] },
    { id: 'risk', title: 'Risk', fields: [
      multi('heartRisk', 'Do any of these apply?', ['High blood pressure', 'Diabetes', 'High cholesterol', 'Smoking', 'Earlier heart attack', 'Earlier stroke', 'Poor circulation in the legs']),
      yes('familyHeart', 'Heart disease in a parent, brother or sister before 60?'),
      { id: 'bp', kind: 'text', label: 'Last blood pressure reading', placeholder: '120/80', optional: true }, { id: 'bmi', kind: 'bmi', label: 'Height and weight', optional: true },
    ] },
  ], { flags: ['Chest pain spreading to the arm, jaw or back'], pain: false, tests: ['ECG', 'Echo', 'Treadmill test', 'Holter', 'Cholesterol', 'Angiogram'] }),
};
const URO: FormDef = {
  id: 'urology', label: 'Urinary and kidney', specialties: ['Urology', 'Nephrology'], minutes: 6, intro: 'Everyday questions for a urologist. Nothing here is unusual to them.',
  sections: wrap([
    { id: 'urine', title: 'Passing urine', fields: [
      multi('urineSigns', 'Which of these do you have?', ['Going very often', 'Sudden urge', 'Burning', 'Hard to start', 'Weak stream', 'Stops and starts', 'Not feeling empty', 'Dribbling', 'Blood in urine', 'Leaking'], { required: true }),
      num('nights', 'How many times do you wake at night to go?', 0, 20),
      multi('stones', 'Kidney stones', ['Had stones before', 'Pain in the side or back', 'Pain moving to the groin', 'Stone surgery before']),
      yes('uroFever', 'Fever or chills with it?'),
    ] },
    { id: 'male', title: "Men's health", sensitive: true, when: (_a, c) => c.gender === 'male', fields: [
      multi('maleSigns', 'Is any of this a concern?', ['Difficulty with erections', 'Low desire', 'Ejaculation problems', 'Pain or discharge', 'Pain or swelling in a testicle', 'A lump', 'Fertility'], { optional: true }),
      multi('prostate', 'Prostate checks before?', ['Examination', 'PSA blood test', 'Scan'], { optional: true, when: (_a, c) => (c.age ?? 0) >= 40 }),
    ] },
  ], { flags: ['Cannot pass urine at all', 'Sudden severe pain in a testicle'], tests: ['Urine test', 'Ultrasound', 'Kidney function', 'PSA', 'CT scan'] }),
};
const ORTHO: FormDef = {
  id: 'orthopaedics', label: 'Bones and joints', specialties: ['Orthopaedics', 'Physiotherapy', 'Rheumatology'], minutes: 6, intro: 'Where it hurts, how it started and what it stops you doing.',
  sections: wrap([
    { id: 'joint', title: 'The injury or joint', fields: [
      multi('jointWhere', 'Where is it?', ['Neck', 'Shoulder', 'Elbow', 'Wrist or hand', 'Upper back', 'Lower back', 'Hip', 'Knee', 'Ankle or foot'], { required: true }),
      yes('injury', 'Did it start with an injury?'), { id: 'injuryHow', kind: 'text', label: 'What happened?', when: (a) => a.injury === true },
      multi('jointSigns', 'What do you notice?', ['Swelling', 'Bruising', 'Stiffness', 'Weakness', 'Numbness', 'Tingling', 'Pain at night', 'Less movement']),
      multi('hard', 'What has become hard?', ['Walking', 'Stairs', 'Standing', 'Sitting', 'Lifting', 'Dressing or bathing']),
      multi('orthoTried', 'What have you tried?', ['Physiotherapy', 'Injections', 'Surgery', 'Pain tablets', 'A belt or brace']),
    ] },
  ], { flags: ['A bone looks out of place', 'New loss of bladder or bowel control', 'New numbness between the legs'], tests: ['X-ray', 'MRI', 'CT scan', 'Vitamin D', 'Bone density'] }),
};
const EYE: FormDef = {
  id: 'ophthalmology', label: 'Eyes', specialties: ['Ophthalmology'], minutes: 5, intro: 'Vision and comfort, one eye or both.',
  sections: wrap([
    { id: 'vision', title: 'Your eyes', fields: [
      choice('whichEye', 'Which eye?', ['Left', 'Right', 'Both'], { required: true }),
      multi('visionSigns', 'Has your vision changed?', ['Blurred far away', 'Blurred up close', 'Double', 'Floaters', 'Flashes', 'A shadow or curtain']),
      multi('eyeSigns', 'How do they feel?', ['Pain', 'Redness', 'Itching', 'Discharge', 'Dryness', 'Light hurts', 'Tired eyes', 'Headache']),
      multi('eyePast', 'Have you had any of these?', ['Glasses', 'Contact lenses', 'Eye surgery', 'Cataract', 'Glaucoma', 'Retina problem', 'Eye injury']),
    ] },
  ], { flags: ['Sudden loss of vision', 'A chemical in the eye', 'Severe eye pain', 'A curtain or shadow across my sight'], pain: false, tests: ['Eye test', 'Eye pressure', 'Retina photo', 'Blood sugar'] }),
};
const PSYCH: FormDef = {
  id: 'psychiatry', label: 'Psychiatric consultation', specialties: ['Mental Health', 'Psychiatry', 'Psychology'], minutes: 8, intro: 'So your first conversation can start with you. Skip anything you would rather say aloud.',
  sections: [
    { ...safety(['Someone is hurting me, or I feel unsafe', 'I might act on thoughts of harming myself']), sensitive: true }, complaint,
    { id: 'mood', title: 'Mood and worry', sensitive: true, fields: [
      multi('moodSigns', 'Which have been around lately?', ['Sadness most days', 'No interest in things', 'Hopelessness', 'Feeling worthless', 'Guilt', 'Irritability', 'Mood swings']),
      multi('worrySigns', 'And worry?', ['Worry I cannot stop', 'Restlessness', 'Panic attacks', 'Racing heart', 'Sweating or trembling', 'Avoiding places or people']),
      multi('sleepSigns', 'How is sleep?', ['Hard to fall asleep', 'Waking in the night', 'Waking too early', 'Sleeping too much', 'Nightmares']),
      multi('thinking', 'Thinking', ['Forgetting things', 'Hard to concentrate', 'Hard to decide', 'Racing thoughts']),
    ] },
    { id: 'more', title: 'A few more', note: 'Every psychiatrist asks these. A yes is information, not a label.', sensitive: true, fields: [
      multi('highSigns', 'Have there been days when you had any of these, far more than usual?', ['Very high energy', 'Little need for sleep', 'Talking very fast', 'Unusual confidence', 'Risky decisions'], { optional: true }),
      multi('unusual', 'Have you experienced any of these?', ['Hearing voices others do not', 'Seeing things others do not', 'Feeling watched or followed'], { optional: true }),
      choice('harmPast', 'Have you ever hurt yourself on purpose?', ['No', 'In the past', 'Recently', 'Rather say in person'], { optional: true }),
      multi('support', 'Who is around you?', ['Partner', 'Parents', 'Children', 'Friends', 'I live alone'], { optional: true }),
      long('earlierHelp', 'Counselling or medicines before?', { optional: true }),
    ] },
    background, lifestyle,
  ],
};
const NUTRITION: FormDef = {
  id: 'nutrition', label: 'Food and nutrition', specialties: ['Nutrition', 'Dietetics', 'Nutrition & Dietetics'], minutes: 6, intro: 'What you eat now, honestly. A good plan starts from your kitchen, not a chart.',
  sections: [
    safety(), { id: 'goal', title: 'What would you like?', fields: [
      multi('foodGoals', 'Pick what matters to you', ['Lose weight', 'Gain weight', 'Manage sugar', 'Manage blood pressure', 'PCOS', 'Pregnancy or feeding', 'More energy', 'Better digestion', 'Eat better generally'], { required: true, cycleOptions: ['PCOS', 'Pregnancy or feeding'] }),
      { id: 'bmi', kind: 'bmi', label: 'Height and weight', optional: true }, choice('weightTrend', 'Your weight in the last six months', ['Going up', 'Steady', 'Going down', 'Not sure']),
    ] },
    { id: 'eating', title: 'A usual day', fields: [
      choice('dietKind', 'Your food', ['Vegetarian', 'Eggs', 'Non-vegetarian', 'Vegan', 'Jain'], { required: true }),
      long('breakfast', 'Breakfast, and when', { optional: true }), long('lunch', 'Lunch, and when', { optional: true }), long('dinner', 'Dinner, and when', { optional: true }), long('snacks', 'Snacks, tea and coffee', { optional: true }),
      num('water', 'Glasses of water a day', 0, 40, { rest: 8 }), choice('outside', 'Food from outside', ['Rarely', 'Weekly', 'Most days']),
      { id: 'avoidFood', kind: 'text', label: 'Foods you avoid or react to', optional: true },
      multi('gut', 'Digestion', ['Acidity', 'Bloating', 'Constipation', 'Loose motions']),
      yes('foodWorry', 'Do thoughts about food or weight take over your day?', { optional: true, hint: 'If so, tell your nutritionist. The plan should make this lighter, not heavier.' }),
    ] }, { ...cycles, title: 'Your periods' }, background, lifestyle, tests(['Blood sugar or HbA1c', 'Cholesterol', 'Thyroid', 'Haemoglobin or iron', 'Vitamin D', 'Vitamin B12']),
  ],
};
const REIKI: FormDef = {
  id: 'reiki', label: 'Reiki', specialties: ['Reiki', 'Holistic Healing', 'Holistic healing'], minutes: 4, intro: 'Reiki is a complementary relaxation practice. It sits beside medical care and never replaces it.',
  sections: [
    safety(), { id: 'goals', title: 'What would you like from it?', fields: [
      multi('reikiGoals', 'Pick what fits', ['Less stress', 'Relaxation', 'Better sleep', 'Emotional wellbeing', 'A quiet moment for me'], { required: true }), long('reikiWhy', 'Anything you want the practitioner to know?', { optional: true }),
    ] },
    { id: 'now', title: 'How are you these days?', fields: [scale('stressNow', 'Stress', ['Settled', 'Overwhelming']), scale('energyNow', 'Energy', ['Empty', 'Full']), choice('sleepNow', 'Sleep', ['Good', 'Broken', 'Poor'])] },
    { id: 'care', title: 'Your safety and comfort', fields: [
      { id: 'treatment', kind: 'long', label: 'Medical treatment you are having now', optional: true }, { id: 'limits', kind: 'text', label: 'Any position or movement that hurts?', optional: true },
      yes('pregNow', 'Are you pregnant?', { when: (_a, c) => c.cycles }),
      choice('touch', 'Would you like a session with touch?', ['No touch please', 'Light touch is fine', 'Decide on the day'], { required: true, hint: 'You can stop at any time, without a reason.' }),
      { id: 'avoidAreas', kind: 'text', label: 'Areas to avoid', optional: true },
    ] },
  ],
};
const YOGA: FormDef = {
  id: 'yoga', label: 'Yoga', specialties: ['Yoga'], minutes: 4, intro: 'So your teacher can choose what is safe for your body.',
  sections: [
    safety(['Chest pain or fainting when I exercise']), { id: 'goals', title: 'What are you hoping for?', fields: [
      multi('yogaGoals', 'Pick what fits', ['Flexibility', 'Strength', 'Less stress', 'Healthy weight', 'Better sleep', 'General health', 'Recovery'], { required: true }),
      choice('yogaBefore', 'Have you done yoga before?', ['Never', 'A little', 'Regularly']), choice('move', 'How active are you?', ['Mostly sitting', 'A little', 'Moderate', 'Very active']),
    ] },
    { id: 'body', title: 'Your body', fields: [
      multi('sore', 'Trouble with any of these?', ['Back', 'Neck', 'Knees', 'Shoulders', 'Balance', 'Dizziness', 'Loose joints']),
      multi('yogaSafety', 'Do any of these apply?', ['Heart condition', 'Breathing condition', 'Surgery in the last 6 months', 'High blood pressure', 'Osteoporosis', 'A neurological condition', 'A doctor told me to limit exercise'], { required: true }),
      choice('pregState', 'Pregnancy', ['Not now', 'Pregnant', 'Gave birth in the last 6 months'], { when: (_a, c) => c.cycles }),
      { id: 'yogaNote', kind: 'long', label: 'Anything else your teacher should know?', optional: true },
    ] },
  ],
};
// These two forms came over from the web app, where only women could reach them.
const CYCLE_FIELDS = new Set(['menstrual', 'menstrualNotes', 'cycleRegularity', 'flow', 'cyclePain', 'gynaeNotes']);
const legacy = (f: { id: string; label: string; specialty: string; minutes: number; intro: string; sections: unknown }, label: string, specialties: string[], front: SectionDef[] = []): FormDef =>
  ({ id: f.id, label, specialties, minutes: f.minutes, intro: f.intro, sections: [...front, ...(f.sections as SectionDef[]).map((s) => ({ ...s, fields: s.fields.map((x) => (CYCLE_FIELDS.has(x.id) ? { ...x, when: (a: Answers, c: Ctx) => c.cycles && (!x.when || x.when(a, c)) } : x)) }))] });

export const FORMS: FormDef[] = [
  GENERAL, GYNAE, PSYCH, NUTRITION, CARDIO, PULMO, ORTHO, URO, EYE,
  legacy(HOMEOPATHY, 'Homeopathy', ['Homeopathy'], [safety()]), legacy(AYURVEDA, 'Ayurveda', ['Ayurveda'], [safety()]), YOGA, REIKI,
  { ...legacy(COUNSELLING, 'Samadhana counselling', ['Counselling', 'Samadhana']), bilingual: true },
];
export const formById = (id?: string) => FORMS.find((f) => f.id === id);
/** The right form for a doctor's specialty; anything unmapped gets the universal history. */
export function formForSpecialty(s?: string | null, cycles = true): FormDef {
  const t = (s ?? '').trim().toLowerCase();
  // The gynaecology form asks about periods and pregnancy, so someone those cannot apply to gets the general one.
  if (!cycles && /gynae|fertil|pregnan|menopaus/.test(t)) return GENERAL;
  return FORMS.find((f) => f.specialties.some((x) => x.toLowerCase() === t)) ?? FORMS.find((f) => f.specialties.some((x) => t.includes(x.toLowerCase()))) ?? GENERAL;
}
export const sectionsFor = (f: FormDef, a: Answers, c: Ctx) => f.sections.filter((s) => (!s.when || s.when(a, c)) && s.fields.some((x) => !x.when || x.when(a, c)));
export const fieldsFor = (s: SectionDef, a: Answers, c: Ctx) => s.fields.filter((x) => !x.when || x.when(a, c))
  .map((x) => (c.cycles ? x : { ...x, placeholder: x.placeholder?.replace(/,? (?:before or )?during your period/, ''), options: x.options?.filter((o) => !x.cycleOptions?.includes(optionLabel(o)) && optionLabel(o) !== 'After childbirth') }));
export const optionLabel = (o: Option) => (typeof o === 'string' ? o : o.label);
export const answered = (v: unknown) => (Array.isArray(v) ? v.length > 0 : typeof v === 'string' ? v.trim().length > 0 : v != null);
export const showAnswer = (v: unknown): string => (v === true ? 'Yes' : v === false ? 'No' : Array.isArray(v) ? v.join(', ') : v && typeof v === 'object' ? Object.values(v).join(' · ') : String(v ?? ''));
export const redFlagged = (a: Answers) => any(a, 'redFlags');
export const selfHarmFlag = (a: Answers) => has(a, 'redFlags', 'Thoughts of ending my life') || has(a, 'redFlags', 'I might act on thoughts of harming myself') || a.srq17 === true || a.harmPast === 'Recently';
export const unsafeFlag = (a: Answers) => has(a, 'redFlags', 'Someone is hurting me, or I feel unsafe');
/** What a part's own answers call for right now. Help comes before the next question, not after the form is sent. */
export type Danger = 'medical' | 'harm' | 'unsafe';
export function dangerIn(s: SectionDef, a: Answers): Danger | null {
  const own: Answers = Object.fromEntries(s.fields.filter((f) => f.id in a).map((f) => [f.id, a[f.id]]));
  if (selfHarmFlag(own)) return 'harm';
  if (unsafeFlag(own)) return 'unsafe';
  return s.urgent && redFlagged(own) ? 'medical' : null;
}

/** Answers that are only true on the day: never carried to another visit, always asked again. */
const DATED = /^(redFlags|otherProblem|lmp|pregNow|pregState|harmPast|srq\d+)$/;
/** Last time's answers for a new visit, without the ones that go out of date. */
export const carryOver = (a: Answers): Answers => Object.fromEntries(Object.entries(a).filter(([k]) => !DATED.test(k) && k !== '_version'));
/** The parts to ask again before last time's answers can be sent. */
export const askAgain = (f: FormDef, a: Answers, c: Ctx): string[] => sectionsFor(f, a, c).filter((s) => fieldsFor(s, a, c).some((x) => DATED.test(x.id))).map((s) => s.id);
