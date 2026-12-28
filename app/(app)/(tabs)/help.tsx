import { Linking, View } from 'react-native';
import { useRouter } from 'expo-router';
import { useQuery } from '@tanstack/react-query';
import { Screen } from '@/ui/Screen';
import { Text } from '@/ui/Text';
import { Button } from '@/ui/Button';
import { Card, SectionLabel } from '@/ui/Surface';
import { ListRow, Switch } from '@/ui/Controls';
import { ChevronRight, Lock, MessageCircle, Phone } from '@/ui/icons';
import { useTheme } from '@/theme/ThemeProvider';
import { useApp } from '@/store/app';
import { meApi } from '@/services/endpoints';
import { fmt } from '@/lib/dates';
import { usePrivateScreen } from '@/lib/privacy';

/**
 * Help. Support first, scores second. The crisis card is the first thing and
 * is always one tap from a human voice; nothing on this tab shows on Home, on
 * her profile or in a notification, and the screen is blocked from screenshots.
 */
const TOOLS = [
  { id: 'phq9', title: 'Mood check · PHQ-9', sub: '9 questions · about 2 minutes' },
  { id: 'gad7', title: 'Worry check · GAD-7', sub: '7 questions · about 2 minutes' },
  { id: 'epds', title: 'Post-natal check · EPDS', sub: '10 questions · during or after pregnancy' },
] as const;

export default function Help() {
  usePrivateScreen();
  const router = useRouter();
  const { c, dark } = useTheme();
  const anonymous = useApp((s) => s.settings.anonymousMode);
  const patchSettings = useApp((s) => s.patchSettings);
  const stage = useApp((s) => s.prefs.stage);
  const taken = useQuery({ queryKey: ['screenings'], queryFn: meApi.screenings });

  const last = (tool: string) => taken.data?.find((t) => t.tool === tool);
  const tools = TOOLS.filter((t) => t.id !== 'epds' || stage === 'pregnancy' || stage === 'postnatal' || last('epds'));
  const panel = dark ? '#33202B' : '#2A1420';

  return (
    <Screen tabbed>
      <View style={{ gap: 16, paddingTop: 12 }}>
        <Text variant="headline">How can we help?</Text>

        <View style={{ borderRadius: 20, padding: 18, backgroundColor: panel }}>
          <Text variant="titleSm" style={{ color: '#F6ECF0' }}>I need to talk to someone now</Text>
          <Text variant="bodySm" style={{ color: '#D9C6CE', marginTop: 4 }}>Free, confidential, 24 hours. Kannada, English and more.</Text>
          <View style={{ flexDirection: 'row', gap: 8, marginTop: 14 }}>
            <View style={{ flex: 1 }}><Button label="Tele-MANAS 14416" icon={Phone} size="md" bg="#F6ECF0" fg="#26121C" onPress={() => Linking.openURL('tel:14416')} /></View>
            <View style={{ width: 88 }}><Button label="112" size="md" variant="outlined" bg="transparent" fg="#F6ECF0" style={{ borderColor: '#6B4A5A' }} onPress={() => Linking.openURL('tel:112')} /></View>
          </View>
          <Text variant="label" weight="bold" style={{ color: '#F2B9C6', marginTop: 12, paddingVertical: 6 }} onPress={() => Linking.openURL('tel:08046110007')} accessibilityRole="link">NIMHANS helpline · 080-46110007</Text>
        </View>

        <Card padded={16}>
          <ListRow title="Talk to a counsellor" value="Samadhana Center · about 10 minutes · Kannada and English" onPress={() => router.push('/samadhana')} last
            leading={<View style={{ width: 44, height: 44, borderRadius: 14, backgroundColor: c.mauveSoft, alignItems: 'center', justifyContent: 'center' }}><MessageCircle size={22} color={c.mauve} /></View>}
            trailing={<ChevronRight size={18} color={c.inkSubtle} />} />
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, marginTop: 10, padding: 12, borderRadius: 12, backgroundColor: c.bg }}>
            <View style={{ flex: 1 }}>
              <Text variant="label" weight="bold">Anonymous mode</Text>
              <Text variant="bodySm" color="inkMuted">The counsellor sees a nickname, not your name or number.</Text>
            </View>
            <Switch label="Anonymous mode" value={anonymous} onChange={(v) => patchSettings({ anonymousMode: v })} />
          </View>
        </Card>

        <View style={{ gap: 8 }}>
          <SectionLabel>Check in with yourself</SectionLabel>
          <Card padded={false} style={{ paddingHorizontal: 14 }}>
            {tools.map((t, i) => {
              const l = last(t.id);
              return <ListRow key={t.id} title={t.title} value={l ? `${t.sub.split(' · ')[1] ?? ''} · last taken ${fmt(l.createdAt.slice(0, 10))}` : t.sub} minHeight={64}
                onPress={() => router.push({ pathname: '/screening/[tool]', params: { tool: t.id } })} last={i === tools.length - 1} trailing={<ChevronRight size={18} color={c.inkSubtle} />} />;
            })}
          </Card>
        </View>

        <View style={{ flexDirection: 'row', gap: 8 }}>
          <Lock size={16} color={c.inkSubtle} style={{ marginTop: 2 }} />
          <Text variant="bodySm" color="inkSubtle" style={{ flex: 1 }}>Nothing on this tab shows on Home, on your profile, or in notifications. These checks are screening tools, not a diagnosis.</Text>
        </View>
      </View>
    </Screen>
  );
}
