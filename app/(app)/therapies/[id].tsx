import { useState } from 'react';
import { Linking, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import Animated, { FadeIn } from 'react-native-reanimated';
import { Page, Section } from '@/ui/Page';
import { Text } from '@/ui/Text';
import { Card, Group } from '@/ui/Surface';
import { Button } from '@/ui/Button';
import { ChoiceRow } from '@/ui/Choice';
import { ListRow } from '@/ui/Controls';
import { Sheet } from '@/ui/Sheet';
import { EmptyState } from '@/ui/Feedback';
import { LinkRow, Note } from '@/ui/Rows';
import { Check, ChevronDown, ClipboardList, Globe, Leaf, Phone } from '@/ui/icons';
import { REIKI_POSTNATAL, YOGA, therapyById } from '@/data/therapies';
import { formById } from '@/data/caseHistory';
import { useWho } from '@/lib/who';
import { useApp } from '@/store/app';
import { useTheme } from '@/theme/ThemeProvider';

export default function TherapyPage() {
  const { id, need } = useLocalSearchParams<{ id: string; need?: string }>();
  const router = useRouter();
  const { c } = useTheme();
  const who = useWho();
  const stage = useApp((s) => s.prefs.stage);
  const t = therapyById(id);
  const own = stage === 'pregnancy' ? 'pregnancy' : stage === 'postnatal' ? 'postnatal' : stage === 'menopause' || stage === 'perimenopause' ? 'menopause' : stage === 'adolescence' || stage === 'youth' ? 'student' : 'general';
  const [pick, setPick] = useState(need && YOGA.some((y) => y.id === need) ? need : own);
  const [open, setOpen] = useState(false);
  if (!t) return <Page title="Holistic wellness"><EmptyState icon={Leaf} title="This page has moved" action="See all" onAction={() => router.replace('/therapies')} /></Page>;
  const y = YOGA.find((x) => x.id === pick)!;
  const list = YOGA.filter((x) => !x.cycles || who.cycles);
  const dot = (text: string) => <View key={text} style={{ flexDirection: 'row', gap: 10 }}><Check size={16} color={c.success} strokeWidth={2.6} style={{ marginTop: 3 }} /><Text variant="body" style={{ flex: 1 }}>{text}</Text></View>;
  return (
    <Page title={t.name} intro={t.line} footer={<Button label={t.id === 'yoga' ? 'Find a yoga teacher' : t.id === 'reiki' ? 'Find a reiki practitioner' : `Find ${t.id === 'ayurveda' ? 'an ayurvedic' : 'a homeopathic'} doctor`} onPress={() => router.navigate({ pathname: '/(app)/(tabs)/consult', params: { spec: t.spec } })} />}>
      <Text variant="bodyLg" color="inkMuted">{t.summary}</Text>
      {t.id === 'yoga' ? (
        <Section title="Find your yoga">
          <Group><ListRow title={y.need} value="What it is for" last onPress={() => setOpen(true)} trailing={<ChevronDown size={20} color={c.brand} />} /></Group>
          <Animated.View key={y.id} entering={FadeIn.duration(260)}><Card padded={18}><Text variant="titleSm">{y.name}</Text><Text variant="body" color="inkMuted" style={{ marginTop: 4 }}>{y.desc}</Text>{y.ask ? <Text variant="body" style={{ marginTop: 10 }}>{y.ask}</Text> : null}</Card></Animated.View>
        </Section>
      ) : null}
      <Section title={t.id === 'yoga' ? 'Regular practice may help with' : 'People come for'}><View style={{ gap: 10 }}>{t.helps.filter((h) => who.cycles || !/cycle|birth/i.test(h)).map(dot)}</View></Section>
      <Section title="What a session is like"><Text variant="body" color="inkMuted">{t.session}</Text></Section>
      {t.id === 'reiki' && who.cycles ? (
        <Section title="Reiki after a baby">
          <Text variant="body" color="inkMuted">{REIKI_POSTNATAL.intro}</Text>
          <View style={{ gap: 12, marginTop: 6 }}>{REIKI_POSTNATAL.ways.map(([n, w]) => <View key={n}><Text variant="body" weight="bold">{n}</Text><Text variant="body" color="inkMuted">{w}</Text></View>)}</View>
          <View style={{ height: 4 }} />
          <Note>{REIKI_POSTNATAL.limit}</Note>
          <Card padded={16} tint={c.emergencySoft} borderColor="transparent"><Text variant="body" style={{ color: c.emergencyInk }}>{REIKI_POSTNATAL.urgent}</Text><View style={{ marginTop: 12 }}><Button label="Tele-MANAS 14416" icon={Phone} size="md" variant="danger" onPress={() => void Linking.openURL('tel:14416')} /></View></Card>
          <Text variant="body" color="inkMuted">{`Goes well with: ${REIKI_POSTNATAL.pairs.map((p) => p.toLowerCase()).join(', ')}.`}</Text>
        </Section>
      ) : null}
      <Section title="What is known"><Text variant="body" color="inkMuted">{t.standing}</Text></Section>
      <Section title="Before you start"><Text variant="body" color="inkMuted">{t.care}</Text></Section>
      <Group>
        {formById(t.form) ? <LinkRow icon={ClipboardList} title="Fill your health form" value="So the first session starts with you" onPress={() => router.push({ pathname: '/intake/[form]', params: { form: t.form } })} last={!t.links.length} /> : null}
        {t.links.map((l, i) => <LinkRow key={l.href} icon={Globe} title={l.label} value="Opens in your browser" onPress={() => void Linking.openURL(l.href)} last={i === t.links.length - 1} />)}
      </Group>
      {t.note ? <Note>{t.note}</Note> : null}
      <Sheet visible={open} onClose={() => setOpen(false)} title="What is it for?"><View style={{ gap: 8 }} accessibilityRole="radiogroup">{list.map((x) => <ChoiceRow key={x.id} label={x.need} selected={x.id === pick} onPress={() => { setPick(x.id); setOpen(false); }} />)}</View></Sheet>
    </Page>
  );
}
