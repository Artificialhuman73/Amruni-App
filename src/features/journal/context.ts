import { cycleView, pregnancyView, TRIMESTER } from '@/lib/cycle';
import { useApp } from '@/store/app';
import type { JournalContext } from '@/services/endpoints';

const PHASE_LABEL: Record<string, string> = { menstrual: 'Period', follicular: 'Follicular phase', ovulation: 'Around ovulation', luteal: 'Luteal phase' };
const cap = (s: string) => s[0].toUpperCase() + s.slice(1);

/**
 * The setting an entry was written in, taken from what the app already knows.
 * Kept with the entry and never worked out again: a page from week 22 must
 * still say week 22 two years later.
 */
export function captureContext(date: string, usesCycle: boolean): JournalContext {
  const s = useApp.getState();
  const ctx: JournalContext = { capturedFor: date };
  const preg = s.settings.pregnancyMode ? pregnancyView(s.pregnancy, date) : null;
  if (preg?.known) {
    ctx.kind = 'pregnancy'; ctx.weeks = preg.weeks; ctx.trimester = preg.trimester; ctx.daysToGo = preg.daysToGo;
    const kicks = s.pregnancy.kickCounts?.[date];
    if (kicks) ctx.kicks = kicks;
  } else if (usesCycle) {
    const v = cycleView(s.cycle, date);
    if (v.cycleDay) { ctx.kind = 'cycle'; ctx.cycleDay = v.cycleDay; ctx.phase = v.phase; }
  }
  if (usesCycle) {
    const day = s.cycle.loggedDays?.[date];
    if (day?.symptoms?.length) ctx.symptoms = day.symptoms;
    if (day?.flow && day.flow !== 'none') ctx.flow = day.flow;
  }
  return ctx;
}

export function describeContext(ctx?: JournalContext): { label: string; value: string }[] {
  if (!ctx?.kind) return [];
  const out: { label: string; value: string }[] = [];
  if (ctx.kind === 'pregnancy') {
    out.push({ label: 'Pregnancy', value: `Week ${ctx.weeks}${ctx.trimester ? `, ${TRIMESTER[ctx.trimester].toLowerCase()}` : ''}` });
    if (typeof ctx.daysToGo === 'number') out.push({ label: 'Due', value: `${ctx.daysToGo} days to go` });
    if (ctx.kicks) out.push({ label: 'Movements', value: `${ctx.kicks} felt that day` });
  } else {
    if (ctx.cycleDay) out.push({ label: 'Cycle', value: `Day ${ctx.cycleDay}` });
    if (ctx.phase && PHASE_LABEL[ctx.phase]) out.push({ label: 'Phase', value: PHASE_LABEL[ctx.phase] });
  }
  if (ctx.flow) out.push({ label: 'Flow', value: cap(ctx.flow) });
  return out;
}
