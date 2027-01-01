import { chatNumber } from '@/lib/phone';
import { useState } from 'react';
import { View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useQuery } from '@tanstack/react-query';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { Screen, AppBar } from '@/ui/Screen';
import { Text } from '@/ui/Text';
import { Card, Avatar, SectionLabel } from '@/ui/Surface';
import { Segmented } from '@/ui/Controls';
import { Button } from '@/ui/Button';
import { EmptyState, Loading } from '@/ui/Feedback';
import { Check, AlertTriangle, WifiOff } from '@/ui/icons';
import { useTheme } from '@/theme/ThemeProvider';
import { doctorApi, type Slot } from '@/services/endpoints';
import { statusOf } from '@/services/http';
import { fmt } from '@/lib/dates';
import { rupees, specLabel } from '@/lib/specialty';
import { SlotPicker, useOpenSlots } from '@/features/consult/SlotPicker';
import { GUTTER, motion } from '@/theme/tokens';

export default function DoctorProfile() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const { c } = useTheme();
  const doc = useQuery({ queryKey: ['doctor', id], queryFn: () => doctorApi.get(id) });
  const slots = useOpenSlots(id);
  const [mode, setMode] = useState<'video' | 'chat'>('video');
  const [picked, setChosen] = useState<Slot | null>(null);
  // A time that somebody else takes while this page is open is let go.
  const chosen = slots.open.find((s) => s.id === picked?.id) ?? null;

  const d = doc.data;
  if (doc.isLoading) return <Screen><AppBar /><Loading /></Screen>;
  if (!d && statusOf(doc.error) !== 404) return <Screen><AppBar /><EmptyState icon={WifiOff} tone="error" title="This profile couldn't load" body="Check your connection." action="Try again" onAction={() => void doc.refetch()} /></Screen>;
  if (!d) return <Screen><AppBar /><EmptyState title="Doctor not found" body="This doctor is no longer listed here." action="Back to doctors" onAction={() => router.back()} /></Screen>;

  const licences = d.licences ?? [];
  const fee = mode === 'video' ? chosen?.price ?? d.videoFee : d.chatFee;
  const canContinue = mode === 'chat' ? !!chatNumber(d) : !!chosen;
  const go = () => router.push({ pathname: '/book/[id]', params: { id: String(d.id), mode, slotId: chosen?.id ?? '' } });

  return (
    <Screen footer={(
      <View style={{ gap: 6 }}>
        {chosen && mode === 'video' ? <Animated.View key={chosen.id} entering={FadeInDown.duration(motion.base)}><Text variant="label" weight="semi" align="center" accessibilityLiveRegion="polite">{fmt(chosen.date, { weekday: 'long', day: 'numeric', month: 'long' })} · {chosen.time.toLowerCase()}</Text></Animated.View> : null}
        <Button label={canContinue ? `Continue · ${rupees(fee)}` : mode === 'chat' ? 'Chat unavailable' : 'Choose a time'} onPress={go} disabled={!canContinue} />
      </View>
    )}>
      <AppBar />
      <View style={{ gap: 18, paddingTop: 4 }}>
        <View style={{ flexDirection: 'row', gap: 14, alignItems: 'center' }}>
          <Avatar name={d.name} size={64} />
          <View style={{ flex: 1 }}>
            <Text variant="headline" style={{ fontSize: 24, lineHeight: 29 }}>{d.name}</Text>
            <Text variant="body" color="inkMuted">{[specLabel(d.specialty), d.exp].filter(Boolean).join(' · ')}</Text>
          </View>
        </View>

        {licences.length ? (
          <View style={{ gap: 6 }}>
            {licences.map((l) => (
              <View key={l.id} style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                {l.expired ? <AlertTriangle size={14} color={c.warning} /> : <Check size={14} color={c.success} strokeWidth={2.8} />}
                <Text variant="labelSm" weight="semi" color={l.expired ? 'warning' : 'success'} style={{ flex: 1 }}>
                  {l.authority} · {l.number}{l.expiresOn ? (l.expired ? ` · expired ${fmt(l.expiresOn, { month: 'short', year: 'numeric' })}` : ` · valid to ${fmt(l.expiresOn, { month: 'short', year: 'numeric' })}`) : ''}
                </Text>
              </View>
            ))}
          </View>
        ) : null}

        {d.bio ? <View style={{ gap: 6 }}><SectionLabel>About</SectionLabel><Text variant="body" color="inkMuted" asIs>{d.bio}</Text></View> : null}
        <View style={{ gap: 6 }}><SectionLabel>Languages</SectionLabel><Text variant="body">{d.lang.join(', ')}</Text></View>

        <Segmented value={mode} onChange={(m) => { setMode(m); setChosen(null); }} label="Consultation type" options={[{ id: 'video', label: `Video · ${rupees(d.videoFee)}` }, { id: 'chat', label: `Chat · ${rupees(d.chatFee)}` }]} />

        {mode === 'chat' && !chatNumber(d) ? (
          <Button label="Choose a video appointment" variant="outlined" onPress={() => setMode('video')} />
        ) : mode === 'chat' ? (
          <Card tint={c.skySoft} borderColor="transparent" padded={14}>
            <Text variant="label" weight="bold" color="sky">Instant chat</Text>
            <Text variant="bodySm" color="inkMuted" style={{ marginTop: 4 }}>{d.chatFee > 0 ? 'After you pay, you' : 'You'} connect with {d.name} on WhatsApp straight away. No time to choose.</Text>
          </Card>
        ) : (
          <View style={{ gap: 16 }}>
            <SlotPicker slots={slots} value={chosen?.id ?? null} onChange={setChosen} bleed={GUTTER} />
            {slots.open.length ? <Text variant="bodySm" color="inkMuted">Times are in India time. We hold yours for 10 minutes while you book.</Text> : null}
          </View>
        )}
      </View>
    </Screen>
  );
}
