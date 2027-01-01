import { useEffect } from 'react';
import { View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { Screen } from '@/ui/Screen';
import { Text } from '@/ui/Text';
import { Button } from '@/ui/Button';
import { BloomTick } from '@/ui/BloomTick';
import { Card } from '@/ui/Surface';
import { Pair } from '@/ui/Rows';
import { FormPicture } from '@/features/forms/FormList';
import { BeforeVisit, useVisitForm } from '@/features/consult/BeforeVisit';
import { rupees } from '@/lib/specialty';
import { useTheme } from '@/theme/ThemeProvider';
import { bookingApi } from '@/services/endpoints';
import { startOf, whenLabel, doctorName } from '@/lib/appointments';
import { fmt } from '@/lib/dates';

/** "You're booked", then the useful part: the few things to do before the visit. */
export default function Booked() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const { c } = useTheme();
  const { data: a, isError } = useQuery({ queryKey: ['appointment', id], queryFn: () => bookingApi.get(id) });

  const { form, done, known, before } = useVisitForm(a);
  const ask = !!a && known && !done;
  const fill = () => router.push({ pathname: '/intake/[form]', params: { form: form.id, appointmentId: id } });

  const qc = useQueryClient();
  // The doctor's page is still open underneath, and must not offer this time again.
  useEffect(() => { void qc.invalidateQueries({ queryKey: ['slots'] }); void qc.invalidateQueries({ queryKey: ['doctors'] }); }, [qc]);

  return (
    <Screen bg={c.bgSoft} footer={(
      <View style={{ gap: 8 }}>
        {ask ? <Button label={before ? 'Choose' : 'Fill my health form'} onPress={fill} /> : null}
        {a && !startOf(a) ? <Button label="View chat details" variant={ask ? 'outlined' : 'filled'} onPress={() => router.replace({ pathname: '/waiting/[id]', params: { id } })} /> : <Button label={ask ? 'Skip for now' : 'Done'} variant={ask ? 'text' : 'filled'} onPress={() => router.replace('/(app)/(tabs)')} />}
      </View>
    )}>
      <View style={{ flexGrow: 1, alignItems: 'center', paddingTop: 28 }}>
        <BloomTick label="Booking confirmed" />
        <Animated.View entering={FadeInDown.delay(900).duration(500)} style={{ alignItems: 'center' }}>
          <Text variant="display" align="center" style={{ marginTop: 12 }}>You're booked</Text>
          {a ? <Text variant="bodyLg" color="inkMuted" align="center" style={{ marginTop: 8 }}>{whenLabel(a)}{'\n'}with {doctorName(a)}</Text> : isError ? <Text variant="bodyLg" color="inkMuted" align="center" style={{ marginTop: 8 }}>The details are in Consult.</Text> : null}
        </Animated.View>
        {a ? (
          <Animated.View entering={FadeInDown.delay(1050).duration(500)} style={{ alignSelf: 'stretch', gap: 12, marginTop: 20 }}>
            {ask ? (
              <View style={{ gap: 14, marginBottom: 12 }}>
                <View style={{ gap: 4 }}>
                  <Text variant="title" accessibilityRole="header">{before ? 'Same as last time?' : 'While you wait, tell your story'}</Text>
                  <Text variant="body" color="inkMuted">{before ? 'You have filled this form before. Use those answers for this visit, or fill it newly.' : `The questions fit this visit, and your answers are read before you meet. About ${form.minutes} minutes.`}</Text>
                </View>
                <FormPicture id={form.id} />
              </View>
            ) : null}
            <Card padded={16}>
              <Pair label="Paid" value={rupees(a.amount)} strong />
              {a.date ? <Pair label="Date" value={fmt(a.date, { weekday: 'long', day: 'numeric', month: 'long' })} /> : null}
              <Pair label="Reference" value={a.appointmentId.slice(-10).toUpperCase()} />
            </Card>
            <View style={{ height: 4 }} />
            <BeforeVisit a={a} asked={ask} />
          </Animated.View>
        ) : null}
      </View>
    </Screen>
  );
}
