import { useWindowDimensions, View } from 'react-native';
import { useRouter } from 'expo-router';
import Animated, { FadeIn, FadeInDown } from 'react-native-reanimated';
import { Card } from '@/ui/Surface';
import { Press } from '@/ui/Press';
import { Text } from '@/ui/Text';
import { Bloom } from '@/ui/bloom/Bloom';
import { labelOf } from '@/ui/bloom/bloomMath';
import { ChevronRight } from '@/ui/icons';
import { useTheme } from '@/theme/ThemeProvider';
import { useMoods } from '@/features/queries';
import { newestFirst } from './handoff';
import { timeLabel, today } from '@/lib/dates';
import { useApp } from '@/store/app';

/**
 * The check-in card. Before she has logged anything today it invites her
 * ("How are you feeling?", a still pleasant bloom); afterwards it recaps what
 * she logged, in that mood's own bloom, with a row of actions beneath. It
 * steps aside once today is summed up and returns tomorrow.
 */
export function MoodCard() {
  const router = useRouter();
  const { c } = useTheme();
  // Side by side, the two actions run into the edges once the text is large.
  const stacked = useWindowDimensions().fontScale > 1.3;
  const { data } = useMoods(2);
  const pregnancy = useApp((s) => s.settings.pregnancyMode);
  const date = today();
  const todays = (data ?? []).filter((m) => m.date === date).sort(newestFirst);
  const day = todays.find((m) => m.scope === 'day');
  const moments = todays.filter((m) => m.scope === 'moment');
  const latest = day ?? moments[0];
  const open = (scope: 'moment' | 'day') => router.push({ pathname: '/mood', params: { scope } });

  if (!latest) {
    return (
      <Animated.View entering={FadeInDown.duration(380)}>
        <Card onPress={() => open('moment')} label="Start today's check-in" padded={false} style={{ borderRadius: 24 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 16, paddingVertical: 14, paddingHorizontal: 18 }}>
            <View style={{ marginVertical: -8 }}><Bloom value={2} size={64} live quiet /></View>
            <View style={{ flex: 1 }}>
              <Text variant="titleSm" style={{ fontFamily: 'PlayfairDisplay_600SemiBold', fontSize: 18 }}>{pregnancy ? 'How is today feeling?' : new Date().getHours() >= 17 ? 'How has today felt?' : 'How are you feeling?'}</Text>
              <Text variant="labelSm" weight="regular" color="inkSubtle">Takes about a minute</Text>
            </View>
            <ChevronRight size={18} color={c.inkSubtle} />
          </View>
        </Card>
      </Animated.View>
    );
  }

  return (
    <Animated.View entering={FadeIn.duration(320)}>
      <Card padded={false} style={{ borderRadius: 24 }}>
        <Press
          accessibilityRole="button"
          accessibilityLabel="See your week and month"
          onPress={() => router.push('/moods')}
          android_ripple={{ color: c.brandWash }}
          style={{ flexDirection: 'row', alignItems: 'center', gap: 16, paddingVertical: 14, paddingHorizontal: 18 }}
        >
          <View style={{ marginVertical: -6 }}><Bloom value={latest.intensity ?? latest.valence} size={56} /></View>
          <View style={{ flex: 1 }}>
            <Text variant="labelSm" weight="semi" color="brand">{day ? 'Today, overall' : `Today · ${timeLabel(latest.loggedAt)}`}</Text>
            <Text variant="titleSm" style={{ fontFamily: 'PlayfairDisplay_600SemiBold', fontSize: 18 }} numberOfLines={1}>{latest.word || labelOf(latest.valence)}</Text>
            <Text variant="labelSm" weight="regular" color="inkSubtle">
              {moments.length ? `${moments.length} moment${moments.length === 1 ? '' : 's'} logged today` : 'See your log'}
            </Text>
          </View>
          <ChevronRight size={18} color={c.inkSubtle} />
        </Press>
        <View style={{ flexDirection: stacked ? 'column' : 'row', borderTopWidth: 1, borderTopColor: c.border }}>
          <Press accessibilityRole="button" onPress={() => open('moment')} android_ripple={{ color: c.brandWash }} style={{ flex: stacked ? undefined : 1, minHeight: 48, paddingHorizontal: 8, alignItems: 'center', justifyContent: 'center' }}>
            <Text variant="label" weight="bold" color="brand">Log this moment</Text>
          </Press>
          {day || moments.length ? (
            <Press accessibilityRole="button" onPress={() => open('day')} android_ripple={{ color: c.brandWash }} style={{ flex: stacked ? undefined : 1, minHeight: 48, paddingHorizontal: 8, alignItems: 'center', justifyContent: 'center', borderLeftWidth: stacked ? 0 : 1, borderTopWidth: stacked ? 1 : 0, borderColor: c.border }}>
              <Text variant="label" weight="bold" color="brand">{day ? 'Change today' : 'Sum up today'}</Text>
            </Press>
          ) : null}
        </View>
      </Card>
    </Animated.View>
  );
}
