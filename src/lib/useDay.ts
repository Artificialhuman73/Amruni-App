import { useSyncExternalStore } from 'react';
import { AppState } from 'react-native';
import { today } from './dates';

/**
 * A page left open does not draw itself again when the day changes, so it would go on
 * showing yesterday as today. These look again every quarter of a minute, and at once
 * when the app comes back to the front. A page is drawn again only when the answer changed.
 */
function watch(look: () => void) {
  const t = setInterval(look, 15_000);
  const app = AppState.addEventListener('change', (s) => { if (s === 'active') look(); });
  return () => { clearInterval(t); app.remove(); };
}
const minute = () => Math.floor(Date.now() / 60_000);

/** Today as YYYY-MM-DD, and the page follows when it changes. */
export const useDay = () => useSyncExternalStore(watch, today, today);
/** For a page that says how long until something starts. */
export const useMinute = () => useSyncExternalStore(watch, minute, minute);
