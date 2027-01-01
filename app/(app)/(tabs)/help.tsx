import { openExternal } from '@/lib/openExternal';
import { View } from 'react-native';
import { useRouter } from 'expo-router';
import { Screen } from '@/ui/Screen';
import { Section } from '@/ui/Page';
import { Text } from '@/ui/Text';
import { Button } from '@/ui/Button';
import { Group } from '@/ui/Surface';
import { LinkRow, Note } from '@/ui/Rows';
import { BookOpen, ClipboardList, Globe, HandHeart, Lock, MessageCircle, Phone, User, Wind } from '@/ui/icons';
import { useScreenings } from '@/features/queries';
import { fmt, dayFrom } from '@/lib/dates';
import { usePrivateScreen } from '@/lib/privacy';
import { useWho } from '@/lib/who';

const call = (n: string) => () => void openExternal(`tel:${n}`);

/** A human voice first, scores second. Blocked from screenshots, and nothing here shows on Home or in a notification. */
export default function Help() {
  usePrivateScreen();
  const router = useRouter();
  const who = useWho();
  const last = (useScreenings().data ?? []).map((x) => x.createdAt).sort().pop();
  const ink = '#FBEFF4';
  return (
    <Screen tabbed>
      <View style={{ gap: 26, paddingTop: 12 }}>
        <Text variant="headline" accessibilityRole="header">You are not alone</Text>
        <View style={{ borderRadius: 26, padding: 22, backgroundColor: '#3A1828' }}>
          <Text variant="headline" style={{ color: ink, fontSize: 25, lineHeight: 31 }}>Talk to someone now</Text>
          <Text variant="body" style={{ color: '#E3CDD7', marginTop: 6 }}>Tele-MANAS is free and open day and night, in Kannada, English and more.</Text>
          <View style={{ gap: 10, marginTop: 20 }}>
            <Button label="Call 14416" icon={Phone} bg={ink} fg="#3A1828" onPress={call('14416')} />
            <Button label="In danger? Call 112" size="md" variant="outlined" bg="transparent" fg={ink} style={{ borderColor: '#8A6274' }} onPress={call('112')} />
          </View>
        </View>
        <Section title="Talk it through">
          <Group>
            <LinkRow icon={MessageCircle} tone="mauve" title="Free counselling" value="Samadhana Center, by video or chat" onPress={() => router.push('/samadhana')} />
            <LinkRow icon={User} tone="sky" title="Psychiatric consultation" value="See a mental health doctor" onPress={() => router.navigate({ pathname: '/(app)/(tabs)/consult', params: { spec: 'Mental Health' } })} />
            <LinkRow icon={HandHeart} tone="brand" title="Community" value="People who have been there" onPress={() => router.push('/community')} last />
          </Group>
        </Section>
        <Group>
          <LinkRow icon={Wind} tone="success" title="Breathe with a flower" value="Ten slow breaths, under two minutes" onPress={() => router.push('/breathe')} last />
        </Group>
        <Section title="Understand how you feel">
          <Group>
            <LinkRow icon={ClipboardList} tone="brand" title="Self-checks" value={last ? `Last one on ${fmt(dayFrom(last), { day: 'numeric', month: 'short' })}` : 'Mood, worry, stress and more'} onPress={() => router.push('/checks')} />
            <LinkRow icon={BookOpen} tone="sky" title="Is it sadness, or depression?" value="3 minutes to read" onPress={() => router.push({ pathname: '/learn/[id]', params: { id: 'low-mood' } })} last />
          </Group>
        </Section>
        <Section title="More helplines">
          <Group>
            <LinkRow icon={Phone} title="Vandrevala Foundation" value="9999 666 555, day and night" onPress={call('+919999666555')} />
            <LinkRow icon={Phone} title="NIMHANS" value="080 4611 0007" onPress={call('08046110007')} />
            {who.gender !== 'male' ? <LinkRow icon={Phone} title="Women's helpline" value="181, if you are not safe at home" onPress={call('181')} /> : null}
            <LinkRow icon={Phone} title="Childline" value="1098, for anyone under 18" onPress={call('1098')} />
            <LinkRow icon={Globe} title="NIMHANS website" value="Opens in your browser" onPress={() => void openExternal('https://nimhans.ac.in')} last />
          </Group>
        </Section>
        <Note icon={Lock}>Nothing you do here shows on Home or in a notification.</Note>
      </View>
    </Screen>
  );
}
