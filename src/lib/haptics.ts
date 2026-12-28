import * as Haptics from 'expo-haptics';

/**
 * Intents, not patterns. `tap` is a selection tick (a named mood state changes,
 * a chip toggles); `confirm` is the soft "done" of a booking or a saved log;
 * `warn` acknowledges an emergency action; `strong` is the SOS hold, once a
 * second. Always fire-and-forget: a missing vibrator must never break a flow.
 */
const safe = (p: Promise<void>) => { p.catch(() => undefined); };

export const tap = () => safe(Haptics.selectionAsync());
export const light = () => safe(Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light));
export const confirm = () => safe(Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success));
export const warn = () => safe(Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning));
export const strong = () => safe(Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy));
