import { useEffect } from 'react';
import { useRouter } from 'expo-router';
import { View } from 'react-native';
import { useQueryClient } from '@tanstack/react-query';
import { useApp } from '@/store/app';
import { Screen } from '@/ui/Screen';
import { Text } from '@/ui/Text';
import { MoodMark } from '@/ui/bloom/MoodMark';

/** The moment between signed in and signed out. Outside both, so nothing private is open while the account is cleared. */
export default function Bye() {
  const router = useRouter();
  const qc = useQueryClient();
  const signedIn = useApp((s) => Boolean(s.token));
  useEffect(() => {
    if (signedIn) return undefined;
    qc.clear();
    const t = setTimeout(() => router.replace('/sign-in'), 700);
    return () => clearTimeout(t);
  }, [signedIn, router, qc]);
  return (
    <Screen soft scroll={false}>
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', gap: 20 }} accessibilityLiveRegion="polite">
        <MoodMark value={0.6} size={72} />
        <Text variant="headline" align="center">Take care.</Text>
      </View>
    </Screen>
  );
}
