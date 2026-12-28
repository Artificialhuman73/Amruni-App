import { useState } from 'react';
import { View } from 'react-native';
import { useRouter } from 'expo-router';
import Animated, { FadeIn, LinearTransition } from 'react-native-reanimated';
import { Page } from '@/ui/Page';
import { Text } from '@/ui/Text';
import { Button } from '@/ui/Button';
import { Press } from '@/ui/Press';
import { Radio, Segmented } from '@/ui/Controls';
import { EmptyState, Skeleton } from '@/ui/Feedback';
import { Note } from '@/ui/Rows';
import { Check, WifiOff } from '@/ui/icons';
import { PLANS, type Plan } from '@/data/plans';
import { useSubscription } from '@/features/queries';
import { useCheckout } from '@/features/shop/useCheckout';
import { shopApi } from '@/services/endpoints';
import { rupees } from '@/lib/specialty';
import { fmt } from '@/lib/dates';
import { useWho } from '@/lib/who';
import { tap } from '@/lib/haptics';
import { useTheme } from '@/theme/ThemeProvider';
import { motion } from '@/theme/tokens';

/** What a plan holds, for this person. Programs about periods, pregnancy and menopause are left out where they do not apply. */
const SWAP: Record<string, string | null> = { 'Cycle, mood, medicine and weight tracking': 'Mood, medicine and weight tracking', '21-Day Menopause Wellness': null, 'Postnatal, New Mother, PCOS and Weight programs': 'Weight program' };
const hasFor = (p: Plan, cycles: boolean) => (cycles ? p.has : p.has.map((h) => (h in SWAP ? SWAP[h] : h)).filter((h): h is string => !!h));
const lineFor = (p: Plan, cycles: boolean) => (cycles || p.id !== 'plus' ? p.line : 'Three guided programs');

export default function Plans() {
  const who = useWho();
  const router = useRouter();
  const { c } = useTheme();
  const q = useSubscription();
  const [pick, setPick] = useState<Plan['id'] | null>(null);
  const [period, setPeriod] = useState<'monthly' | 'yearly'>('monthly');
  const now = q.data?.planId ?? 'free';
  const chosen = PLANS.find((p) => p.id === (pick ?? (now === 'free' ? 'plus' : now)))!;
  const yearly = period === 'yearly' && !!chosen.yearly;
  const price = yearly ? chosen.yearly! : chosen.monthly;
  const { pay, busy, sheet } = useCheckout(`${chosen.name} plan`, () => router.replace('/billing'));
  const mine = chosen.id === now;

  if (q.isLoading) return <Page title="Plans"><Skeleton h={88} r={18} /><Skeleton h={88} r={18} /><Skeleton h={88} r={18} /></Page>;
  if (q.isError && !q.data) return <Page title="Plans"><EmptyState icon={WifiOff} tone="error" title="Plans couldn't load" body="Check your connection." action="Try again" onAction={() => q.refetch()} /></Page>;

  return (
    <Page title="Plans" intro="Tracking, self-checks, crisis help and Samadhana counselling stay free for everyone."
      footer={mine || !price
        ? <Button label={mine ? 'This is your plan' : 'Free is always yours'} disabled onPress={() => undefined} />
        : <Button label={`Get ${chosen.name} for ${rupees(price)}`} loading={busy} onPress={() => pay(() => shopApi.subscribe(chosen.id, yearly ? 'yearly' : 'monthly'))} />}>
      {q.data && !q.data.live ? <Note>Paid plans are not switched on at the clinic yet. You can look, and nothing can be charged.</Note> : null}
      <View style={{ gap: 12 }} accessibilityRole="radiogroup">
        {PLANS.map((p) => {
          const on = p.id === chosen.id;
          return (
            <Animated.View key={p.id} layout={LinearTransition.duration(motion.slow).easing(motion.expo)}>
              <Press accessibilityRole="radio" accessibilityState={{ checked: on }} accessibilityLabel={`${p.name}, ${rupees(p.monthly)}${p.monthly ? ' a month' : ''}. ${lineFor(p, who.cycles)}`} onPress={() => { tap(); setPick(p.id); }}
                style={{ borderRadius: 18, borderWidth: 1.5, borderColor: on ? c.brand : c.border, backgroundColor: c.surface, padding: 16, overflow: 'hidden' }}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
                  <View style={{ flex: 1 }}>
                    <Text variant="titleSm">{p.name}</Text>
                    <Text variant="bodySm" color={p.id === now ? 'brand' : 'inkMuted'} weight={p.id === now ? 'bold' : 'regular'}>{p.id === now ? (q.data?.endsOn ? `Yours until ${fmt(q.data.endsOn)}` : 'Your plan now') : lineFor(p, who.cycles)}</Text>
                  </View>
                  <View style={{ alignItems: 'flex-end' }}><Text variant="title">{rupees(p.monthly)}</Text>{p.monthly ? <Text variant="bodySm" color="inkMuted">a month</Text> : null}</View>
                  <Radio selected={on} />
                </View>
                {on ? (
                  <Animated.View entering={FadeIn.duration(motion.slow)} style={{ marginTop: 14, gap: 8 }}>
                    {hasFor(p, who.cycles).map((h) => <View key={h} style={{ flexDirection: 'row', gap: 10 }}><Check size={16} color={c.success} strokeWidth={2.6} style={{ marginTop: 3 }} /><Text variant="body" style={{ flex: 1 }}>{h}</Text></View>)}
                    {p.yearly ? <View style={{ marginTop: 6 }}><Segmented label="Pay" value={period} onChange={setPeriod} options={[{ id: 'monthly', label: `${rupees(p.monthly)} for a month` }, { id: 'yearly', label: `${rupees(p.yearly)} for a year` }]} /></View> : null}
                  </Animated.View>
                ) : null}
              </Press>
            </Animated.View>
          );
        })}
      </View>
      <Note>{`You pay for ${yearly ? 'one year' : '30 days'} at a time and nothing renews by itself.${now !== 'free' && !mine && price ? ' Choosing another plan replaces the one you have today.' : ''}`}</Note>
      {sheet}
    </Page>
  );
}
