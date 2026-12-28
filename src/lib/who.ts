import { useApp } from '@/store/app';
import { ageFromDob } from './dates';
import type { Profile } from '@/services/endpoints';

export type Who = { gender: Profile['gender'] | null; age: number | null; cycles: boolean; predictions: boolean; minor: boolean };

/**
 * The one answer to "does cycle content apply here?". Accounts made before
 * gender was asked keep what they had. `predictions` is off once periods have
 * stopped, so nobody past menopause is told a period is due.
 */
export function whoOf(profile: Profile, dob: string | null, stage: string | null): Who {
  const { gender = null, periods } = profile;
  const age = ageFromDob(dob);
  const cycles = gender === 'male' ? false : gender === 'other' ? periods === 'yes' || periods === 'stopped' : true;
  return { gender, age, cycles, predictions: cycles && periods !== 'stopped' && stage !== 'menopause' && stage !== 'ageing', minor: age != null && age < 18 };
}
export function useWho(): Who {
  const profile = useApp((s) => s.profile);
  const dob = useApp((s) => s.user.dob);
  const stage = useApp((s) => s.prefs.stage);
  return whoOf(profile, dob, stage);
}
