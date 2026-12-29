import { specLabel } from '@/lib/specialty';
import { useTr } from '@/lib/i18n';
import { useState } from 'react';
import { useLocked } from '@/lib/lock';
import { Modal, Pressable, View } from 'react-native';
import { useRouter } from 'expo-router';
import { Image } from 'expo-image';
import { useQueryClient } from '@tanstack/react-query';
import { Page, Section } from '@/ui/Page';
import { Text } from '@/ui/Text';
import { Card, Group } from '@/ui/Surface';
import { Chip, Field } from '@/ui/Controls';
import { Button } from '@/ui/Button';
import { Sheet } from '@/ui/Sheet';
import { LinkRow } from '@/ui/Rows';
import { EmptyState, OfflineBanner, Skeleton } from '@/ui/Feedback';
import { IconButton } from '@/ui/IconButton';
import { FileText, Pencil, Plus, ShieldCheck, Trash2, WifiOff, X } from '@/ui/icons';
import { useSnackbar } from '@/ui/Snackbar';
import { ConditionPicker } from '@/features/health/ConditionPicker';
import { FilledForms, useFilledForms } from '@/features/forms/Filled';
import { AddDocument } from '@/features/record/AddDocument';
import { PICKS } from '@/features/profile/fields';
import { qk, useAppointments, useHistory, useHistoryRequests } from '@/features/queries';
import { CATEGORY_BY_ID, DOC_KIND_BY_ID, groupDocuments, type HistoryDoc, type HistoryItem } from '@/data/history';
import { conditionLabel } from '@/data/conditions';
import { historyApi } from '@/services/endpoints';
import { apiError } from '@/services/http';
import { useApp } from '@/store/app';
import { useTheme } from '@/theme/ThemeProvider';
import { fmt, dayFrom } from '@/lib/dates';
import { isPast, doctorName } from '@/lib/appointments';
import { useWho } from '@/lib/who';
import { usePrivateScreen } from '@/lib/privacy';
import { openDataUrl } from '@/lib/openFile';
import { confirm } from '@/lib/haptics';

type Kind = 'procedures' | 'family' | 'notes';
const MAIN: Record<Kind, 'name' | 'condition' | 'text'> = { procedures: 'name', family: 'condition', notes: 'text' };
const COPY: Record<Kind, { title: string; empty: string; add: string; field: string; ph: string }> = {
  procedures: { title: 'Surgeries and hospital stays', empty: 'Operations, admissions and deliveries.', add: 'Add a surgery or stay', field: 'What was it?', ph: 'Appendix operation' },
  family: { title: 'Family history', empty: 'Illnesses that run in your family.', add: 'Add family history', field: 'Which illness?', ph: 'Diabetes' },
  notes: { title: 'Anything else', empty: 'Whatever else you want a doctor to know.', add: 'Add a note', field: 'Your note', ph: '' },
};

function ItemSheet({ kind, item, onClose }: { kind: Kind | null; item: HistoryItem | null; onClose: () => void }) {
  const qc = useQueryClient();
  const snack = useSnackbar();
  const k = kind ?? 'notes';
  const s = (x: unknown) => (typeof x === 'string' ? x : '');
  const [main, setMain] = useState(item ? s(item[MAIN[k]]) : '');
  const [rel, setRel] = useState(item ? s(item.relation) : '');
  const [year, setYear] = useState(item ? s(item.year) : '');
  const [busy, setBusy] = useState(false);
  const yearBad = !!year && !(Number(year) > 1900 && Number(year) <= new Date().getFullYear());
  const ok = main.trim().length >= 2 && (k !== 'family' || !!rel) && !yearBad;
  const run = async (fn: () => Promise<unknown>, said: string) => { setBusy(true); try { await fn(); await qc.invalidateQueries({ queryKey: qk.history }); confirm(); snack.show(said); onClose(); } catch (e) { snack.show(apiError(e)); } finally { setBusy(false); } };
  const save = () => {
    const data = { [MAIN[k]]: main.trim(), ...(k === 'family' ? { relation: rel } : {}), ...(year ? { year } : {}) };
    void run(() => (item ? historyApi.updateItem(item.id, k, data) : historyApi.addItem(k, data)), 'Saved to your record.');
  };
  return (
    <Sheet visible={!!kind} onClose={onClose} title={item ? 'Edit' : COPY[k].add} footer={<View style={{ gap: 6 }}><Button label="Save" onPress={save} loading={busy} disabled={!ok} />{item ? <Button label="Remove from my record" variant="text" size="sm" onPress={() => void run(() => historyApi.removeItem(item.id), 'Removed.')} /> : null}</View>}>
      <View style={{ gap: 16 }}>
        <Field label={COPY[k].field} value={main} onChangeText={setMain} placeholder={COPY[k].ph} multiline={k === 'notes'} maxLength={k === 'notes' ? 2000 : 160} />
        {k === 'family' ? <View style={{ gap: 8 }}><Text variant="label" weight="bold">Who?</Text><View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>{['Mother', 'Father', 'Sister', 'Brother', 'Grandparent', 'Child', 'Other'].map((r) => <Chip key={r} label={r} selected={rel === r} onPress={() => setRel(r)} />)}</View></View> : null}
        {k === 'procedures' ? <Field label="Year (optional)" value={year} onChangeText={(v) => setYear(v.replace(/\D/g, '').slice(0, 4))} keyboardType="number-pad" placeholder="2019" error={yearBad && year.length === 4 ? 'Check the year.' : null} /> : null}
      </View>
    </Sheet>
  );
}

/** Everything a doctor could need, owned by the person: read it, change it, decide who sees it. */
export default function Record() {
  const tr = useTr();
  const locked = useLocked();
  usePrivateScreen();
  const forms = useFilledForms();
  const router = useRouter();
  const { c } = useTheme();
  const qc = useQueryClient();
  const snack = useSnackbar();
  const q = useHistory();
  const requests = useHistoryRequests();
  const appts = useAppointments();
  const { patchHealth } = useApp();
  const who = useWho();
  const h = q.data;
  const [edit, setEdit] = useState<{ kind: Kind; item: HistoryItem | null } | null>(null);
  const [conds, setConds] = useState<string[] | null>(null);
  const [allergy, setAllergy] = useState<string | null>(null);
  const [adding, setAdding] = useState(false);
  const [doc, setOpenDoc] = useState<HistoryDoc | null>(null);
  const [sure, setSure] = useState(false);
  const setDoc = (d: HistoryDoc | null) => { setOpenDoc(d); setSure(false); };
  const [view, setView] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const pending = (requests.data ?? []).filter((r) => !r.status || r.status === 'pending');
  const past = (appts.data ?? []).filter(isPast);

  const chart = async (p: { conditions?: string[]; allergies?: string[]; bloodGroup?: string | null }) => {
    const next = { conditions: h?.conditions ?? [], allergies: h?.allergies ?? [], bloodGroup: h?.bloodGroup ?? null, ...p };
    qc.setQueryData(qk.history, { ...h, ...next });
    patchHealth(next);
  };
  const openDoc = async () => {
    setBusy(true);
    try { const d = await historyApi.getDocument(doc!.id); setDoc(null); if (d.data.startsWith('data:image')) setView(d.data); else await openDataUrl(d.data, d.title); }
    catch (e) { snack.show(apiError(e, 'That document could not be opened.')); } finally { setBusy(false); }
  };
  const removeDoc = async () => { setBusy(true); try { await historyApi.removeDocument(doc!.id); await qc.invalidateQueries({ queryKey: qk.history }); setDoc(null); snack.show('Document removed.'); } catch (e) { snack.show(apiError(e)); } finally { setBusy(false); } };

  const chips = (list: string[], label: (s: string) => string) => <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>{list.map((x) => <View key={x} style={{ paddingHorizontal: 12, paddingVertical: 7, borderRadius: 20, backgroundColor: c.surface2 }}><Text variant="label">{label(x)}</Text></View>)}</View>;
  const editBtn = (label: string, onPress: () => void) => <IconButton icon={Pencil} label={label} onPress={onPress} />;

  if (q.isLoading) return <Page title="Health record"><Skeleton h={96} r={18} /><Skeleton h={160} r={18} /><Skeleton h={160} r={18} /></Page>;
  if (!h) return <Page title="Health record"><EmptyState icon={WifiOff} tone="error" title="Your record couldn't load" body="Check your connection. Nothing has been lost." action="Try again" onAction={() => q.refetch()} /></Page>;

  const docs = groupDocuments(h.documents ?? []);
  return (
    <Page title="Health record" intro="Doctors see only what you share with them." gap={28} onRefresh={() => qc.invalidateQueries()}>
      <OfflineBanner />
      {pending.length ? (
        <Group>{pending.map((r, i) => <LinkRow key={r.id} icon={ShieldCheck} tone="warning" title={`${r.doctorName ?? 'Your doctor'} asks to see more`} value={(r.categories ?? []).map((x) => CATEGORY_BY_ID[x]?.patient ?? x).join(', ')} onPress={() => router.push({ pathname: '/record/share', params: { id: r.id } })} last={i === pending.length - 1} />)}</Group>
      ) : null}

      <Section title="Conditions" action={editBtn('Edit conditions', () => setConds(h.conditions ?? []))}>
        {h.conditions?.length ? chips(h.conditions, conditionLabel) : <Text variant="body" color="inkMuted">None added.</Text>}
      </Section>
      <Section title="Allergies" action={<IconButton icon={Plus} label="Add an allergy" onPress={() => setAllergy('')} />}>
        {h.allergies?.length ? (
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>{h.allergies.map((a) => <Chip key={a} label={a} icon={X} selected onPress={() => { const before = h.allergies ?? []; void chart({ allergies: before.filter((x) => x !== a) }); snack.show(`${a} removed.`, { label: 'Undo', onPress: () => void chart({ allergies: before }) }); }} />)}</View>
        ) : <Text variant="body" color="inkMuted">None added. Doctors check this before they prescribe.</Text>}
      </Section>
      <Section title="Blood group">
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>{PICKS.bloodGroup.map((b) => <Chip key={b} label={b} selected={h.bloodGroup === b} onPress={() => void chart({ bloodGroup: h.bloodGroup === b ? null : b })} />)}</View>
      </Section>

      <Section title="Your health forms" action={forms.list.length > 3 ? <Button label="See all" variant="text" size="sm" onPress={() => router.push('/forms')} /> : undefined}>
        {forms.list.length ? <FilledForms list={forms.list.slice(0, 3)} /> : forms.loading ? <Skeleton h={96} /> : <Text variant="body" color="inkMuted">{forms.failed ? "Your forms couldn't load. Pull down to try again." : 'What you answer for a doctor after booking is kept here.'}</Text>}
      </Section>

      <Section title="Reports and prescriptions" action={<IconButton icon={Plus} label="Add a document" onPress={() => setAdding(true)} />}>
        {docs.length ? docs.map((g) => (
          <View key={g.id} style={{ gap: 6 }}>
            <Text variant="label" color="inkMuted">{g.label}</Text>
            <Group>{g.items.map((d, i) => <LinkRow key={d.id} icon={FileText} tone="sky" title={d.title} value={`${fmt(dayFrom(d.createdAt), { day: 'numeric', month: 'short', year: 'numeric' })}${d.uploadedBy && d.uploadedBy !== 'patient' ? ' · from your doctor' : ''}`} onPress={() => setDoc(d)} last={i === g.items.length - 1} />)}</Group>
          </View>
        )) : <Card padded={16}><Text variant="body" color="inkMuted">Keep prescriptions, lab reports and scans here, so you never have to carry a folder.</Text><View style={{ marginTop: 12 }}><Button label="Add a document" variant="tonal" size="sm" onPress={() => setAdding(true)} /></View></Card>}
      </Section>

      <Section title="From your consultations">
        {past.length ? <Group>{past.slice(0, 6).map((a, i, all) => <LinkRow key={a.appointmentId} title={doctorName(a)} value={[tr(specLabel(a.doctor?.specialty)), fmt(a.date, { day: 'numeric', month: 'short', year: 'numeric' })].filter(Boolean).join(' · ')} onPress={() => router.push({ pathname: '/summary/[id]', params: { id: a.appointmentId } })} last={i === all.length - 1} />)}</Group>
          : <Text variant="body" color="inkMuted">Doctors' notes and prescriptions appear here after a visit.</Text>}
      </Section>

      {(['procedures', 'family', 'notes'] as Kind[]).map((k) => {
        const items = h[k] ?? [];
        return (
          <Section key={k} title={COPY[k].title} action={<IconButton icon={Plus} label={COPY[k].add} onPress={() => setEdit({ kind: k, item: null })} />}>
            {items.length ? <Group>{items.map((it, i) => <LinkRow key={it.id} title={String(it[MAIN[k]] ?? '')} value={[it.relation, it.year].filter(Boolean).join(' · ') || null} onPress={() => setEdit({ kind: k, item: it })} last={i === items.length - 1} />)}</Group> : <Text variant="body" color="inkMuted">{COPY[k].empty}</Text>}
          </Section>
        );
      })}

      <Section title="More">
        <Group>
          <LinkRow title="Self-check results" value="Mood, worry and other checks" onPress={() => router.push({ pathname: '/checks', params: { show: 'results' } })} last />
        </Group>
      </Section>

      <Sheet visible={!!conds} onClose={() => setConds(null)} title="Your conditions" footer={<Button label="Save" onPress={() => { void chart({ conditions: conds ?? [] }); setConds(null); confirm(); }} />}>
        <ConditionPicker cycles={who.cycles} value={conds ?? []} onChange={setConds} />
      </Sheet>
      <Sheet visible={allergy !== null} onClose={() => setAllergy(null)} title="Add an allergy" footer={<Button label="Add" disabled={(allergy ?? '').trim().length < 2} onPress={() => { const a = allergy!.trim(); void chart({ allergies: [...new Set([...(h.allergies ?? []), a])] }); setAllergy(null); confirm(); }} />}>
        <View style={{ gap: 12 }}>
          <Field label="What are you allergic to?" value={allergy ?? ''} onChangeText={setAllergy} placeholder="Penicillin, peanuts" maxLength={60} autoFocus />
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>{['Penicillin', 'Sulfa', 'Aspirin', 'Dust', 'Peanuts', 'Latex'].filter((x) => !h.allergies?.includes(x)).map((x) => <Chip key={x} label={x} selected={allergy === x} onPress={() => setAllergy(x)} />)}</View>
        </View>
      </Sheet>
      {edit ? <ItemSheet key={`${edit.kind}-${edit.item?.id ?? 'new'}`} kind={edit.kind} item={edit.item} onClose={() => setEdit(null)} /> : null}
      <AddDocument visible={adding} onClose={() => setAdding(false)} />
      <Sheet visible={!!doc} onClose={() => setDoc(null)} title={doc?.title ?? ''}>
        <View style={{ gap: 10 }}>
          <Text variant="bodySm" color="inkMuted">{doc ? `${DOC_KIND_BY_ID[doc.kind]?.one ?? 'Document'} · ${fmt(dayFrom(doc.createdAt), { day: 'numeric', month: 'long', year: 'numeric' })}` : ''}</Text>
          <Button label="Open" loading={busy} onPress={openDoc} />
          {!doc?.uploadedBy || doc.uploadedBy === 'patient' ? <>{sure ? <Text variant="bodySm" color="inkMuted" accessibilityLiveRegion="polite">This cannot be undone. Keep a copy elsewhere if you may need it.</Text> : null}<Button key={String(sure)} label={sure ? 'Remove it for good' : 'Remove'} icon={Trash2} variant={sure ? 'danger' : 'dangerSoft'} size="md" onPress={() => (sure ? void removeDoc() : setSure(true))} disabled={busy} /></> : <Text variant="bodySm" color="inkMuted">Your doctor added this, so it stays with your consultation.</Text>}
        </View>
      </Sheet>
      <Modal visible={!!view && !locked} transparent animationType="fade" onRequestClose={() => setView(null)} statusBarTranslucent navigationBarTranslucent>
        <Pressable accessibilityRole="button" accessibilityLabel="Close picture" onPress={() => setView(null)} style={{ flex: 1, backgroundColor: 'rgba(12,6,9,0.94)', padding: 12, justifyContent: 'center' }}>
          {view ? <Image source={{ uri: view }} style={{ flex: 1 }} contentFit="contain" accessibilityLabel="Your document" /> : null}
        </Pressable>
      </Modal>
    </Page>
  );
}
