import { useState } from 'react';
import { View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Button } from '@/ui/Button';
import { EmptyState, Loading } from '@/ui/Feedback';
import { FileText, WifiOff } from '@/ui/icons';
import { Page } from '@/ui/Page';
import { Sheet } from '@/ui/Sheet';
import { useSnackbar } from '@/ui/Snackbar';
import { Text } from '@/ui/Text';
import { formById } from '@/data/caseHistory';
import { AnswerList } from '@/features/forms/Answers';
import { intakeApi } from '@/services/endpoints';
import { apiError } from '@/services/http';
import { dayFrom, fmt } from '@/lib/dates';
import { confirm } from '@/lib/haptics';
import { usePrivateScreen } from '@/lib/privacy';

/** One filled form, as it was sent. */
export default function SavedForm() {
  usePrivateScreen();
  const { id, form: formId } = useLocalSearchParams<{ id: string; form: string }>();
  const router = useRouter();
  const qc = useQueryClient();
  const snack = useSnackbar();
  const [sure, setSure] = useState(false);
  const [busy, setBusy] = useState(false);
  const form = formById(formId);
  const q = useQuery({ queryKey: ['intake', id], queryFn: () => intakeApi.get(id, formId), enabled: !!form });
  const title = form?.label ?? 'Health form';
  if (q.isLoading) return <Page title={title}><Loading /></Page>;
  if (q.isError) return <Page title={title}><EmptyState icon={WifiOff} tone="error" title="This page couldn't load" body="Check your connection and try again." action="Try again" onAction={() => void q.refetch()} /></Page>;
  if (!form || !q.data) return <Page title={title}><EmptyState icon={FileText} title="These answers can't be opened yet" body="They are safe. For now only your newest answers open here." action="Go back" onAction={() => router.back()} /></Page>;
  const remove = async () => {
    setBusy(true);
    try {
      await intakeApi.remove(id);
      await Promise.all([qc.invalidateQueries({ queryKey: ['intakes'] }), qc.invalidateQueries({ queryKey: ['intake-latest', formId] }), qc.invalidateQueries({ queryKey: ['visit-share'] })]);
      confirm(); snack.show('Your answers are deleted.'); router.back();
    } catch (e) { snack.show(apiError(e, 'Not deleted. Please try again.')); setBusy(false); }
  };
  return (
    <Page title={title} intro={`Filled ${fmt(dayFrom(q.data.submittedAt ?? ''), { day: 'numeric', month: 'long', year: 'numeric' })}`}>
      <AnswerList formId={formId} answers={q.data.answers} />
      <Button label="Delete these answers" variant="text" onPress={() => setSure(true)} />
      <Sheet visible={sure} onClose={() => setSure(false)} title="Delete these answers?" footer={<Button label="Delete" variant="danger" loading={busy} onPress={remove} />}>
        <View><Text variant="body" color="inkMuted">They will be gone for good, and doctors can no longer read them here.</Text></View>
      </Sheet>
    </Page>
  );
}
