import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import { AppState, BackHandler, StyleSheet, View } from 'react-native';
import * as LocalAuthentication from 'expo-local-authentication';
import { useApp } from '@/store/app';
import { hasScreenLock, LockedContext } from '@/lib/lock';
import { useTheme } from '@/theme/ThemeProvider';
import { Text } from './Text';
import { Button } from './Button';
import { Fingerprint } from './icons';

/** Someone can leave and come back within this window without being asked again. */
const GRACE_MS = 30_000;

/**
 * Optional fingerprint (or device PIN) lock. When it is on, the app is covered
 * on launch and whenever it returns from the background after the grace
 * window, so a phone passed across a table does not open a health record.
 * The system credential is the fallback, never an Amruni-specific PIN.
 */
export function AppLock({ children }: { children: ReactNode }) {
  const { c } = useTheme();
  const enabled = useApp((s) => s.prefs.appLock && Boolean(s.token));
  const [locked, setLocked] = useState(enabled);
  const [busy, setBusy] = useState(false);
  const leftAt = useRef<number | null>(null);
  const asking = useRef(false);

  const unlock = useCallback(async () => {
    if (asking.current) return;
    asking.current = true; setBusy(true);
    try {
      // The phone's own lock was taken off since, which needed its PIN. There is nothing left to ask for,
      // and staying locked would shut the owner out for good.
      if (!(await hasScreenLock())) { useApp.getState().patchPrefs({ appLock: false }); setLocked(false); return; }
      const res = await LocalAuthentication.authenticateAsync({
        promptMessage: 'Unlock Amruni', cancelLabel: 'Cancel', disableDeviceFallback: false,
      });
      if (res.success) setLocked(false);
    } catch { /* stays locked; the button is there to try again */ } finally { asking.current = false; leftAt.current = null; setBusy(false); }
  }, []);

  // Turning it on in Settings has just asked for the PIN, so only a fresh start of the app begins locked.
  const [was, setWas] = useState(enabled);
  if (was !== enabled) { setWas(enabled); setLocked(false); }
  // eslint-disable-next-line react-hooks/set-state-in-effect, react-hooks/exhaustive-deps -- once, when the app starts
  useEffect(() => { if (enabled) void unlock(); }, []);

  useEffect(() => {
    if (!enabled) return undefined;
    const sub = AppState.addEventListener('change', (s) => {
      if (asking.current) return; // the phone's own PIN screen, not someone leaving
      if (s === 'background' || s === 'inactive') { leftAt.current ??= Date.now(); return; }
      if (s === 'active' && leftAt.current && Date.now() - leftAt.current > GRACE_MS) { setLocked(true); void unlock(); }
      leftAt.current = null;
    });
    return () => sub.remove();
  }, [enabled, unlock]);

  const shut = enabled && locked;
  // Back leaves the app instead of moving about in the pages underneath.
  useEffect(() => {
    if (!shut) return undefined;
    const h = BackHandler.addEventListener('hardwareBackPress', () => { BackHandler.exitApp(); return true; });
    return () => h.remove();
  }, [shut]);

  return (
    <View style={{ flex: 1 }}>
      <LockedContext.Provider value={shut}>
        {/* Covered for the eyes is not covered for a screen reader, so the page underneath is taken away from that too. */}
        <View style={{ flex: 1 }} importantForAccessibility={shut ? 'no-hide-descendants' : 'auto'} accessibilityElementsHidden={shut}>{children}</View>
      </LockedContext.Provider>
      {shut ? (
        <View style={[StyleSheet.absoluteFill, styles.cover, { backgroundColor: c.bgSoft }]} accessibilityViewIsModal>
          <View style={[styles.badge, { backgroundColor: c.brandSoft }]}><Fingerprint size={36} color={c.brand} strokeWidth={1.6} /></View>
          <Text variant="headline" align="center" style={{ marginTop: 20 }}>Amruni is locked</Text>
          <Text variant="body" color="inkMuted" align="center" style={{ marginTop: 8, maxWidth: 260 }}>Use your fingerprint or screen lock to continue.</Text>
          <View style={{ marginTop: 28, alignSelf: 'stretch', paddingHorizontal: 40 }}><Button label="Unlock" onPress={unlock} loading={busy} /></View>
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  cover: { alignItems: 'center', justifyContent: 'center', zIndex: 1000, padding: 24 },
  badge: { width: 80, height: 80, borderRadius: 40, alignItems: 'center', justifyContent: 'center' },
});
