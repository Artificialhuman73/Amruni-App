import NetInfo from '@react-native-community/netinfo';
import { useSyncExternalStore } from 'react';

let online = true;
const listeners = new Set<(v: boolean) => void>();

NetInfo.addEventListener((s) => {
  // `isInternetReachable` is null until Android has probed; treat unknown as online.
  const next = Boolean(s.isConnected) && s.isInternetReachable !== false;
  if (next !== online) {
    online = next;
    listeners.forEach((fn) => fn(online));
  }
});

export const isOnline = () => online;

export function onOnlineChange(fn: (v: boolean) => void) {
  listeners.add(fn);
  return () => { listeners.delete(fn); };
}

/** Drives the "No signal" banner. */
export function useOnline() {
  return useSyncExternalStore(
    (cb) => onOnlineChange(cb),
    () => online,
    () => true,
  );
}
