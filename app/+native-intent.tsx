import { useApp } from '@/store/app';

/**
 * Links from outside (a reminder, a shared page, a shortcut) only open once she
 * is signed in and set up. Before that the screen they point to does not exist
 * yet, and sending the app there would bounce it between the two for ever.
 */
export function redirectSystemPath({ path, initial }: { path: string; initial: boolean }) {
  if (path.includes('expo-development-client')) return path;
  const { hydrated, token, user } = useApp.getState();
  // A cold start is decided by the gate in index.tsx, after the store has loaded.
  if (initial || !hydrated) return path;
  return token && user.isOnboarded ? path : null;
}
