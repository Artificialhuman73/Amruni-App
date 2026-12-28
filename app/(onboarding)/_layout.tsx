import { useEffect, useState } from 'react';
import { Stack } from 'expo-router';
import { useDraft } from '@/store/onboarding';

/** Restores a half-finished set-up before the first step draws, so nothing is typed twice. */
export default function OnboardingLayout() {
  const [ready, setReady] = useState(false);
  const load = useDraft((s) => s.load);
  useEffect(() => { void load().finally(() => setReady(true)); }, [load]);
  if (!ready) return null;
  return <Stack screenOptions={{ headerShown: false, animation: 'slide_from_right' }} />;
}
