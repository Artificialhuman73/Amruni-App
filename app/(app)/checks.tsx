import { useState } from 'react';
import { Linking, View } from 'react-native';
import { useRouter } from 'expo-router';
import { useQueryClient } from '@tanstack/react-query';
import { Page, Section } from '@/ui/Page';
import { Group } from '@/ui/Surface';
import { Text } from '@/ui/Text';
import { Button } from '@/ui/Button';
import { Sheet } from '@/ui/Sheet';
import { Skeleton } from '@/ui/Feedback';
import { LinkRow } from '@/ui/Rows';
import { useSnackbar } from '@/ui/Snackbar';
import { Phone } from '@/ui/icons';
import { TOOLS, toolById, type Tool } from '@/data/tools';
import { useScreenings } from '@/features/queries';
import { meApi, type ScreeningRow } from '@/services/endpoints';
import { apiError } from '@/services/http';
import { usePrivateScreen } from '@/lib/privacy';
import { useWho } from '@/lib/who';
import { fmt } from '@/lib/dates';

const GROUPS: { id: Tool['group']; title: string }[] = [
  { id: 'mood', title: 'Mood and worry' }, { id: 'baby', title: 'Around a birth' }, { id: 'life', title: 'Life changes and events' }, { id: 'child', title: 'For your child' }, { id: 'doctor', title: 'To take to a psychiatrist' },
];
const day = (s: string) => fmt(s.slice(0, 10), { day: 'numeric', month: 'short', year: 'numeric' });

export default function Checks() {
  usePrivateScreen();
  const router = useRouter();
  const qc = useQueryClient();
  const snack = useSnackbar();
  const who = useWho();
  const rows = useScreenings();
  const [open, setOpen] = useState<ScreeningRow | null>(null);
  const [all, setAll] = useState(false);
  const [busy, setBusy] = useState(false);
  const past = (rows.data ?? []).filter((r) => toolById(r.tool));
  const shown = all ? past : past.slice(0, 4);
  const minor = who.age != null && who.age < 18;
  const mine = TOOLS.filter((t) => (!t.cycles || who.cycles) && !(t.adult && minor));

  const remove = async () => {
    if (!open?.id) return;
    setBusy(true);
    try { await meApi.removeScreening(open.id); await qc.invalidateQueries({ queryKey: ['screenings'] }); setOpen(null); snack.show('Removed from your record.'); }
    catch (e) { snack.show(apiError(e, 'That could not be removed. Please try again.')); }
    finally { setBusy(false); }
  };
  return (
    <Page title="Self-checks" intro="A few honest questions, answered in private. They help you decide what to do next." onRefresh={async () => { await rows.refetch(); }}>
      {rows.isLoading ? <Skeleton h={72} /> : shown.length ? (
        <Section title="Your results" action={past.length > 4 ? <Button label={all ? 'Show fewer' : `All ${past.length}`} variant="text" size="sm" onPress={() => setAll(!all)} /> : undefined}>
          <Group>{shown.map((r, i) => <LinkRow key={r.id ?? r.createdAt} title={toolById(r.tool)!.label} value={`${day(r.createdAt)}${r.summary ? `. ${r.summary}` : `. Score ${r.score}`}`} onPress={() => setOpen(r)} last={i === shown.length - 1} />)}</Group>
        </Section>
      ) : null}
      {GROUPS.map((g) => { const t = mine.filter((x) => x.group === g.id); return t.length ? (
        <Section key={g.id} title={g.title}><Group>{t.map((x, i) => <LinkRow key={x.id} title={x.label} value={x.for} onPress={() => router.push({ pathname: '/screening/[tool]', params: { tool: x.id } })} last={i === t.length - 1} />)}</Group></Section>
      ) : null; })}
      <Section title="Free help, by phone">
        <Group>
          <LinkRow icon={Phone} title="Tele-MANAS" value="14416, day and night, many languages" onPress={() => void Linking.openURL('tel:14416')} />
          <LinkRow icon={Phone} title="Vandrevala Foundation" value="Free counselling, day and night" onPress={() => void Linking.openURL('https://www.vandrevalafoundation.com')} />
          <LinkRow title="MindNotes by NIMHANS" value="A self-help app for common worries" onPress={() => void Linking.openURL('https://mindnotes.nimhans.ac.in')} last />
        </Group>
      </Section>
      <Sheet visible={!!open} onClose={() => setOpen(null)} title={open ? toolById(open.tool)!.label : ''} footer={<View style={{ gap: 8 }}><Button label="Take it again" onPress={() => { const t = open!.tool; setOpen(null); router.push({ pathname: '/screening/[tool]', params: { tool: t } }); }} />{open?.id ? <Button label="Remove this result" variant="outlined" size="md" loading={busy} onPress={remove} /> : null}</View>}>
        {open ? <View style={{ gap: 8 }}><Text variant="body" color="inkMuted">{day(open.createdAt)}</Text><Text variant="bodyLg">{open.summary ?? `Score ${open.score}`}</Text><Text variant="bodySm" color="inkMuted">This is a screening, not a diagnosis.</Text></View> : null}
      </Sheet>
    </Page>
  );
}
