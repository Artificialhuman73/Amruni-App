/** One filled form as one doctor will see it. `hidden` is the answers kept private. */
export type SharedForm = { id: string; formId: string; submittedAt?: string; appointmentId?: string | null; shown: boolean; hidden: string[] };
export type FormChoice = { id: string; shown: boolean; hidden: string[] };
export type FormEdits = Record<string, { shown: boolean; hidden: string[] }>;

const same = (a: string[], b: string[]) => a.length === b.length && a.every((x) => b.includes(x));
export const asChosen = (f: SharedForm, e: FormEdits) => e[f.id] ?? { shown: f.shown, hidden: f.hidden };
/** Only what differs from what is saved, so a form the person never touched keeps following the usual rule. */
export const changedForms = (forms: SharedForm[], e: FormEdits): FormChoice[] =>
  forms.filter((f) => { const x = asChosen(f, e); return x.shown !== f.shown || !same(x.hidden, f.hidden); }).map((f) => ({ id: f.id, ...asChosen(f, e) }));
export const flip = (list: string[], id: string) => (list.includes(id) ? list.filter((x) => x !== id) : [...list, id]);
