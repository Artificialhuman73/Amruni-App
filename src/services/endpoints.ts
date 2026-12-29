import type { FormChoice, SharedForm } from '@/lib/formShare';
import { Platform } from 'react-native';
import { api } from './http';
import { today, ymd } from '@/lib/dates';
import { queueMutation, waitingUnder } from './outbox';
import { loadMarks, markDose, settleDoses } from '@/lib/doses';
import type { History } from '@/data/history';

/**
 * The one place the server's shapes are known. Ids arrive as numbers for some
 * tables and strings for others; every id leaves here as a string, because
 * route params are strings and `5 === "5"` once kept video booking switched off.
 */

/* ──────────────────────────── shared shapes ──────────────────────────── */

export type MePayload = {
  user: { phone: string; name: string | null; dob: string | null; lifeStage: string | null; goal: string | null; isOnboarded: boolean };
  cycle: { lastPeriodStart: string | null; cycleLength: number; periodLength: number; loggedDays: Record<string, { flow?: string | null; symptoms?: string[] }> };
  pregnancy: {
    lastPeriodStart: string | null; dueDateOverride: string | null; prePregnancyWeightKg: number | null; heightCm: number | null;
    trustedContacts: { id?: string; name: string; phone: string }[]; weightLogs: { date: string; weightKg: number }[];
    kickCounts: Record<string, number>; loggedDays: Record<string, { mood?: string | null; valence?: number | null; symptoms?: string[] }>;
  };
  health: { conditions: string[]; allergies: string[]; bloodGroup: string | null };
  settings: {
    notifications: boolean; anonymousMode: boolean; identityWarningSeen: number;
    weightTracking: boolean; conceiveMode: boolean; pregnancyMode: boolean;
  };
};

export type Licence = { id: string; country: string; region?: string; authority: string; number: string; expiresOn: string | null; expired: boolean };
export type Doctor = {
  id: string; name: string; specialty: string; exp: string; videoFee: number; chatFee: number; phone?: string; photo?: string | null; nextSlot?: string | null;
  lang: string[]; bio?: string; rating?: number; reviews?: number; licences?: Licence[]; licenceStatus?: string;
};
export type Slot = { id: string; doctorId: string; date: string; start: string; end: string; time: string; mode: string; price: number; status: string };
export type Payment = { paymentId: string; appointmentId: string; provider: 'mock' | 'razorpay' | 'free'; orderId: string; amount: number; currency: string; status: string; keyId?: string | null };
export type ConsultRecord = {
  id: string; diagnosis?: string | null; notes?: string | null; vitals?: Record<string, string>;
  prescription?: { name: string; dose?: string; frequency?: string; duration?: string }[]; followUp?: string | null;
};
export type Appointment = {
  appointmentId: string; doctorId: string; slotId?: string | null; date: string; time: string; reason?: string | null;
  consultMode: 'video' | 'chat'; amount: number; fee?: string; status: string; meetLink?: string | null; meetProvider?: string | null;
  createdAt: string; doctor?: Doctor | null; record?: ConsultRecord | null; anonymous?: boolean;
};

const d = <T>(p: Promise<{ data: T }>) => p.then((r) => r.data);
const str = (v: unknown) => (v == null ? '' : String(v));
const statusCode = (e: unknown) => (e as { response?: { status?: number } }).response?.status;
/** 404 and 405 both mean "this server does not have that route yet". */
const notLive = (e: unknown) => [404, 405].includes(statusCode(e) ?? 0);
const orElse = async <T>(p: Promise<T>, fallback: T): Promise<T> => { try { return await p; } catch (e) { if (notLive(e)) return fallback; throw e; } };

/** "14 yrs exp" already says it; the web once showed "14 yrs exp exp". */
const cleanExp = (x: unknown) => str(x).replace(/\s+exp(\s+exp)*$/i, ' experience').replace(/\byrs\b/i, 'years');
const toDoctor = (x: Doctor): Doctor => ({ ...x, id: str(x.id), exp: cleanExp(x.exp), lang: x.lang ?? [], specialty: x.specialty });
const toSlot = (x: Slot): Slot => ({ ...x, id: str(x.id), doctorId: str(x.doctorId) });
const toAppt = (x: Appointment): Appointment => ({ ...x, appointmentId: str(x.appointmentId), doctorId: str(x.doctorId), slotId: x.slotId == null ? null : str(x.slotId), doctor: x.doctor ? toDoctor(x.doctor) : null });

/* ─────────────────────────────── auth + me ─────────────────────────────── */

export const authApi = {
  requestOtp: (phone: string) => d<{ sent: boolean; devCode?: string }>(api.post('/auth/request-otp', { phone })),
  verifyOtp: (phone: string, code: string) => d<MePayload & { token: string }>(api.post('/auth/verify-otp', { phone, code })),
};

export const meApi = {
  get: () => d<MePayload>(api.get('/me')),
  patch: (p: Partial<{ name: string; dob: string; lifeStage: string; isOnboarded: boolean }>) => d<MePayload>(api.patch('/me', p)),
  syncState: (s: unknown) => d<{ success: boolean }>(api.put('/me/state', s)),
  putHealth: (h: MePayload['health']) => d<unknown>(api.put('/me/health', h)),
  putCycle: (c: { lastPeriodStart: string | null; cycleLength: number; periodLength: number }) => d<unknown>(api.put('/me/cycle', c)),
  deleteCycleLog: (day: string) =>
    queueMutation({ method: 'delete', url: `/me/cycle/logs/${day}`, retryNotFound: true, optimistic: { success: true } }),
  putCycleLog: (day: string, log: { flow: string | null; symptoms: string[] }) =>
    queueMutation({ method: 'put', url: `/me/cycle/logs/${day}`, body: log, optimistic: { success: true } }),
  cyclePredictions: () => d<CyclePredictions>(api.get('/me/cycle/predictions')),
  saveScreening: (s: { tool: string; score: number; answers: number[]; summary?: string }) => d<unknown>(api.post('/me/screenings', s)),
  screenings: () => d<ScreeningRow[]>(api.get('/me/screenings')),
  removeScreening: (id: number) => d<unknown>(api.delete(`/me/screenings/${id}`)),
  pcosScreening: (a: PcosAnswers) => d<PcosResult>(api.post('/me/pcos-screening', a)),
  conditions: () => d<string[]>(api.get('/me/conditions')),
  addCondition: (condition: string) => d<unknown>(api.post('/me/conditions', { condition })),
  removeCondition: (condition: string) => d<unknown>(api.delete(`/me/conditions/${encodeURIComponent(condition)}`)),
};

export type ScreeningRow = { id?: number; tool: string; score: number; summary?: string | null; createdAt: string };

/** Everything about a person that the sign-up tables have no column for. */
export type Profile = {
  gender?: 'female' | 'male' | 'other'; periods?: 'yes' | 'stopped' | 'never';
  email?: string; address?: string; city?: string; state?: string; country?: string; language?: string; occupation?: string;
  student?: boolean; institution?: string; emergencyName?: string; emergencyPhone?: string; emergencyRelation?: string;
  heightCm?: number; weightKg?: number; maritalStatus?: string; familyHistory?: string; smoking?: string; alcohol?: string;
  activity?: string; diet?: string; sleepHours?: number; snoring?: string; stress?: number; muscleLoss?: string; surgeries?: string;
  stage?: string; goals?: string[];
  /** Program id → the dates ticked off, so a program carries on after signing in on another phone. */
  programDays?: Record<string, string[]>;
  hospitalisations?: string; addictions?: string; photo?: string; channels?: { sms: boolean; whatsapp: boolean; email: boolean };
};
export const profileApi = {
  /** null = this server has no profile route yet, so the phone's copy stands. */
  get: () => orElse<Profile | null>(d<{ profile: Profile }>(api.get('/me/profile')).then((x) => x.profile), null),
  /** Not queued: the store keeps it marked as unsent until the server really has it. */
  put: (profile: Profile) => d<{ profile: Profile }>(api.put('/me/profile', { profile })),
  exportData: () => d<Record<string, unknown>>(api.get('/me/export')),
  closure: () => orElse(d<{ requestedAt: string | null }>(api.get('/me/closure')), { requestedAt: null }),
  requestClosure: (reason?: string) => d<unknown>(api.post('/me/closure', { reason: reason ?? null })),
  withdrawClosure: () => d<unknown>(api.delete('/me/closure')),
};

export type CycleInsight = { icon?: string; iconKey?: string; text: string; action?: string };
export type CyclePredictions = {
  ready: boolean; reason?: string;
  nextPeriod?: { likely: string; windowStart: string; windowEnd: string; daysUntil: number; confidence: 'low' | 'medium' | 'high'; personalized: boolean };
  cycleLength?: { predicted: number; declared: number | null };
  ovulationDate?: string; fertileDays?: string[]; predictedDays?: string[]; cycleDay?: number | null; phase?: 'menstrual' | 'follicular' | 'ovulation' | 'luteal';
  regularity?: { label?: string; [k: string]: unknown };
  history?: { start: string; end: string; length: number }[]; cyclesKnown?: number;
  insights?: CycleInsight[]; hasPcos?: boolean; irregularConditions?: string[];
  pcosSignal?: { band: 'moderate' | 'high'; topFactors?: unknown[] } | null;
};
export type PcosAnswers = {
  age?: number; bmi?: number; irregular: boolean; weightGain: boolean; hairGrowth: boolean; skinDarkening: boolean;
  pimples: boolean; fastFood: boolean; regExercise: boolean;
};
export type PcosResult = {
  probability: number; band: 'low' | 'moderate' | 'high'; message: string; auc?: number | null;
  topFactors?: string[]; model?: string;
};

/* ───────────────────────────── consultations ───────────────────────────── */

export const doctorApi = {
  list: () => d<Doctor[]>(api.get('/doctors')).then((x) => x.map(toDoctor)),
  get: (id: string) => d<Doctor>(api.get(`/doctors/${id}`)).then(toDoctor),
  slots: (id: string) => d<Slot[]>(api.get(`/doctors/${id}/slots`)).then((x) => x.map(toSlot)),
};

export const bookingApi = {
  create: (b: { slotId?: string; doctorId?: string; mode: 'video' | 'chat'; reason: string; anonymous?: boolean; historyShare?: ShareChoice }) =>
    d<{ appointmentId: string; anonymous: boolean; payment: Payment }>(api.post('/bookings', b)),
  confirmPayment: (paymentId: string, details: { providerPaymentId?: string; signature?: string } = {}) =>
    d<Appointment>(api.post(`/payments/${paymentId}/confirm`, details)).then(toAppt),
  mine: () => d<Appointment[]>(api.get('/appointments')).then((x) => x.map(toAppt)),
  get: async (id: string): Promise<Appointment | null> => {
    try { return toAppt(await d<Appointment>(api.get(`/appointments/${id}`))); }
    catch (e) { if (statusCode(e) === 404) return null; throw e; }
  },
  cancel: (id: string) => d<unknown>(api.delete(`/appointments/${id}`)),
  reschedule: (id: string, slotId: string) => d<Appointment>(api.post(`/appointments/${id}/reschedule`, { slotId: Number(slotId) })).then(toAppt),
};

/* ───────────────────────────────── mood ───────────────────────────────── */

export type MoodLog = {
  id: number | string; date: string; loggedAt: string; scope: 'moment' | 'day'; valence: number; intensity: number;
  word: string | null; words: string[]; factors: string[]; source?: string; journalId?: number | null;
};

export type MoodInsights = {
  ready: boolean; reason?: string; daysLogged?: number; totalLogs?: number; average?: number; lowStreak: number; needsSupport: boolean;
  cycleCorrelation: { lowest: string; lowestLabel: string; highest: string; highestLabel: string; spread: number; phases: Record<string, { mean: number; days: number }>; text?: string; prePeriod?: { text: string } | null } | null;
  factorImpact: { factor: string; mean: number; count: number; delta: number }[];
};

export const moodApi = {
  list: (p: { since?: string; until?: string } = {}) => d<MoodLog[]>(api.get('/mood', { params: p })),
  create: (m: {
    date: string; loggedAt: string; scope: 'moment' | 'day'; valence: number; intensity: number;
    words: string[]; factors: string[]; source?: string; journalId?: number | null;
  }) => d<MoodLog>(api.post('/mood', {
    ...m, word: m.words[0] ?? null, source: m.source ?? 'checkin', journalId: m.journalId ?? null,
  })),
  remove: (id: number | string) => d<unknown>(api.delete(`/mood/${id}`)),
  insights: () => d<MoodInsights>(api.get('/mood/insights')),
  vocabulary: () => d<{ words: Record<string, Record<string, number>>; factors: Record<string, number> }>(api.get('/mood/vocabulary')),
};

/* ──────────────────────────────── journal ──────────────────────────────── */

export type Weather = { code: number; id: string; label: string; mood: 'bright' | 'grey' | 'wet' | 'storm' | 'cold'; isDay: boolean; tempC: number | null; light?: 'dawn' | 'day' | 'dusk' | 'night'; capturedAt?: string };
/** Where she was when she wrote it. Stored with the entry and never worked out again. */
export type JournalContext = {
  capturedFor?: string; kind?: 'cycle' | 'pregnancy'; prompt?: string; weather?: Weather;
  cycleDay?: number | null; phase?: string | null; flow?: string | null; symptoms?: string[];
  weeks?: number; trimester?: 1 | 2 | 3; daysToGo?: number; kicks?: number;
};
export type JournalEntry = {
  id: string; date: string; text: string; tags: string[]; moodLogId?: string | null; context?: JournalContext;
  bringToAppointment?: boolean; sharedAsPostId?: string | null; createdAt?: string; updatedAt?: string; mood?: MoodLog | null;
};
export type JournalBody = Pick<JournalEntry, 'date' | 'text' | 'tags'> & Partial<Pick<JournalEntry, 'moodLogId' | 'context' | 'bringToAppointment'>>;

export const journalApi = {
  list: () => d<JournalEntry[]>(api.get('/journal')),
  create: (e: JournalBody) => d<JournalEntry>(api.post('/journal', { context: {}, moodLogId: null, bringToAppointment: false, ...e })),
  /** The server replaces the whole entry, so the whole entry is sent. */
  update: (id: number | string, e: Required<JournalBody>) => d<JournalEntry>(api.patch(`/journal/${id}`, e)),
  remove: (id: number | string) => d<unknown>(api.delete(`/journal/${id}`)),
  share: (id: number | string, isAnonymous: boolean) => d<Post>(api.post(`/journal/${id}/share`, { isAnonymous })),
};

/* ─────────────────────────────── community ─────────────────────────────── */

export type Held = 'care' | 'unkind';
export type Post = {
  id: string; displayName: string; isAnonymous: boolean; isMine: boolean; tags: string[]; type: 'text' | 'poll'; text: string;
  poll: { label: string; votes: number }[] | null; myVote: number | null; replyToId: string | null;
  likeCount: number; likedByMe: boolean; replyCount: number; createdAt: string;
  /** False when the safety check held the post back. Older servers do not say. */
  published?: boolean;
  /** Why it was held: the writer may need help, or it is aimed at somebody. */
  heldFor?: Held | null;
};
export type CommunityTag = { id: string; label: string; restricted?: boolean };

export const communityApi = {
  tags: () => d<CommunityTag[]>(api.get('/community/tags')),
  feed: (p: { tag?: string; before?: string; limit?: number } = {}) => d<{ posts: Post[]; nextBefore: string | null }>(api.get('/community/feed', { params: p })),
  post: (id: number | string) => d<{ post: Post; replies: Post[] }>(api.get(`/community/posts/${id}`)),
  create: (p: { tags: string[]; type: 'text' | 'poll'; text: string; pollOptions?: string[]; isAnonymous: boolean; replyToId?: number | string | null }) =>
    d<Post>(api.post('/community/posts', p)),
  like: (id: number | string) => d<{ likeCount: number; likedByMe: boolean }>(api.post(`/community/posts/${id}/like`)),
  vote: (id: number | string, optionIndex: number) => d<{ poll: Post['poll']; myVote: number | null }>(api.post(`/community/posts/${id}/vote`, { optionIndex })),
  report: (id: number | string, reason: string) => d<unknown>(api.post(`/community/posts/${id}/report`, { reason })),
  block: (id: number | string) => d<unknown>(api.post(`/community/posts/${id}/block-author`)),
  /** Only the author can. The replies under a post go with it. */
  remove: (id: number | string) => d<unknown>(api.delete(`/community/posts/${id}`)),
};

/* ───────────────────────── record, medicines, cover ───────────────────────── */

export type ShareChoice = { mode: 'all' | 'selected' | 'none'; categories?: string[]; documentIds?: (number | string)[] };
/** Newer servers also say which filled forms the doctor sees. An older one does not, and then there is nothing to switch. */
export type VisitShare = ShareChoice & { forms?: SharedForm[] };
export type HistoryData = History;
export type HistoryRequest = {
  id: string; appointmentId?: string; doctorId?: string; doctorName?: string; doctorSpecialty?: string; categories?: string[]; granted?: string[];
  status?: 'pending' | 'granted' | 'declined'; message?: string | null; createdAt?: string;
};

export const historyApi = {
  get: () => d<HistoryData>(api.get('/me/history')),
  addItem: (category: string, data: Record<string, unknown>) => d<unknown>(api.post('/me/history/items', { category, data })),
  updateItem: (id: number | string, category: string, data: Record<string, unknown>) => d<unknown>(api.put(`/me/history/items/${id}`, { category, data })),
  removeItem: (id: number | string) => d<unknown>(api.delete(`/me/history/items/${id}`)),
  /** A 3 MB file on a weak signal needs minutes, not the usual 15 seconds. */
  uploadDocument: (doc: { title: string; kind: string; data: string }, onProgress?: (part: number) => void) => d<unknown>(api.post('/me/documents', doc, { timeout: 5 * 60_000, onUploadProgress: (e) => { if (e.total) onProgress?.(e.loaded / e.total); } })),
  getDocument: (id: number | string) => d<{ id: number | string; title: string; kind: string; data: string }>(api.get(`/me/documents/${id}`)),
  removeDocument: (id: number | string) => d<unknown>(api.delete(`/me/documents/${id}`)),
  requests: () => d<HistoryRequest[]>(api.get('/me/history-requests')),
  respond: (id: number | string, allow: boolean, categories?: string[]) => d<unknown>(api.post(`/me/history-requests/${id}/respond`, { allow, categories })),
  getShare: (appointmentId: string) => d<VisitShare | null>(api.get(`/me/appointments/${appointmentId}/history-share`)),
  setShare: (appointmentId: string, share: ShareChoice & { forms?: FormChoice[] }) => d<unknown>(api.put(`/me/appointments/${appointmentId}/history-share`, share)),
};

export type Medication = {
  id: string; name: string; dose?: string | null; frequency?: string | null; times?: string[]; startedOn?: string | null; endsOn?: string | null;
  source?: string; doctorName?: string | null; active?: boolean; todayTaken?: string[];
};
export type MedBody = { name?: string; dose?: string | null; frequency?: string | null; times?: string[]; startedOn?: string; endsOn?: string | null };
/** One dose due today: a medicine and the time it is due. */
export type MedsToday = { id: string; name: string; dose?: string | null; slot: string; taken: boolean };
export type MedsPayload = { medications: Medication[]; past: Medication[]; today: MedsToday[]; dueCount: number };
export type Adherence = { days: number; scheduled: number; taken: number; rate: number | null; byMedication?: { id: string; name: string; scheduled: number; taken: number; rate: number | null }[] };
type RawMeds = { date?: string; medications?: Medication[]; past?: Medication[]; today?: { medicationId: string | number; name: string; dose?: string | null; time: string; taken: boolean }[]; dueCount?: number };
const toMed = (m: Medication): Medication => ({ ...m, id: str(m.id) });
const toMeds = (r: RawMeds): Omit<MedsPayload, 'dueCount'> => {
  const medications = (r.medications ?? []).map(toMed);
  const byId = new Map(medications.map((m) => [m.id, m]));
  return {
    medications, past: (r.past ?? []).map(toMed),
    // Names are joined from the medicine itself: servers before this release
    // send the day's schedule with the name still encrypted.
    today: (r.today ?? []).map((t) => { const m = byId.get(str(t.medicationId)); return { id: str(t.medicationId), name: m?.name ?? t.name, dose: m?.dose ?? null, slot: t.time, taken: t.taken }; }),
  };
};

export const medsApi = {
  list: async (): Promise<MedsPayload> => {
    const res = (await api.get<RawMeds>('/me/medications')) as { data: RawMeds; fromCache?: boolean; cachedAt?: number };
    const list = toMeds(res.data);
    const ends = new Map(list.medications.map((m) => [m.id, m.endsOn]));
    const now = today();
    const doses = settleDoses(list.today, {
      today: now, listDate: res.data.date ?? (res.cachedAt ? ymd(new Date(res.cachedAt)) : now), fresh: !res.fromCache,
      marks: await loadMarks(), waiting: new Set(waitingUnder('/me/medications/').map((x) => x.split('/')[0])),
      ended: (id) => { const e = ends.get(id); return !!e && e < now; },
    });
    return { ...list, today: doses, dueCount: doses.filter((x) => !x.taken).length };
  },
  adherence: (days = 14) => d<Adherence>(api.get('/me/medications/adherence', { params: { days } })),
  add: (m: MedBody & { name: string }) => d<Medication>(api.post('/me/medications', m)),
  edit: (id: string, m: MedBody) => d<Medication>(api.patch(`/me/medications/${id}`, m)),
  stop: (id: number | string) => queueMutation({ method: 'post', url: `/me/medications/${id}/stop`, optimistic: { success: true } }),
  take: (id: number | string, date: string, slot: string) =>
    queueMutation({ method: 'post', url: `/me/medications/${id}/doses`, body: { date, slot }, optimistic: { success: true } }).then((r) => markDose(str(id), slot, date, true).then(() => r)),
  undo: (id: number | string, date: string, slot: string) =>
    queueMutation({ method: 'delete', url: `/me/medications/${id}/doses?date=${encodeURIComponent(date)}&slot=${encodeURIComponent(slot)}`, optimistic: { success: true } }).then((r) => markDose(str(id), slot, date, false).then(() => r)),
};

export type PayerType = 'private' | 'employer' | 'government' | 'self';
export type Policy = {
  country: string; payerType: PayerType; insurer?: string; planName?: string; policyNumber?: string; memberId?: string; groupNumber?: string;
  policyHolder?: string; relationship?: string; validTill?: string; tpa?: string; notes?: string;
};
export type ReceiptData = {
  receiptNo: string; issuedAt: string; anonymous?: boolean; patient: { name?: string | null; note?: string | null };
  consultation: { date?: string; time?: string; mode?: string; reason?: string | null; diagnosis?: string | null; followUp?: string | null };
  practitioner: { name?: string; specialty?: string; experience?: string; country?: string };
  payment: { amount: number; currency?: string; status?: string; paidAt?: string | null; reference?: string | null };
  policy?: Partial<Policy> | null; disclaimer?: string;
};
export const insuranceApi = {
  get: () => d<Partial<Policy>>(api.get('/insurance')).then((p) => (p && p.country ? (p as Policy) : null)),
  save: (p: Policy) => d<Policy>(api.put('/insurance', p)),
  remove: () => d<unknown>(api.delete('/insurance')),
  receipt: (appointmentId: string) => d<ReceiptData>(api.get(`/insurance/receipt/${appointmentId}`)),
};

export type Intake = { id: string; formId: string; submittedAt?: string; appointmentId?: string | null };
export type FilledForm = Intake & { answers: Record<string, unknown> };
export const intakeApi = {
  list: () => d<Intake[]>(api.get('/intake')),
  latest: (formId: string) => orElse(d<{ answers: Record<string, unknown>; submittedAt?: string } | null>(api.get(`/intake/${formId}/latest`)), null),
  /** One filled form. A server without that route still gives the newest of each kind. */
  get: async (id: string, formId: string): Promise<FilledForm | null> => {
    const one = await orElse(d<FilledForm | null>(api.get(`/intake/submissions/${id}`)), null);
    if (one) return one;
    const last = await d<Partial<FilledForm> | null>(api.get(`/intake/${formId}/latest`));
    return last?.id === id && last.answers ? (last as FilledForm) : null;
  },
  remove: (id: string) => d<unknown>(api.delete(`/intake/${id}`)),
  submit: (s: { formId: string; answers: Record<string, unknown>; skippedSections?: string[]; prakriti?: unknown; appointmentId?: string | null }) =>
    d<unknown>(api.post(`/intake/${s.formId}`, { answers: s.answers, skippedSections: s.skippedSections ?? [], prakriti: s.prakriti ?? null, appointmentId: s.appointmentId ?? null })),
};

/* ──────────────────────────── care, camps, SOS ──────────────────────────── */

export type CareShare = { token: string; label: string; scopes: string[]; expiresAt?: string | null; revoked: boolean; expired: boolean; viewCount: number; lastViewed?: string | null; createdAt?: string };
export type CareEvent = { id: string; actor: 'patient' | 'caretaker' | string; actorLabel?: string | null; kind?: string; summary?: string; createdAt?: string; readAt?: string | null };
type RawEvent = CareEvent & { actor_label?: string; created_at?: string; read_at?: string | null };
const toEvent = (e: RawEvent): CareEvent => ({ ...e, id: str(e.id), actorLabel: e.actorLabel ?? e.actor_label, createdAt: e.createdAt ?? e.created_at, readAt: e.readAt ?? e.read_at ?? null });

export const careApi = {
  list: () => d<CareShare[]>(api.get('/me/care/shares')),
  create: (s: { label: string; scopes: string[]; expiresInDays: number | null }) => d<CareShare>(api.post('/me/care/shares', s)),
  revoke: (token: string) => d<unknown>(api.delete(`/me/care/shares/${token}`)),
  events: () => d<{ events: RawEvent[]; unread: number }>(api.get('/me/care/events')).then((x) => ({ events: (x.events ?? []).map(toEvent), unread: x.unread ?? 0 })),
  markRead: () => d<unknown>(api.post('/me/care/events/read')),
};

export type Camp = {
  id: string; campType: string; title: string; description?: string | null; startsOn: string; endsOn: string; startTime?: string | null; endTime?: string | null;
  venue: string; address?: string | null; city: string; fee: number; cancelled?: boolean; status: 'upcoming' | 'ongoing' | 'held' | 'cancelled';
  doctors: { id: string; name: string; specialty?: string }[];
};
const toCamp = (x: Camp): Camp => ({ ...x, id: str(x.id), fee: Number(x.fee ?? 0), doctors: (x.doctors ?? []).map((y) => ({ ...y, id: str(y.id) })) });
export const campApi = {
  recent: () => orElse(d<Camp[]>(api.get('/camps')).then((x) => x.map(toCamp)), [] as Camp[]),
  get: (id: string) => d<Camp>(api.get(`/camps/${id}`)).then(toCamp),
  mine: () => orElse(d<string[]>(api.get('/me/camps')), [] as string[]),
  register: (id: string, consentVersion: string) => d<unknown>(api.post(`/camps/${id}/register`, { consentVersion })),
  leave: (id: string) => d<unknown>(api.delete(`/camps/${id}/register`)),
};

export type SosContact = { id: number | string; name: string; phone: string; relation?: string | null; pending?: boolean };
export type SosAlert = { id: number | string; message: string; sentTo: string[]; timestamp?: string; createdAt?: string; isTest?: boolean };
export const sosApi = {
  contacts: () => d<SosContact[]>(api.get('/me/sos/contacts')).then((x) => x ?? []),
  addContact: (c: { name: string; phone: string; relation?: string | null }) =>
    queueMutation<SosContact>({ method: 'post', url: '/me/sos/contacts', body: { name: c.name, phone: c.phone, relation: c.relation ?? null },
      optimistic: { id: `pending_${Date.now()}`, name: c.name, phone: c.phone, relation: c.relation ?? null, pending: true } }),
  deleteContact: (id: number | string) =>
    queueMutation<unknown>({ method: 'delete', url: `/me/sos/contacts/${id}`, optimistic: { id, deleted: true } }),
  alerts: () => d<SosAlert[]>(api.get('/me/sos/alerts')).then((x) => x ?? []),
  // Never queued: an alert that silently waits for a signal is worse than one that fails loudly.
  saveAlert: (a: { message: string; sentTo: string[]; isTest?: boolean }) => d<SosAlert>(api.post('/me/sos/alerts', a)),
};

/* ───────────────────────────────── consent ─────────────────────────────────
 * SRS FR-010/011: separate consent per purpose, recorded with text version,
 * purpose, timestamp, channel and withdrawal status. Server route added with
 * this app (server/app/routes_consent.py). */

export type ConsentPurpose = 'account' | 'health_data' | 'teleconsultation' | 'assessment' | 'research' | 'analytics' | 'sharing';
export type ConsentRecord = { purpose: ConsentPurpose; granted: boolean; textVersion: string; channel: string; at: string };

/** Kept with each consent: where it was given. */
const CHANNEL = `${Platform.OS}-app`;
export const consentApi = {
  list: () => d<{ current: Record<string, ConsentRecord>; history: ConsentRecord[] }>(api.get('/me/consents')),
  record: (c: { purpose: ConsentPurpose; granted: boolean; textVersion: string }) =>
    queueMutation<ConsentRecord>({ method: 'post', url: '/me/consents', body: { ...c, channel: CHANNEL }, retryNotFound: true,
      optimistic: { ...c, channel: CHANNEL, at: new Date().toISOString() } }),
};

/* ───────────────────────────── learn (content) ───────────────────────────── */

export type Article = {
  id: string; title: string; summary?: string; body?: string; author?: string; reviewer?: string; reviewedOn?: string;
  language?: string; stages?: string[]; kind?: string; minutes?: number | null; url?: string | null;
};
export const contentApi = { list: () => orElse(d<Article[]>(api.get('/content')), [] as Article[]) };

/* ─────────────────────── plans, programs, store, support ─────────────────────── */

export type Product = { id: string; name: string; category: string; description: string; contents: string[]; price: number; stock: number; image?: string | null };
export type OrderDetail = { items: { productId: string; name: string; qty: number; price: number }[]; address: Address };
export type Address = { name: string; phone: string; line: string; city: string; pin: string };
export type Purchase = { id: string; kind: 'order' | 'plan' | 'program'; title: string; amount: number; status: string; fulfilment?: string | null; createdAt: string; paidAt?: string | null; invoiceNo?: string | null; detail?: OrderDetail };
export type Subscription = { planId: string; period: string | null; endsOn: string | null; cancelled: boolean };

/** `live: false` means the connected server cannot take these purchases yet, and the screen says so. */
export const shopApi = {
  products: async (): Promise<{ live: boolean; items: Product[] }> => {
    try { return { live: true, items: await d<Product[]>(api.get('/products')) }; } catch (e) { if (notLive(e)) return { live: false, items: [] }; throw e; }
  },
  order: (items: { productId: string; qty: number }[], address: Address) => d<Payment>(api.post('/orders', { items, address })),
  subscription: async (): Promise<Subscription & { live: boolean }> => {
    try { return { ...(await d<Subscription>(api.get('/me/subscription'))), live: true }; }
    catch (e) { if (notLive(e)) return { planId: 'free', period: null, endsOn: null, cancelled: false, live: false }; throw e; }
  },
  subscribe: (planId: string, period: 'monthly' | 'yearly') => d<Payment>(api.post('/me/subscription', { planId, period })),
  cancelPlan: () => d<Subscription>(api.delete('/me/subscription')),
  joinProgram: (id: string) => d<Payment>(api.post(`/programs/${id}/join`)),
  programs: () => orElse(d<{ programId: string; startedOn: string }[]>(api.get('/me/programs')), []),
  purchases: () => orElse(d<Purchase[]>(api.get('/me/purchases')), []),
  confirm: (id: string, x: { providerPaymentId?: string; signature?: string } = {}) => d<Purchase>(api.post(`/purchases/${id}/confirm`, x)),
};
export const supportApi = { send: (topic: string, message: string) => d<{ id: string }>(api.post('/support', { topic, message })) };
