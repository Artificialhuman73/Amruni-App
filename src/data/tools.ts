import { EPDS, GAD7, PHQ9, bandFor } from './screening';
import { SRQ20, SRQ_BANDS, SRQ_CUTOFF } from './counselling';
import { OLIFE_ITEMS, PCL5_ITEMS, VANDERBILT_ITEMS } from './scaleItems';

/**
 * Every self-check in one shape, so one screen can run them all.
 * `care` is the owner's three-level pathway: self-care, a counsellor, a psychiatrist.
 * A result describes a range and a next step. It never names a condition (SRS FR-055).
 */
export type Opt = { label: string; value: number };
export type Item = { text: string; kn?: string; options?: Opt[]; lead?: string };
export type Care = 'self' | 'counsellor' | 'doctor';
export type Line = { label: string; value: string; note?: string };
export type Result = { score: number; headline: string; body: string; lines?: Line[]; care: Care; summary: string; hideScore?: boolean };
export type Tool = {
  id: string; label: string; short: string; group: 'mood' | 'baby' | 'life' | 'child' | 'doctor'; for: string; minutes: number; intro: string; recall: string;
  items: Item[]; options?: Opt[]; result: (a: number[]) => Result;
  /** Items whose answer opens the safety screen at once, whatever the total. */
  risk?: (i: number, v: number) => boolean;
  next?: (i: number, a: number[]) => number;
  rights?: string; adult?: boolean; cycles?: boolean;
};
/** Marks a question that was correctly not asked. */
export const SKIPPED = -1;

const sum = (a: number[], idx?: number[]) => (idx ? idx.map((n) => a[n - 1]) : a).reduce((x, y) => x + Math.max(0, y ?? 0), 0);
const count = (a: number[], from: number, to: number, min: number) => a.slice(from - 1, to).filter((v) => v >= min).length;
const YESNO: Opt[] = [{ label: 'Yes', value: 1 }, { label: 'No', value: 0 }];
const texts = (a: string[]): Item[] => a.map((text) => ({ text }));

type Old = { id: string; label: string; short: string; intro: string; riskItem: number | null; sharedOptions: Opt[] | null; options?: [string, number][][]; questions: string[] };
const ported = (t: Old, x: Pick<Tool, 'group' | 'for' | 'recall'> & Partial<Tool>): Tool => ({
  id: t.id, label: t.label, short: t.short, minutes: 3, intro: t.intro, options: t.sharedOptions ?? undefined,
  items: t.questions.map((text, i) => ({ text, options: t.options?.[i].map(([label, value]) => ({ label, value })) })),
  risk: t.riskItem == null ? undefined : (i, v) => i === t.riskItem && v > 0,
  result: (a) => {
    const score = sum(a); const b = bandFor(t, score) as { level: string; msg: string; cls: string };
    return { score, headline: `${b.level} range`, body: b.msg, care: b.cls === 'minimal' ? 'self' : b.cls === 'severe' ? 'doctor' : 'counsellor', summary: `${b.level} range` };
  }, ...x,
});

const LEVELS = ['Normal', 'Mild', 'Moderate', 'Severe', 'Extremely severe'];
const cut = (v: number, c: number[]) => { const i = c.findIndex((x) => v <= x); return i < 0 ? 4 : i; };
const DASS: Tool = {
  id: 'dass21', label: 'Mood, worry and stress', short: 'DASS-21', group: 'mood', for: 'All three at once, for adults and students', minutes: 5,
  intro: 'How much did each statement apply to you over the past week? Do not spend too long on any one.', recall: 'Over the past week',
  options: [{ label: 'Did not apply to me at all', value: 0 }, { label: 'To some degree, or some of the time', value: 1 }, { label: 'To a considerable degree, or a good part of the time', value: 2 }, { label: 'Very much, or most of the time', value: 3 }],
  items: texts(['I found it hard to wind down', 'I was aware of dryness of my mouth', "I couldn't seem to experience any positive feeling at all", 'I experienced breathing difficulty (e.g. excessively rapid breathing, breathlessness in the absence of physical exertion)', 'I found it difficult to work up the initiative to do things', 'I tended to over-react to situations', 'I experienced trembling (e.g. in the hands)', 'I felt that I was using a lot of nervous energy', 'I was worried about situations in which I might panic and make a fool of myself', 'I felt that I had nothing to look forward to', 'I found myself getting agitated', 'I found it difficult to relax', 'I felt down-hearted and blue', 'I was intolerant of anything that kept me from getting on with what I was doing', 'I felt I was close to panic', 'I was unable to become enthusiastic about anything', "I felt I wasn't worth much as a person", 'I felt that I was rather touchy', 'I was aware of the action of my heart in the absence of physical exertion (e.g. sense of heart rate increase, heart missing a beat)', 'I felt scared without any good reason', 'I felt that life was meaningless']),
  risk: (i, v) => i === 20 && v >= 2,
  result: (a) => {
    const parts = [
      { label: 'Low mood', v: 2 * sum(a, [3, 5, 10, 13, 16, 17, 21]), c: [9, 13, 20, 27] },
      { label: 'Anxiety', v: 2 * sum(a, [2, 4, 7, 9, 15, 19, 20]), c: [7, 9, 14, 19] },
      { label: 'Stress', v: 2 * sum(a, [1, 6, 8, 11, 12, 14, 18]), c: [14, 18, 25, 33] },
    ].map((p) => ({ ...p, l: cut(p.v, p.c) }));
    const top = Math.max(...parts.map((p) => p.l));
    return {
      score: parts.reduce((x, p) => x + p.v, 0), hideScore: true, lines: parts.map((p) => ({ label: p.label, value: LEVELS[p.l], note: `${p.v} of 42` })),
      headline: top === 0 ? 'All three are in the usual range' : 'Something here is worth attention',
      body: top === 0 ? 'Your answers are where most people are. Check again if things change.' : top < 3 ? 'One or more of these is higher than usual. Talking it through with a counsellor often helps.' : 'One or more of these is a good deal higher than usual. A doctor or psychiatrist can help you work out why.',
      care: top === 0 ? 'self' : top < 3 ? 'counsellor' : 'doctor', summary: parts.map((p) => `${p.label} ${p.v} (${LEVELS[p.l]})`).join(', '),
    };
  },
};
const PCL: Tool = {
  id: 'pcl5', label: 'After a frightening event', short: 'PCL-5', group: 'life', for: 'After an accident, violence, loss or a difficult birth', minutes: 5, adult: true,
  intro: 'Keep the worst event in mind. You do not have to write down what it was. In the past month, how much were you bothered by each of these?', recall: 'In the past month, how much were you bothered by',
  options: [{ label: 'Not at all', value: 0 }, { label: 'A little bit', value: 1 }, { label: 'Moderately', value: 2 }, { label: 'Quite a bit', value: 3 }, { label: 'Extremely', value: 4 }], items: texts(PCL5_ITEMS),
  result: (a) => { const s = sum(a); return s >= 31
    ? { score: s, headline: 'A lot of this is still with you', body: 'At this level a proper assessment is worthwhile. Treatment made for this works, and you set the pace.', care: 'doctor', summary: '31 or above: assessment suggested' }
    : { score: s, headline: 'Below the level that usually needs an assessment', body: 'If any of it still gets in the way of your days, that is reason enough to talk to someone.', care: s >= 15 ? 'counsellor' : 'self', summary: 'Below 31' }; },
};
/** Published wording gives methods as examples. They are left out: they add risk for a reader who is alone with a phone. */
const CSSRS: Tool = {
  id: 'cssrs', label: 'Thoughts of ending your life', short: 'C-SSRS', group: 'mood', for: 'Seven direct questions, with help beside them', minutes: 1,
  intro: 'Asking does not put the idea in anyone’s head. If you are in danger now, skip this and call 14416 or 112.', recall: 'In the past month', options: YESNO,
  items: texts(['Have you wished you were dead, or wished you could go to sleep and not wake up?', 'Have you actually had any thoughts of killing yourself?', 'Have you thought about how you might do this?', 'Have you had any intention of acting on these thoughts?', 'Have you started to work out the details of a plan, and did you intend to carry it out?'])
    .concat([{ text: 'Have you ever done anything, started to do anything, or prepared to do anything to end your life?', lead: 'At any time in your life' }, { text: 'Was this in the past three months?', lead: 'About that time' }]),
  next: (i, a) => (i === 1 && a[1] === 0 ? 5 : i === 5 && a[5] === 0 ? 7 : i + 1), risk: (_i, v) => v > 0,
  result: (a) => { const high = a[3] === 1 || a[4] === 1 || a[6] === 1; const some = a.some((v) => v === 1);
    return { score: a.filter((v) => v === 1).length, hideScore: true, headline: high ? 'Please talk to someone today' : some ? 'This deserves a conversation soon' : 'No to all of these',
      body: high ? 'Your answers say you may not be safe on your own right now. Call Tele-MANAS, stay with someone you trust, and ask them to keep anything dangerous out of reach.' : some ? 'You have been carrying something heavy. A trained person can help, and today is a good day to start.' : 'If that ever changes, the numbers in Help are always there.',
      care: some ? 'doctor' : 'self', summary: high ? 'High: urgent support advised' : some ? 'Some yes answers: support advised' : 'No to all' }; },
};
const up = (l: string[]) => l.map((label, value) => ({ label, value }));
const ASRM: Tool = {
  id: 'asrm', label: 'Unusually high energy', short: 'ASRM', group: 'mood', for: 'When you have felt far more “up” than usual', minutes: 1, intro: 'Pick the statement that best describes the past week. “Occasionally” means once or twice, “often” several times, “frequently” most of the time.', recall: 'In the past week', adult: true,
  items: [
    { text: 'Your cheerfulness', options: up(['I do not feel happier or more cheerful than usual', 'I occasionally feel happier or more cheerful than usual', 'I often feel happier or more cheerful than usual', 'I feel happier or more cheerful than usual most of the time', 'I feel happier or more cheerful than usual all of the time']) },
    { text: 'Your self-confidence', options: up(['I do not feel more self-confident than usual', 'I occasionally feel more self-confident than usual', 'I often feel more self-confident than usual', 'I frequently feel more self-confident than usual', 'I feel extremely self-confident all of the time']) },
    { text: 'Your need for sleep', options: up(['I do not need less sleep than usual', 'I occasionally need less sleep than usual', 'I often need less sleep than usual', 'I frequently need less sleep than usual', 'I can go all day and all night without any sleep and still not feel tired']) },
    { text: 'How much you talk', options: up(['I do not talk more than usual', 'I occasionally talk more than usual', 'I often talk more than usual', 'I frequently talk more than usual', 'I talk constantly and cannot be interrupted']) },
    { text: 'How active you are', options: up(['I have not been more active than usual', 'I have occasionally been more active than usual', 'I have often been more active than usual', 'I have frequently been more active than usual', 'I am constantly more active or on the go all the time']) },
  ],
  result: (a) => { const s = sum(a); return s >= 6 ? { score: s, headline: 'Higher than usual', body: 'A score of 6 or more is worth showing a psychiatrist, even if you feel wonderful. Try to protect your sleep, and put off big decisions until you have talked.', care: 'doctor', summary: '6 or above: assessment suggested' } : { score: s, headline: 'In the usual range', body: 'Nothing here stands out this week.', care: 'self', summary: 'Below 6' }; },
  rights: 'Altman Self-Rating Mania Scale © 1997 Elsevier.',
};
const OLIFE: Tool = {
  id: 'olife', label: 'Unusual experiences', short: 'O-LIFE-S', group: 'doctor', for: 'When a psychiatrist asks you to fill it', minutes: 6, adult: true, intro: 'Forty-three short questions about how you think and feel. There are no right answers.', recall: 'In general', options: YESNO, items: texts(OLIFE_ITEMS),
  risk: (i, v) => i === 2 && v === 1,
  // The scoring key was not in the owner's files, so no number is claimed here.
  result: () => ({ score: 0, hideScore: true, headline: 'Ready for your psychiatrist', body: 'This one has no score you can read on your own. Your answers are saved, and your psychiatrist can go through them with you.', care: 'doctor', summary: 'Answers saved for a clinician' }),
  rights: 'Oxford-Liverpool Inventory of Feelings and Experiences, short form.',
};
const FREQ: Opt[] = [{ label: 'Never', value: 0 }, { label: 'Occasionally', value: 1 }, { label: 'Often', value: 2 }, { label: 'Very often', value: 3 }];
const PERF: Opt[] = [{ label: 'Excellent', value: 1 }, { label: 'Above average', value: 2 }, { label: 'Average', value: 3 }, { label: 'Somewhat of a problem', value: 4 }, { label: 'Problematic', value: 5 }];
const VANDERBILT: Tool = {
  id: 'vanderbilt', label: "A child's attention and behaviour", short: 'Vanderbilt, parent form', group: 'child', for: 'A parent answers, for a child of 6 to 12', minutes: 8, adult: true, intro: "Think about your child's behaviour in the past 6 months, and what is usual for their age.", recall: 'Your child, in the past 6 months',
  options: FREQ, items: VANDERBILT_ITEMS.map((text, i) => (i < 47 ? { text } : { text, options: PERF, lead: 'How is your child doing?' })),
  result: (a) => {
    const g = [{ label: 'Attention', n: count(a, 1, 9, 2), of: 9, at: 6 }, { label: 'Restlessness', n: count(a, 10, 18, 2), of: 9, at: 6 }, { label: 'Defiance', n: count(a, 19, 26, 2), of: 8, at: 4 }, { label: 'Conduct', n: count(a, 27, 40, 2), of: 14, at: 3 }, { label: 'Worry and sadness', n: count(a, 41, 47, 2), of: 7, at: 3 }];
    const perf = count(a, 48, 55, 4); const over = g.some((x) => x.n >= x.at); const flag = over && perf > 0;
    return { score: sum(a.slice(0, 18)), hideScore: true, lines: [...g.map((x) => ({ label: x.label, value: `${x.n} of ${x.of} often`, note: x.n >= x.at ? 'Worth discussing' : undefined })), { label: 'School and relationships', value: `${perf} of 8 a problem` }],
      headline: flag ? 'Worth taking to a paediatrician' : over ? 'Some of this is worth discussing' : 'Nothing crosses the usual line', body: over && !flag ? 'Your child shows some of these signs often, but you did not mark school or friendships as a problem. A paediatrician can tell you whether to look further.' : flag ? "Take these answers with you. A doctor will also want to hear from your child's teacher before saying anything firm." : 'If you are still worried, trust that and ask a paediatrician.', care: over ? 'doctor' : 'self',
      summary: `${g.map((x) => `${x.label} ${x.n}/${x.of}`).join(', ')}, performance ${perf}/8` };
  },
  rights: 'NICHQ Vanderbilt Assessment Scale © 2002 American Academy of Pediatrics and NICHQ.',
};
/** The Hamilton scale is scored by a clinician in an interview. This gathers what they will ask about, and never a score. */
const HAM: Tool = {
  id: 'hamd', label: 'Prepare for a depression interview', short: 'Hamilton areas', group: 'doctor', for: 'Before you see a psychiatrist', minutes: 4, intro: 'Doctors use the Hamilton scale to rate depression while they talk with you. These are the areas it covers. Answer for the past week, and they can start from here.', recall: 'In the past week, how much has this troubled you?',
  options: [{ label: 'Not at all', value: 0 }, { label: 'A little', value: 1 }, { label: 'Quite a lot', value: 2 }, { label: 'Very much', value: 3 }],
  items: texts(['Feeling sad, hopeless or tearful', 'Feeling guilty, or that you have let people down', 'Feeling that life is not worth living', 'Trouble falling asleep', 'Waking in the middle of the night', 'Waking too early and not getting back to sleep', 'Less interest in work, home or hobbies', 'Feeling slowed down in thinking, speaking or moving', 'Feeling restless or fidgety', 'Feeling tense, irritable or worried', 'Worry showing in the body, such as a racing heart, sweating or an upset stomach', 'Less appetite, or a heavy stomach', 'Low energy, heaviness or body aches', 'Less interest in sex, or changes in your periods', 'Worry about your health', 'Losing weight without trying', 'Feeling that nothing is wrong, though others are worried']),
  risk: (i, v) => i === 2 && v > 0,
  result: (a) => { const n = a.filter((v) => v >= 2).length; return { score: 0, hideScore: true, headline: 'Ready for your doctor', body: n ? `You marked ${n} of 17 areas as troubling you quite a lot or more. Your doctor will go through them with you and do the scoring.` : 'Nothing stands out strongly this week. Your doctor will still go through it with you.', care: 'doctor', summary: `${n} of 17 areas marked. Scoring is done by a clinician` }; },
};
const SRQ: Tool = {
  id: 'srq20', label: 'Twenty short questions', short: 'SRQ-20', group: 'mood', for: 'Yes or no, in Kannada and English', minutes: 3, intro: 'Read each one and answer yes or no. Think of the last month.', recall: 'In the last month', options: YESNO,
  items: (SRQ20 as { label: string; kn: string }[]).map((q) => ({ text: q.label, kn: q.kn })), risk: (i, v) => i === 16 && v === 1,
  result: (a) => { const s = sum(a); const k = s >= SRQ_CUTOFF ? 'high' : s >= 5 ? 'moderate' : 'low'; return { score: s, headline: SRQ_BANDS[k].title, body: SRQ_BANDS[k].body, care: k === 'low' ? 'self' : 'counsellor', summary: `${s} of 20 yes` }; },
};
/** Our own wording, from the owner's list for ages 45 to 55. Not a validated scale, and says so. */
const MENO: Tool = {
  id: 'menopause', label: 'Menopause check', short: 'Symptoms', group: 'life', for: 'Hot flushes, sleep, mood and more', minutes: 2, cycles: true, intro: 'How much has each of these bothered you in the past week?', recall: 'In the past week',
  options: [{ label: 'Not at all', value: 0 }, { label: 'A little', value: 1 }, { label: 'Quite a bit', value: 2 }, { label: 'A great deal', value: 3 }],
  items: texts(['Hot flushes', 'Night sweats', 'Trouble sleeping', 'Anxiety or irritability', 'Brain fog or forgetting things', 'Joint pain or tiredness', 'Low mood that stays', 'Feeling alone in it', 'Dryness or discomfort', 'Leaking urine']),
  result: (a) => { const n = a.filter((v) => v >= 2).length; return { score: sum(a), hideScore: true, headline: n ? `${n} of 10 are bothering you a good deal` : 'Nothing is bothering you much', body: n ? 'These are common around menopause, but they can have other causes too. Take this list to a gynaecologist. There are good treatments.' : 'Come back if that changes. Many people find it comes and goes.', care: n ? 'doctor' : 'self', summary: `${n} of 10 bothering a good deal` }; },
};

/**
 * A low total never hides a risk answer. The safety screen has already opened by
 * then, but the page she lands on afterwards must not say "minimal" or offer
 * only "Done". C-SSRS is about nothing else and words its own results.
 */
const SUPPORT = { headline: 'Please talk to someone soon', body: 'One of your answers tells us things may feel very heavy right now. That matters more than the score. A trained person can help, at any time of day.' };
const safely = (t: Tool): Tool => (!t.risk || t.id === 'cssrs' ? t : {
  ...t,
  result: (a) => {
    const r = t.result(a);
    if (!hasRisk(t, a)) return r;
    return { ...r, ...(r.care === 'self' || t.group === 'doctor' ? SUPPORT : {}), care: r.care === 'self' ? 'counsellor' : r.care, summary: `${r.summary}. Support advised` };
  },
});
export const hasRisk = (t: Tool, a: number[]) => a.some((v, i) => v !== SKIPPED && v != null && !!t.risk?.(i, v));

export const TOOLS: Tool[] = ([
  ported(PHQ9 as Old, { group: 'mood', for: 'Nine questions on mood', recall: 'Over the last 2 weeks, how often have you been bothered by' }),
  ported(GAD7 as Old, { group: 'mood', for: 'Seven questions on worry', recall: 'Over the last 2 weeks, how often have you been bothered by' }),
  DASS, SRQ, CSSRS, ASRM,
  ported(EPDS as unknown as Old, { group: 'baby', for: 'During pregnancy and the year after birth', recall: 'In the past 7 days', cycles: true }), MENO, PCL, VANDERBILT, HAM, OLIFE,
] as Tool[]).map(safely);
/** The one item in the interview list that names periods, for people they do not apply to. */
export const itemText = (x: Item, cycles: boolean) => (cycles ? x.text : x.text.replace(', or changes in your periods', ''));
/** Whether this check fits this person, however they reached it. */
export const toolFits = (t: Tool, who: { cycles: boolean; minor: boolean }) => (!t.cycles || who.cycles) && !(t.adult && who.minor) && !(t.id === 'menopause' && who.minor);
export const toolById = (id?: string) => TOOLS.find((t) => t.id === id);
export const optionsOf = (t: Tool, i: number): Opt[] => t.items[i]?.options ?? t.options ?? YESNO;
export const nextOf = (t: Tool, i: number, a: number[]) => t.next?.(i, a) ?? i + 1;
/** Which specialist a "see a doctor" result opens. */
export const specOf = (t: Tool) => (t.id === 'menopause' ? 'Gynaecology' : t.id === 'vanderbilt' ? 'Paediatrics' : 'Mental Health');
