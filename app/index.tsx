import { useEffect } from 'react';
import { useNavigation, useRouter } from 'expo-router';
import { useApp } from '@/store/app';

/**
 * The gate. Decides where a cold start lands: sign-in, the unfinished
 * onboarding step, or Home. (The Android system splash has already shown the
 * camellia; the bloom itself plays on the sign-in screen.)
 *
 * It looks for itself whether it is in front, and asks until it no longer is.
 * When onboarding ends, the router lands here without ever saying "focused",
 * so <Redirect> and useFocusEffect both wait for ever: a new person's first
 * sight of Home was a blank page.
 */
export default function Index() {
  const router = useRouter();
  const navigation = useNavigation();
  const signedIn = useApp((s) => Boolean(s.token));
  const onboarded = useApp((s) => s.user.isOnboarded);
  const to = !signedIn ? '/sign-in' : !onboarded ? '/(onboarding)/privacy' : '/(app)/(tabs)';
  useEffect(() => {
    const go = () => { if (navigation.isFocused()) router.replace(to); };
    const first = setTimeout(go, 0);
    const id = setInterval(go, 120);
    return () => { clearTimeout(first); clearInterval(id); };
  }, [navigation, router, to]);
  return null;
}
