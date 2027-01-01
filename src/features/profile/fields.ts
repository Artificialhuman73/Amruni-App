import type { Profile } from '@/services/endpoints';
import type { UserSlice } from '@/store/app';

/** The parts a doctor uses. Contact and optional fields do not count against anyone. */
const COUNTED: (keyof Profile)[] = ['gender', 'heightCm', 'weightKg', 'city', 'emergencyName', 'emergencyPhone', 'activity', 'sleepHours', 'smoking', 'alcohol', 'diet', 'familyHistory'];
export function completeness(p: Profile, u: Pick<UserSlice, 'name' | 'dob'>): number {
  const got = COUNTED.filter((k) => p[k] !== undefined && p[k] !== '').length + (u.name ? 1 : 0) + (u.dob ? 1 : 0);
  return got / (COUNTED.length + 2);
}

export function bmiOf(heightCm?: number, weightKg?: number): number | null {
  if (!heightCm || !weightKg || heightCm < 50 || weightKg < 10) return null;
  return Math.round((weightKg / (heightCm / 100) ** 2) * 10) / 10;
}
/** Asian-Indian cut-offs (consensus statement, JAPI 2009): lower than the WHO's general ones. */
export const bmiBand = (b: number) => (b < 18.5 ? 'Below the usual range' : b < 23 ? 'In the usual range' : b < 25 ? 'Above the usual range' : 'Well above the usual range');

export const PICKS = {
  maritalStatus: ['Single', 'Married', 'Widowed', 'Separated', 'Prefer not to say'],
  smoking: ['Never', 'Used to', 'Sometimes', 'Daily'],
  alcohol: ['Never', 'Sometimes', 'Weekly', 'Daily'],
  activity: ['Mostly sitting', 'A little', 'Moderate', 'Very active'],
  diet: ['Vegetarian', 'Eggs', 'Non-vegetarian', 'Vegan', 'Jain'],
  snoring: ['No', 'Sometimes', 'Often', 'Not sure'],
  muscleLoss: ['No', 'A little', 'Yes'],
  bloodGroup: ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'],
  relation: ['Mother', 'Father', 'Spouse', 'Wife', 'Husband', 'Sister', 'Brother', 'Child', 'Friend'],
} as const;
