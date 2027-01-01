import { openExternal } from '@/lib/openExternal';
import { useState } from 'react';
import { ScrollView, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useQueryClient } from '@tanstack/react-query';
import { Page } from '@/ui/Page';
import { Chip } from '@/ui/Controls';
import { Text } from '@/ui/Text';
import { Button } from '@/ui/Button';
import { Sheet } from '@/ui/Sheet';
import { Skeleton } from '@/ui/Feedback';
import { useSnackbar } from '@/ui/Snackbar';
import { Baby, ClipboardList, CloudRain, Leaf, Phone, Smile, Stethoscope } from '@/ui/icons';
import { CheckPicture, CheckRow, LeadCheck } from '@/features/checks/CheckList';
import { leadOf } from '@/features/checks/art';
import { TOOLS, toolById, toolFits, type Tool } from '@/data/tools';
import { useScreenings } from '@/features/queries';
import { meApi, type ScreeningRow } from '@/services/endpoints';
import { apiError } from '@/services/http';
import { usePrivateScreen } from '@/lib/privacy';
import { useWho } from '@/lib/who';
import { fmt, dayFrom } from '@/lib/dates';
import { useDay } from '@/lib/useDay';
import { useSpoken } from '@/lib/i18n';
import { GUTTER } from '@/theme/tokens';

type Part = 'all' | 'results' | Tool['group'];
const PARTS: { id: Tool['group']; title: string; line?: string; icon: typeof Phone }[] = [
  { id: 'mood', title: 'Mood and worry', icon: CloudRain }, { id: 'baby', title: 'Around a birth', line: 'In pregnancy and the year after', icon: Baby },
  { id: 'life', title: 'Life changes and events', line: 'After something frightening, and more', icon: Leaf },
  { id: 'child', title: 'For your child', line: 'Attention and behaviour, 6 to 12', icon: Smile }, { id: 'doctor', title: 'To take to a psychiatrist', line: 'Fill these when you are asked to', icon: Stethoscope },
];
const day = (s: string) => fmt(dayFrom(s), { day: 'numeric', month: 'short', year: 'numeric' });

export default function Checks() {
  usePrivateScreen();
  const router = useRouter();
  const qc = useQueryClient();
  const snack = useSnackbar();
  const who = useWho();
  const rows = useScreenings();
  const [open, setOpen] = useState<ScreeningRow | null>(null);
  const [busy, setBusy] = useState(false);
  const { show } = useLocalSearchParams<{ show?: string }>();
  const [part, setPart] = useState<Part>(show === 'results' ? 'results' : 'all');
  const today = useDay();
  const say = useSpoken();
  const take = (t: Tool) => router.push({ pathname: '/screening/[tool]', params: { tool: t.id } });
  const past = (rows.data ?? []).filter((r) => toolById(r.tool));
  const mine = TOOLS.filter((t) => toolFits(t, who));
  const parts = PARTS.filter((g) => mine.some((t) => t.group === g.id));
  const here = part === 'all' ? mine : mine.filter((t) => t.group === part);
  const lead = leadOf(here, Number(today.slice(8, 10)));
  const rest = here.filter((t) => t !== lead);
  const line = parts.find((g) => g.id === part)?.line;

  const remove = async () => {
    if (!open?.id) return;
    setBusy(true);
    try { await meApi.removeScreening(open.id); await qc.invalidateQueries({ queryKey: ['screenings'] }); setOpen(null); snack.show('Removed from your record.'); }
    catch (e) { snack.show(apiError(e, 'That could not be removed. Please try again.')); }
    finally { setBusy(false); }
  };
  return (
    <Page title="Self-checks" gap={22} intro="A few honest questions, answered in private. They help you decide what to do next." onRefresh={async () => { await rows.refetch(); }}>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginHorizontal: -GUTTER, flexGrow: 0 }} contentContainerStyle={{ gap: 8, paddingHorizontal: GUTTER }}>
        <Chip kind="filter" label="All" selected={part === 'all'} onPress={() => setPart('all')} />
        {past.length || part === 'results' ? <Chip kind="filter" icon={ClipboardList} label="Your results" selected={part === 'results'} onPress={() => setPart('results')} /> : null}
        {parts.map((g) => <Chip key={g.id} kind="filter" icon={g.icon} label={g.title} selected={part === g.id} onPress={() => setPart(g.id)} />)}
      </ScrollView>
      {part === 'results' ? <CheckPicture id="mirror" /> : null}
      {part === 'results' ? (
        rows.isLoading ? <Skeleton h={96} /> : past.length ? (
          <View key="results">{past.map((r, i) => <CheckRow key={r.id ?? r.createdAt} tool={toolById(r.tool)!} at={i} value={`${day(r.createdAt)}${r.summary ? `. ${r.summary}` : `. Score ${r.score}`}`} onPress={() => setOpen(r)} last={i === past.length - 1} />)}</View>
        ) : <Text variant="body" color="inkMuted">{rows.isError ? 'Your results could not load. Pull down to try again.' : 'Nothing here yet. A result is saved when you finish a check.'}</Text>
      ) : (
        <View key={part} style={{ gap: 22 }}>
          {line ? <Text variant="bodySm" color="inkMuted">{line}</Text> : null}
          {lead ? <LeadCheck tool={lead} onPress={() => take(lead)} /> : null}
          {rest.length ? <View>{rest.map((t, i) => <CheckRow key={t.id} tool={t} at={i} onPress={() => take(t)} last={i === rest.length - 1} />)}</View> : null}
        </View>
      )}
      <Button label="Need to talk? Call 14416, free" icon={Phone} variant="tonal" size="md" onPress={() => void openExternal('tel:14416')} />
      <Sheet visible={!!open} onClose={() => setOpen(null)} title={open ? toolById(open.tool)!.label : ''} footer={<View style={{ gap: 8 }}><Button label="Take it again" onPress={() => { const t = open!.tool; setOpen(null); router.push({ pathname: '/screening/[tool]', params: { tool: t } }); }} />{open?.id ? <Button label="Remove this result" variant="outlined" size="md" loading={busy} onPress={remove} /> : null}</View>}>
        {open ? <View style={{ gap: 8 }}><Text variant="body" color="inkMuted">{day(open.createdAt)}</Text><Text variant="bodyLg">{say(open.summary ?? `Score ${open.score}`)}</Text><Text variant="bodySm" color="inkMuted">This is a screening, not a diagnosis.</Text></View> : null}
      </Sheet>
    </Page>
  );
}
