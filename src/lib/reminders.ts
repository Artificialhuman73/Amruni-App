import { useEffect, useState } from 'react';
import { AppState, Platform } from 'react-native';
import { create } from 'zustand';
import * as Notifications from 'expo-notifications';
import { useRouter, type Href } from 'expo-router';
import { useQuery } from '@tanstack/react-query';
import { journalApi, meApi, moodApi } from '@/services/endpoints';
import { useApp } from '@/store/app';
import { qk, useAppointments, useCamps, useMeds, useMyCamps } from '@/features/queries';
import { isUpcoming, startOf } from './appointments';
import { cycleView } from './cycle';
import { addDays } from './dates';
import { heavyCheck, planNudges } from './nudges';
import { useDay } from './useDay';
import { useWho } from './who';
import { translate } from './i18n';

/**
 * Reminders are scheduled on the phone, so they work offline and nothing about
 * a person's health passes through a push service. The words on the lock
 * screen never say what the reminder is about (SRS FR-081): details are behind
 * the tap.
 */
const CHANNEL = 'reminders';
const PREFIX = 'amruni:';

Notifications.setNotificationHandler({
  handleNotification: async () => ({ shouldShowBanner: true, shouldShowList: true, shouldPlaySound: false, shouldSetBadge: false }),
});

export type Want = { id: string; body: string; href: string; trigger: Notifications.SchedulableNotificationTriggerInput };
const T = Notifications.SchedulableTriggerInputTypes;

async function channel() {
  if (Platform.OS !== 'android') return;
  await Notifications.setNotificationChannelAsync(CHANNEL, {
    name: 'Reminders', importance: Notifications.AndroidImportance.DEFAULT,
    lockscreenVisibility: Notifications.AndroidNotificationVisibility.PRIVATE,
  });
}

/** Goes up whenever the schedule should be worked out again: permission was just given, or the app came back from the phone's settings. */
const useAgain = create<{ n: number }>(() => ({ n: 0 }));
const again = () => useAgain.setState((s) => ({ n: s.n + 1 }));

/** Asked at the moment a reminder would help, never at launch. */
export async function askForReminders(): Promise<boolean> {
  try {
    await channel();
    const now = await Notifications.getPermissionsAsync();
    const ok = now.granted || (now.canAskAgain && (await Notifications.requestPermissionsAsync()).granted);
    if (ok) again();
    return ok;
  } catch { return false; }
}
export const remindersAllowed = async () => { try { return (await Notifications.getPermissionsAsync()).granted; } catch { return false; } };

/** Android only sends a reminder to the minute with a separate permission, which newer phones leave off. Always true on an iPhone. */
export const remindersOnTime = async () => { try { return (await Notifications.getExactAlarmPermissionsAsync()).granted; } catch { return true; } };
/** Opens the phone's own page for it, and answers when the person comes back. */
export async function askForOnTime(): Promise<boolean> {
  try { const ok = (await Notifications.requestExactAlarmPermissionsAsync()).granted; if (ok) again(); return ok; } catch { return false; }
}
/** How long before a visit to remind. When Android may be up to an hour late, it is asked for earlier, so it still comes before the visit. */
export const soonBefore = (onTime: boolean) => (onTime ? 30 : 75) * 60_000;

let running: Promise<void> = Promise.resolve();
/** Makes the phone's schedule match `want`: removes ours that no longer apply, adds what is new. One at a time. */
export function applyReminders(list: Want[], onTime = true) {
  // An alarm set as "about then" stays that way, so the kind is part of the id: allowing exact ones sets them again.
  const want = onTime ? list : list.map((w) => ({ ...w, id: `${w.id}:about` }));
  running = running.then(async () => {
    try {
      const have = (await Notifications.getAllScheduledNotificationsAsync()).map((n) => n.identifier).filter((id) => id.startsWith(PREFIX));
      const ids = new Set(want.map((w) => PREFIX + w.id));
      await Promise.all(have.filter((id) => !ids.has(id)).map((id) => Notifications.cancelScheduledNotificationAsync(id)));
      if (!want.length || !(await remindersAllowed())) return;
      await channel();
      for (const w of want) {
        if (have.includes(PREFIX + w.id)) continue;
        await Notifications.scheduleNotificationAsync({ identifier: PREFIX + w.id, content: { title: 'Amruni', body: w.body, data: { href: w.href } }, trigger: w.trigger });
      }
    } catch { /* a phone that refuses alarms still has the app */ }
  });
  return running;
}

/** Keeps the schedule in step with appointments, medicines, cycle and the switches in Settings. */
export function useReminderSync() {
  const notify = useApp((s) => s.prefs.notify);
  const lang = useApp((s) => s.prefs.language);
  const cycle = useApp((s) => s.cycle);
  const pregnant = useApp((s) => s.settings.pregnancyMode);
  const { predictions } = useWho();
  const appts = useAppointments().data;
  const meds = useMeds().data;
  const camps = useCamps().data;
  const mine = useMyCamps().data;
  // The same prediction Track shows, so the reminder and the page never disagree.
  const learn = notify.cycle && predictions && !pregnant;
  const ml = useQuery({ queryKey: qk.predictions, queryFn: meApi.cyclePredictions, enabled: learn, retry: 1 });
  const learned = ml.data?.ready ? ml.data.nextPeriod?.likely ?? null : null;
  const waiting = learn && ml.isLoading;
  const n = useAgain((s) => s.n);
  // Only the days written on, and whether lately was hard: a very low mood, or a heavy self-check in the last two weeks.
  const nudge = useApp((s) => s.prefs.nudge);
  const today = useDay();
  const nudging = !!nudge && nudge.pace !== 'off';
  const journal = useQuery({ queryKey: qk.journal, queryFn: journalApi.list, enabled: nudging });
  const since = addDays(today, -2);
  const moods = useQuery({ queryKey: qk.moods(since), queryFn: () => moodApi.list({ since }), enabled: nudging });
  const checks = useQuery({ queryKey: ['screenings'], queryFn: meApi.screenings, enabled: nudging });
  const unread = nudging && (journal.isLoading || moods.isLoading || checks.isLoading);
  const [onTime, setOnTime] = useState<boolean | null>(null);
  useEffect(() => { void remindersOnTime().then(setOnTime); }, [n]);
  useEffect(() => { const sub = AppState.addEventListener('change', (s) => { if (s === 'active') again(); }); return () => sub.remove(); }, []);

  useEffect(() => {
    if (!appts || !meds || waiting || unread || onTime == null) return;
    const t = (s: string) => translate(lang, s);
    const want: Want[] = [];
    const at = (id: string, date: Date, body: string, href: string) => {
      // The time and language are part of the id, so a moved appointment is rescheduled.
      if (date.getTime() > Date.now() + 5000) want.push({ id: `${id}:${date.getTime()}:${lang}`, body: t(body), href, trigger: { type: T.DATE, date, channelId: CHANNEL } });
    };
    if (notify.appointments) for (const a of appts.filter((x) => isUpcoming(x))) {
      const s = startOf(a); if (!s) continue;
      at(`appt-day-${a.appointmentId}`, new Date(s.getTime() - 24 * 3600_000), 'You have an appointment tomorrow.', `/waiting/${a.appointmentId}`);
      at(`appt-soon-${a.appointmentId}`, new Date(s.getTime() - soonBefore(onTime)), onTime ? 'Your appointment is in 30 minutes.' : 'Your appointment is coming up soon.', `/waiting/${a.appointmentId}`);
    }
    if (notify.medicines) {
      const times = new Set(meds.medications.filter((m) => m.active !== false).flatMap((m) => m.times ?? []));
      for (const time of times) {
        const m = /^(\d{1,2}):(\d{2})$/.exec(time); if (!m) continue;
        want.push({ id: `med-${time}:${lang}`, body: t('It is time for a reminder you set.'), href: '/medicines', trigger: { type: T.DAILY, hour: Number(m[1]), minute: Number(m[2]), channelId: CHANNEL } });
      }
    }
    if (learn) {
      const next = learned ?? cycleView(cycle).nextPeriod;
      if (next) { const [y, mo, d] = addDays(next, -2).split('-').map(Number); at('cycle', new Date(y, mo - 1, d, 9), 'There is an update for you in Track.', '/(app)/(tabs)/track'); }
    }
    if (notify.checkins) want.push({ id: `checkin:${lang}`, body: t('A quiet minute for yourself?'), href: '/mood', trigger: { type: T.WEEKLY, weekday: 1, hour: 18, minute: 0, channelId: CHANNEL } });
    if (notify.camps) for (const x of (camps ?? []).filter((c) => mine?.includes(c.id) && c.status === 'upcoming')) {
      const [y, mo, d] = addDays(x.startsOn, -1).split('-').map(Number);
      at(`camp-${x.id}`, new Date(y, mo - 1, d, 18), 'Something you signed up for is tomorrow.', `/camps/${x.id}`);
    }
    const low = [...(journal.data ?? []).filter((e) => e.date >= since).map((e) => e.mood?.valence), ...(moods.data ?? []).map((m) => m.valence)].some((v) => v != null && v <= -2)
      || (checks.data ?? []).some((r) => heavyCheck(r) && Date.now() - new Date(r.createdAt).getTime() < 14 * 86_400_000);
    for (const x of planNudges({ nudge, today, written: (journal.data ?? []).map((e) => e.date), low, sundayTaken: notify.checkins })) {
      const [y, mo, d] = x.date.split('-').map(Number); const [h, mi] = nudge!.at.split(':').map(Number);
      at(`nudge-${x.key}`, new Date(y, mo - 1, d, h, mi), x.body, '/journal/write');
    }
    void applyReminders(want, onTime);
  }, [appts, meds, camps, mine, notify, lang, cycle, learn, learned, waiting, n, onTime, nudge, today, since, unread, journal.data, moods.data, checks.data]);
}

/** A tapped reminder opens the thing it was about, once. */
export function useReminderTaps() {
  const router = useRouter();
  const last = Notifications.useLastNotificationResponse();
  useEffect(() => {
    const href = last?.notification.request.content.data?.href;
    if (typeof href !== 'string' || !href.startsWith('/')) return;
    void Notifications.clearLastNotificationResponseAsync();
    router.push(href as Href);
  }, [last, router]);
}
