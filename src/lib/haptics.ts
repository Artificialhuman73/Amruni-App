import * as Haptics from 'expo-haptics';
import { NativeFeel } from '../../modules/feel';
import type { Feel, Pulse } from './pulses';

/**
 * Intents, not patterns. `tap` is a selection tick (a chip toggles); `confirm` is
 * the soft "done" of a booking or a saved log; `warn` acknowledges an emergency
 * action; `strong` is one firm knock. `play` runs a list from pulses.ts: the SOS
 * hold and the flowers. Always fire-and-forget: a missing vibrator must never
 * break a flow. iPhones use Apple's own feedback; Android has modules/feel.
 */
const safe = (p: Promise<void>) => { p.catch(() => undefined); };

const IMPACT = {
  soft: Haptics.ImpactFeedbackStyle.Soft, light: Haptics.ImpactFeedbackStyle.Light,
  medium: Haptics.ImpactFeedbackStyle.Medium, heavy: Haptics.ImpactFeedbackStyle.Heavy,
};
export function feel(f: Feel) {
  if (NativeFeel) { try { NativeFeel.pulse(f); } catch { /* no vibrator */ } return; }
  safe(f === 'tick' ? Haptics.selectionAsync() : Haptics.impactAsync(IMPACT[f]));
}
/** Plays pulses timed in milliseconds. Call what it returns to stop. */
export function play(pulses: Pulse[]): () => void {
  const ids = pulses.map((p) => setTimeout(() => feel(p.feel), p.at));
  return () => ids.forEach(clearTimeout);
}

export const tap = () => feel('tick');
export const light = () => feel('light');
export const strong = () => feel('heavy');
export const confirm = () => {
  if (NativeFeel) play([{ at: 0, feel: 'light' }, { at: 110, feel: 'medium' }]);
  else safe(Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success));
};
export const warn = () => {
  if (NativeFeel) play([{ at: 0, feel: 'heavy' }, { at: 150, feel: 'heavy' }]);
  else safe(Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning));
};
