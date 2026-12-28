import { useState } from 'react';
import { Linking, View } from 'react-native';
import { useRouter } from 'expo-router';
import { Page, Section } from '@/ui/Page';
import { Text } from '@/ui/Text';
import { Chip, Field } from '@/ui/Controls';
import { Button } from '@/ui/Button';
import { EmptyState } from '@/ui/Feedback';
import { Note } from '@/ui/Rows';
import { CircleCheck } from '@/ui/icons';
import { useSnackbar } from '@/ui/Snackbar';
import { supportApi } from '@/services/endpoints';
import { apiError, statusOf } from '@/services/http';
import { confirm } from '@/lib/haptics';

const TOPICS = ['Booking or payment', 'Something is not working', 'My privacy', 'An idea', 'Something else'];
export default function Support() {
  const router = useRouter();
  const snack = useSnackbar();
  const [topic, setTopic] = useState<string | null>(null);
  const [text, setText] = useState('');
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState(false);
  const send = async () => {
    setBusy(true);
    try { await supportApi.send(topic!, text.trim()); confirm(); setSent(true); }
    catch (e) { snack.show([404, 405].includes(statusOf(e) ?? 0) ? 'Messages are not switched on at the clinic yet. Your words are still here to copy.' : apiError(e, 'That did not send. Your message is still here.')); }
    finally { setBusy(false); }
  };
  if (sent) return <Page title="Help and feedback"><EmptyState icon={CircleCheck} title="We have it" body="Someone at Amruni will read this and reply on your registered number." action="Done" onAction={() => router.back()} /></Page>;
  return (
    <Page title="Help and feedback" intro="Tell us in your own words. A person reads every message." footer={<Button label="Send" onPress={send} loading={busy} disabled={!topic || text.trim().length < 10} />}>
      <Note tone="warning">Not for emergencies or medical questions. In an emergency call <Text variant="bodySm" weight="bold" color="warningInk" accessibilityRole="link" onPress={() => Linking.openURL('tel:112')}>112</Text>.</Note>
      <Section title="What is it about?"><View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>{TOPICS.map((t) => <Chip key={t} label={t} selected={topic === t} onPress={() => setTopic(t)} />)}</View></Section>
      <Field label="Your message" value={text} onChangeText={setText} multiline maxLength={2000} height={140} hint="Please leave out health details: use a consultation for those." />
    </Page>
  );
}
