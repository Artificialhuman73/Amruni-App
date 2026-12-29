import type { Nudge } from '@/lib/nudges';
import { create } from 'zustand';
import { loadToken, readJSON, saveToken, writeJSON, removeKey } from '@/lib/storage';
import { setAuthToken, setUnauthorizedHandler } from '@/services/http';
import { authApi, meApi, profileApi, type MePayload, type Profile } from '@/services/endpoints';
import { waitingUnder, clearOutbox } from '@/services/outbox';
import { clearReadCache } from '@/services/readCache';
import { clearMarks } from '@/lib/doses';
import { stageFromServer, toServerStage, type GoalId, type Stage } from '@/lib/lifeStage';
import type { CycleState, PregnancyState } from '@/lib/cycle';

/* Server-owned slices, mirrored here so every screen reads instantly and
 * works offline. Device-only preferences live in `prefs`. */

export type UserSlice = { name: string | null; dob: string | null; lifeStage: string | null; goal: string | null; isOnboarded: boolean };
export type SettingsSlice = MePayload['settings'];
export type HealthSlice = MePayload['health'];

export type Prefs = {
  theme: 'system' | 'light' | 'dark';
  language: 'en' | 'kn';
  stage: Stage | null;
  goals: GoalId[];
  appLock: boolean;
  largeUi: boolean;
  bloomSeen: boolean;
  notify: { appointments: boolean; cycle: boolean; medicines: boolean; checkins: boolean; camps: boolean };
  /** A nudge to write in the journal. Missing until she has answered the offer. */
  nudge?: Nudge;
  channels: { sms: boolean; whatsapp: boolean; email: boolean };
  /** Purposes she has agreed to on this phone, with the notice version. Mirrors the server record so the app never asks twice, even before the server route is live. */
  consented: Record<string, string>;
  /** She has set her cycle and period length herself, so 28 and 5 are her numbers and not only where Track starts. */
  cycleTold?: boolean;
  /** Look up the sky by itself while she writes in the journal. */
  journalWeather: boolean;
  /** The phone's location question came up once by itself. After that only a tap brings it back. */
  weatherAsked: boolean;
};

const defaultPrefs: Prefs = {
  theme: 'system', language: 'en', stage: null, goals: [], appLock: false, largeUi: false, bloomSeen: false,
  notify: { appointments: true, cycle: true, medicines: true, checkins: false, camps: false },
  channels: { sms: true, whatsapp: false, email: false },
  consented: {}, journalWeather: true, weatherAsked: false,
};

const emptyCycle: CycleState = { lastPeriodStart: null, cycleLength: 28, periodLength: 5, loggedDays: {} };
const emptyPreg: PregnancyState = {
  lastPeriodStart: null, dueDateOverride: null, prePregnancyWeightKg: null, heightCm: null,
  trustedContacts: [], weightLogs: [], kickCounts: {}, loggedDays: {},
};
const emptyUser: UserSlice = { name: null, dob: null, lifeStage: null, goal: null, isOnboarded: false };
const emptyHealth: HealthSlice = { conditions: [], allergies: [], bloodGroup: null };
const defaultSettings: SettingsSlice = {
  notifications: true, anonymousMode: true, identityWarningSeen: 0, weightTracking: false, conceiveMode: false, pregnancyMode: false,
};

type Data = {
  phone: string | null;
  user: UserSlice;
  cycle: CycleState;
  pregnancy: PregnancyState;
  health: HealthSlice;
  settings: SettingsSlice;
  prefs: Prefs;
  /** Gender, contact and lifestyle details. Whole-object writes: the server stores one encrypted record. */
  profile: Profile;
};

type State = Data & {
  hydrated: boolean;
  token: string | null;
  /** True once the server's copy has been read this session. Never sync before it. */
  serverSynced: boolean;
  /** Local edits not yet pushed. A refresh must not overwrite them. */
  dirty: boolean;
  profileDirty: boolean;
  healthDirty: boolean;
  /** Where to go once Home first appears (the first action picked at the end of onboarding). */
  intent: 'mood' | null;

  hydrate: () => Promise<void>;
  signIn: (phone: string, payload: MePayload & { token: string }) => Promise<void>;
  signOut: () => Promise<void>;
  refresh: () => Promise<void>;
  /** Sends what could not be sent before. Called whenever the app or the signal comes back. */
  catchUp: () => Promise<void>;

  patchUser: (p: Partial<UserSlice>) => void;
  patchSettings: (p: Partial<SettingsSlice>) => void;
  patchCycle: (p: Partial<CycleState>) => void;
  logCycleDay: (date: string, log: { flow: string | null; symptoms: string[] }) => void;
  patchPregnancy: (p: Partial<PregnancyState>) => void;
  patchHealth: (p: Partial<HealthSlice>) => void;
  patchPrefs: (p: Partial<Prefs>) => void;
  patchProfile: (p: Partial<Profile>) => void;
  setIntent: (i: State['intent']) => void;
  completeOnboarding: (a: { stage: Stage; goals: GoalId[]; settings: Partial<SettingsSlice>; profile: Partial<Profile> }) => void;
};

const STORE_KEY = 'amruni_state_v2';
/** Signed in and set up, read from the phone itself: a link can arrive before the store has loaded. */
export async function readyOnDisk(): Promise<boolean> {
  try {
    const [saved, token] = await Promise.all([readJSON<Partial<Data> | null>(STORE_KEY, null), loadToken()]);
    return Boolean(token && saved?.user?.isOnboarded);
  } catch { return false; }
}
/** Unsent drafts and per-person device notes. They go when the person signs out. */
export const DEVICE_KEYS = ['amruni_onboarding', 'amruni_form_drafts', 'amruni_journal_draft', 'amruni_last_weather', 'amruni_program_days', 'amruni_cart', 'amruni_reminders', 'amruni_notes_read',
  // Half-finished self-checks: answers about someone's mind must not outlive their sign-in.
  ...['phq9', 'gad7', 'epds', 'dass21', 'pcl5', 'cssrs', 'asrm', 'olife', 'vanderbilt', 'hamd', 'srq20', 'menopause'].map((t) => `amruni_screening_${t}`)];

function fromServer(p: MePayload, phone: string | null, prev: Data): Data {
  const stage = prev.prefs.stage ?? stageFromServer(p.user.lifeStage, p.user.dob);
  return {
    phone: p.user.phone || phone,
    user: { ...p.user, goal: p.user.goal ?? prev.user.goal },
    cycle: p.cycle,
    pregnancy: { ...emptyPreg, ...p.pregnancy },
    health: p.health ?? prev.health,
    settings: { ...defaultSettings, ...p.settings },
    prefs: { ...prev.prefs, stage },
    profile: prev.profile,
  };
}

const snapshotOf = (s: State) => ({
  user: { ...s.user, lifeStage: (s.prefs.stage ? toServerStage(s.prefs.stage) : s.user.lifeStage) ?? undefined },
  cycle: s.cycle,
  pregnancy: s.pregnancy,
  settings: s.settings,
});

let syncTimer: ReturnType<typeof setTimeout> | null = null;
let saveTimer: ReturnType<typeof setTimeout> | null = null;
let profileTimer: ReturnType<typeof setTimeout> | null = null;
let healthTimer: ReturnType<typeof setTimeout> | null = null;

/** Steps out of the signed-in screens before the account is cleared: taking them away while they are open sends the router round in circles. */
let leave: () => Promise<void> = async () => undefined;
export const setLeave = (fn: () => Promise<void>) => { leave = fn; };

export const useApp = create<State>((set, get) => {
  const syncSoon = () => {
    set({ dirty: true });
    if (syncTimer) clearTimeout(syncTimer);
    syncTimer = setTimeout(async () => {
      const s = get();
      // PUT /me/state overwrites the cycle, pregnancy and settings rows with
      // whatever it is sent. Pushing before we have read the server's copy
      // would let a fresh install wipe an account's data.
      if (!s.token || !s.serverSynced) return;
      try {
        await meApi.syncState(snapshotOf(s));
        // Something changed while this was on its way: that part has not been sent yet.
        const n = get();
        if (n.cycle === s.cycle && n.pregnancy === s.pregnancy && n.settings === s.settings && n.user === s.user && n.prefs.stage === s.prefs.stage) set({ dirty: false });
      } catch { /* tried again when the app or the signal comes back */ }
    }, 700);
  };

  const syncProfileSoon = () => {
    if (profileTimer) clearTimeout(profileTimer);
    profileTimer = setTimeout(async () => {
      const s = get();
      if (!s.token || !s.profileDirty) return;
      const sent = s.profile;
      try { await profileApi.put(sent); if (get().profile === sent) set({ profileDirty: false }); } catch { /* tried again when the app or the signal comes back */ }
    }, 700);
  };
  /** An allergy that never reached the doctor is worse than a slow save, so it stays marked until the server has it. */
  const syncHealthSoon = () => {
    if (healthTimer) clearTimeout(healthTimer);
    healthTimer = setTimeout(async () => {
      const s = get();
      if (!s.token || !s.healthDirty) return;
      const sent = s.health;
      try { await meApi.putHealth(sent); if (get().health === sent) set({ healthDirty: false }); } catch { /* tried again when the app or the signal comes back */ }
    }, 300);
  };
  const pullProfile = async () => {
    if (get().profileDirty) { syncProfileSoon(); return; }
    try {
      const p = await profileApi.get();
      if (!p || get().profileDirty) return;
      const prefs = { ...get().prefs };
      if (p.stage) prefs.stage = p.stage as Stage;
      if (p.goals) prefs.goals = p.goals as GoalId[];
      if (p.channels) prefs.channels = p.channels;
      set({ profile: p, prefs });
    } catch { /* keep the phone's copy */ }
  };

  const mutate = <K extends keyof Data>(key: K, value: Data[K]) => { set({ [key]: value } as Pick<State, K>); syncSoon(); };

  return {
    phone: null, user: emptyUser, cycle: emptyCycle, pregnancy: emptyPreg, health: emptyHealth, settings: defaultSettings,
    prefs: defaultPrefs, profile: {}, hydrated: false, token: null, serverSynced: false, dirty: false, profileDirty: false, healthDirty: false, intent: null,

    hydrate: async () => {
      const [saved, token] = await Promise.all([readJSON<Partial<Data> | null>(STORE_KEY, null), loadToken()]);
      setAuthToken(token);
      set({
        ...(saved ?? {}),
        prefs: { ...defaultPrefs, ...(saved?.prefs ?? {}) },
        token, hydrated: true,
      });
      setUnauthorizedHandler(() => { void get().signOut(); });
    },

    signIn: async (phone, payload) => {
      setAuthToken(payload.token);
      await saveToken(payload.token);
      const prev = get();
      set({ ...fromServer(payload, phone, { ...prev, prefs: { ...prev.prefs, stage: null } }), token: payload.token, serverSynced: true, dirty: false, healthDirty: false });
      await pullProfile();
    },

    signOut: async () => {
      if (!get().token) return;
      await leave();
      setAuthToken(null);
      await Promise.all([saveToken(null), removeKey(STORE_KEY), clearOutbox(), clearReadCache(), clearMarks(), ...DEVICE_KEYS.map(removeKey)]);
      set({
        phone: null, user: emptyUser, cycle: emptyCycle, pregnancy: emptyPreg, health: emptyHealth, settings: defaultSettings,
        prefs: { ...defaultPrefs, theme: get().prefs.theme, language: get().prefs.language, bloomSeen: true }, profile: {}, token: null, serverSynced: false, dirty: false, profileDirty: false, healthDirty: false, intent: null,
      });
    },

    refresh: async () => {
      try {
        const payload = await meApi.get();
        const s = get();
        if (s.healthDirty) { payload.health = s.health; syncHealthSoon(); }
        if (s.dirty) {
          // Her local edits are newer than anything the server holds: keep
          // them, take only what she cannot have changed, and push.
          set({ serverSynced: true, health: payload.health ?? s.health });
          syncSoon();
        } else {
          const next = fromServer(payload, s.phone, s);
          // Days logged without a signal and not sent yet are newer than the server's copy.
          const days = waitingUnder('/me/cycle/logs/');
          if (days.length && next.cycle) {
            const logged = { ...next.cycle.loggedDays };
            for (const d of days) { if (s.cycle.loggedDays[d]) logged[d] = s.cycle.loggedDays[d]; else delete logged[d]; }
            next.cycle = { ...next.cycle, loggedDays: logged };
          }
          set({ ...next, serverSynced: true });
        }
        await pullProfile();
      } catch { /* offline or 401 (handled): keep what we have */ }
    },

    catchUp: async () => {
      const s = get();
      if (!s.token) return;
      if (!s.serverSynced) { await s.refresh(); return; }
      if (s.dirty) syncSoon();
      if (s.healthDirty) syncHealthSoon();
      if (s.profileDirty) syncProfileSoon();
    },

    patchUser: (p) => mutate('user', { ...get().user, ...p }),
    patchSettings: (p) => mutate('settings', { ...get().settings, ...p }),
    patchCycle: (p) => mutate('cycle', { ...get().cycle, ...p }),
    logCycleDay: (date, log) => {
      const c = get().cycle;
      set({ cycle: { ...c, loggedDays: { ...c.loggedDays, [date]: log } } });
      void meApi.putCycleLog(date, log);
    },
    patchPregnancy: (p) => mutate('pregnancy', { ...get().pregnancy, ...p }),
    patchHealth: (p) => {
      set({ health: { ...get().health, ...p }, healthDirty: true });
      syncHealthSoon();
    },
    patchPrefs: (p) => set({ prefs: { ...get().prefs, ...p } }),
    patchProfile: (p) => { set({ profile: { ...get().profile, ...p }, profileDirty: true }); syncProfileSoon(); },

    setIntent: (intent) => set({ intent }),
    completeOnboarding: ({ stage, goals, settings, profile }) => {
      const s = get();
      set({
        prefs: { ...s.prefs, stage, goals, largeUi: stage === 'ageing' ? true : s.prefs.largeUi },
        user: { ...s.user, goal: goals[0] ?? null, lifeStage: toServerStage(stage), isOnboarded: true },
        settings: { ...s.settings, ...settings },
        profile: { ...s.profile, ...profile, stage, goals }, profileDirty: true,
      });
      syncSoon();
      syncProfileSoon();
    },
  };
});

/** Persist the mirror, debounced; the token is excluded (it lives in the Keystore). */
useApp.subscribe((s) => {
  if (!s.hydrated) return;
  if (saveTimer) clearTimeout(saveTimer);
  saveTimer = setTimeout(() => {
    const { phone, user, cycle, pregnancy, health, settings, prefs, profile, dirty, profileDirty, healthDirty } = s;
    void writeJSON(STORE_KEY, { phone, user, cycle, pregnancy, health, settings, prefs, profile, dirty, profileDirty, healthDirty });
  }, 400);
});

/** Selectors used across screens. */
export const useIsSignedIn = () => useApp((s) => Boolean(s.token));
export const useIsOnboarded = () => useApp((s) => s.user.isOnboarded);

/** OTP request + verify, with the dev code surfaced only when the server returns one. */
export const signInApi = authApi;
