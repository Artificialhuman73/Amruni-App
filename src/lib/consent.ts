import type { ConsentPurpose } from '@/services/endpoints';

/**
 * SRS FR-010/011: separate, understandable consent per purpose, recorded with
 * the text version she saw. Changing any wording here means bumping `version`
 * so the record stays honest about what she agreed to.
 */
export const NOTICE_VERSION = 'v1.0';

export type ConsentDef = {
  purpose: ConsentPurpose;
  title: string;
  body: string;
  /** Needed to use the app at all. */
  required?: boolean;
  /** Asked at the moment it matters, not at sign-up. */
  moment?: 'booking' | 'screening' | 'sharing';
};

export const CONSENTS: ConsentDef[] = [
  { purpose: 'account', title: 'Run my account', body: 'Your number, name and birth date, to sign you in and keep your record.', required: true },
  { purpose: 'health_data', title: 'Process my health details', body: "Cycles, symptoms, moods and history, encrypted before they're stored.", required: true },
  { purpose: 'teleconsultation', title: 'Teleconsultation', body: 'Share what you choose with the doctor you book, and meet by video or chat.', moment: 'booking' },
  { purpose: 'assessment', title: 'Self-checks', body: 'Score your answers and keep the result in your record. Results are support, never a diagnosis.', moment: 'screening' },
  { purpose: 'research', title: 'Help improve screening models', body: 'Your answers without your name. Off unless you turn it on.' },
  { purpose: 'analytics', title: 'Anonymous usage insights', body: 'Which screens are used. Never what you enter.' },
  { purpose: 'sharing', title: 'Share with a doctor, clinic or camp', body: 'Asked each time, showing exactly what will be shared and with whom.', moment: 'sharing' },
];

export const consentDef = (p: ConsentPurpose) => CONSENTS.find((c) => c.purpose === p)!;

/** What Amruni keeps, said plainly. Every line was checked against the server schema. */
/** Named in full before gender is known, because a consent has to say everything. */
export const COLLECTED = [
  { title: 'Who you are', body: 'Your phone number, name and date of birth.' },
  { title: 'Your body', body: 'Period dates and symptoms, weight, and pregnancy details if you add them.' },
  { title: 'How you feel', body: 'Moods, journal entries and the wellbeing questionnaires you choose to fill in.' },
  { title: 'Your care', body: 'Conditions, allergies, medicines, appointments, forms, uploaded documents, and your doctors’ notes and prescriptions.' },
  { title: 'Your safety', body: 'Emergency contacts, and your location inside an SOS alert you send. If you allow location, your rough area is sent to a weather service when you write in your journal, to add the weather. We do not keep the area. You can turn this off in Settings.' },
];
/** The same list for someone these details do not apply to. */
export const collectedFor = (cycles: boolean) => (cycles ? COLLECTED : COLLECTED.map((x) => (x.title === 'Your body' ? { ...x, body: 'Your weight, if you add it.' } : x)));
