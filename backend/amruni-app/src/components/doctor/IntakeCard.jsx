import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { DOCTOR_FORMS } from '../../data/doctorForms';
import { srqResult, SRQ_CUTOFF } from '../../data/counselling';

const NONE = 'None of these';

function fmtShort(iso) {
  if (!iso) return '';
  return new Date(iso).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
}
const fmtDay = (day) => new Date(`${day}T00:00`).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });

/** The questions behind the answers. An answer this page has no question for is still shown, never dropped. */
function specFor(form) {
  const spec = DOCTOR_FORMS[form.formId] || { label: `Health form (${form.formId})`, sections: [] };
  const known = new Set(spec.sections.flatMap((s) => s.fields.map((f) => f.id)));
  const rest = Object.keys(form.answers).filter((k) => !known.has(k) && !k.startsWith('_'));
  if (!rest.length) return spec;
  return { ...spec, sections: [...spec.sections, { id: '_rest', title: 'Other answers', fields: rest.map((id) => ({ id, kind: 'text', label: id })) }] };
}

/** One health form the patient filled, closed until the doctor opens it. */
export default function IntakeCard({ form }) {
  const [open, setOpen] = useState(false);
  const spec = specFor(form);
  const flags = (form.answers.redFlags || []).filter((x) => x !== NONE);

  // The counselling form carries a scored instrument. A counsellor reading a
  // list of submissions needs the total and the item-17 flag before deciding
  // which to open — burying either behind a disclosure is how an urgent one
  // gets read third.
  const srq = form.formId === 'counselling' ? srqResult(form.answers) : null;

  const answered = spec.sections.reduce(
    (n, s) => n + s.fields.filter((f) => {
      const v = form.answers[f.id];
      return Array.isArray(v) ? v.length > 0 : v != null && String(v).trim() !== '';
    }).length,
    0,
  );

  return (
    <div className="doc-intake">
      <button className="doc-intake__head" onClick={() => setOpen((o) => !o)} aria-expanded={open}>
        <div style={{ flex: 1, minWidth: 0, textAlign: 'left' }}>
          <p className="doc-intake__title">{spec.label}</p>
          <p className="doc-intake__meta">
            {fmtShort(form.submittedAt)} · {answered} answers
            {form.prakriti ? ` · prakriti ${form.prakriti.label}` : ''}
            {srq?.scoreable ? ` · SRQ-20 ${srq.score}/${srq.total}` : ''}
            {form.skipped.length ? ` · ${form.skipped.length} ${form.skipped.length === 1 ? 'section' : 'sections'} skipped` : ''}
            {form.hiddenCount ? ` · ${form.hiddenCount} ${form.hiddenCount === 1 ? 'answer' : 'answers'} kept private` : ''}
          </p>
          {srq?.urgent && (
            <p className="doc-intake__urgent">Answered yes to item 17: thoughts of ending their life</p>
          )}
          {flags.length > 0 && (
            <p className="doc-intake__urgent">Marked as happening now: {flags.join(', ')}</p>
          )}
        </div>
        <span className={`doc-intake__chev${open ? ' is-open' : ''}`} aria-hidden="true">
          <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
            <path d="M4 6l4 4 4-4" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </span>
      </button>

      <AnimatePresence initial={false}>
        {open && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
            style={{ overflow: 'hidden' }}
          >
            <div className="doc-intake__body">
              {form.hiddenCount > 0 && (
                <p className="doc-intake__skipped">
                  The patient kept {form.hiddenCount} {form.hiddenCount === 1 ? 'answer' : 'answers'} private. A question missing here was not answered “no”.
                </p>
              )}
              {srq?.scoreable && (
                <p className="doc-intake__prakriti">
                  SRQ-20: <strong>{srq.score} of {srq.total}</strong>
                  {srq.score >= SRQ_CUTOFF ? ' — at or above the usual follow-up threshold' : ''}
                  <span>
                    {' '}({srq.answered}/{srq.total} items answered; screening only, not diagnostic.
                    Threshold {SRQ_CUTOFF} is the commonly used cut-off and varies by population.)
                  </span>
                </p>
              )}

              {form.prakriti && (
                <p className="doc-intake__prakriti">
                  Prakriti sketch: <strong>{form.prakriti.label}</strong> — vata {form.prakriti.percent.vata}%,
                  pitta {form.prakriti.percent.pitta}%, kapha {form.prakriti.percent.kapha}%
                  <span> (self-reported, {form.prakriti.answered}/{form.prakriti.total} items — confirm on examination)</span>
                </p>
              )}

              {spec.sections.map((section) => {
                if (form.skipped.includes(section.id)) {
                  return (
                    <div key={section.id} className="doc-intake__section">
                      <p className="doc-intake__section-title">{section.title}</p>
                      <p className="doc-intake__skipped">Patient chose not to answer this section.</p>
                    </div>
                  );
                }
                const rows = section.fields
                  .map((f) => [f, form.answers[f.id]])
                  .filter(([, v]) => (Array.isArray(v) ? v.length > 0 : v != null && String(v).trim() !== ''));
                if (!rows.length) return null;
                return (
                  <div key={section.id} className="doc-intake__section">
                    <p className="doc-intake__section-title">{section.title}</p>
                    {rows.map(([field, value]) => (
                      <div key={field.id} className="doc-intake__row">
                        <p className="doc-intake__q">{field.label}</p>
                        <p className="doc-intake__a">{renderAnswer(field, value)}</p>
                      </div>
                    ))}
                  </div>
                );
              })}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

function renderAnswer(field, value) {
  if (field.kind === 'date') return fmtDay(value);
  if (field.kind === 'dates') return value.map(fmtDay).join(', ');
  if (field.kind === 'files') return `${value.length} added`;
  if (Array.isArray(value)) return value.join(', ');
  if (typeof value === 'boolean') return value ? 'Yes' : 'No';
  if (field.kind === 'scale' && field.ends) return `${value} of ${field.max} (${field.max} is “${field.ends[1].toLowerCase()}”)`;
  if (value && typeof value === 'object') return Object.values(value).join(' · ');
  return field.unit ? `${value} ${field.unit}` : String(value);
}
