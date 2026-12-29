import { useState } from 'react';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Page } from '@/ui/Page';
import { Button } from '@/ui/Button';
import { EmptyState, Loading } from '@/ui/Feedback';
import { WifiOff } from '@/ui/icons';
import { useSnackbar } from '@/ui/Snackbar';
import { ShareChooser } from '@/features/consult/ShareChooser';
import { FormShare } from '@/features/forms/FormShare';
import { useHistory } from '@/features/queries';
import { historyApi, type ShareChoice } from '@/services/endpoints';
import { apiError } from '@/services/http';
import { changedForms, type FormEdits } from '@/lib/formShare';
import { confirm } from '@/lib/haptics';
import { usePrivateScreen } from '@/lib/privacy';

/** What one doctor sees at one visit. It can change right up to the call, and after it. */
export default function VisitShare() {
  usePrivateScreen();
  const { appointmentId, doctor = 'Your doctor' } = useLocalSearchParams<{ appointmentId: string; doctor?: string }>();
  const router = useRouter();
  const qc = useQueryClient();
  const snack = useSnackbar();
  const history = useHistory().data;
  const now = useQuery({ queryKey: ['visit-share', appointmentId], queryFn: () => historyApi.getShare(appointmentId), staleTime: 0 });
  const [edited, setEdited] = useState<ShareChoice | null>(null);
  const [formEdits, setFormEdits] = useState<FormEdits>({});
  const [busy, setBusy] = useState(false);
  if (now.isLoading) return <Page title="What the doctor will see"><Loading /></Page>;
  if (now.isError) return <Page title="What the doctor will see"><EmptyState icon={WifiOff} tone="error" title="Your choice couldn't load" body="Nothing has changed. Check your connection." action="Try again" onAction={() => void now.refetch()} /></Page>;
  const saved: ShareChoice = { mode: now.data?.mode ?? 'none', categories: now.data?.categories ?? [], documentIds: now.data?.documentIds ?? [] };
  const value = edited ?? saved;
  const forms = now.data?.forms ?? [];
  const changed = changedForms(forms, formEdits);
  const empty = value.mode === 'selected' && !value.categories?.length && !value.documentIds?.length;
  const save = async () => {
    setBusy(true);
    try { await historyApi.setShare(appointmentId, changed.length ? { ...value, forms: changed } : value); await qc.invalidateQueries({ queryKey: ['visit-share', appointmentId] }); confirm(); snack.show('Saved. The doctor sees only this.'); router.back(); }
    catch (e) { snack.show(apiError(e, 'Not changed yet. Please try again.')); setBusy(false); }
  };
  return (
    <Page title="What the doctor will see" intro={`${doctor} sees only what you choose here.`} footer={<Button label="Save" onPress={save} loading={busy} disabled={(!edited && !changed.length) || empty} />}>
      <ShareChooser value={value} onChange={setEdited} history={history} doctorName={doctor} />
      <FormShare forms={forms} edits={formEdits} onChange={setFormEdits} />
    </Page>
  );
}
