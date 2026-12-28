import { Redirect } from 'expo-router';
import { useApp } from '@/store/app';

/**
 * The gate. Decides where a cold start lands: sign-in, the unfinished
 * onboarding step, or Home. (The Android system splash has already shown the
 * camellia; the bloom itself plays on the sign-in screen.)
 */
export default function Index() {
  const signedIn = useApp((s) => Boolean(s.token));
  const onboarded = useApp((s) => s.user.isOnboarded);
  if (!signedIn) return <Redirect href="/sign-in" />;
  if (!onboarded) return <Redirect href="/(onboarding)/privacy" />;
  return <Redirect href="/(app)/(tabs)" />;
}
