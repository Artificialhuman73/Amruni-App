import { useMemo, useState } from 'react';
import { View } from 'react-native';
import { useRouter } from 'expo-router';
import Animated, { FadeIn, LinearTransition } from 'react-native-reanimated';
import { Card } from '@/ui/Surface';
import { Press } from '@/ui/Press';
import { Text } from '@/ui/Text';
import { Button } from '@/ui/Button';
import { EmptyState, Skeleton } from '@/ui/Feedback';
import { ChevronDown, ChevronUp, Sprout } from '@/ui/icons';
import { useTheme } from '@/theme/ThemeProvider';
import { useApp } from '@/store/app';
import { usePredictions } from '@/features/queries';
import { cycleView, learnedCycle } from '@/lib/cycle';
import { CONCEIVE_EVIDENCE, SEEK_HELP_SOONER, fertilityModel, seekHelpAfter, windowHeadline } from '@/lib/fertility';
import { ageFromDob, fmt, fmtRange } from '@/lib/dates';
import { useDay } from '@/lib/useDay';
import { tap } from '@/lib/haptics';

type Day = { date: string; offset: number; tier: 'rising' | 'high' | 'peak' | 'ovulation'; label: string; isToday: boolean };
type FertModel = { known: boolean; reason?: string; lastPeriodStart?: string; windowStart: string; windowEnd: string; cycleDay: number; days: Day[] };
type Headline = { title: string; body: string; urgent?: boolean };

/**
 * Trying to conceive. The answer first (is the window open, and when), the
 * six days as a strip, and the caveat right beside the thing it qualifies:
 * the window is arithmetic, not observation. The evidence list is from
 * fertility guidelines, and "when to ask for help" states thresholds rather
 * than raising an alarm.
 */
export function ConceivePane({ onSetup, onStarted }: { onSetup: () => void; onStarted: () => void }) {
  const { c } = useTheme();
  const router = useRouter();
  const saved = useApp((s) => s.cycle);
  const ml = usePredictions(!!saved.lastPeriodStart);
  const cycle = useMemo(() => learnedCycle(saved, ml.data), [saved, ml.data]);
  const dob = useApp((s) => s.user.dob);
  const [open, setOpen] = useState<string | null>(null);
  const day = useDay();
  const model = useMemo(() => fertilityModel({ lastPeriodStart: cycle.lastPeriodStart, cycleLength: cycle.cycleLength }, day) as FertModel, [cycle.lastPeriodStart, cycle.cycleLength, day]);
  const head = windowHeadline(model) as Headline;
  const late = cycleView(cycle).late;
  const help = seekHelpAfter(ageFromDob(dob));

  if (ml.isLoading) return <Skeleton h={190} r={18} />;
  if (!model.known) {
    return (
      <EmptyState icon={Sprout}
        title={model.reason === 'stale' ? 'These dates have gone out of date' : 'One date, and the rest follows'}
        body={model.reason === 'stale' ? `The last period here is from ${fmt(model.lastPeriodStart ?? '')}. That is too far back to count a window from without guessing. Add your most recent one and the six days come straight back.` : 'The window is counted back from the first day of your last period, using your usual cycle length. Add that one date and it appears.'}
        action={model.reason === 'stale' ? 'Update your period dates' : 'Add your last period'} onAction={onSetup} />
    );
  }

  const tone = (tier: Day['tier']) => tier === 'ovulation' ? { bg: c.fertile, fg: c.onTone } : tier === 'peak' ? { bg: c.fertile, fg: c.onTone } : tier === 'high' ? { bg: c.fertileSoft, fg: c.fertile } : { bg: c.surface2, fg: c.fertile };

  return (
    <View style={{ gap: 14 }}>
      {/* A late period comes first: the window below would count from a period that has not come. */}
      {late ? (
        <Card padded={18}>
          <Text variant="titleSm">{`Your period is ${late} day${late === 1 ? '' : 's'} late`}</Text>
          <Text variant="body" color="inkMuted" style={{ marginTop: 4 }}>A home pregnancy test is reliable from about now. If it is negative and your period still does not come, test again in a week.</Text>
          <View style={{ marginTop: 14 }}><Button label="My period started" variant="outlined" size="md" onPress={onStarted} /></View>
        </Card>
      ) : null}
      {late ? null : <Card padded={18} tint={head.urgent ? c.fertileSoft : c.surface} borderColor={head.urgent ? c.fertile : c.border}>
        <Text variant="titleSm">{head.title}</Text>
        <Text variant="body" color="inkMuted" style={{ marginTop: 4 }}>{head.body}</Text>
        <Text variant="labelSm" weight="semi" color="inkSubtle" style={{ marginTop: 8 }}>{`${fmtRange(model.windowStart, model.windowEnd)}. Day ${model.cycleDay} of your cycle.`}</Text>
      </Card>}

      {late ? null : <View style={{ flexDirection: 'row', gap: 4 }} accessibilityRole="list">
        {model.days.map((d) => {
          const t = tone(d.tier);
          return (
            <View key={d.date} accessible accessibilityLabel={`${fmt(d.date, { weekday: 'long', day: 'numeric', month: 'long' })}, ${d.label}${d.isToday ? ', today' : ''}`}
              style={{ flex: 1, paddingVertical: 10, borderRadius: 14, alignItems: 'center', gap: 4, backgroundColor: t.bg, borderWidth: d.isToday ? 2 : 0, borderColor: c.ink }}>
              <Text variant="labelSm" weight="semi" style={{ color: t.fg, fontSize: 11 }}>{fmt(d.date, { weekday: 'short' })}</Text>
              <Text variant="title" style={{ color: t.fg, fontSize: 17 }}>{fmt(d.date, { day: 'numeric' })}</Text>
              <Text variant="labelSm" weight="regular" style={{ color: t.fg, fontSize: 10 }} numberOfLines={1}>{d.label}</Text>
            </View>
          );
        })}
      </View>}

      {late ? null : <Text variant="bodySm" color="inkMuted">These days are an estimate. Many women with regular cycles ovulate earlier or later than a calendar expects.</Text>}

      <View style={{ gap: 8 }}>
        <Text variant="titleSm">What actually helps</Text>
        <Text variant="bodySm" color="inkMuted">From fertility guidelines.</Text>
        {(CONCEIVE_EVIDENCE as { id: string; title: string; body: string; source: string }[]).map((it) => {
          const isOpen = open === it.id;
          return (
            <Animated.View key={it.id} layout={LinearTransition.duration(200)}>
              <Card padded={false}>
                <Press accessibilityRole="button" accessibilityState={{ expanded: isOpen }} onPress={() => { tap(); setOpen(isOpen ? null : it.id); }} android_ripple={{ color: c.brandWash }}
                  style={{ minHeight: 52, paddingHorizontal: 14, flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                  <Text variant="body" weight="semi" style={{ flex: 1 }}>{it.title}</Text>
                  {isOpen ? <ChevronUp size={18} color={c.inkSubtle} /> : <ChevronDown size={18} color={c.inkSubtle} />}
                </Press>
                {isOpen ? (
                  <Animated.View entering={FadeIn.duration(180)} style={{ paddingHorizontal: 14, paddingBottom: 14, gap: 6 }}>
                    <Text variant="body" color="inkMuted">{it.body}</Text>
                    <Text variant="labelSm" weight="regular" color="inkSubtle">{it.source}</Text>
                  </Animated.View>
                ) : null}
              </Card>
            </Animated.View>
          );
        })}
      </View>

      <Card padded={16}>
        <Text variant="titleSm">When to bring someone in</Text>
        <Text variant="body" color="inkMuted" style={{ marginTop: 6 }}>{help.line}</Text>
        <Text variant="body" weight="semi" style={{ marginTop: 10 }}>Go sooner if any of these apply:</Text>
        {(SEEK_HELP_SOONER as string[]).map((x) => (
          <View key={x} style={{ flexDirection: 'row', gap: 10, marginTop: 8 }}>
            <View style={{ width: 6, height: 6, borderRadius: 3, backgroundColor: c.fertile, marginTop: 8 }} />
            <Text variant="bodySm" color="inkMuted" style={{ flex: 1 }}>{x}</Text>
          </View>
        ))}
        <View style={{ marginTop: 14 }}><Button label="Talk to a specialist" variant="outlined" size="md" onPress={() => router.navigate('/(app)/(tabs)/consult')} /></View>
      </Card>
    </View>
  );
}
