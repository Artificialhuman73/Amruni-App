import { View } from 'react-native';
import { useQuery } from '@tanstack/react-query';
import { useRouter } from 'expo-router';
import { Page, Section } from '@/ui/Page';
import { FORMS, formById } from '@/data/caseHistory';
import { FormRow, LeadForm } from '@/features/forms/FormList';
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
  const [lead, ...others] = rest;
  const time = (minutes: number) => `About ${minutes} minutes`;
  return (
    <Page title="Case history" gap={22} intro="Tell your story once, at your own pace. Your doctor reads it before you meet.">
      {done.length ? (
        <Section title="Filled">
          <View>{done.map((id, i) => <FormRow key={id} form={formById(id)!} at={i} line={`Last filled ${fmt(dayFrom(lastOf(id) ?? ''), { day: 'numeric', month: 'short', year: 'numeric' })}`} onPress={() => open(id)} last={i === done.length - 1} />)}</View>
        </Section>
      ) : null}
      {lead ? (
        <Section title={done.length ? 'Others' : undefined}>
          <View style={{ gap: 22 }}>
            <LeadForm form={lead} line={lead.id === 'general' ? `A good one to start with. ${time(lead.minutes)}` : time(lead.minutes)} onPress={() => open(lead.id)} />
            {others.length ? <View>{others.map((f, i) => <FormRow key={f.id} form={f} at={i} line={time(f.minutes)} onPress={() => open(f.id)} last={i === others.length - 1} />)}</View> : null}
          </View>
        </Section>
      ) : null}
    </Page>
  );
}
