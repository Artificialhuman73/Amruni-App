import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import { AppState, StyleSheet, View } from 'react-native';
import * as LocalAuthentication from 'expo-local-authentication';
import { useApp } from '@/store/app';
import { useTheme } from '@/theme/ThemeProvider';
import { Text } from './Text';
import { Button } from './Button';
import { Fingerprint } from './icons';

/** She can leave and come back within this window without being asked again. */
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

  const unlock = useCallback(async () => {
    if (busy) return;
    setBusy(true);
    try {
      const res = await LocalAuthentication.authenticateAsync({
        promptMessage: 'Unlock Amruni', cancelLabel: 'Cancel', disableDeviceFallback: false,
      });
      if (res.success) setLocked(false);
    } finally { setBusy(false); }
  }, [busy]);

  const [was, setWas] = useState(enabled);
  if (was !== enabled) { setWas(enabled); setLocked(enabled); }
  // eslint-disable-next-line react-hooks/set-state-in-effect, react-hooks/exhaustive-deps -- asks once when the lock turns on, not whenever `unlock` changes
  useEffect(() => { if (enabled) void unlock(); }, [enabled]);

  useEffect(() => {
    if (!enabled) return undefined;
    const sub = AppState.addEventListener('change', (s) => {
      if (s === 'background' || s === 'inactive') { leftAt.current ??= Date.now(); return; }
      if (s === 'active' && leftAt.current && Date.now() - leftAt.current > GRACE_MS) { setLocked(true); void unlock(); }
      leftAt.current = null;
    });
    return () => sub.remove();
  }, [enabled, unlock]);

  return (
    <View style={{ flex: 1 }}>
      {children}
      {enabled && locked ? (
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
