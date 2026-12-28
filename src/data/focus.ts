import type { GoalId } from '@/lib/lifeStage';
/** The two areas the owner asked to lead with. The struggles and closing lines are her own words, tidied. */
export type Focus = {
  id: 'postnatal' | 'menopause'; title: string; card: string; lead: string; body: string; signsTitle: string; signs: { name: string; what: string }[]; helps: { name: string; what: string }[];
  check: { tool: string; label: string; desc: string }; spec: string; alsoSpec: string; program: string; yoga: string; urgent: string; goals: GoalId[]; extra?: { title: string; body: string };
};
export const FOCUS: Focus[] = [
  {
    id: 'postnatal', title: 'After a baby, feeling low', card: '1 in 5 mothers. It is treatable.', lead: 'It affects 1 in 5 mothers. It is treatable.',
    body: 'Hormones drop sharply after delivery, just when sleep disappears. What follows can be more than tiredness, and it is not a sign of being a bad mother.',
    signsTitle: 'How it can feel',
    signs: [
      { name: 'Severe sleep loss', what: 'Unable to sleep even when the baby does' }, { name: 'Constant worry about the baby', what: 'Checking again and again, never at ease' }, { name: 'Guilt', what: 'Feeling you are “not a good mother”' },
      { name: 'Sudden crying spells', what: 'Tears that arrive without a reason' }, { name: 'Extreme tiredness', what: 'No energy, even after resting' }, { name: 'Pulling away from family', what: 'Wanting to be left alone' }, { name: 'Difficulty bonding', what: 'Feeling distant from your baby' },
    ],
    helps: [{ name: 'Rest', what: 'Hand over one feed or one hour a day. Sleep is treatment.' }, { name: 'Say it out loud', what: 'Tell one person exactly how it is.' }, { name: 'Let family carry some of it', what: 'Cooking, washing, holding the baby.' }, { name: 'Talk to a doctor', what: 'Counselling and medicines work, and many are safe while breastfeeding.' }],
    extra: { title: 'Is it the baby blues?', body: 'Most mothers feel tearful in the first two weeks, and it passes. If it lasts longer than two weeks, or gets heavier, that is the time to talk to someone.' },
    check: { tool: 'epds', label: 'Take the postnatal check', desc: 'Ten questions doctors use, about 3 minutes' }, spec: 'Mental Health', alsoSpec: 'Gynaecology', program: 'postnatal-recovery', yoga: 'postnatal',
    urgent: 'If you have thoughts of harming yourself or your baby, or feel confused or are seeing things, call 112 or go to a hospital now.', goals: ['mental'],
  },
  {
    id: 'menopause', title: 'Menopause, 45 to 55', card: 'Eight struggles nobody mentions', lead: 'This is hormonal. It is not your fault.',
    body: 'Between 45 and 55, eight changes often arrive together, and few people talk about them. You are not alone in this.',
    signsTitle: 'Eight hidden struggles',
    signs: [
      { name: 'Hot flashes', what: 'Sudden heat, often in the face and chest' }, { name: 'Night sweats', what: 'They break up your sleep' }, { name: 'Insomnia', what: 'Tired all day' }, { name: 'Anxiety and irritability', what: 'A shorter fuse than you are used to' },
      { name: 'Brain fog', what: 'Forgetting words, names, why you came in' }, { name: 'Joint pain and fatigue', what: 'Stiff mornings, heavy evenings' }, { name: 'Persistent low mood', what: 'Low for weeks, not days' }, { name: 'Feeling isolated', what: 'As if nobody else is going through it' },
    ],
    helps: [{ name: 'Talk to a doctor', what: 'There are good treatments, with and without hormones.' }, { name: 'Do yoga', what: 'It helps sleep, balance and calm.' }, { name: 'Eat for your bones', what: 'Ragi, curd, greens, dal, and some sun.' }, { name: 'Stay close to family', what: 'Tell them what is happening. It explains a lot.' }],
    check: { tool: 'menopause', label: 'Take the menopause check', desc: 'Ten symptoms, about 2 minutes' }, spec: 'Menopause', alsoSpec: 'Mental Health', program: 'menopause-21', yoga: 'menopause',
    urgent: 'Any bleeding a year or more after your last period needs a gynaecologist soon, even if it is only spotting.', goals: [],
  },
];
export const focusById = (id?: string) => FOCUS.find((f) => f.id === id);
