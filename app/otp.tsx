import { useEffect, useRef, useState } from 'react';
import { AppState, Pressable, StyleSheet, TextInput, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import Animated, { Easing, useAnimatedStyle, useSharedValue, withRepeat, withSequence, withTiming, ZoomIn } from 'react-native-reanimated';
import { Screen, AppBar } from '@/ui/Screen';
import { Press } from '@/ui/Press';
import { Text } from '@/ui/Text';
import { Button } from '@/ui/Button';
import type { InputRef } from '@/ui/Controls';
import { useTheme } from '@/theme/ThemeProvider';
import { authApi } from '@/services/endpoints';
import { apiError } from '@/services/http';
import { useApp } from '@/store/app';
import { useSnackbar } from '@/ui/Snackbar';
import { confirm, warn } from '@/lib/haptics';
import { prettyPhone } from '@/lib/phone';

const LEN = 6;
const RESEND = 30;

function Caret() {
  const { c } = useTheme();
  const o = useSharedValue(1);
  useEffect(() => { o.value = withRepeat(withTiming(0, { duration: 520, easing: Easing.inOut(Easing.quad) }), -1, true); }, [o]);
  const a = useAnimatedStyle(() => ({ opacity: o.value }));
  return <Animated.View style={[{ width: 2, height: 36, backgroundColor: c.brand }, a]} />;
}

export default function Otp() {
  const { c } = useTheme();
  const router = useRouter();
  const { phone = '', devCode = '' } = useLocalSearchParams<{ phone: string; devCode?: string }>();
  const signIn = useApp((s) => s.signIn);
  const [code, setCode] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const snack = useSnackbar();
  // Counted from a moment in time: the phone stops timers while the code is being read in the messages app.
  const [until, setUntil] = useState(() => Date.now() + RESEND * 1000);
  const [left, setLeft] = useState(RESEND);
  const shake = useSharedValue(0);
  const shaken = useAnimatedStyle(() => ({ transform: [{ translateX: shake.value }] }));
  const [dev, setDev] = useState(devCode);
  const input = useRef<InputRef>(null);

  useEffect(() => {
    const look = () => setLeft(Math.max(0, Math.ceil((until - Date.now()) / 1000)));
    look();
    const id = setInterval(look, 1000);
    const app = AppState.addEventListener('change', (s) => { if (s === 'active') look(); });
    return () => { clearInterval(id); app.remove(); };
  }, [until]);
  useEffect(() => { const id = setTimeout(() => input.current?.focus(), 250); return () => clearTimeout(id); }, []);

  const verify = async (value: string) => {
    if (busy || value.length !== LEN) return;
    setBusy(true); setError(null);
    try {
      const payload = await authApi.verifyOtp(phone, value);
      confirm();
      await signIn(phone, payload);
      router.replace('/');
    } catch (e) {
      warn();
      setError(apiError(e, 'That code did not work. Check it and try again.'));
      setCode('');
      // Side to side, like shaking a head. Skipped by the library when motion is reduced.
      shake.value = withSequence(...[-8, 8, -5, 5, 0].map((x) => withTiming(x, { duration: 60, easing: Easing.inOut(Easing.quad) })));
      input.current?.focus();
    } finally { setBusy(false); }
  };

  const change = (x: string) => {
    const v = x.replace(/\D/g, '').slice(0, LEN);
    setCode(v); setError(null);
    if (v.length === LEN) void verify(v);
  };

  const resend = async () => {
    if (left > 0) return;
    try {
      const res = await authApi.requestOtp(phone);
      setUntil(Date.now() + RESEND * 1000); setError(null); setCode('');
      confirm(); snack.show('A new code is on its way.');
      if (res.devCode) setDev(res.devCode);
    } catch (e) { setError(apiError(e)); }
  };

  const m = String(Math.floor(left / 60)); const s = String(left % 60).padStart(2, '0');

  return (
    <Screen soft footer={<Button label="Verify" onPress={() => verify(code)} loading={busy} disabled={code.length !== LEN} />}>
      <AppBar />
      <Text variant="display" style={{ marginTop: 20 }}>Enter the code</Text>
      <Text variant="bodyLg" color="inkMuted" style={{ marginTop: 10 }}>
        Sent to <Text variant="bodyLg" weight="bold">{prettyPhone(phone)}</Text>.{' '}
        <Text variant="bodyLg" weight="semi" color="brand" onPress={() => router.back()} accessibilityRole="link">Change number</Text>
      </Text>

      <Animated.View style={shaken}>
      <Pressable onPress={() => input.current?.focus()} accessibilityLabel="One-time code" accessibilityRole="none" style={styles.boxes}>
        {Array.from({ length: LEN }, (_, i) => {
          const ch = code[i];
          const active = i === code.length && !busy;
          return (
            <View key={i} style={[styles.box, { backgroundColor: c.surface, borderColor: error ? c.emergency : ch || active ? c.brandMid : c.borderStrong, borderWidth: 1.5 }, active && { shadowColor: c.brandMid, shadowOpacity: 0.3, shadowRadius: 4, shadowOffset: { width: 0, height: 0 } }]}>
              {ch ? <Animated.View entering={ZoomIn.duration(300)}><Text variant="title" maxFontSizeMultiplier={1.3} style={styles.digit}>{ch}</Text></Animated.View> : active ? <Caret /> : null}
            </View>
          );
        })}
      </Pressable>
      <TextInput
        ref={input}
        value={code}
        onChangeText={change}
        keyboardType="number-pad"
        maxLength={LEN}
        autoComplete="sms-otp"
        textContentType="oneTimeCode"
        caretHidden
        style={{ position: 'absolute', bottom: 0, left: 0, opacity: 0, width: 1, height: 1 }}
        accessibilityLabel="One-time code, six digits"
      />
      </Animated.View>

      {error ? <Text variant="bodySm" color="alert" style={{ marginTop: 14 }} accessibilityLiveRegion="polite">{error}</Text> : null}
      <Text variant="body" color="inkMuted" style={{ marginTop: 20 }}>
        Your keyboard may offer the code from your SMS above the keys.
      </Text>
      <View style={{ marginTop: 14, flexDirection: 'row', alignItems: 'center', gap: 6 }}>
        {left > 0 ? (
          <Text variant="body" color="inkSubtle">Didn't get it? Resend in <Text variant="body" weight="bold" style={{ fontVariant: ['tabular-nums'] }}>{m}:{s}</Text></Text>
        ) : (
          <View style={{ marginLeft: -20 }}><Button label="Resend code" variant="text" size="sm" onPress={resend} /></View>
        )}
      </View>
      {dev ? (
        <Press onPress={() => change(dev)} style={{ marginTop: 18, padding: 12, borderRadius: 12, backgroundColor: c.warningBg, borderWidth: 1, borderColor: c.warningBorder }}>
          <Text variant="bodySm" style={{ color: c.warningInk }}>Test server: no SMS is sent. Tap to fill code <Text variant="bodySm" weight="bold" style={{ color: c.warningInk }}>{dev}</Text>.</Text>
        </Press>
      ) : null}
      <View style={{ flex: 1 }} />
      <Text variant="bodySm" color="inkSubtle" align="center" style={{ marginBottom: 12 }}>
        Codes expire after 5 minutes. After several wrong tries we pause sign-in for a while.
      </Text>
    </Screen>
  );
}

const styles = StyleSheet.create({
  boxes: { marginTop: 32, flexDirection: 'row', gap: 8, justifyContent: 'space-between' },
  box: { flex: 1, maxWidth: 56, height: 68, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  digit: { fontSize: 36, lineHeight: 44 },
});
