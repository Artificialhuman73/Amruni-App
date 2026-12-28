import { readyOnDisk, useApp } from '@/store/app';

/**
 * Links from outside (a reminder, a shared page, a shortcut) only open once she
 * is signed in and set up. Before that the screen they point to does not exist
 * yet, and sending the app there would bounce it between the two for ever.
 */
export async function redirectSystemPath({ path }: { path: string; initial: boolean }): Promise<string | null> {
  if (path.includes('expo-development-client')) return path;
  const { hydrated, token, user } = useApp.getState();
  // The app is only now starting. Without this a signed-out person saw a blank page.
  if (!hydrated) return (await readyOnDisk()) ? path : '/';
  return token && user.isOnboarded ? path : null;
}
