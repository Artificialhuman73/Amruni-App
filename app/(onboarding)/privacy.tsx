import { useState } from 'react';
import { Pressable, View } from 'react-native';
import { useRouter } from 'expo-router';
import { Frame } from '@/features/onboarding/Frame';
import { Text } from '@/ui/Text';
import { Card, SectionLabel } from '@/ui/Surface';
import { Checkbox, Switch } from '@/ui/Controls';
import { Sheet } from '@/ui/Sheet';
import { Button } from '@/ui/Button';
import { Lock } from '@/ui/icons';
import { useTheme } from '@/theme/ThemeProvider';
import { COLLECTED, CONSENTS, NOTICE_VERSION } from '@/lib/consent';
import { consentApi } from '@/services/endpoints';
import { useDraft } from '@/store/onboarding';
import { tap } from '@/lib/haptics';

export default function Privacy() {
  const router = useRouter();
  const { c } = useTheme();
  const draft = useDraft();
  const [agreed, setAgreed] = useState({ account: false, health_data: false });
  const [notice, setNotice] = useState(false);
  const [busy, setBusy] = useState(false);

  const required = CONSENTS.filter((x) => x.required);
  const optional = CONSENTS.filter((x) => x.purpose === 'research' || x.purpose === 'analytics');
  const ready = agreed.account && agreed.health_data;

  const next = async () => {
    setBusy(true);
    // Recorded, not assumed: one row per purpose with the notice version she saw.
    await Promise.allSettled([
      consentApi.record({ purpose: 'account', granted: true, textVersion: NOTICE_VERSION }),
      consentApi.record({ purpose: 'health_data', granted: true, textVersion: NOTICE_VERSION }),
      consentApi.record({ purpose: 'research', granted: draft.optional.research, textVersion: NOTICE_VERSION }),
      consentApi.record({ purpose: 'analytics', granted: draft.optional.analytics, textVersion: NOTICE_VERSION }),
    ]);
    setBusy(false);
    router.push('/(onboarding)/name');
  };

  return (
    <Frame step={1} title="Privacy, first." sub="Your health is yours. Each switch below covers one purpose, and you can change any of them later in Settings." onNext={next} next="Agree and continue" nextDisabled={!ready} loading={busy} hideBack>
      <SectionLabel>Needed to use Amruni</SectionLabel>
      <View style={{ marginTop: 8, gap: 8 }}>
        {required.map((r) => {
          const on = agreed[r.purpose as 'account' | 'health_data'];
          return (
            <Card
              key={r.purpose}
              onPress={() => { tap(); setAgreed((a) => ({ ...a, [r.purpose]: !on })); }}
              label={`${r.title}. ${r.body}`}
              borderColor={on ? c.brand : c.border}
              padded={14}
              accessibilityRole="checkbox"
              accessibilityState={{ checked: on }}
            >
              <View style={{ flexDirection: 'row', gap: 12, alignItems: 'flex-start' }}>
                <View style={{ marginTop: 1 }}><Checkbox checked={on} /></View>
                <View style={{ flex: 1 }}>
                  <Text variant="body" weight="semi">{r.title}</Text>
                  <Text variant="bodySm" color="inkSubtle" style={{ marginTop: 3 }}>{r.body}</Text>
                </View>
              </View>
            </Card>
          );
        })}
      </View>

      <SectionLabel style={{ marginTop: 22 } as never}>Your choice</SectionLabel>
      <View style={{ marginTop: 8, gap: 8 }}>
        {optional.map((o) => {
          const key = o.purpose as 'research' | 'analytics';
          return (
            <Card key={o.purpose} padded={14}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
                <View style={{ flex: 1 }}>
                  <Text variant="body" weight="semi">{o.title}</Text>
                  <Text variant="bodySm" color="inkSubtle" style={{ marginTop: 3 }}>{o.body}</Text>
                </View>
                <Switch label={o.title} value={draft.optional[key]} onChange={(v) => draft.set({ optional: { ...draft.optional, [key]: v } })} />
              </View>
            </Card>
          );
        })}
      </View>

      <Text variant="bodySm" color="inkSubtle" style={{ marginTop: 14 }}>
        We ask again, on its own screen, before your first consultation, before any screening, and before anything is shared with a doctor or clinic.
      </Text>
      <Pressable accessibilityRole="link" onPress={() => setNotice(true)} style={{ minHeight: 48, justifyContent: 'center', marginTop: 4 }}>
        <Text variant="label" weight="bold" color="brand">Privacy notice {NOTICE_VERSION} · Read what we keep</Text>
      </Pressable>

      <Sheet visible={notice} onClose={() => setNotice(false)} title="What we keep">
        <View style={{ gap: 14, marginTop: 8 }}>
          {COLLECTED.map((x) => (
            <View key={x.title}>
              <Text variant="label" weight="bold">{x.title}</Text>
              <Text variant="bodySm" color="inkMuted" style={{ marginTop: 2 }}>{x.body}</Text>
            </View>
          ))}
          <View style={{ flexDirection: 'row', gap: 12, padding: 14, borderRadius: 14, backgroundColor: c.brandSoft }}>
            <Lock size={20} color={c.brand} />
            <View style={{ flex: 1 }}>
              <Text variant="label" weight="bold" color="onBrandSoft">Locked before it is saved</Text>
              <Text variant="bodySm" color="onBrandSoft" style={{ marginTop: 3 }}>
                Your details are encrypted before they reach our database. Anyone who opens that database sees scrambled text, not you. The people who read your health record are the doctors you choose to consult.
              </Text>
            </View>
          </View>
          <Text variant="bodySm" color="inkSubtle">Posts you share in Community are read by other members, under an anonymous name. We never sell your data and there are no advertisers here.</Text>
          <Button label="Close" onPress={() => setNotice(false)} variant="outlined" size="md" />
        </View>
      </Sheet>
    </Frame>
  );
}
