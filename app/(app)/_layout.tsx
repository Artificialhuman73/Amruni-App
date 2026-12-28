import { Stack } from 'expo-router';
import { useFinishPayments } from '@/lib/unfinished';
import { useReminderSync, useReminderTaps } from '@/lib/reminders';

export default function AppLayout() {
  useReminderSync();
  useReminderTaps();
  useFinishPayments();
  return (
    <Stack screenOptions={{ headerShown: false, animation: 'slide_from_right' }}>
      <Stack.Screen name="(tabs)" options={{ animation: 'fade' }} />
      <Stack.Screen name="mood" options={{ presentation: 'fullScreenModal', animation: 'slide_from_bottom' }} />
      <Stack.Screen name="sos" options={{ presentation: 'fullScreenModal', animation: 'slide_from_bottom' }} />
    </Stack>
  );
}
