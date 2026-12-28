import { useQuery } from '@tanstack/react-query';
import { useRouter } from 'expo-router';
import { Page, Section } from '@/ui/Page';
import { Group } from '@/ui/Surface';
import { LinkRow } from '@/ui/Rows';
import { FORMS, formById } from '@/data/caseHistory';
import { intakeApi } from '@/services/endpoints';
import { fmt, dayFrom } from '@/lib/dates';
import { usePrivateScreen } from '@/lib/privacy';
import { useWho } from '@/lib/who';

export default function Forms() {
  usePrivateScreen();
  const router = useRouter();
  const { cycles } = useWho();
  const mine = useQuery({ queryKey: ['intakes'], queryFn: intakeApi.list }).data ?? [];
  const lastOf = (id: string) => mine.find((x) => x.formId === id)?.submittedAt;
  const open = (id: string) => router.push({ pathname: '/intake/[form]', params: { form: id } });
  const done = [...new Set(mine.map((x) => x.formId))].filter((x) => formById(x));
  const rest = FORMS.filter((f) => !done.includes(f.id) && (cycles || f.id !== 'gynaecology'));
  return (
    <Page title="Case history" intro="Tell your story once, at your own pace. Your doctor reads it before you meet.">
      {done.length ? <Section title="Filled"><Group>{done.map((id, i) => <LinkRow key={id} title={formById(id)!.label} value={`Last filled ${fmt(dayFrom(lastOf(id) ?? ''), { day: 'numeric', month: 'short', year: 'numeric' })}`} onPress={() => open(id)} last={i === done.length - 1} />)}</Group></Section> : null}
      <Section title={done.length ? 'Others' : undefined}><Group>{rest.map((f, i) => <LinkRow key={f.id} title={f.label} value={`About ${f.minutes} minutes`} onPress={() => open(f.id)} last={i === rest.length - 1} />)}</Group></Section>
    </Page>
  );
}
