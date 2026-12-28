import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Linking, Pressable, StyleSheet, View, useWindowDimensions } from 'react-native';
import { useRouter } from 'expo-router';
import Animated, { Easing, useAnimatedStyle, useReducedMotion, useSharedValue, withTiming, type SharedValue } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import { Camellia } from '@/ui/bloom/Camellia';
import { Text } from '@/ui/Text';
import { Button } from '@/ui/Button';
import { Field, type InputRef } from '@/ui/Controls';
import { ShieldCheck } from '@/ui/icons';
import { useTheme } from '@/theme/ThemeProvider';
import { fam } from '@/theme/type';
import { authApi } from '@/services/endpoints';
import { apiError } from '@/services/http';
import { useApp } from '@/store/app';
import { light } from '@/lib/haptics';

/**
 * Sign-in, opened by the camellia bloom (7.1 s, from the design):
 *   0.0 Bloom     three rings unfurl outside-in, gold core at 1.9 s
 *   2.8 Hold      the wordmark rises beneath the flower
 *   3.8 Relocate  the flower glides up and shrinks to become the logo (1.4 s)
 *   5.2 Reveal    heading, field, button and footer rise in a 120 ms stagger
 *   7.1 Rest      the number field takes focus
 * Plays once per install. A tap during the bloom skips to the glide, and
 * Remove animations shows the settled screen with a 200 ms crossfade.
 */
const REVEAL = 5.2;
const END = 7.1;
const FLOWER = 300;
const LOGO_SCALE = 0.32;

const clamp01 = (x: number) => { 'worklet'; return Math.min(1, Math.max(0, x)); };
const inOutCubic = (x: number) => { 'worklet'; return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2; };

function Reveal({ t, at, children, lift = 26 }: { t: SharedValue<number>; at: number; children: ReactNode; lift?: number }) {
  const style = useAnimatedStyle(() => {
    const p = clamp01((t.value - at) / 0.55);
    const e = 1 - Math.pow(1 - p, 3);
    return { opacity: p, transform: [{ translateY: (1 - e) * lift }] };
  });
  return <Animated.View style={style} pointerEvents="box-none">{children}</Animated.View>;
}

export default function SignIn() {
  const router = useRouter();
  const { c } = useTheme();
  const insets = useSafeAreaInsets();
  const { width: W, height: H } = useWindowDimensions();
  const reduce = useReducedMotion();
  const seen = useApp((s) => s.prefs.bloomSeen);
  const language = useApp((s) => s.prefs.language);
  const patchPrefs = useApp((s) => s.patchPrefs);

  const [phone, setPhone] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const input = useRef<InputRef>(null);

  const skipIntro = seen || reduce;
  const t = useSharedValue(skipIntro ? END : 0);

  useEffect(() => {
    if (skipIntro) return;
    t.value = withTiming(END, { duration: END * 1000, easing: Easing.linear }, (done) => {
      if (done) { /* played in full */ }
    });
    const id = setTimeout(() => { patchPrefs({ bloomSeen: true }); input.current?.focus(); }, END * 1000);
    return () => clearTimeout(id);
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  // Geometry: the flower starts mid-screen and lands as a 96 dp logo.
  const startTop = H * 0.4 - FLOWER / 2;
  const logoCenterY = insets.top + 84;
  const travel = logoCenterY - (startTop + FLOWER / 2);

  const flower = useAnimatedStyle(() => {
    const p = inOutCubic(clamp01((t.value - 3.8) / 1.4));
    return { transform: [{ translateY: travel * p }, { scale: 1 - (1 - LOGO_SCALE) * p }] };
  });
  const wordmark = useAnimatedStyle(() => {
    const inP = clamp01((t.value - 2.4) / 0.6);
    const outP = clamp01((t.value - 3.8) / 0.4);
    return { opacity: inP * (1 - outP), transform: [{ translateY: (1 - inP) * 12 - outP * 8 }] };
  });

  const skip = () => {
    if (t.value < 3.8) {
      light();
      t.value = withTiming(3.8, { duration: 300, easing: Easing.linear }, (done) => {
        if (done) t.value = withTiming(END, { duration: (END - 3.8) * 1000, easing: Easing.linear });
      });
    }
  };

  const digits = phone.replace(/\D/g, '');
  const valid = /^[6-9]\d{9}$/.test(digits);
  const shown = digits.length > 5 ? `${digits.slice(0, 5)} ${digits.slice(5)}` : digits;

  const send = async () => {
    if (!valid || loading) return;
    setLoading(true); setError(null);
    try {
      const res = await authApi.requestOtp(digits);
      router.push({ pathname: '/otp', params: { phone: digits, devCode: res.devCode ?? '' } });
    } catch (e) {
      setError(apiError(e, 'We could not send the code. Please try again.'));
    } finally { setLoading(false); }
  };

  return (
    <View style={[StyleSheet.absoluteFill, { backgroundColor: c.bgSoft }]}>
      <StatusBar style="dark" />
      <Pressable style={StyleSheet.absoluteFill} onPress={skip} accessibilityLabel="Skip animation" accessibilityRole="button" importantForAccessibility="no" />

      <Animated.View style={[{ position: 'absolute', left: (W - FLOWER) / 2, top: startTop, width: FLOWER, height: FLOWER }, flower]} pointerEvents="none">
        <Camellia t={t} size={FLOWER} />
      </Animated.View>

      <Animated.View style={[{ position: 'absolute', left: 0, right: 0, top: startTop + FLOWER + 18, alignItems: 'center' }, wordmark]} pointerEvents="none">
        <Text style={{ fontFamily: fam.display, fontSize: 40, letterSpacing: -0.8, lineHeight: 46, color: '#26121C' }}>
          Am<Text style={{ fontFamily: fam.display, fontSize: 40, color: '#B8860F' }}>r</Text>uni
        </Text>
        <Text variant="overline" style={{ marginTop: 10, color: '#6B5560', letterSpacing: 1.7 }}>Women's health · your way</Text>
      </Animated.View>

      <View style={{ position: 'absolute', left: 24, right: 24, top: logoCenterY + 56, bottom: 0 }} pointerEvents="box-none">
        <Reveal t={t} at={REVEAL - 0.15}>
          <Text variant="displayLg" align="center" style={{ color: '#26121C' }}>Your health,{'\n'}starting here.</Text>
        </Reveal>
        <Reveal t={t} at={REVEAL - 0.03}>
          <Text variant="body" align="center" color="inkMuted" style={{ marginTop: 12, alignSelf: 'center', maxWidth: 300 }}>
            Sign in with your mobile number. We'll send a one-time code to verify it's you.
          </Text>
        </Reveal>
        <Reveal t={t} at={REVEAL + 0.09}>
          <Field
            label="Mobile number"
            style={{ marginTop: 32 }}
            inputRef={input}
            value={shown}
            onChangeText={(x) => { setPhone(x); setError(null); }}
            keyboardType="number-pad"
            placeholder="98765 43210"
            maxLength={11}
            autoComplete="tel"
            textContentType="telephoneNumber"
            returnKeyType="done"
            onSubmitEditing={send}
            error={error}
            hint={undefined}
            prefix={<Text variant="bodyLg" weight="bold" style={{ paddingRight: 12, borderRightWidth: 1, borderRightColor: c.border }}>+91</Text>}
            mono
          />
        </Reveal>
        <Reveal t={t} at={REVEAL + 0.21}>
          <View style={{ marginTop: 20 }}><Button label="Send OTP" onPress={send} loading={loading} disabled={!valid} /></View>
        </Reveal>
        <Reveal t={t} at={REVEAL + 0.33}>
          <Text variant="bodySm" align="center" color="inkSubtle" style={{ marginTop: 16 }}>
            We only use your number to sign you in.{'\n'}No calls, no marketing messages.
          </Text>
        </Reveal>
      </View>

      <View style={{ position: 'absolute', top: insets.top + 12, right: 16 }}>
        <Reveal t={t} at={REVEAL} lift={0}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={language === 'en' ? 'Switch to Kannada' : 'Switch to English'}
            onPress={() => patchPrefs({ language: language === 'en' ? 'kn' : 'en' })}
            style={{ height: 40, paddingHorizontal: 14, borderRadius: 20, borderWidth: 1, borderColor: c.borderStrong, backgroundColor: c.surface, justifyContent: 'center' }}
          >
            <Text variant="label" weight="semi" style={{ color: '#4A2A38' }}>English · ಕನ್ನಡ</Text>
          </Pressable>
        </Reveal>
      </View>

      <View style={{ position: 'absolute', left: 24, right: 24, bottom: Math.max(insets.bottom, 12) + 16 }} pointerEvents="box-none">
        <Reveal t={t} at={REVEAL + 0.45}>
          <View style={{ flexDirection: 'row', gap: 12, alignItems: 'flex-start', padding: 14, borderRadius: 14, backgroundColor: c.surface, borderWidth: 1, borderColor: c.border }}>
            <ShieldCheck size={20} color={c.brand} strokeWidth={2} />
            <Text variant="bodySm" color="inkMuted" style={{ flex: 1 }}>
              Not an emergency service. In an emergency call{' '}
              <Text variant="bodySm" weight="bold" color="ink" onPress={() => Linking.openURL('tel:112')} accessibilityRole="link">112</Text>.
            </Text>
          </View>
        </Reveal>
      </View>
    </View>
  );
}
