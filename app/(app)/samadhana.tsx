import { Linking, View } from 'react-native';
import { useRouter } from 'expo-router';
import { useQuery } from '@tanstack/react-query';
import { Page, Section } from '@/ui/Page';
import { Text } from '@/ui/Text';
import { Button } from '@/ui/Button';
import { Group } from '@/ui/Surface';
import { LinkRow, Note, SwitchRow } from '@/ui/Rows';
import { ClipboardList, Lock, Phone } from '@/ui/icons';
import { useDoctors } from '@/features/queries';
import { intakeApi } from '@/services/endpoints';
import { isCentre } from '@/lib/specialty';
import { fmt, dayFrom } from '@/lib/dates';
import { usePrivateScreen } from '@/lib/privacy';
import { useApp } from '@/store/app';

const STEPS = [
  ['Tell us a little, if you like', 'Ten minutes, in Kannada and English. Skip anything you want to.'],
  ['Pick a time', 'Video or chat. You can use a nickname.'],
  ['Talk', 'A trained counsellor listens first. You decide what happens next.'],
];
export default function Samadhana() {
  usePrivateScreen();
  const router = useRouter();
  const doctors = useDoctors();
  const anonymous = useApp((s) => s.settings.anonymousMode);
  const patch = useApp((s) => s.patchSettings);
  const sheet = useQuery({ queryKey: ['intake-latest', 'counselling'], queryFn: () => intakeApi.latest('counselling') });
  const centre = (doctors.data ?? []).find(isCentre);
  const filled = sheet.data?.submittedAt;
  return (
    <Page title="Samadhana counselling" intro="ಸಮಾಧಾನ ಆಪ್ತ ಸಲಹಾ ಕೇಂದ್ರ" footer={(
      <Button label="Book a free session" loading={doctors.isLoading} disabled={!centre} onPress={() => centre && router.push({ pathname: '/doctor/[id]', params: { id: centre.id } })} />
    )}>
      <Text variant="bodyLg" color="inkMuted">Free counselling from the Samadhana Center, a non-profit. For grief, family trouble, stress, or when things feel heavy and you are not sure why.</Text>
      {!centre && !doctors.isLoading ? <Note tone="warning">{doctors.isError && !doctors.data ? "We couldn't reach the clinic, so you cannot book right now. Tele-MANAS on 14416 is free and open day and night." : "The centre is not taking bookings here right now. Tele-MANAS on 14416 is free and open day and night."}</Note> : null}
      <Section title="How it goes">
        <View style={{ gap: 16 }}>{STEPS.map(([t, b], i) => (
          <View key={t} style={{ flexDirection: 'row', gap: 14 }}><Text variant="headline" color="brand" style={{ width: 24, fontSize: 24, lineHeight: 28 }} importantForAccessibility="no">{String(i + 1)}</Text><View style={{ flex: 1 }}><Text variant="body" weight="bold">{t}</Text><Text variant="body" color="inkMuted">{b}</Text></View></View>
        ))}</View>
      </Section>
      <Group>
        <LinkRow icon={ClipboardList} tone="mauve" title={filled ? 'Update my answers' : 'Answer a few questions first'} value={filled ? `Sent ${fmt(dayFrom(filled), { day: 'numeric', month: 'short', year: 'numeric' })}` : 'ಕನ್ನಡ and English, about 10 minutes'} onPress={() => router.push({ pathname: '/intake/[form]', params: { form: 'counselling' } })} />
        <SwitchRow title="Stay anonymous" desc="The counsellor sees a nickname, not your name or number." value={anonymous} onChange={(v) => patch({ anonymousMode: v })} last />
      </Group>
      <Section title="Need someone now?">
        <Group>
          <LinkRow icon={Phone} title="Tele-MANAS, 14416" value="Free, day and night, many languages" onPress={() => void Linking.openURL('tel:14416')} />
          <LinkRow icon={Phone} title="Emergency, 112" value="If you or someone else is in danger" onPress={() => void Linking.openURL('tel:112')} last />
        </Group>
      </Section>
      <Note icon={Lock}>What you share here goes to the counsellor you book, and nobody else at Amruni reads it.</Note>
    </Page>
  );
}
