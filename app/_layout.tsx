import { useEffect } from 'react';
import { router, Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { useFonts } from 'expo-font';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fontMap } from '@/lib/fonts';
import { setLeave, useApp } from '@/store/app';
import { ThemeProvider, useTheme } from '@/theme/ThemeProvider';
import { SnackbarProvider } from '@/ui/Snackbar';
import { applyReminders } from '@/lib/reminders';
import { AppLock } from '@/ui/AppLock';
import { loadReadCache } from '@/services/readCache';
import { startOutbox } from '@/services/outbox';

void SplashScreen.preventAutoHideAsync();

// The signed-in screens are gone by then, so nothing puts the reminders back on a phone someone else may pick up.
setLeave(async () => { router.replace('/bye'); await new Promise((r) => setTimeout(r, 450)); await applyReminders([]); });

const queryClient = new QueryClient({
  defaultOptions: { queries: { retry: 1, staleTime: 30_000, refetchOnReconnect: true, networkMode: 'always' } },
});

function Routes() {
  const { c } = useTheme();
  const signedIn = useApp((s) => Boolean(s.token));
  const onboarded = useApp((s) => s.user.isOnboarded);
  return (
    <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: c.bg }, animation: 'slide_from_right' }}>
      <Stack.Screen name="index" options={{ animation: 'fade' }} />
      <Stack.Screen name="bye" options={{ animation: 'fade', gestureEnabled: false }} />
      <Stack.Protected guard={!signedIn}>
        <Stack.Screen name="sign-in" options={{ animation: 'fade' }} />
        <Stack.Screen name="otp" />
      </Stack.Protected>
      <Stack.Protected guard={signedIn && !onboarded}>
        <Stack.Screen name="(onboarding)" options={{ animation: 'fade' }} />
      </Stack.Protected>
      <Stack.Protected guard={signedIn && onboarded}>
        <Stack.Screen name="(app)" options={{ animation: 'fade' }} />
      </Stack.Protected>
    </Stack>
  );
}

export default function RootLayout() {
  const [fontsReady, fontError] = useFonts(fontMap);
  const hydrated = useApp((s) => s.hydrated);

  useEffect(() => {
    void (async () => {
      await loadReadCache();
      await useApp.getState().hydrate();
      await startOutbox();
    })();
  }, []);

  const ready = (fontsReady || fontError) && hydrated;
  useEffect(() => { if (ready) void SplashScreen.hideAsync(); }, [ready]);
  if (!ready) return null;

  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <SafeAreaProvider>
        <QueryClientProvider client={queryClient}>
          <ThemeProvider>
            <SnackbarProvider>
              <AppLock>
                <Routes />
              </AppLock>
            </SnackbarProvider>
          </ThemeProvider>
        </QueryClientProvider>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}
