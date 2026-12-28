import { View } from 'react-native';
import { useRouter } from 'expo-router';
import Constants from 'expo-constants';
import { Page, Section } from '@/ui/Page';
import { Text } from '@/ui/Text';
import { Group } from '@/ui/Surface';
import { LinkRow, Note } from '@/ui/Rows';
import { ABOUT, PARTNERS } from '@/data/about';

export default function About() {
  const router = useRouter();
  return (
    <Page title="Your Wellness. Your Journey. Your Care." gap={28}>
      <View style={{ gap: 12 }}>{ABOUT.about.map((p) => <Text key={p.slice(0, 20)} variant="bodyLg" color="inkMuted">{p}</Text>)}</View>
      <Section title="Our mission">{ABOUT.mission.map((p) => <Text key={p.slice(0, 20)} variant="body" color="inkMuted">{p}</Text>)}</Section>
      <Section title="Our vision">{ABOUT.vision.map((p) => <Text key={p.slice(0, 20)} variant="body" color="inkMuted">{p}</Text>)}</Section>
      <Section title="Working with"><Text variant="body" color="inkMuted">{PARTNERS.join(', ')}.</Text></Section>
      <Group>
        <LinkRow title="What we keep about you" onPress={() => router.push('/settings/data')} />
        <LinkRow title="Contact us" onPress={() => router.push('/settings/support')} last />
      </Group>
      <Note>Amruni supports your wellbeing. It does not diagnose, and it is not an emergency service.</Note>
      <Text variant="bodySm" color="inkSubtle" align="center">{`Harmony Bliss by Amruni · version ${Constants.expoConfig?.version ?? '1.0'}`}</Text>
    </Page>
  );
}
