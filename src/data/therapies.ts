/**
 * Traditional and complementary care. Each one states what it is evidently
 * good for and what it is not, in plain words, on its own page. The yoga and
 * reiki wording is the owner's.
 */
export type Therapy = {
  id: 'yoga' | 'reiki' | 'ayurveda' | 'homeopathy'; name: string; line: string; summary: string; helps: string[]; session: string;
  standing: string; care: string; note?: string; spec: string; form: string; links: { label: string; href: string }[];
};
export const THERAPIES: Therapy[] = [
  {
    id: 'yoga', name: 'Yoga', line: 'Movement, breathing and rest',
    summary: 'Yoga is a gentle mind–body practice that combines movement, breathing, relaxation and meditation to support physical and emotional well-being.',
    helps: ['Better flexibility and mobility', 'Strength and balance', 'Stress relaxation', 'Better sleep', 'Mindfulness and concentration'],
    session: 'Sessions run 40 to 60 minutes, live over video, with a teacher who can see and correct you.',
    standing: 'One of the better studied practices here. Trials support it for low back pain, sleep, blood pressure and easing anxiety and low mood.',
    care: 'Tell your teacher if you are pregnant, gave birth recently, or have high blood pressure, glaucoma, or a disc or joint problem. Several common postures need changing or leaving out.',
    note: 'Yoga is a complementary wellness practice and does not replace medical care or prescribed treatment. If you have a medical condition, consult your healthcare professional before starting a new exercise program.',
    spec: 'Yoga', form: 'yoga',
    links: [{ label: 'Morarji Desai National Institute of Yoga', href: 'https://yogamdniy.nic.in/' }, { label: 'Yoga Certification Board', href: 'https://yogacertificationboard.nic.in/' }],
  },
  {
    id: 'reiki', name: 'Reiki', line: 'A quiet relaxation practice',
    summary: 'Reiki is a complementary Japanese energy-based practice that many people use for relaxation, stress reduction and general well-being. Amruni offers Reiki as a wellness service alongside medical, psychological and other holistic approaches. It is not a substitute for diagnosis or treatment by a qualified healthcare professional.',
    helps: ['Relaxation and a sense of calm', 'Winding down before sleep', 'An hour that is only yours'],
    session: 'A session runs 30 to 50 minutes. You stay fully clothed and lying down. Distance sessions happen over a call at an agreed time.',
    standing: 'Offered as a relaxation practice only. Trials have not shown that reiki changes the course of any illness. Many people do find it calming.',
    care: 'Never in place of medical treatment. If a practitioner tells you to stop a prescribed medicine, leave the session and tell us.',
    spec: 'Reiki', form: 'reiki', links: [],
  },
  {
    id: 'ayurveda', name: 'Ayurveda', line: 'Food, routine and herbal medicine',
    summary: "India's classical system of medicine. An ayurvedic physician builds a picture of your constitution, your prakriti, and suggests food, routine and medicines fitted to it.",
    helps: ['Digestion and bloating', 'Irregular cycles and PCOS support', 'Sleep and stress', 'Recovery after birth', 'Joint and back pain'],
    session: 'A first consultation runs 30 to 45 minutes and covers digestion, sleep and daily routine before it reaches your complaint.',
    standing: 'A recognised system in India, regulated by the Ministry of Ayush. Physicians hold a BAMS degree. Evidence varies a good deal between preparations and conditions.',
    care: 'Tell your physician about every other medicine you take. Some herbal preparations interact with blood thinners, thyroid and diabetes medicines, and some are not safe in pregnancy.',
    spec: 'Ayurveda', form: 'ayurveda',
    links: [{ label: 'Ministry of Ayush', href: 'https://ayush.gov.in/' }, { label: 'Central Council for Research in Ayurvedic Sciences', href: 'https://ccras.nic.in/' }],
  },
  {
    id: 'homeopathy', name: 'Homeopathy', line: 'A long, detailed first conversation',
    summary: 'A homeopathic doctor asks about you as a whole, your sleep, food, fears and habits as well as the complaint, and chooses a remedy from that picture.',
    helps: ['Being heard at length', 'Long-running complaints you want to talk through', 'Support alongside your other treatment'],
    session: 'Plan for 45 minutes. Filling the case form first means the time goes on you and not on paperwork.',
    standing: 'A recognised system in India, and doctors hold a BHMS degree. Large reviews have not found it works better than placebo for most conditions, so keep your other treatment going.',
    care: 'Do not stop prescribed medicines or delay urgent care while you try it.',
    spec: 'Homeopathy', form: 'homeopathy', links: [{ label: 'Central Council for Research in Homoeopathy', href: 'https://ccrhindia.ayush.gov.in/' }],
  },
];

export type YogaProgram = { id: string; name: string; desc: string; need: string; cycles?: boolean; ask?: string };
export const YOGA: YogaProgram[] = [
  { id: 'general', name: 'General Yoga', need: 'Everyday health', desc: 'Yoga for everyday health, fitness, relaxation and mindfulness.' },
  { id: 'pregnancy', name: 'Pregnancy Yoga', need: 'Pregnancy', cycles: true, desc: 'Gentle, pregnancy-appropriate movements, breathing and relaxation.', ask: 'Get a yes from your obstetrician first, and tell the teacher your week.' },
  { id: 'postnatal', name: 'Postnatal Yoga', need: 'After having a baby', cycles: true, desc: 'Supports gentle recovery, relaxation and well-being after childbirth.', ask: 'Usually from six weeks after birth, or once your doctor has cleared you.' },
  { id: 'menopause', name: 'Menopause Yoga', need: 'Menopause', cycles: true, desc: 'Supports relaxation, flexibility, sleep and emotional well-being during menopause.' },
  { id: 'bp', name: 'Blood Pressure Wellness Yoga', need: 'High blood pressure', desc: 'Gentle yoga and relaxation practices to support stress management.', ask: 'Keep taking your tablets. Avoid head-down postures and breath-holding.' },
  { id: 'diabetes', name: 'Yoga for Diabetes', need: 'Diabetes', desc: 'Regular, moderate movement and breathing to sit alongside your treatment.', ask: 'Keep something sweet nearby, and check your sugar as your doctor advised.' },
  { id: 'weight', name: 'Healthy Weight Yoga', need: 'Weight', desc: 'Supports movement, flexibility, strength and healthy lifestyle habits.' },
  { id: 'heart', name: 'Heart Wellness Yoga', need: 'Heart health', desc: 'Gentle movement, breathing and relaxation to support cardiovascular wellness.', ask: 'After a heart event, start only once your cardiologist agrees.' },
  { id: 'back', name: 'Back Care Yoga', need: 'Back pain', desc: 'Gentle movements to support mobility, flexibility and back wellness.', ask: 'Numbness, leg weakness or trouble passing urine needs a doctor today, not yoga.' },
  { id: 'student', name: 'Student Yoga', need: 'Studies and exams', desc: 'Helps with relaxation, concentration, posture and managing everyday stress.' },
  { id: 'adaptive', name: 'Adaptive Yoga', need: 'Disability or limited movement', desc: 'Modified yoga practices for people with disabilities or mobility limitations.' },
];

export const REIKI_POSTNATAL = {
  intro: "The weeks after a birth can bring tiredness, broken sleep, anxiety and feeling overwhelmed. Reiki may be offered as a gentle, complementary relaxation practice to support a mother's well-being and self-care.",
  ways: [
    ['Relaxation and stress relief', 'Dedicated time for rest during a demanding period.'], ['Emotional self-care', 'A calm place to pause, breathe and reconnect with yourself.'],
    ['Rest', 'Can be part of a healthy bedtime and self-care routine.'], ['Mind–body wellness', 'Sits well beside gentle yoga, meditation and breathing.'], ['A moment for you', "A peaceful space for the mother's own well-being."],
  ] as [string, string][],
  limit: 'Postnatal depression is a medical condition and should be assessed and treated by a qualified professional. Reiki never replaces counselling, therapy or prescribed medicine.',
  urgent: 'Persistent sadness, severe anxiety, hopelessness, difficulty bonding with your baby, or thoughts of harming yourself or your baby need professional help straight away.',
  pairs: ['Gynaecology consultation', 'Psychiatric and psychological support', 'Yoga and meditation', 'Mood tracking', 'Postnatal and menopause programs'],
};
export const therapyById = (id?: string) => THERAPIES.find((t) => t.id === id);
