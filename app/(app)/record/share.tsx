import { useState } from 'react';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useQueryClient } from '@tanstack/react-query';
import { View } from 'react-native';
import { Page } from '@/ui/Page';
import { Text } from '@/ui/Text';
import { Card } from '@/ui/Surface';
import { ChoiceRow } from '@/ui/Choice';
import { Button } from '@/ui/Button';
import { EmptyState, Loading } from '@/ui/Feedback';
import { CircleCheck, WifiOff } from '@/ui/icons';
import { useSnackbar } from '@/ui/Snackbar';
import { CATEGORY_BY_ID, countsFor } from '@/data/history';
import { useHistory, useHistoryRequests, qk } from '@/features/queries';
import { historyApi } from '@/services/endpoints';
import { apiError } from '@/services/http';
import { confirm } from '@/lib/haptics';
import { usePrivateScreen } from '@/lib/privacy';

/** SRS FR-013: the doctor asks, the person decides, section by section. "No" is as easy as "yes". */
export default function ShareRequest() {
  usePrivateScreen();
  const { id } = useLocalSearchParams<{ id?: string }>();
  const router = useRouter();
  const qc = useQueryClient();
  const snack = useSnackbar();
  const reqs = useHistoryRequests();
  const counts = countsFor(useHistory().data);
  const pending = (reqs.data ?? []).filter((r) => !r.status || r.status === 'pending');
  const r = pending.find((x) => x.id === id) ?? pending[0];
  const [off, setOff] = useState<string[]>([]);
  const [busy, setBusy] = useState<'yes' | 'no' | null>(null);

  if (reqs.isLoading) return <Page title="Sharing request"><Loading /></Page>;
  if (reqs.isError && !reqs.data) return <Page title="Sharing request"><EmptyState icon={WifiOff} tone="error" title="This request couldn't load" body="Nothing has been shared. Check your connection." action="Try again" onAction={() => void reqs.refetch()} /></Page>;
  if (!r) return <Page title="Sharing request"><EmptyState icon={CircleCheck} title="Nothing waiting" body="You have answered every request." action="Back to my record" onAction={() => router.replace('/record')} /></Page>;
  const chosen = (r.categories ?? []).filter((x) => !off.includes(x));
  const answer = async (allow: boolean) => {
    setBusy(allow ? 'yes' : 'no');
    try { await historyApi.respond(r.id, allow, allow ? chosen : undefined); confirm(); await qc.invalidateQueries({ queryKey: qk.historyRequests }); snack.show(allow ? 'Shared with your doctor.' : 'Kept private. Your doctor sees only that you said no.'); router.back(); }
    catch (e) { snack.show(apiError(e)); setBusy(null); }
  };
  return (
    <Page title={`${r.doctorName ?? 'Your doctor'} asks to see more`} intro="Choose what to share. Your appointment goes ahead either way."
      footer={<View style={{ gap: 8 }}><Button label={chosen.length === (r.categories ?? []).length ? 'Share all of this' : `Share ${chosen.length}`} onPress={() => answer(true)} loading={busy === 'yes'} disabled={!chosen.length || !!busy} /><Button label="Keep it private" variant="outlined" size="md" onPress={() => answer(false)} loading={busy === 'no'} disabled={!!busy} /></View>}>
      {r.message ? <Card padded={16}><Text variant="bodyLg" asIs>{`“${r.message}”`}</Text></Card> : null}
      <View style={{ gap: 8 }}>
        {(r.categories ?? []).map((x) => <ChoiceRow key={x} kind="multi" label={CATEGORY_BY_ID[x]?.patient ?? x} desc={counts[x] ? `${counts[x]} saved` : CATEGORY_BY_ID[x]?.hint} selected={!off.includes(x)} onPress={() => setOff(off.includes(x) ? off.filter((y) => y !== x) : [...off, x])} />)}
      </View>
    </Page>
  );
}
