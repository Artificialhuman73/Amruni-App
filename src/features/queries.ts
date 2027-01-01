import { onPendingChange, pendingEntries } from '@/services/outbox';
import { localContacts, pendingConsents } from '@/services/pending';
import { useMemo, useSyncExternalStore, useEffect, useRef } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import {
  bookingApi, campApi, careApi, contentApi, doctorApi, historyApi, journalApi, medsApi, moodApi, sosApi, insuranceApi, consentApi, communityApi,
  meApi, profileApi, shopApi,
} from '@/services/endpoints';
import { addDays } from '@/lib/dates';
import { useDay } from '@/lib/useDay';
import { isUpcoming, startOf } from '@/lib/appointments';

/**
 * Server state, one hook per resource. Reads fall back to the offline cache in
 * the HTTP layer, so a query that "succeeds" offline is serving what she saw
 * last time. Keys are exported so a write can invalidate exactly what it changed.
 */
export const qk = {
  appointments: ['appointments'] as const,
  doctors: ['doctors'] as const,
  meds: ['meds'] as const,
  moods: (since: string) => ['moods', since] as const,
  journal: ['journal'] as const,
  historyRequests: ['history-requests'] as const,
  history: ['history'] as const,
  camps: ['camps'] as const,
  careEvents: ['care-events'] as const,
  careShares: ['care-shares'] as const,
  sosContacts: ['sos-contacts'] as const,
  sosAlerts: ['sos-alerts'] as const,
  insurance: ['insurance'] as const,
  consents: ['consents'] as const,
  content: ['content'] as const,
  feed: (tag: string) => ['feed', tag] as const,
  predictions: ['predictions'] as const,
};

export const useAppointments = () => useQuery({ queryKey: qk.appointments, queryFn: bookingApi.mine });
export const useDoctors = () => useQuery({ queryKey: qk.doctors, queryFn: doctorApi.list, staleTime: 5 * 60_000 });
export function useConsents() {
  const q = useQuery({ queryKey: qk.consents, queryFn: consentApi.list });
  const entries = useSyncExternalStore(onPendingChange, pendingEntries);
  const pending = useMemo(() => pendingConsents(entries), [entries]);
  const data = useMemo(() => Object.keys(pending).length
    ? { history: q.data?.history ?? [], current: { ...q.data?.current, ...pending } } : q.data, [q.data, pending]);
  return { ...q, data, pending };
}
export const useHistoryRequests = () => useQuery({ queryKey: qk.historyRequests, queryFn: historyApi.requests });
export const useHistory = () => useQuery({ queryKey: qk.history, queryFn: historyApi.get });
export const useCamps = () => useQuery({ queryKey: qk.camps, queryFn: campApi.recent });
export function useSosContacts() {
  const q = useQuery({ queryKey: qk.sosContacts, queryFn: sosApi.contacts });
  const entries = useSyncExternalStore(onPendingChange, pendingEntries);
  const data = useMemo(() => {
    const list = localContacts(q.data ?? [], entries);
    return list.length || q.data ? list : undefined;
  }, [q.data, entries]);
  return { ...q, data };
}
export const useSosAlerts = () => useQuery({ queryKey: qk.sosAlerts, queryFn: sosApi.alerts });
export const useInsurance = () => useQuery({ queryKey: qk.insurance, queryFn: insuranceApi.get });
export const useContent = () => useQuery({ queryKey: qk.content, queryFn: contentApi.list, staleTime: 10 * 60_000 });
export const useJournal = () => useQuery({ queryKey: qk.journal, queryFn: journalApi.list });
export const useCommunityTags = () => useQuery({ queryKey: ['community-tags'], queryFn: communityApi.tags, staleTime: 10 * 60_000 });

export function useMoods(days = 30) {
  const since = addDays(useDay(), -days);
  return useQuery({ queryKey: qk.moods(since), queryFn: () => moodApi.list({ since }) });
}

/** Next confirmed appointment that has not finished yet. */
export function useNextAppointment() {
  const q = useAppointments();
  const next = (q.data ?? []).filter((a) => isUpcoming(a))
    .sort((a, b) => (startOf(a)?.getTime() ?? Infinity) - (startOf(b)?.getTime() ?? Infinity))[0];
  return { ...q, next };
}

export function useMeds() {
  const q = useQuery({ queryKey: qk.meds, queryFn: medsApi.list });
  // Over midnight with the app open: the list is worked out again for the new day, also without a signal.
  const day = useDay(); const seen = useRef(day); const again = q.refetch;
  useEffect(() => { if (seen.current !== day) { seen.current = day; void again(); } }, [day, again]);
  return { ...q, medications: q.data?.medications ?? [], past: q.data?.past ?? [], today: q.data?.today ?? [] };
}

export function useCareEvents() {
  const q = useQuery({ queryKey: qk.careEvents, queryFn: careApi.events });
  return { ...q, events: q.data?.events ?? [], unread: q.data?.unread ?? 0 };
}
/** What the server has learned from her logged cycles. Not asked for when nothing should be predicted. */
export const usePredictions = (on: boolean) => useQuery({ queryKey: qk.predictions, queryFn: meApi.cyclePredictions, enabled: on, retry: 1 });
export const useScreenings = () => useQuery({ queryKey: ['screenings'], queryFn: meApi.screenings });
export const useMyCamps = () => useQuery({ queryKey: ['my-camps'], queryFn: campApi.mine });
export const useSubscription = () => useQuery({ queryKey: ['subscription'], queryFn: shopApi.subscription });
export const usePurchases = () => useQuery({ queryKey: ['purchases'], queryFn: shopApi.purchases });
export const useMyPrograms = () => useQuery({ queryKey: ['programs'], queryFn: shopApi.programs });
export const useClosure = () => useQuery({ queryKey: ['closure'], queryFn: profileApi.closure });
export const useCareShares = () => useQuery({ queryKey: qk.careShares, queryFn: careApi.list });

export const useRefreshAll = () => {
  const qc = useQueryClient();
  return () => qc.invalidateQueries();
};
