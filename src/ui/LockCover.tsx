import { StyleSheet, View } from 'react-native';
import { useLock } from '@/lib/lock';
import { useTheme } from '@/theme/ThemeProvider';
import { Text } from './Text';
import { Button } from './Button';
import { Fingerprint } from './icons';

/** What is seen while the app is locked. The page and any open pop-up stay as they were underneath: nothing typed is lost, and a payment in progress is not cut off. */
export function LockCover() {
  const { c } = useTheme();
  const { busy, unlock } = useLock();
  return (
    <View style={[StyleSheet.absoluteFill, styles.cover, { backgroundColor: c.bgSoft }]} accessibilityViewIsModal>
      <View style={[styles.badge, { backgroundColor: c.brandSoft }]}><Fingerprint size={36} color={c.brand} strokeWidth={1.6} /></View>
      <Text variant="headline" align="center" style={{ marginTop: 20 }}>Amruni is locked</Text>
      <Text variant="body" color="inkMuted" align="center" style={{ marginTop: 8, maxWidth: 260 }}>Use your fingerprint or screen lock to continue.</Text>
      <View style={{ marginTop: 28, alignSelf: 'stretch', paddingHorizontal: 40 }}><Button label="Unlock" onPress={unlock} loading={busy} /></View>
    </View>
  );
}

const styles = StyleSheet.create({
  cover: { alignItems: 'center', justifyContent: 'center', zIndex: 1000, padding: 24 },
  badge: { width: 80, height: 80, borderRadius: 40, alignItems: 'center', justifyContent: 'center' },
});
