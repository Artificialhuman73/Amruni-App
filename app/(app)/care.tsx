import { useEffect, useState } from 'react';
import { Share, View } from 'react-native';
import { useQueryClient } from '@tanstack/react-query';
import { Page, Section } from '@/ui/Page';
import { Text } from '@/ui/Text';
import { Card, Group } from '@/ui/Surface';
import { Chip, Field } from '@/ui/Controls';
import { ChoiceRow } from '@/ui/Choice';
import { Button } from '@/ui/Button';
import { Sheet } from '@/ui/Sheet';
import { LinkRow, Note } from '@/ui/Rows';
import { EmptyState, OfflineBanner, Skeleton } from '@/ui/Feedback';
import { Lock, Share2, Users, WifiOff } from '@/ui/icons';
import { useSnackbar } from '@/ui/Snackbar';
import { careApi, type CareShare } from '@/services/endpoints';
import { apiError } from '@/services/http';
import { careUrl } from '@/lib/config';
import { qk, useCareEvents, useCareShares } from '@/features/queries';
import { useConsentGate } from '@/features/consent/ConsentGate';
import { fmt, timeLabel, dayFrom } from '@/lib/dates';
import { confirm } from '@/lib/haptics';

const SCOPES = [
  { id: 'appointments', label: 'Appointments', desc: 'See them, and book one for you' },
  { id: 'medicines', label: 'Medicines', desc: "Today's doses, and mark them taken" },
  { id: 'contacts', label: 'Emergency contacts', desc: 'Who to call' },
  { id: 'conditions', label: 'Emergency details', desc: 'Blood group, allergies and conditions' },
];
const scopeText = (s: string[]) => SCOPES.filter((x) => s.includes(x.id)).map((x) => x.label.toLowerCase()).join(', ');
const FOR = [{ d: 7, l: 'A week' }, { d: 30, l: 'A month' }, { d: 90, l: '3 months' }, { d: 365, l: 'A year' }];

export default function Care() {
  const qc = useQueryClient();
  const snack = useSnackbar();
  const shares = useCareShares();
  const care = useCareEvents();
  const gate = useConsentGate('sharing');
  const [making, setMaking] = useState(false);
  const [open, setOpen] = useState<CareShare | null>(null);
  const [name, setName] = useState('');
  const [scopes, setScopes] = useState(['appointments', 'medicines']);
  const [days, setDays] = useState(90);
  const [busy, setBusy] = useState(false);
  const live = (shares.data ?? []).filter((s) => !s.revoked && !s.expired);

  const unread = care.unread;
  useEffect(() => {
    if (!unread) return;
    const t = setTimeout(() => { void careApi.markRead().then(() => qc.invalidateQueries({ queryKey: qk.careEvents })).catch(() => undefined); }, 2500);
    return () => clearTimeout(t);
  }, [unread, qc]);

  const send = (s: CareShare) => Share.share({ message: `You can help with my care on Amruni here: ${careUrl(s.token)}\nPlease keep this link private.` });
  // Agree first, then the form: two pop-ups cannot be open at once on an iPhone.
  const add = async () => { if (await gate.ensure()) setMaking(true); };
  const create = async () => {
    setBusy(true);
    try {
      const s = await careApi.create({ label: name.trim(), scopes, expiresInDays: days });
      await qc.invalidateQueries({ queryKey: qk.careShares }); confirm(); setMaking(false); setName(''); setOpen(s);
    } catch (e) { snack.show(apiError(e)); } finally { setBusy(false); }
  };
  const revoke = async () => { setBusy(true); try { await careApi.revoke(open!.token); await qc.invalidateQueries({ queryKey: qk.careShares }); setOpen(null); confirm(); snack.show('Link switched off. It no longer opens.'); } catch (e) { snack.show(apiError(e)); } finally { setBusy(false); } };

  return (
    <Page title="Family and carers" intro="Give one person a private link so they can help. You choose what it shows and when it ends." gap={28} onRefresh={() => qc.invalidateQueries()}>
      <OfflineBanner />
      {shares.isLoading ? <Skeleton h={140} r={18} /> : live.length ? (
        <Section title="Who can help">
          <Group>{live.map((s, i) => <LinkRow key={s.token} icon={Users} tone="sky" title={s.label || 'Someone I trust'} value={`${s.scopes.length} of 4 shared · ${s.viewCount === 1 ? 'opened once' : s.viewCount ? `opened ${s.viewCount} times` : 'not opened yet'}`} onPress={() => setOpen(s)} last={i === live.length - 1} />)}</Group>
          <Button label="Add someone" variant="tonal" size="md" onPress={() => void add()} />
        </Section>
      ) : shares.isError && !shares.data ? <EmptyState icon={WifiOff} tone="error" title="We couldn't check who has a link" body="Links you shared still work. Check your connection." action="Try again" onAction={() => void shares.refetch()} /> : <EmptyState icon={Users} title="No one yet" body="A daughter booking for her mother, a partner checking the medicines. They need only a link, not the app." action="Add someone" onAction={() => void add()} />}

      {care.events.length ? (
        <Section title="What has happened">
          <Card padded={16}><View style={{ gap: 16 }}>{care.events.slice(0, 20).map((e) => (
            <View key={e.id}><Text variant="body" weight={e.readAt ? 'regular' : 'semi'}>{e.summary ?? ''}</Text>{e.createdAt ? <Text variant="bodySm" color="inkSubtle">{`${e.actorLabel ?? (e.actor === 'patient' ? 'You' : 'Your helper')} · ${fmt(dayFrom(e.createdAt))}, ${timeLabel(e.createdAt)}`}</Text> : null}</View>
          ))}</View></Card>
        </Section>
      ) : null}
      <Note icon={Lock}>A link never shows your moods, journal, cycle, self-checks or messages. No helper can cancel an appointment or change what you share.</Note>

      <Sheet visible={making} onClose={() => setMaking(false)} title="Add someone" footer={<Button label="Make a private link" onPress={create} loading={busy} disabled={name.trim().length < 2 || !scopes.length} />}>
        <View style={{ gap: 18 }}>
          <Field label="Who is it for?" value={name} onChangeText={setName} placeholder="Amma" autoCapitalize="words" maxLength={40} />
          <View style={{ gap: 8 }}><Text variant="label" weight="bold">They can see</Text>{SCOPES.map((s) => <ChoiceRow key={s.id} kind="multi" label={s.label} desc={s.desc} selected={scopes.includes(s.id)} onPress={() => setScopes(scopes.includes(s.id) ? scopes.filter((x) => x !== s.id) : [...scopes, s.id])} />)}</View>
          <View style={{ gap: 8 }}><Text variant="label" weight="bold">For how long?</Text><View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>{FOR.map((f) => <Chip key={f.d} label={f.l} selected={days === f.d} onPress={() => setDays(f.d)} />)}</View></View>
        </View>
      </Sheet>
      <Sheet visible={!!open} onClose={() => setOpen(null)} title={open?.label || 'Private link'}>
        {open ? (
          <View style={{ gap: 12 }}>
            <Text variant="body" color="inkMuted">{`Shows ${scopeText(open.scopes)}${open.expiresAt ? `, until ${fmt(dayFrom(open.expiresAt), { day: 'numeric', month: 'long', year: 'numeric' })}` : ''}.`}</Text>
            <Note tone="warning">Anyone who has this link can open it. Send it only to the person it is for.</Note>
            <Button label="Send the link" icon={Share2} onPress={() => void send(open)} />
            <Button label="Switch this link off" variant="dangerSoft" size="md" onPress={revoke} loading={busy} />
          </View>
        ) : null}
      </Sheet>
      {gate.sheet}
    </Page>
  );
}
