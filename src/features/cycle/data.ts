export const FLOWS = [
  { id: 'none', label: 'None' }, { id: 'spotting', label: 'Spotting' }, { id: 'light', label: 'Light' },
  { id: 'medium', label: 'Medium' }, { id: 'heavy', label: 'Heavy' },
] as const;

export const SYMPTOMS = [
  { id: 'cramps', label: 'Cramps' }, { id: 'bloating', label: 'Bloating' }, { id: 'headache', label: 'Headache' },
  { id: 'fatigue', label: 'Fatigue' }, { id: 'mood_swings', label: 'Mood swings' }, { id: 'breast_tender', label: 'Breast tenderness' },
  { id: 'acne', label: 'Acne' }, { id: 'back_pain', label: 'Back pain' }, { id: 'nausea', label: 'Nausea' },
  { id: 'cravings', label: 'Cravings' }, { id: 'insomnia', label: 'Insomnia' }, { id: 'anxiety', label: 'Anxiety' },
] as const;

export const symptomLabel = (id: string) => SYMPTOMS.find((s) => s.id === id)?.label ?? id;
