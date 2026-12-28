import { useState } from 'react';
import { View } from 'react-native';
import { useQueryClient } from '@tanstack/react-query';
import { File, Paths } from 'expo-file-system';
import * as Sharing from 'expo-sharing';
import { Page, Section } from '@/ui/Page';
import { Text } from '@/ui/Text';
import { Card } from '@/ui/Surface';
import { Button } from '@/ui/Button';
import { Field } from '@/ui/Controls';
import { Sheet } from '@/ui/Sheet';
import { Note } from '@/ui/Rows';
import { Download, Lock } from '@/ui/icons';
import { useSnackbar } from '@/ui/Snackbar';
import { profileApi } from '@/services/endpoints';
import { apiError, statusOf } from '@/services/http';
import { useClosure } from '@/features/queries';
import { collectedFor } from '@/lib/consent';
import { useWho } from '@/lib/who';
import { fmt, today, dayFrom } from '@/lib/dates';

export default function YourData() {
  const who = useWho();
  const qc = useQueryClient();
  const snack = useSnackbar();
  const closure = useClosure();
  const [busy, setBusy] = useState(false);
  const [asking, setAsking] = useState(false);
  const [reason, setReason] = useState('');
  const requested = closure.data?.requestedAt;
  const notYet = (e: unknown, fallback?: string) => ([404, 405].includes(statusOf(e) ?? 0) ? 'This is not switched on at the clinic yet. Write to us from Help and feedback and we will do it for you.' : apiError(e, fallback));

  const download = async () => {
    setBusy(true);
    const file = new File(Paths.cache, `amruni-my-data-${today()}.json`);
    try {
      const data = await profileApi.exportData();
      if (file.exists) file.delete();
      file.create(); file.write(JSON.stringify(data, null, 2));
      await Sharing.shareAsync(file.uri, { mimeType: 'application/json', dialogTitle: 'Your Amruni data' });
    } catch (e) { snack.show(notYet(e, 'We could not prepare your copy. Try again in a moment.')); }
    // The copy is the whole record in plain text; it must not linger in the app's files.
    finally { setBusy(false); setTimeout(() => { try { if (file.exists) file.delete(); } catch { /* gone already */ } }, 60_000); }
  };
  const close = async () => {
    setBusy(true);
    try { await profileApi.requestClosure(reason.trim() || undefined); await qc.invalidateQueries({ queryKey: ['closure'] }); setAsking(false); snack.show('Your request is in.'); }
    catch (e) { snack.show(notYet(e)); } finally { setBusy(false); }
  };
  const keep = async () => { try { await profileApi.withdrawClosure(); await qc.invalidateQueries({ queryKey: ['closure'] }); snack.show('Your account stays open.'); } catch (e) { snack.show(notYet(e)); } };

  return (
    <Page title="Your data" gap={28}>
      <Section title="What we keep">
        <Card padded={16}><View style={{ gap: 14 }}>{collectedFor(who.cycles).map((x) => <View key={x.title}><Text variant="body" weight="semi">{x.title}</Text><Text variant="bodySm" color="inkMuted">{x.body}</Text></View>)}</View></Card>
        <Note icon={Lock}>Health details are encrypted before they are stored. We never sell your data.</Note>
      </Section>
      <Section title="Take a copy" hint="Your profile, moods, journal, checks, medicines and appointments in one file. Anyone who has the file can read it, so keep it somewhere safe.">
        <Button label="Download my data" icon={Download} variant="tonal" size="md" loading={busy && !asking} onPress={download} />
      </Section>
      <Section title="Close your account" hint="We remove what the law lets us remove. Some medical records may have to be kept for a set period; we will tell you which.">
        {requested ? (
          <Card padded={16}>
            <Text variant="body" weight="semi">{`Asked on ${fmt(dayFrom(requested), { day: 'numeric', month: 'long' })}`}</Text>
            <Text variant="bodySm" color="inkMuted" style={{ marginTop: 2 }}>Someone at Amruni will contact you before anything is removed.</Text>
            <View style={{ marginTop: 12 }}><Button label="Keep my account" variant="outlined" size="sm" onPress={keep} /></View>
          </Card>
        ) : <Button label="Ask to close my account" variant="dangerSoft" size="md" onPress={() => setAsking(true)} />}
      </Section>
      <Sheet visible={asking} onClose={() => setAsking(false)} title="Close your account?">
        <View style={{ gap: 12 }}>
          <Text variant="body" color="inkMuted">You can still change your mind until we have spoken to you. Consider taking a copy of your data first.</Text>
          <Field label="Anything we could have done better? (optional)" value={reason} onChangeText={setReason} multiline maxLength={1000} />
          <Button label="Send request" variant="danger" loading={busy} onPress={close} />
          <Button label="Keep my account" variant="outlined" size="md" onPress={() => setAsking(false)} />
        </View>
      </Sheet>
    </Page>
  );
}
