import type { JournalContext, MoodInsights, MoodLog } from '@/services/endpoints';

/**
 * What a blank page offers when she opens it with nothing to say. Seeded from
 * what the app already knows: a feeling named this morning, the phase she is
 * in, the week she is at, a run of hard days. Sharpest first; the page shows
 * three at a time and she can turn through the rest.
 */
const GENERAL = [
  'What has taken up the most room in your head today?',
  'What would you want to remember about today in a year?',
  'Is there something you have been putting off saying?',
  'What has been kind to you lately?',
  'What are you tired of explaining to people?',
  'What went better than you expected?',
  'What do you need that you have not asked for?',
  'Who has been on your mind?',
];
const PHASE: Record<string, string[]> = {
  menstrual: ['What does your body need from you today?', 'What did you push through this week that you did not have to?'],
  follicular: ['What are you starting to have energy for again?', 'What would you do with a good week?'],
  ovulation: ['What do you feel most yourself doing?', 'What are you looking forward to?'],
  luteal: ['What has felt harder than usual this week?', 'What are you being harder on yourself about than you would be with a friend?'],
};
const PREGNANCY = [
  'What do you want to tell your baby about right now?',
  'What has changed in your body this week that nobody warned you about?',
  'What are you afraid to say out loud about becoming a mother?',
  'What has surprised you about how people are treating you?',
];
const STAGE: Record<string, string[]> = {
  postpartum: ['What is nobody asking you about?', 'What did today take out of you?', 'What would you tell yourself from a month ago?'],
  menopause: ['What has your body been doing that you have not talked to anyone about?', 'What do you want this next stage to look like?'],
};

const hoursAgo = (iso: string) => { const t = new Date(iso).getTime(); return Number.isNaN(t) ? Infinity : (Date.now() - t) / 3_600_000; };

export function promptsFor(p: { moments: MoodLog[]; day: MoodLog | null; context: JournalContext; insights?: MoodInsights | null; stage?: string | null }): string[] {
  const out: string[] = [];
  const recent = p.moments.find((m) => m.word && hoursAgo(m.loggedAt) < 10);
  if (recent) {
    out.push(`You logged “${recent.word}” earlier. What was underneath it?`);
    if (recent.factors?.length) {
      const f = recent.factors[0].toLowerCase();
      out.push(recent.valence < 0 ? `You said ${f} was weighing on you. How is that sitting now?` : `You said ${f} had something to do with it. What happened?`);
    }
  }
  if (p.day?.word) out.push(`Today came out as “${p.day.word}”. What made it that?`);
  if ((p.insights?.lowStreak ?? 0) >= 3) out.push('It has been a heavy few days. What would you want someone to understand about it?');
  if (p.insights?.cycleCorrelation?.prePeriod && p.context.phase === 'luteal') out.push('Your mood tends to dip around now in your cycle. Does today feel like that, or like something else?');
  if (p.context.kind === 'pregnancy') out.push(`Week ${p.context.weeks}. ${PREGNANCY[0]}`, ...PREGNANCY.slice(1));
  else if (p.context.kind === 'cycle' && p.context.phase) out.push(...(PHASE[p.context.phase] ?? []));
  if (p.stage) out.push(...(STAGE[p.stage] ?? []));
  if (p.context.symptoms?.length) out.push('You logged some symptoms today. How did they actually affect your day?');
  return [...new Set([...out, ...GENERAL])];
}
