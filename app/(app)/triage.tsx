import { openExternal } from '@/lib/openExternal';
import { useState } from 'react';
import { View } from 'react-native';
import { useRouter, type Href } from 'expo-router';
import { Page, Section } from '@/ui/Page';
import { Text } from '@/ui/Text';
import { Card, Group } from '@/ui/Surface';
import { Button } from '@/ui/Button';
import { Field } from '@/ui/Controls';
import { Sheet } from '@/ui/Sheet';
import { EmptyState } from '@/ui/Feedback';
import { LinkRow, Note } from '@/ui/Rows';
import { Phone, Search, Siren } from '@/ui/icons';
import { NOW, concernsFor, type Concern } from '@/data/triage';
import { toolById } from '@/data/tools';
import { useDoctors } from '@/features/queries';
import { specLabel } from '@/lib/specialty';
import { usePrivateScreen } from '@/lib/privacy';
import { useWho } from '@/lib/who';
import { useTr } from '@/lib/i18n';
import { useTheme } from '@/theme/ThemeProvider';

export default function Triage() {
  usePrivateScreen();
  const router = useRouter();
  const { c } = useTheme();
  const who = useWho();
  const doctors = useDoctors();
  const [q, setQ] = useState('');
  const [now, setNow] = useState(false);
  const [open, setOpen] = useState<Concern | null>(null);
  const has = (s: string) => (doctors.data ?? []).some((d) => d.specialty === s);
  const tr = useTr();
  const words = q.trim().toLowerCase().split(/\s+/).filter(Boolean);
  const groups = concernsFor(who.cycles).map((g) => ({ ...g, items: g.items.filter((i) => words.every((w) => `${i.label} ${tr(i.label)} ${i.words ?? ''} ${i.spec} ${tr(i.spec)}`.toLowerCase().includes(w))) })).filter((g) => g.items.length);
  const see = (spec: string) => { setOpen(null); router.navigate({ pathname: '/(app)/(tabs)/consult', params: { spec } }); };
  return (
    <Page title="What is troubling you?" intro="Pick the closest one and we will show you who can help.">
      <Card padded={16} onPress={() => setNow(true)} label="Check first: is it an emergency?" tint={c.emergencySoft} borderColor="transparent">
        <View style={{ flexDirection: 'row', gap: 12, alignItems: 'center' }}>
          <Siren size={22} color={c.emergency} />
          <View style={{ flex: 1 }}><Text variant="body" weight="bold" style={{ color: c.emergencyInk }}>Is it an emergency?</Text><Text variant="bodySm" style={{ color: c.emergencyInk }}>See the signs that cannot wait</Text></View>
        </View>
      </Card>
      <Field value={q} onChangeText={setQ} placeholder={who.cycles ? 'Type a word, like sleep or cramps' : 'Type a word, like sleep or headache'} accessibilityLabel="Search concerns" prefix={<Search size={18} color={c.inkMuted} />} returnKeyType="search" height={48} />
      {groups.length ? groups.map((g) => (
        <Section key={g.title} title={g.title}><Group>{g.items.map((i, n) => <LinkRow key={i.id} title={i.label} value={specLabel(i.spec)} onPress={() => setOpen(i)} last={n === g.items.length - 1} />)}</Group></Section>
      )) : <EmptyState icon={Search} title="No match for that word" body="Try a simpler one, or see a general doctor. They can point you onward." action="See a general doctor" onAction={() => see('General medicine')} />}

      <Sheet visible={!!open} onClose={() => setOpen(null)} title={open?.label ?? ''} footer={open ? (
        <View style={{ gap: 8 }}>
          <Button label={tr('See {who}', { who: tr(specLabel(open.spec)).toLowerCase() })} onPress={() => see(open.spec)} />
          {open.second ? <Button label={tr('Or {who}', { who: tr(specLabel(open.second)).toLowerCase() })} variant="outlined" size="md" onPress={() => see(open.second!)} /> : null}
        </View>
      ) : undefined}>
        {open ? (
          <View style={{ gap: 14 }}>
            <Text variant="bodyLg">{`${specLabel(open.spec)} is the place to start.${open.second ? ` ${specLabel(open.second)} can help too.` : ''}`}</Text>
            {!has(open.spec) && doctors.data ? <Text variant="body" color="inkMuted">{`We are still adding a doctor for this.${open.second && has(open.second) ? ` ${specLabel(open.second)} is open now.` : ' Until then, a local clinic is the right first step.'}`}</Text> : null}
            {open.first ? <Note>{(who.gender === 'male' ? open.firstMen : null) ?? open.first}</Note> : null}
            {open.check && !(who.minor && toolById(open.check)?.adult) ? <Button label="Take a short self-check first" variant="tonal" size="md" onPress={() => { const id = open.check!; setOpen(null); router.push((id === 'pcos' ? '/pcos' : { pathname: '/screening/[tool]', params: { tool: id } }) as Href); }} /> : null}
          </View>
        ) : null}
      </Sheet>
      <Sheet visible={now} onClose={() => setNow(false)} title="These cannot wait" footer={<View style={{ gap: 8 }}><Button label="Call 112" icon={Phone} variant="danger" onPress={() => void openExternal('tel:112')} /><Button label="Call an ambulance, 108" variant="outlined" size="md" onPress={() => void openExternal('tel:108')} /></View>}>
        <View style={{ gap: 12 }}>{NOW.filter((x) => who.cycles || !/pregnan|pad/.test(x)).map((x) => (who.cycles ? x : x.replace(', or of harming your baby', ''))).map((x) => <View key={x} style={{ flexDirection: 'row', gap: 10 }}><View style={{ width: 7, height: 7, borderRadius: 4, marginTop: 8, backgroundColor: c.emergency }} /><Text variant="body" style={{ flex: 1 }}>{x}</Text></View>)}</View>
      </Sheet>
    </Page>
  );
}
