import { View } from 'react-native';
import { useQuery } from '@tanstack/react-query';
import { useRouter } from 'expo-router';
import { Page } from '@/ui/Page';
import { EmptyState, Skeleton } from '@/ui/Feedback';
import { ClipboardList, WifiOff } from '@/ui/icons';
import { formById } from '@/data/caseHistory';
import { FormRow } from '@/features/forms/FormList';
import { intakeApi } from '@/services/endpoints';
import { fmt, dayFrom } from '@/lib/dates';
import { usePrivateScreen } from '@/lib/privacy';

export default function Forms() {
  usePrivateScreen();
  const router = useRouter();
  const q = useQuery({ queryKey: ['intakes'], queryFn: intakeApi.list });
  const mine = q.data ?? [];
  const lastOf = (id: string) => mine.find((x) => x.formId === id)?.submittedAt;
  const open = (id: string) => router.push({ pathname: '/intake/[form]', params: { form: id } });
  const done = [...new Set(mine.map((x) => x.formId))].filter((x) => formById(x));
  return (
    <Page title="Forms you have filled" intro="We ask for one after you book, chosen for that doctor. Change your answers any time.">
      {q.isLoading ? <Skeleton h={96} /> : done.length ? (
        <View>{done.map((id, i) => <FormRow key={id} form={formById(id)!} at={i} line={`Last filled ${fmt(dayFrom(lastOf(id) ?? ''), { day: 'numeric', month: 'short', year: 'numeric' })}`} onPress={() => open(id)} last={i === done.length - 1} />)}</View>
      ) : q.isError ? <EmptyState icon={WifiOff} tone="error" title="This page couldn't load" body="Check your connection and try again." action="Try again" onAction={() => void q.refetch()} />
        : <EmptyState icon={ClipboardList} title="Nothing here yet" body="Once you book a doctor, we ask the few things they need to know." action="Find a doctor" onAction={() => router.replace('/(app)/(tabs)/consult')} />}
    </Page>
  );
}
