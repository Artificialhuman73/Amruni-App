import { pendingEntries } from '@/services/outbox';
import { useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { View } from 'react-native';
import { Page, Section } from '@/ui/Page';
import { Group } from '@/ui/Surface';
import { Note, SwitchRow } from '@/ui/Rows';
import { Sheet } from '@/ui/Sheet';
import { Text } from '@/ui/Text';
import { Button } from '@/ui/Button';
import { useSnackbar } from '@/ui/Snackbar';
import { CONSENTS, NOTICE_VERSION, type ConsentDef } from '@/lib/consent';
import { consentApi } from '@/services/endpoints';
import { apiError } from '@/services/http';
import { qk, useConsents } from '@/features/queries';
import { useApp } from '@/store/app';
import { fmt, dayFrom } from '@/lib/dates';

/** SRS FR-010/011: every agreement in one place, with when it was given, and a switch that really withdraws it. */
export default function Consents() {
  const qc = useQueryClient();
  const snack = useSnackbar();
  const q = useConsents();
  const { prefs, patchPrefs } = useApp();
  const [stopping, setStopping] = useState<ConsentDef | null>(null);

  const granted = (p: string) => q.data?.current?.[p]?.granted ?? prefs.consented[p] === NOTICE_VERSION;
  const when = (p: string) => { if (q.pending[p]) return 'Waiting to sync'; const at = q.data?.current?.[p]?.at; return at ? `${granted(p) ? 'Agreed' : 'Withdrawn'} ${fmt(dayFrom(at), { day: 'numeric', month: 'short', year: 'numeric' })}` : null; };

  const set = async (d: ConsentDef, on: boolean) => {
    const consented = { ...prefs.consented };
    if (on) consented[d.purpose] = NOTICE_VERSION; else delete consented[d.purpose];
    patchPrefs({ consented });
    try { await consentApi.record({ purpose: d.purpose, granted: on, textVersion: NOTICE_VERSION }); await qc.invalidateQueries({ queryKey: qk.consents }); snack.show(pendingEntries().some((e) => e.url === '/me/consents') ? 'Saved on this phone. Waiting to sync.' : on ? 'Saved.' : 'Withdrawn. We will ask again before it is needed.'); }
    catch (e) { patchPrefs({ consented: prefs.consented }); snack.show(apiError(e)); }
  };

  const rows = (list: ConsentDef[], locked?: boolean) => (
    <Group>{list.map((d, i) => (
      <SwitchRow key={d.purpose} title={d.title} desc={[d.body, when(d.purpose)].filter(Boolean).join(' ')} value={locked || granted(d.purpose)} disabled={locked}
        onChange={(v) => (v ? void set(d, true) : setStopping(d))} last={i === list.length - 1} />
    ))}</Group>
  );
  return (
    <Page title="Consents" intro="What you have agreed to, and since when. Change your mind any time.">
      {q.isError && !q.data ? <Note>We couldn't check your latest choices. What you see here is what this phone remembers.</Note> : null}
      <Section title="Needed to use Amruni">
        {rows(CONSENTS.filter((d) => d.required), true)}
        <Note>To withdraw these, close your account from Your data.</Note>
      </Section>
      <Section title="Asked when needed">{rows(CONSENTS.filter((d) => !d.required && d.moment))}</Section>
      <Section title="Your choice">{rows(CONSENTS.filter((d) => !d.required && !d.moment))}</Section>
      <Sheet visible={!!stopping} onClose={() => setStopping(null)} title="Withdraw this consent?">
        <View style={{ gap: 12 }}>
          <Text variant="body" color="inkMuted">{stopping?.moment ? 'This stops from now on. We will ask again the next time it is needed. What was already done or shared stays in your record.' : 'We stop from now on.'}</Text>
          <Button label="Withdraw" onPress={() => { const d = stopping!; setStopping(null); void set(d, false); }} />
          <Button label="Keep it" variant="outlined" size="md" onPress={() => setStopping(null)} />
        </View>
      </Sheet>
    </Page>
  );
}
