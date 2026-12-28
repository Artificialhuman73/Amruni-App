export const HISTORY_CATEGORIES = [
  { id: 'conditions', patient: 'Health conditions', doctor: 'Conditions & blood group', hint: 'PCOS, thyroid, diabetes, blood group' },
  { id: 'allergies', patient: 'Allergies', doctor: 'Allergies', hint: 'Medicines, foods, anything else' },
  { id: 'medications', patient: 'Medicines', doctor: 'Medicines', hint: 'What you take now and have taken before' },
  { id: 'procedures', patient: 'Surgeries & hospital stays', doctor: 'Surgeries & hospital stays', hint: 'Operations, admissions, deliveries' },
  { id: 'family', patient: 'Family history', doctor: 'Family history (patient-reported)', hint: 'Illnesses in your family' },
  { id: 'consultations', patient: 'Notes from other doctors', doctor: 'Records from other doctors', hint: 'Consultations on Amruni with other doctors' },
  { id: 'documents', patient: 'Documents', doctor: 'Documents', hint: 'Prescriptions, lab reports, scans' },
  { id: 'notes', patient: 'Anything else', doctor: 'Other notes from the patient', hint: 'Whatever else you want a doctor to know' },
];

export type HistoryCategory = { id: string; patient: string; doctor: string; hint: string };
export const CATEGORY_BY_ID: Record<string, HistoryCategory> = Object.fromEntries(HISTORY_CATEGORIES.map((c) => [c.id, c]));

export const DOC_KINDS = [
  { id: 'prescription', label: 'Prescriptions', one: 'Prescription' },
  { id: 'lab', label: 'Lab reports', one: 'Lab report' },
  { id: 'scan', label: 'Scans & imaging', one: 'Scan' },
  { id: 'discharge', label: 'Discharge summaries', one: 'Discharge summary' },
  { id: 'report', label: 'Other reports', one: 'Report' },
  { id: 'other', label: 'Other documents', one: 'Document' },
];

export const DOC_KIND_BY_ID: Record<string, { id: string; label: string; one: string }> = Object.fromEntries(DOC_KINDS.map((k) => [k.id, k]));

export type ShareMode = 'all' | 'selected' | 'none';
export const SHARE_MODES: Record<ShareMode, { label: string; short: string }> = {
  all: { label: 'Share my full history', short: 'Full history shared' },
  selected: { label: 'Share only what I choose', short: 'Limited history shared' },
  none: { label: 'Don’t share my history', short: 'No history shared' },
};

export type HistoryDoc = { id: number | string; title: string; kind: string; createdAt: string; uploadedBy?: string };
export type HistoryItem = { id: number | string; text?: string; title?: string; date?: string; [k: string]: unknown };
export type History = {
  conditions?: string[]; bloodGroup?: string | null; allergies?: string[];
  medications?: { current?: unknown[]; past?: unknown[] };
  procedures?: HistoryItem[]; family?: HistoryItem[]; notes?: HistoryItem[]; consultations?: unknown[]; documents?: HistoryDoc[];
};

export function groupDocuments(documents: HistoryDoc[]) {
  return DOC_KINDS
    .map((k) => ({ ...k, items: documents.filter((d) => (DOC_KIND_BY_ID[d.kind] ? d.kind : 'other') === k.id) }))
    .filter((g) => g.items.length);
}

export function countsFor(h?: History | null): Record<string, number> {
  if (!h) return {};
  return {
    conditions: (h.conditions?.length ?? 0) + (h.bloodGroup ? 1 : 0),
    allergies: h.allergies?.length ?? 0,
    medications: (h.medications?.current?.length ?? 0) + (h.medications?.past?.length ?? 0),
    procedures: h.procedures?.length ?? 0,
    family: h.family?.length ?? 0,
    documents: h.documents?.length ?? 0,
    notes: h.notes?.length ?? 0,
  };
}
