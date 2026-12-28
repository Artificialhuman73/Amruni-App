import { useQuery } from '@tanstack/react-query';
import { things, type Facts } from './now';
import { useAppointments, useCamps, useCareEvents, useHistoryRequests, useMeds, useMyCamps, useMyPrograms, useNextAppointment, usePredictions, useScreenings } from '@/features/queries';
import { useProgramDays } from '@/features/programs/days';
import { useNotesRead } from '@/features/consult/notesRead';
import { dayOf, programById } from '@/data/programs';
import { intakeApi } from '@/services/endpoints';
import { nextWindow } from '@/features/cycle/CycleCalendar';
import { cycleView, learnedCycle, pregnancyView } from '@/lib/cycle';
import { addDays, diffDays, today, dayFrom } from '@/lib/dates';
import { useMinute } from '@/lib/useDay';
import { useWho } from '@/lib/who';
import { useApp } from '@/store/app';

/** Gathers what Home knows and hands it to the engine. */
export function useHome() {
  const cycle = useApp((s) => s.cycle); const pregnancy = useApp((s) => s.pregnancy);
  const pregnant = useApp((s) => s.settings.pregnancyMode); const stage = useApp((s) => s.prefs.stage);
  const who = useWho();
  const { next, isLoading } = useNextAppointment();
  const all = useAppointments().data; const requests = useHistoryRequests().data; const meds = useMeds(); const care = useCareEvents();
  const camps = useCamps().data; const mine = useMyCamps().data; const programs = useMyPrograms().data; const days = useProgramDays(''); const checks = useScreenings().data;
  const forms = useQuery({ queryKey: ['intakes'], queryFn: intakeApi.list, retry: 0 }).data;
  const read = useNotesRead();
  // Drawn again each minute, so "You can join now" and a dose come up on time.
  useMinute();
  const date = today();
  const ml = usePredictions(who.predictions && !pregnant && !!cycle.lastPeriodStart);
  // Until the learned length is in, or has failed to load, no date is shown that might change a moment later.
  const cv = cycleView(ml.isLoading ? { ...cycle, lastPeriodStart: null } : learnedCycle(cycle, ml.data)); const pv = pregnancyView(pregnancy);
  const recent = addDays(date, -14);
  const running = (programs ?? []).map((x) => programById(x.programId)).find((p) => { const d = p ? days.all[p.id] ?? [] : []; return p && days.ready && d.length < p.days && d[d.length - 1] !== date; });
  const done = running ? (days.all[running.id] ?? []).length : 0;
  const lastEpds = (checks ?? []).filter((x) => x.tool === 'epds').map((x) => dayFrom(x.createdAt)).sort().pop();
  const facts: Facts = {
    now: new Date(), date, next, formSent: !!next && (forms ?? []).some((x) => x.appointmentId === next.appointmentId),
    requests: (requests ?? []).filter((r) => !r.status || r.status === 'pending'), doses: meds.today,
    notes: read ? (all ?? []).find((a) => a.record && a.date >= recent && !read.includes(a.appointmentId)) : undefined,
    period: who.predictions && !pregnant && cv.nextPeriod && !cv.stale ? { date: cv.nextPeriod, inDays: diffDays(date, cv.nextPeriod) } : null,
    postnatal: stage === 'postnatal' && who.cycles && !!checks && (!lastEpds || lastEpds < recent),
    camp: (camps ?? []).find((x) => mine?.includes(x.id) && (x.status === 'upcoming' || x.status === 'ongoing') && x.startsOn <= addDays(date, 3)),
    pregnancy: who.cycles && pregnant && pv.known ? { week: pv.weeks, daysToGo: pv.daysToGo } : null,
    program: running ? { id: running.id, name: running.name, day: done + 1, task: dayOf(running, done + 1).task.title } : null,
    unread: care.unread,
  };
  return { list: things(facts), loading: isLoading, cv, range: ml.isLoading ? null : nextWindow(cv, ml.data), pv, pregnant: pregnant && who.cycles, who, stage, meds, next, visits: all };
}
