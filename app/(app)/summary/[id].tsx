import { useEffect } from 'react';
import { Share, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useQuery } from '@tanstack/react-query';
import { Screen, AppBar } from '@/ui/Screen';
import { Text } from '@/ui/Text';
import { Button } from '@/ui/Button';
import { Card, Tag, SectionLabel } from '@/ui/Surface';
import { EmptyState, Loading } from '@/ui/Feedback';
import { CircleAlert, WifiOff } from '@/ui/icons';
import { useTheme } from '@/theme/ThemeProvider';
import { bookingApi } from '@/services/endpoints';
import { doctorName } from '@/lib/appointments';
import { fmt } from '@/lib/dates';
import { usePrivateScreen } from '@/lib/privacy';
import { markNotesRead } from '@/features/consult/notesRead';
import { useTr } from '@/lib/i18n';

/**
 * Consultation summary. Authorship is the point (SRS FR-035): what the doctor
 * wrote is marked "Clinician"; anything Amruni adds is marked "Automated" and
 * set apart with a dashed outline, so she can always tell advice from app.
 */
export default function Summary() {
  const tr = useTr();
  usePrivateScreen();
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const { c } = useTheme();
  const q = useQuery({ queryKey: ['appointment', id], queryFn: () => bookingApi.get(id) });
  const a = q.data;
  const has = !!a?.record;
  useEffect(() => { if (has) void markNotesRead(id); }, [has, id]);

  if (q.isLoading) return <Screen><AppBar /><Loading /></Screen>;
  if (!a && q.isError) return <Screen><AppBar /><EmptyState icon={WifiOff} tone="error" title="This summary couldn't load" body="Check your connection." action="Try again" onAction={() => void q.refetch()} /></Screen>;
  if (!a) return <Screen><AppBar /><EmptyState icon={CircleAlert} title="Summary not found" action="Back" onAction={() => router.back()} /></Screen>;

  const r = a.record;
  const rx = r?.prescription ?? [];
  const text = [
    `Consultation with ${doctorName(a)} · ${a.date}`,
    r?.diagnosis ? `Assessment: ${r.diagnosis}` : '',
    r?.notes ? `Notes: ${r.notes}` : '',
    ...rx.map((m) => `• ${m.name}${m.dose ? ` ${m.dose}` : ''}${m.frequency ? `, ${m.frequency}` : ''}${m.duration ? `, ${m.duration}` : ''}`),
    r?.followUp ? `Follow-up: ${r.followUp}` : '',
    'Shared from Amruni. Screening and advice here support, and do not replace, your doctor.',
  ].filter(Boolean).join('\n');

  return (
    <Screen footer={(
      <View style={{ flexDirection: 'row', gap: 10 }}>
        <View style={{ flex: 1 }}><Button label="Share" variant="outlined" size="md" onPress={() => Share.share({ message: text })} /></View>
        <View style={{ flex: 1.2 }}><Button label="Receipt" variant="outlined" size="md" onPress={() => router.push({ pathname: '/receipt/[id]', params: { id: a.appointmentId } })} /></View>
      </View>
    )}>
      <AppBar title="Consultation summary" />
      <View style={{ gap: 12, paddingTop: 4 }}>
        <Text variant="bodySm" color="inkSubtle">{fmt(a.date, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}{a.time && a.time !== 'Instant' ? ` · ${a.time.toLowerCase()}` : ''} · {a.consultMode === 'chat' ? 'Chat' : 'Video'}</Text>

        {r ? (
          <Card padded={16}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
              <Text variant="body" weight="bold">{tr('From {who}', { who: doctorName(a) })}</Text>
              <Tag label="Clinician" bg={c.successSoft} fg={c.successInk} />
            </View>
            {r.diagnosis ? <Text variant="body" style={{ marginTop: 10 }} asIs>{r.diagnosis}</Text> : null}
            {r.notes ? <Text variant="body" color="inkMuted" style={{ marginTop: 8 }} asIs>{r.notes}</Text> : null}
            {r.vitals && Object.keys(r.vitals).length ? (
              <View style={{ marginTop: 12, flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
                {Object.entries(r.vitals).filter(([, v]) => v).map(([k, v]) => <Tag key={k} label={`${k}: ${v}`} bg={c.surface2} fg={c.ink} />)}
              </View>
            ) : null}
            {rx.length ? (
              <View style={{ marginTop: 14, gap: 8 }}>
                <SectionLabel>Prescription</SectionLabel>
                {rx.map((m, i) => (
                  <View key={i} style={{ padding: 12, borderRadius: 12, backgroundColor: c.bg }}>
                    <Text variant="body" weight="bold" asIs>{m.name}{m.dose ? ` ${m.dose}` : ''}</Text>
                    <Text variant="bodySm" color="inkMuted" asIs>{[m.frequency, m.duration].filter(Boolean).join(' · ')}</Text>
                  </View>
                ))}
              </View>
            ) : null}
          </Card>
        ) : (
          <Card padded={16}>
            <Text variant="body" weight="bold">{doctorName(a)} hasn't added notes yet</Text>
            <Text variant="bodySm" color="inkMuted" style={{ marginTop: 4 }}>They appear here as soon as they are saved. You'll see only what your doctor chose to share.</Text>
          </Card>
        )}

        {r?.followUp ? (
          <Card padded={16} onPress={() => router.push({ pathname: '/doctor/[id]', params: { id: String(a.doctorId) } })} label="Book a follow-up">
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
              <View><Text variant="body" weight="bold">Follow-up</Text><Text variant="bodySm" color="inkMuted" asIs>{r.followUp}</Text></View>
              <Text variant="label" weight="bold" color="brand">Book</Text>
            </View>
          </Card>
        ) : null}

        {rx.length ? (
          <View style={{ padding: 14, borderRadius: 16, borderWidth: 1.5, borderStyle: 'dashed', borderColor: c.borderStrong }}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
              <Text variant="label" weight="bold" color="inkMuted">Added by Amruni</Text>
              <Tag label="Automated" bg={c.surface2} fg={c.inkMuted} />
            </View>
            <Text variant="bodySm" color="inkMuted" style={{ marginTop: 6 }}>The medicines above appear in Medicines with their schedule, so you can tick off each dose.</Text>
          </View>
        ) : null}
      </View>
    </Screen>
  );
}
