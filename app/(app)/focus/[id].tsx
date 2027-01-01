import { openExternal } from '@/lib/openExternal';
import { View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Page, Section } from '@/ui/Page';
import { Text } from '@/ui/Text';
import { Card, Group } from '@/ui/Surface';
import { Button } from '@/ui/Button';
import { EmptyState } from '@/ui/Feedback';
import { LinkRow, Note } from '@/ui/Rows';
import { BookOpen, ClipboardList, Flower2, Phone, Sprout, Stethoscope } from '@/ui/icons';
import { focusById } from '@/data/focus';
import { programById } from '@/data/programs';
import { useLayout } from '@/ui/layout';
import { useTheme } from '@/theme/ThemeProvider';
import { useWho } from '@/lib/who';
import { specLabel } from '@/lib/specialty';

export default function FocusPage() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const { c } = useTheme();
  const { wide } = useLayout();
  const { cycles } = useWho();
  const f = focusById(id);
  if (!f || !cycles) return <Page title="Learn"><EmptyState icon={BookOpen} title="This page has moved" action="See all reading" onAction={() => router.replace('/learn')} /></Page>;
  const consult = (spec: string) => router.navigate({ pathname: '/(app)/(tabs)/consult', params: { spec } });
  return (
    <Page title={f.title} footer={<Button label={f.check.label} icon={ClipboardList} onPress={() => router.push({ pathname: '/screening/[tool]', params: { tool: f.check.tool } })} />}>
      <View style={{ gap: 10 }}>
        <Text variant="title" color="brand">{f.lead}</Text>
        <Text variant="bodyLg" color="inkMuted">{f.body}</Text>
      </View>
      <Section title={f.signsTitle}>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', rowGap: 16 }}>
          {f.signs.map((s, i) => (
            <View key={s.name} style={{ width: wide ? '50%' : '100%', flexDirection: 'row', gap: 14, paddingRight: 12 }}>
              {f.id === 'menopause' ? <Text variant="headline" color="brand" style={{ width: 30, fontSize: 24, lineHeight: 28 }} importantForAccessibility="no">{String(i + 1)}</Text> : <View style={{ width: 7, height: 7, borderRadius: 4, marginTop: 9, backgroundColor: c.brand }} />}
              <View style={{ flex: 1 }}><Text variant="body" weight="bold">{s.name}</Text><Text variant="body" color="inkMuted">{s.what}</Text></View>
            </View>
          ))}
        </View>
      </Section>
      {f.extra ? <Card padded={18}><Text variant="titleSm">{f.extra.title}</Text><Text variant="body" color="inkMuted" style={{ marginTop: 6 }}>{f.extra.body}</Text></Card> : null}
      <Section title="What helps">
        <View style={{ gap: 14 }}>{f.helps.map((h) => <View key={h.name}><Text variant="body" weight="bold">{h.name}</Text><Text variant="body" color="inkMuted">{h.what}</Text></View>)}</View>
      </Section>
      <Section title="Take a step">
        <Group>
          <LinkRow icon={Stethoscope} tone="sky" title={specLabel(f.spec)} value="Video or chat, from home" onPress={() => consult(f.spec)} />
          <LinkRow icon={Sprout} tone="success" title={programById(f.program)!.name} value={programById(f.program)!.line} onPress={() => router.push({ pathname: '/programs/[id]', params: { id: f.program } })} />
          <LinkRow icon={Flower2} tone="mauve" title="Yoga made for this" value="Gentle, with a teacher" onPress={() => router.push({ pathname: '/therapies/[id]', params: { id: 'yoga', need: f.yoga } })} />
          <LinkRow icon={BookOpen} title="Read more" value="3 minutes" onPress={() => router.push({ pathname: '/learn/[id]', params: { id: f.id } })} last />
        </Group>
      </Section>
      <Card padded={16} tint={c.emergencySoft} borderColor="transparent">
        <Text variant="body" style={{ color: c.emergencyInk }}>{f.urgent}</Text>
        {f.id === 'postnatal' ? <View style={{ gap: 8, marginTop: 14 }}><Button label="Call 112" variant="danger" size="md" icon={Phone} onPress={() => void openExternal('tel:112')} /><Button label="Tele-MANAS 14416, free, day and night" variant="outlined" size="md" onPress={() => void openExternal('tel:14416')} /></View> : null}
      </Card>
      <Note>General information, not yet reviewed by a clinician. It does not replace a doctor.</Note>
    </Page>
  );
}
