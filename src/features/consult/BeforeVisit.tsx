import { useQuery } from '@tanstack/react-query';
import { useRouter } from 'expo-router';
import { Section } from '@/ui/Page';
import { Group } from '@/ui/Surface';
import { LinkRow } from '@/ui/Rows';
import { useSnackbar } from '@/ui/Snackbar';
import { Bell, Calendar, ClipboardList, ShieldCheck } from '@/ui/icons';
import { FormRow } from '@/features/forms/FormList';
import { formForSpecialty } from '@/data/caseHistory';
import { intakeApi, type Appointment } from '@/services/endpoints';
import { doctorName, startOf } from '@/lib/appointments';
import { addToCalendar } from '@/lib/calendar';
import { askForReminders, remindersAllowed } from '@/lib/reminders';
import { useWho } from '@/lib/who';

/** The form that fits this doctor, and whether it has been sent for this visit. */
export function useVisitForm(a?: Appointment | null) {
  const { cycles } = useWho();
  const sent = useQuery({ queryKey: ['intakes'], queryFn: intakeApi.list, retry: 0 });
  const form = formForSpecialty(a?.doctor?.specialty, cycles);
  return { form, before: (sent.data ?? []).some((x) => x.formId === form.id), done: !!a && (sent.data ?? []).some((x) => x.appointmentId === a.appointmentId), known: !sent.isLoading };
}

/** The few things worth doing before the call, with what is already done marked done. */
export function BeforeVisit({ a, asked }: { a: Appointment; /** The page already asks for the form in its own way. */ asked?: boolean }) {
  const router = useRouter();
  const snack = useSnackbar();
  const { form, done, known, before } = useVisitForm(a);
  const on = useQuery({ queryKey: ['reminders-allowed'], queryFn: remindersAllowed });
  const timed = !!startOf(a);
  const remind = async () => { const ok = await askForReminders(); await on.refetch(); snack.show(ok ? 'We will remind you a day before and 30 minutes before.' : 'Notifications are off for Amruni in your phone settings.'); };
  const fill = () => router.push({ pathname: '/intake/[form]', params: { form: form.id, appointmentId: a.appointmentId } });
  return (
    <>
    {known && !done && !asked ? <Section title="While you wait"><FormRow form={{ id: form.id, label: before ? 'Same as last time?' : 'Tell your story first' }} line={before ? 'Use your last answers, or fill it newly.' : `About ${form.minutes} minutes. Skip it if you like.`} onPress={fill} last /></Section> : null}
    {done || !a.anonymous || timed ? <Section title="Before your visit">
      <Group>
        {done ? <LinkRow icon={ClipboardList} tone="success" title="Health form sent" value="You can still change it" onPress={fill} last={!!a.anonymous && !timed} /> : null}
        {!a.anonymous ? <LinkRow icon={ShieldCheck} tone="sky" title="What the doctor will see" value="Review or change it" onPress={() => router.push({ pathname: '/record/visit', params: { appointmentId: a.appointmentId, doctor: doctorName(a) } })} last={!timed} /> : null}
        {timed && on.data === false ? <LinkRow icon={Bell} tone="warning" title="Remind me" value="It never says what the visit is about" onPress={() => void remind()} /> : null}
        {timed ? <LinkRow icon={Calendar} tone="mauve" title="Add to my calendar" value="Saved as “Amruni appointment”" onPress={() => void addToCalendar(a).then((ok) => { if (!ok) snack.show('Could not open your calendar.'); })} last /> : null}
      </Group>
    </Section> : null}
    </>
  );
}
