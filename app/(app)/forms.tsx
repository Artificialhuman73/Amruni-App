import { useRouter } from 'expo-router';
import { Page } from '@/ui/Page';
import { EmptyState, Skeleton } from '@/ui/Feedback';
import { ClipboardList, WifiOff } from '@/ui/icons';
import { FilledForms, useFilledForms } from '@/features/forms/Filled';
import { usePrivateScreen } from '@/lib/privacy';

/** Every form the person has filled, newest first, each kept as it was sent. */
export default function Forms() {
  usePrivateScreen();
  const router = useRouter();
  const q = useFilledForms();
  return (
    <Page title="Your health forms" intro="Every form you have filled is kept here, as you sent it.">
      {q.loading ? <Skeleton h={96} /> : q.list.length ? <FilledForms list={q.list} />
        : q.failed ? <EmptyState icon={WifiOff} tone="error" title="This page couldn't load" body="Check your connection and try again." action="Try again" onAction={q.retry} />
        : <EmptyState icon={ClipboardList} title="Nothing here yet" body="Once you book a doctor, we ask the few things they need to know." action="Find a doctor" onAction={() => router.replace('/(app)/(tabs)/consult')} />}
    </Page>
  );
}
