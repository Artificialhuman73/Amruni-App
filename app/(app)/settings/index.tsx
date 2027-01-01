import { onPendingChange, pendingCount } from '@/services/outbox';
import { useSyncExternalStore, useState } from 'react';
import { View } from 'react-native';
import { useRouter } from 'expo-router';
import * as LocalAuthentication from 'expo-local-authentication';
import { Page, Section } from '@/ui/Page';
import { Text } from '@/ui/Text';
import { Card, Group } from '@/ui/Surface';
import { Segmented } from '@/ui/Controls';
import { Button } from '@/ui/Button';
import { Sheet } from '@/ui/Sheet';
import { LinkRow, SwitchRow } from '@/ui/Rows';
import { ProgressBar } from '@/ui/Feedback';
import { useSnackbar } from '@/ui/Snackbar';
import { PhotoAvatar } from '@/features/profile/PhotoAvatar';
import { completeness } from '@/features/profile/fields';
import { hasScreenLock } from '@/lib/lock';
import { Bell, ClipboardList, Info, Landmark, Lock, MessageCircle, Pill, Receipt, ShieldCheck, Star, Users } from '@/ui/icons';
import { useApp } from '@/store/app';
import { useCareEvents, useSubscription } from '@/features/queries';
import { fittingStage, stageLabel } from '@/lib/lifeStage';
import { useWho } from '@/lib/who';
import { prettyPhone } from '@/lib/phone';
import { applyReminders } from '@/lib/reminders';
import { planName } from '@/data/plans';

/** "You": everything that is about the person rather than about today. */
export default function You() {
  const router = useRouter();
  const snack = useSnackbar();
  const { user, phone, prefs, profile, patchPrefs, signOut } = useApp();
  const care = useCareEvents();
  const plan = useSubscription();
  const pending = useSyncExternalStore(onPendingChange, pendingCount);
  const unsaved = useApp((s) => s.dirty || s.profileDirty || s.healthDirty);
  const [leaving, setLeaving] = useState(false);
  const who = useWho();
  const done = completeness(profile, user);

  const lock = async (on: boolean) => {
    if (!on) { if (!(await hasScreenLock())) { patchPrefs({ appLock: false }); return; } const r = await LocalAuthentication.authenticateAsync({ promptMessage: 'Turn off app lock' }); if (r.success) patchPrefs({ appLock: false }); return; }
    if (!(await hasScreenLock())) { snack.show('Set a screen lock on this phone first.'); return; }
    const r = await LocalAuthentication.authenticateAsync({ promptMessage: 'Turn on app lock' });
    if (r.success) { patchPrefs({ appLock: true }); snack.show('App lock is on.'); }
  };

  return (
    <Page title="You" gap={24}>
      <Card onPress={() => router.push('/settings/profile')} label="Your profile" padded={16}>
        <View style={{ flexDirection: 'row', gap: 14, alignItems: 'center' }}>
          <PhotoAvatar size={60} />
          <View style={{ flex: 1 }}>
            <Text variant="title" numberOfLines={1}>{user.name || 'Add your name'}</Text>
            <Text variant="bodySm" color="inkMuted">{phone ? prettyPhone(phone) : ''}</Text>
            <Text variant="bodySm" color="inkMuted">{stageLabel(fittingStage(prefs.stage, who))}</Text>
          </View>
        </View>
        {done < 1 ? (
          <View style={{ marginTop: 14, gap: 8 }}>
            <View style={{ flexDirection: 'row' }}><ProgressBar value={done} /></View>
            <Text variant="bodySm" color="inkMuted">{`Your health profile is ${Math.round(done * 100)}% filled. Doctors read it before your visit.`}</Text>
          </View>
        ) : null}
      </Card>

      <Section title="Your health">
        <Group>
          <LinkRow icon={ClipboardList} tone="brand" title="Health record" value="Conditions, reports and doctors' notes" onPress={() => router.push('/record')} />
          <LinkRow icon={Pill} tone="mauve" title="Medicines" value="Today's doses and reminders" onPress={() => router.push('/medicines')} />
          <LinkRow icon={Users} tone="sky" title="Family and carers" value={care.unread ? `${care.unread} new` : 'Let someone help you'} onPress={() => router.push('/care')} />
          <LinkRow icon={Landmark} tone="success" title="Insurance" value="For claim-ready receipts" onPress={() => router.push('/insurance')} last />
        </Group>
      </Section>

      <Section title="Plan and payments">
        <Group>
          <LinkRow icon={Star} tone="warning" title="Your plan" value={plan.data ? planName(plan.data.planId) : plan.isError ? "We couldn't check" : ' '} onPress={() => router.push('/plans')} />
          <LinkRow icon={Receipt} title="Receipts" onPress={() => router.push('/billing')} last />
        </Group>
      </Section>

      <Section title="App">
        <Card padded={14}>
          <View style={{ gap: 14 }}>
            <View style={{ gap: 8 }}><Text variant="label" weight="bold">Language</Text><Segmented label="Language" value={prefs.language} onChange={(language) => patchPrefs({ language })} options={[{ id: 'en', label: 'English' }, { id: 'kn', label: 'ಕನ್ನಡ' }]} /></View>
            <View style={{ gap: 8 }}><Text variant="label" weight="bold">Appearance</Text><Segmented label="Appearance" value={prefs.theme} onChange={(theme) => patchPrefs({ theme })} options={[{ id: 'system', label: 'Phone' }, { id: 'light', label: prefs.language === 'kn' ? 'ಬೆಳಕು' : 'Light' }, { id: 'dark', label: 'Dark' }]} /></View>
          </View>
        </Card>
        <Group>
          <SwitchRow title="Simple Home" desc="Bigger words, only what matters today" value={prefs.largeUi} onChange={(largeUi) => patchPrefs({ largeUi })} />
          <SwitchRow title="App lock" desc="Fingerprint, face or phone PIN to open" value={prefs.appLock} onChange={lock} />
          <SwitchRow title="Weather in my journal" desc="Added while you write, from your rough area" value={prefs.journalWeather} onChange={(journalWeather) => patchPrefs({ journalWeather })} />
          <LinkRow icon={Bell} title="Notifications" onPress={() => router.push('/settings/notifications')} last />
        </Group>
      </Section>

      <Section title="Privacy and help">
        <Group>
          <LinkRow icon={ShieldCheck} title="Consents" value="What you have agreed to" onPress={() => router.push('/settings/consents')} />
          <LinkRow icon={Lock} title="Your data" value="Download a copy or close your account" onPress={() => router.push('/settings/data')} />
          <LinkRow icon={MessageCircle} title="Help and feedback" onPress={() => router.push('/settings/support')} />
          <LinkRow icon={Info} title="About Amruni" onPress={() => router.push('/settings/about')} last />
        </Group>
      </Section>

      <Button label="Sign out" variant="outlined" size="md" onPress={() => setLeaving(true)} />

      <Sheet visible={leaving} onClose={() => setLeaving(false)} title="Sign out of this phone?"
        footer={(
          <View style={{ gap: 8 }}>
            <Button label="Sign out" variant="danger" onPress={() => { void applyReminders([]); void signOut(); }} />
            <Button label="Stay signed in" variant="outlined" size="md" onPress={() => setLeaving(false)} />
          </View>
        )}>
        {pending || unsaved ? <Text variant="body" color="alert">Unsent changes will be lost if you sign out now. Stay signed in and reconnect to sync them first.</Text> : null}
        <Text variant="body" color="inkMuted">Everything saved to your account stays safe. Unfinished forms on this phone and your reminders are removed.</Text>
      </Sheet>
    </Page>
  );
}
