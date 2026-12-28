import { useMemo, useState } from 'react';
import { Pressable, View } from 'react-native';
import { useRouter } from 'expo-router';
import Animated, { FadeIn, LinearTransition } from 'react-native-reanimated';
import { Card } from '@/ui/Surface';
import { Text } from '@/ui/Text';
import { Button } from '@/ui/Button';
import { EmptyState } from '@/ui/Feedback';
import { ChevronDown, ChevronUp, Sprout } from '@/ui/icons';
import { useTheme } from '@/theme/ThemeProvider';
import { useApp } from '@/store/app';
import { CONCEIVE_EVIDENCE, SEEK_HELP_SOONER, fertilityModel, seekHelpAfter, todayIso, windowHeadline } from '@/lib/fertility';
import { ageFromDob, fmt } from '@/lib/dates';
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
export function ConceivePane({ onSetup }: { onSetup: () => void }) {
  const { c } = useTheme();
  const router = useRouter();
  const cycle = useApp((s) => s.cycle);
  const dob = useApp((s) => s.user.dob);
  const [open, setOpen] = useState<string | null>(null);
  const model = useMemo(() => fertilityModel({ lastPeriodStart: cycle.lastPeriodStart, cycleLength: cycle.cycleLength }, todayIso()) as FertModel, [cycle.lastPeriodStart, cycle.cycleLength]);
  const head = windowHeadline(model) as Headline;
  const help = seekHelpAfter(ageFromDob(dob));

  if (!model.known) {
    return (
      <EmptyState icon={Sprout}
        title={model.reason === 'stale' ? 'These dates have gone out of date' : 'One date, and the rest follows'}
        body={model.reason === 'stale' ? `The last period here is from ${fmt(model.lastPeriodStart ?? '')}. That is too far back to count a window from without guessing. Add your most recent one and the six days come straight back.` : 'The window is counted back from the first day of your last period, using your usual cycle length. Add that one date and it appears.'}
        action={model.reason === 'stale' ? 'Update your period dates' : 'Add your last period'} onAction={onSetup} />
    );
  }

  const tone = (tier: Day['tier']) => tier === 'ovulation' ? { bg: c.fertile, fg: '#FFFFFF' } : tier === 'peak' ? { bg: c.fertile, fg: '#FFFFFF' } : tier === 'high' ? { bg: c.fertileSoft, fg: c.fertile } : { bg: c.surface2, fg: c.fertile };

  return (
    <View style={{ gap: 14 }}>
      <Card padded={18} tint={head.urgent ? c.fertileSoft : c.surface} borderColor={head.urgent ? c.fertile : c.border}>
        <Text variant="titleSm">{head.title}</Text>
        <Text variant="body" color="inkMuted" style={{ marginTop: 4 }}>{head.body}</Text>
        <Text variant="labelSm" weight="semi" color="inkSubtle" style={{ marginTop: 8 }}>{fmt(model.windowStart)} – {fmt(model.windowEnd)} · day {model.cycleDay} of your cycle</Text>
      </Card>

      <View style={{ flexDirection: 'row', gap: 4 }} accessibilityRole="list">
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
      </View>

      <Text variant="bodySm" color="inkMuted">These six days are arithmetic, not observation. Even among women with regular cycles, only about a third ovulate on the days a calendar expects. Start here, and let your own body have the last word.</Text>

      <View style={{ gap: 8 }}>
        <Text variant="titleSm">What actually helps</Text>
        <Text variant="bodySm" color="inkMuted">All of it from fertility guidelines rather than folklore, including two entries that give you permission to stop doing something.</Text>
        {(CONCEIVE_EVIDENCE as { id: string; title: string; body: string; source: string }[]).map((it) => {
          const isOpen = open === it.id;
          return (
            <Animated.View key={it.id} layout={LinearTransition.duration(200)}>
              <Card padded={false}>
                <Pressable accessibilityRole="button" accessibilityState={{ expanded: isOpen }} onPress={() => { tap(); setOpen(isOpen ? null : it.id); }} android_ripple={{ color: c.brandWash }}
                  style={{ minHeight: 52, paddingHorizontal: 14, flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                  <Text variant="body" weight="semi" style={{ flex: 1 }}>{it.title}</Text>
                  {isOpen ? <ChevronUp size={18} color={c.inkSubtle} /> : <ChevronDown size={18} color={c.inkSubtle} />}
                </Pressable>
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
        <Text variant="body" weight="semi" style={{ marginTop: 10 }}>Sooner, without waiting out the clock, if any of these apply:</Text>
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
