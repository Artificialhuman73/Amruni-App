import { View } from 'react-native';
import { useRouter } from 'expo-router';
import { useQuery } from '@tanstack/react-query';
import { formById } from '@/data/caseHistory';
import { useAppointments } from '@/features/queries';
import { doctorName } from '@/lib/appointments';
import { dayFrom, fmt } from '@/lib/dates';
import { intakeApi, type Intake } from '@/services/endpoints';
import { FormRow } from './FormList';

export function useFilledForms() {
  const q = useQuery({ queryKey: ['intakes'], queryFn: intakeApi.list });
  return { list: (q.data ?? []).filter((x) => formById(x.formId)), loading: q.isLoading, failed: q.isError, retry: () => void q.refetch() };
}

/** Filled forms as rows: which one, when, and for whom. */
export function FilledForms({ list }: { list: Intake[] }) {
  const router = useRouter();
  const appts = useAppointments().data ?? [];
  const line = (x: Intake) => {
    const day = `Filled ${fmt(dayFrom(x.submittedAt ?? ''), { day: 'numeric', month: 'short', year: 'numeric' })}`;
    const a = appts.find((y) => y.appointmentId === x.appointmentId);
    return a ? `${day} for ${doctorName(a)}` : day;
  };
  return <View>{list.map((x, i) => <FormRow key={x.id} form={formById(x.formId)!} at={i} line={line(x)} onPress={() => router.push({ pathname: '/saved/[id]', params: { id: x.id, form: x.formId } })} last={i === list.length - 1} />)}</View>;
}
