/** From what someone feels to who should see them. It routes; it never names a condition. */
export type Concern = { id: string; label: string; also?: string; spec: string; second?: string; cycles?: boolean; check?: string; first?: string; firstMen?: string; words?: string };
/** The same list without anything that cannot apply: no periods, pregnancy or gynaecology for someone they do not fit. */
export const concernsFor = (cycles: boolean) => TRIAGE.map((g) => ({ ...g, title: !cycles && g.title === 'Periods and hormones' ? 'Starting a family' : g.title, items: g.items.filter((i) => !i.cycles || cycles)
  .map((i) => (cycles ? i : { ...i, spec: i.spec === 'Gynaecology' ? 'General medicine' : i.spec, second: i.second === 'Gynaecology' ? undefined : i.second })) })).filter((g) => g.items.length);
export const NOW = [
  'Chest pain, or pain spreading to the arm or jaw', 'Struggling to breathe', 'Face drooping, an arm gone weak, or slurred speech', 'Fainting, or a fit',
  'Bleeding that soaks a pad in an hour', 'In pregnancy: bleeding, severe headache, or the baby moving less', 'Thoughts of ending your life, or of harming your baby',
];
export const TRIAGE: { title: string; items: Concern[] }[] = [
  { title: 'Periods and hormones', items: [
    { id: 'periods', label: 'Irregular, heavy or painful periods', spec: 'Gynaecology', cycles: true, words: 'cramps flow bleeding pcos', first: 'Bring your last three period dates. Track can show them.' },
    { id: 'pcos', label: 'PCOS or PCOD', spec: 'Gynaecology', second: 'Nutrition', cycles: true, words: 'hair acne weight', check: 'pcos' },
    { id: 'discharge', label: 'Itching, discharge or pain in intimate areas', spec: 'Gynaecology', cycles: true, words: 'white smell sex vaginal' },
    { id: 'conceive', label: 'Trying to have a baby', spec: 'Fertility', second: 'Gynaecology', words: 'infertility sperm ivf' },
    { id: 'pregnant', label: 'Pregnancy care', spec: 'Pregnancy', cycles: true, words: 'scan antenatal vomiting' },
    { id: 'menopause', label: 'Hot flushes, night sweats, periods stopping', spec: 'Menopause', second: 'Gynaecology', cycles: true, words: 'flash perimenopause dry', check: 'menopause' },
  ] },
  { title: 'Mind and mood', items: [
    { id: 'low', label: 'Low, tearful or losing interest', spec: 'Mental Health', words: 'sad depression depressed cry', check: 'phq9' },
    { id: 'worry', label: 'Worry, panic or racing thoughts', spec: 'Mental Health', words: 'anxiety anxious fear stress', check: 'gad7' },
    { id: 'postnatal', label: 'Not feeling like myself after a baby', spec: 'Mental Health', second: 'Gynaecology', cycles: true, words: 'postpartum postnatal bonding', check: 'epds' },
    { id: 'sleep', label: 'Trouble sleeping', spec: 'Mental Health', second: 'General medicine', words: 'insomnia tired snore' },
    { id: 'study', label: 'Exam or study pressure', spec: 'Mental Health', words: 'student college marks', check: 'dass21' },
    { id: 'trauma', label: 'Something frightening that stays with me', spec: 'Mental Health', words: 'trauma accident violence abuse flashback', check: 'pcl5', first: 'If you are in danger at home, call 112, or the women’s helpline on 181.', firstMen: 'If you are in danger at home, call 112.' },
  ] },
  { title: 'Body', items: [
    { id: 'urine', label: 'Burning, leaking or going too often', spec: 'Urology', second: 'Gynaecology', words: 'urine pee uti bladder kidney', first: 'Fever with back pain along with this needs a doctor today.' },
    { id: 'heart', label: 'Blood pressure, palpitations or breathlessness', spec: 'Cardiology', words: 'bp heart cholesterol', first: 'Write down your last few BP readings.' },
    { id: 'weight', label: 'Weight, food or diabetes', spec: 'Nutrition', second: 'General medicine', words: 'diet sugar obesity thyroid' },
    { id: 'joints', label: 'Back, neck or joint pain', spec: 'Orthopaedics', second: 'Yoga', words: 'knee shoulder bone spine' },
    { id: 'breath', label: 'Cough, wheeze or asthma', spec: 'Pulmonology', words: 'lungs chest breathing' },
    { id: 'eyes', label: 'Eye pain or blurred vision', spec: 'Ophthalmology', words: 'sight', first: 'Sudden loss of vision needs a hospital today.' },
    { id: 'breast', label: 'A breast lump, pain or change', spec: 'Gynaecology', words: 'nipple', first: 'Most lumps are not cancer. Every new one should be examined in person within days.' },
    { id: 'child', label: "My child's health or behaviour", spec: 'Paediatrics', words: 'kid baby adhd attention', check: 'vanderbilt' },
    { id: 'general', label: 'Fever, tiredness, or not sure', spec: 'General medicine', words: 'cold flu weak' },
  ] },
  { title: 'Wellness', items: [
    { id: 'ayurveda', label: 'I would like Ayurveda', spec: 'Ayurveda' }, { id: 'homeopathy', label: 'I would like Homeopathy', spec: 'Homeopathy', words: 'homeo' },
    { id: 'yoga', label: 'I want to start yoga', spec: 'Yoga' }, { id: 'relax', label: 'I want to rest and unwind', spec: 'Reiki', second: 'Yoga', words: 'reiki relax' },
  ] },
];
