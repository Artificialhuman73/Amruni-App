import { useEffect } from 'react';
import { View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useQuery } from '@tanstack/react-query';
import Svg, { Circle, Path } from 'react-native-svg';
import Animated, { Easing, FadeInDown, useAnimatedProps, useAnimatedStyle, useSharedValue, withDelay, withTiming } from 'react-native-reanimated';
import { Screen } from '@/ui/Screen';
import { Text } from '@/ui/Text';
import { Button } from '@/ui/Button';
import { Card } from '@/ui/Surface';
import { Pair } from '@/ui/Rows';
import { BeforeVisit } from '@/features/consult/BeforeVisit';
import { rupees } from '@/lib/specialty';
import { useTheme } from '@/theme/ThemeProvider';
import { bookingApi } from '@/services/endpoints';
import { startOf, whenLabel, doctorName } from '@/lib/appointments';
import { fmt } from '@/lib/dates';
import { confirm } from '@/lib/haptics';

const AnimatedCircle = Animated.createAnimatedComponent(Circle);
const AnimatedPath = Animated.createAnimatedComponent(Path);

/**
 * "You're booked." The ring draws (600 ms), then the tick (350 ms), then a soft
 * burst; the success haptic lands as the tick does.
 * What follows is the useful part: the few things to do before the visit.
 */
export default function Booked() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const { c } = useTheme();
  const { data: a, isError } = useQuery({ queryKey: ['appointment', id], queryFn: () => bookingApi.get(id) });

  const ring = useSharedValue(0);
  const tick = useSharedValue(0);
  const burst = useSharedValue(0);
  useEffect(() => {
    ring.value = withDelay(200, withTiming(1, { duration: 600, easing: Easing.bezier(0.65, 0, 0.35, 1) }));
    tick.value = withDelay(750, withTiming(1, { duration: 350, easing: Easing.bezier(0.65, 0, 0.35, 1) }, (done) => { if (done) burst.value = withTiming(1, { duration: 700 }); }));
    const t = setTimeout(confirm, 1000);
    return () => clearTimeout(t);
  }, [ring, tick, burst]);
  const ringProps = useAnimatedProps(() => ({ strokeDashoffset: 226 * (1 - ring.value) }));
  const tickProps = useAnimatedProps(() => ({ strokeDashoffset: 48 * (1 - tick.value) }));
  const burstStyle = useAnimatedStyle(() => ({ opacity: 0.6 * (1 - burst.value), transform: [{ scale: 0.8 + burst.value * 0.7 }] }));

  return (
    <Screen bg={c.bgSoft} footer={(
      <View style={{ gap: 8 }}>
        {a && !startOf(a) ? <Button label="Open the chat" onPress={() => router.replace({ pathname: '/waiting/[id]', params: { id } })} /> : <Button label="Done" onPress={() => router.replace('/(app)/(tabs)')} />}
      </View>
    )}>
      <View style={{ flex: 1, alignItems: 'center', paddingTop: 48 }}>
        <View style={{ width: 96, height: 96 }}>
          <Animated.View style={[{ position: 'absolute', inset: 0, borderRadius: 48, backgroundColor: c.brandSoft }, burstStyle]} />
          <Svg width={96} height={96} viewBox="0 0 80 80" accessible accessibilityLabel="Booking confirmed">
            <Circle cx={40} cy={40} r={36} fill={c.surface} />
            <AnimatedCircle cx={40} cy={40} r={36} fill="none" stroke={c.brand} strokeWidth={4} strokeLinecap="round" strokeDasharray={226} animatedProps={ringProps} transform="rotate(-90 40 40)" />
            <AnimatedPath d="M25 41l10 10 20-22" fill="none" stroke={c.brand} strokeWidth={5} strokeLinecap="round" strokeLinejoin="round" strokeDasharray={48} animatedProps={tickProps} />
          </Svg>
        </View>
        <Animated.View entering={FadeInDown.delay(900).duration(500)} style={{ alignItems: 'center' }}>
          <Text variant="display" style={{ marginTop: 24 }}>You're booked</Text>
          {a ? <Text variant="bodyLg" color="inkMuted" align="center" style={{ marginTop: 8 }}>{whenLabel(a)}{'\n'}with {doctorName(a)}</Text> : isError ? <Text variant="bodyLg" color="inkMuted" align="center" style={{ marginTop: 8 }}>The details are in Consult.</Text> : null}
        </Animated.View>
        {a ? (
          <Animated.View entering={FadeInDown.delay(1050).duration(500)} style={{ alignSelf: 'stretch', gap: 12, marginTop: 20 }}>
            <Card padded={16}>
              <Pair label="Paid" value={rupees(a.amount)} strong />
              {a.date ? <Pair label="Date" value={fmt(a.date, { weekday: 'long', day: 'numeric', month: 'long' })} /> : null}
              <Pair label="Reference" value={a.appointmentId.slice(-10).toUpperCase()} />
            </Card>
            <View style={{ height: 4 }} />
            <BeforeVisit a={a} />
          </Animated.View>
        ) : null}
      </View>
    </Screen>
  );
}
