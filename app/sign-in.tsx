import { KeyboardSpace } from '@/ui/KeyboardSpace';
import { openExternal } from '@/lib/openExternal';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useRouter } from 'expo-router';
import Animated, { Easing, useAnimatedStyle, useReducedMotion, useSharedValue, withTiming, type SharedValue } from 'react-native-reanimated';
import { StatusBar } from 'expo-status-bar';
import { Camellia } from '@/ui/bloom/Camellia';
import { useCamelliaFeel } from '@/ui/bloom/useCamelliaFeel';
import { Press } from '@/ui/Press';
import { Text } from '@/ui/Text';
import { Button } from '@/ui/Button';
import { Field, type InputRef } from '@/ui/Controls';
import { ChevronDown, ShieldCheck } from '@/ui/icons';
import { useTheme } from '@/theme/ThemeProvider';
import { fam } from '@/theme/type';
import { authApi } from '@/services/endpoints';
import { apiError } from '@/services/http';
import { useApp } from '@/store/app';
import { light } from '@/lib/haptics';
import { useLayout } from '@/ui/layout';
import { Sheet } from '@/ui/Sheet';
import { ChoiceRow } from '@/ui/Choice';
import { useTr } from '@/lib/i18n';
import { COUNTRIES, isValidNational, national, toServerPhone } from '@/lib/phone';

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
  const reduce = useReducedMotion();
  const seen = useApp((s) => s.prefs.bloomSeen);
  const language = useApp((s) => s.prefs.language);
  const patchPrefs = useApp((s) => s.patchPrefs);

  const [phone, setPhone] = useState('');
  const [country, setCountry] = useState(COUNTRIES[0]);
  const [picking, setPicking] = useState(false);
  const { short, insets, width: W, height: H } = useLayout();
  const tr = useTr();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const input = useRef<InputRef>(null);

  const skipIntro = seen || reduce;
  const [settled, setSettled] = useState(skipIntro);
  const t = useSharedValue(skipIntro ? END : 0);
  useCamelliaFeel(t);

  useEffect(() => {
    if (skipIntro) return;
    t.value = withTiming(END, { duration: END * 1000, easing: Easing.linear }, (done) => {
      if (done) { /* played in full */ }
    });
    const id = setTimeout(() => { setSettled(true); patchPrefs({ bloomSeen: true }); input.current?.focus(); }, END * 1000);
    return () => clearTimeout(id);
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  // The flower opens mid-screen, then settles as the logo: above the form on a
  // tall window, beside it when the window is short.
  const paneW = short ? W * 0.42 : W;
  const startTop = H * (short ? 0.5 : 0.4) - FLOWER / 2;
  const logoCenterY = short ? H / 2 : insets.top + 84;
  const travelY = logoCenterY - (startTop + FLOWER / 2);
  const travelX = short ? paneW / 2 - W / 2 : 0;
  const rest = short ? Math.min(0.8, (H * 0.6) / FLOWER) : LOGO_SCALE;

  const flower = useAnimatedStyle(() => {
    const p = inOutCubic(clamp01((t.value - 3.8) / 1.4));
    return { transform: [{ translateX: travelX * p }, { translateY: travelY * p }, { scale: 1 - (1 - rest) * p }] };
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

  const digits = national(phone, country);
  const valid = isValidNational(digits, country);
  const shown = country.code === 'IN' && digits.length > 5 ? `${digits.slice(0, 5)} ${digits.slice(5)}` : digits;

  const send = async () => {
    if (!valid || loading) return;
    setLoading(true); setError(null);
    try {
      const full = toServerPhone(digits, country);
      const res = await authApi.requestOtp(full);
      router.push({ pathname: '/otp', params: { phone: full, devCode: res.devCode ?? '' } });
    } catch (e) {
      setError(apiError(e, 'We could not send the code. Please try again.'));
    } finally { setLoading(false); }
  };

  return (
    <View style={[StyleSheet.absoluteFill, { backgroundColor: c.bgSoft }]}>
      <StatusBar style="auto" />
      {settled ? null : <Pressable style={StyleSheet.absoluteFill} onPress={skip} accessibilityLabel="Skip animation" accessibilityRole="button" importantForAccessibility="no" />}

      <Animated.View style={[{ position: 'absolute', left: (W - FLOWER) / 2, top: startTop, width: FLOWER, height: FLOWER }, flower]} pointerEvents="none">
        <Camellia t={t} size={FLOWER} />
      </Animated.View>

      <Animated.View style={[{ position: 'absolute', left: 0, right: 0, top: startTop + FLOWER + 18, alignItems: 'center' }, wordmark]} pointerEvents="none">
        <Text style={{ fontFamily: fam.display, fontSize: 40, letterSpacing: -0.8, lineHeight: 46, color: c.ink }}>
          Am<Text style={{ fontFamily: fam.display, fontSize: 40, color: '#B8860F' }}>r</Text>uni
        </Text>
        <Text variant="overline" color="inkSubtle" style={{ marginTop: 10 }}>For every stage of life</Text>
      </Animated.View>

      <KeyboardSpace style={{ flex: 1, marginLeft: short ? paneW : 0 }} pointerEvents="box-none">
        <ScrollView keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false} pointerEvents="box-none"
          contentContainerStyle={{ flexGrow: 1, paddingHorizontal: 24, paddingTop: short ? insets.top + 64 : logoCenterY + 56, paddingBottom: Math.max(insets.bottom, 12) + 16 }}>
          <View style={{ flexGrow: 1, width: '100%', maxWidth: 440, alignSelf: 'center' }}>
            <Reveal t={t} at={REVEAL - 0.15}>
              <Text variant="displayLg" align="center" accessibilityRole="header">Your wellness,{'\n'}starting here.</Text>
            </Reveal>
            <Reveal t={t} at={REVEAL - 0.03}>
              <Text variant="body" align="center" color="inkMuted" style={{ marginTop: 12, alignSelf: 'center', maxWidth: 320 }}>Sign in with your mobile number. We will send a one-time code.</Text>
            </Reveal>
            <Reveal t={t} at={REVEAL + 0.09}>
              <Field
                label="Mobile number"
                style={{ marginTop: 28 }}
                inputRef={input}
                value={shown}
                onChangeText={(x) => { setPhone(x); setError(null); }}
                keyboardType="phone-pad"
                placeholder={country.example}
                autoComplete="tel"
                textContentType="telephoneNumber"
                returnKeyType="done"
                onSubmitEditing={send}
                error={error}
                prefix={(
                  <Press accessibilityRole="button" accessibilityLabel={`${tr('Country')}: ${country.name}, +${country.dial}`} onPress={() => setPicking(true)} hitSlop={{ top: 12, bottom: 12, left: 12 }}
                    style={{ minHeight: 48, flexDirection: 'row', alignItems: 'center', gap: 4, paddingRight: 12, borderRightWidth: 1, borderRightColor: c.border }}>
                    <Text variant="bodyLg" weight="bold">+{country.dial}</Text><ChevronDown size={16} color={c.inkSubtle} />
                  </Press>
                )}
                mono
              />
            </Reveal>
            <Reveal t={t} at={REVEAL + 0.21}>
              <View style={{ marginTop: 20 }}><Button label="Send code" onPress={send} loading={loading} disabled={!valid} /></View>
              <Text variant="bodySm" align="center" color="inkSubtle" style={{ marginTop: 16 }}>We use your number only to sign you in. No marketing calls.</Text>
            </Reveal>
            <View style={{ flexGrow: 1, minHeight: 28 }} />
            <Reveal t={t} at={REVEAL + 0.33}>
              <View style={{ flexDirection: 'row', gap: 12, alignItems: 'flex-start', padding: 14, borderRadius: 14, backgroundColor: c.surface, borderWidth: 1, borderColor: c.border }}>
                <ShieldCheck size={20} color={c.brand} strokeWidth={2} />
                <Text variant="bodySm" color="inkMuted" style={{ flex: 1 }} onPress={() => openExternal('tel:112')} accessibilityRole="link">Not an emergency service. In an emergency, call 112.</Text>
              </View>
            </Reveal>
          </View>
        </ScrollView>
      </KeyboardSpace>

      <View style={{ position: 'absolute', top: insets.top + 12, right: insets.right + 16 }}>
        <Reveal t={t} at={REVEAL} lift={0}>
          <Press
            accessibilityRole="button"
            accessibilityLabel={language === 'en' ? 'Switch to Kannada' : 'Switch to English'}
            onPress={() => patchPrefs({ language: language === 'en' ? 'kn' : 'en' })}
            hitSlop={6} style={{ minHeight: 40, paddingHorizontal: 14, borderRadius: 20, borderWidth: 1, borderColor: c.borderStrong, backgroundColor: c.surface, justifyContent: 'center' }}
          >
            <Text variant="label" weight="semi" color="onBrandSoft">English · ಕನ್ನಡ</Text>
          </Press>
        </Reveal>
      </View>

      <Sheet visible={picking} onClose={() => setPicking(false)} title="Country">
        <View accessibilityRole="radiogroup" style={{ gap: 8 }}>
          {COUNTRIES.map((x) => <ChoiceRow key={x.code} label={x.name} desc={`+${x.dial}`} selected={x.code === country.code} onPress={() => { setCountry(x); setPhone(''); setError(null); setPicking(false); }} />)}
        </View>
      </Sheet>
    </View>
  );
}
