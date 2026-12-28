import * as Location from 'expo-location';
import * as SMS from 'expo-sms';
import { conditionLabel } from '@/data/conditions';
import { e164 } from './phone';

/**
 * An SOS alert, composed so a stranger could act on it: who, where, and the
 * medical facts a responder needs. Sent as an SMS from her own phone, through
 * the system composer, because that works with no data and needs no special
 * permission. She taps Send; Android does not let an app text silently without
 * a restricted SMS permission.
 */
export type Medical = {
  pregnancy?: { weeks: number; trimester: number } | { recentlyPregnant: true } | null;
  bloodGroup?: string | null;
  allergies?: string[];
  conditions?: string[];
};

export const mapsLink = (lat: number, lng: number) => `https://maps.google.com/?q=${lat},${lng}`;

export function medicalSummary(m: Medical = {}): string[] {
  const out: string[] = [];
  const p = m.pregnancy;
  if (p && 'weeks' in p) out.push(`PREGNANT: ${p.weeks} weeks (trimester ${p.trimester})`);
  else if (p && 'recentlyPregnant' in p) out.push('RECENTLY PREGNANT: due date has passed');
  if (m.bloodGroup) out.push(`Blood group: ${m.bloodGroup}`);
  if (m.allergies?.length) out.push(`Allergies: ${m.allergies.join(', ')}`);
  if (m.conditions?.length) {
    const named = m.conditions.slice(0, 4).map(conditionLabel);
    const more = m.conditions.length - named.length;
    out.push(`Conditions: ${named.join(', ')}${more > 0 ? ` +${more} more` : ''}`);
  }
  return out;
}

export function smsBody(name: string | null, link: string | null, medical: Medical, opts: { test?: boolean } = {}): string {
  const who = name || 'Someone you know';
  const lines = opts.test
    ? ['TEST: this is not an emergency.', `${who} is checking that their SOS alert reaches you.`]
    : [`URGENT: ${who} has sent an SOS alert.`];
  lines.push(link ? `Location: ${link}` : 'Location could not be read. Please call them now.');
  lines.push(...medicalSummary(medical));
  lines.push(opts.test ? 'No action needed.' : 'Please respond immediately.');
  return lines.join('\n');
}

export type Fix = { lat: number; lng: number } | null;

/**
 * One position, asked for only now, at the moment she sends an alert. A recent
 * cached fix is acceptable (a minute-old position beats waiting); otherwise a
 * balanced fix with a hard 8 s ceiling, because an alert must never wait on GPS.
 */
export async function currentFix(): Promise<{ fix: Fix; denied: boolean }> {
  try {
    const perm = await Location.requestForegroundPermissionsAsync();
    if (perm.status !== 'granted') return { fix: null, denied: true };
    const last = await Location.getLastKnownPositionAsync({ maxAge: 60_000 });
    if (last) return { fix: { lat: last.coords.latitude, lng: last.coords.longitude }, denied: false };
    const got = await Promise.race([
      // Without this Android may put a settings question on top, and our clock stands still behind it: the alert waited for an answer.
      Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced, mayShowUserSettingsDialog: false }),
      new Promise<null>((r) => setTimeout(() => r(null), 8000)),
    ]);
    return { fix: got ? { lat: got.coords.latitude, lng: got.coords.longitude } : null, denied: false };
  } catch {
    return { fix: null, denied: false };
  }
}

export async function openComposer(numbers: string[], message: string): Promise<'sent' | 'cancelled' | 'unavailable' | 'unknown'> {
  if (!(await SMS.isAvailableAsync())) return 'unavailable';
  const { result } = await SMS.sendSMSAsync(numbers.map(e164), message);
  return result;
}
