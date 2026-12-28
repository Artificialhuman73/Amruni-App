import type { Doctor } from '@/services/endpoints';

/** The owner's four ways in. Server names stay as they are; people see these labels. */
export type System = 'allopathy' | 'homeopathy' | 'ayurveda' | 'holistic';
export const SYSTEMS: { id: System; label: string }[] = [
  { id: 'allopathy', label: 'Allopathy' }, { id: 'homeopathy', label: 'Homeopathy' }, { id: 'ayurveda', label: 'Ayurveda' }, { id: 'holistic', label: 'Holistic' },
];
const LABEL: Record<string, string> = { 'Mental Health': 'Psychiatric consultation', Gynaecology: 'Gynaecology', Paediatrics: 'Paediatrics' };
export const specLabel = (s?: string | null) => (s ? LABEL[s] ?? s : '');
export const systemOf = (s?: string | null): System => (s === 'Homeopathy' ? 'homeopathy' : s === 'Ayurveda' ? 'ayurveda' : s === 'Yoga' || s === 'Reiki' ? 'holistic' : 'allopathy');

/** Every specialty the owner asked to offer. Ones without a doctor yet still show, and say so. */
export const ALLOPATHY = ['Gynaecology', 'Pregnancy', 'Fertility', 'Menopause', 'Mental Health', 'Urology', 'Cardiology', 'Nutrition', 'Orthopaedics', 'Pulmonology', 'Ophthalmology', 'Paediatrics', 'General medicine'];
/** Only for someone the cycle questions apply to. */
export const CYCLE_SPECS = new Set(['Gynaecology', 'Pregnancy', 'Fertility', 'Menopause']);

/** What people type when they do not know the specialty. */
const CONCERNS: Record<string, string> = {
  Gynaecology: 'periods pcos pcod cramps discharge pelvic pain bleeding white', Pregnancy: 'pregnant antenatal baby scan postnatal delivery', Fertility: 'conceive ivf infertility trying',
  Menopause: 'hot flush flash night sweats hormones', 'Mental Health': 'depression anxiety stress sleep mood panic counselling psychiatrist psychologist therapy sad postnatal', Homeopathy: 'homeo',
  Ayurveda: 'ayurvedic dosha herbal', Yoga: 'stretch back pain breathing flexibility', Reiki: 'relax relaxation calm', Nutrition: 'diet weight food dietitian', Urology: 'urine leak bladder kidney', Cardiology: 'heart bp blood pressure chest',
};
export const matches = (d: Doctor, q: string) => {
  const hay = `${d.name} ${d.specialty} ${specLabel(d.specialty)} ${d.lang.join(' ')} ${d.bio ?? ''} ${CONCERNS[d.specialty] ?? ''}`.toLowerCase();
  return q.toLowerCase().split(/\s+/).filter(Boolean).every((w) => hay.includes(w));
};
export const isCentre = (d: Pick<Doctor, 'name'>) => /samadhana/i.test(d.name);
export const rupees = (n: number) => (n > 0 ? `₹${n.toLocaleString('en-IN')}` : 'Free');
