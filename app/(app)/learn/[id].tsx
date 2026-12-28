import { Linking, Share, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Page } from '@/ui/Page';
import { Text } from '@/ui/Text';
import { Button } from '@/ui/Button';
import { IconButton } from '@/ui/IconButton';
import { EmptyState, Loading } from '@/ui/Feedback';
import { Note } from '@/ui/Rows';
import { BookOpen, Share2 } from '@/ui/icons';
import { blocks } from '@/data/learn';
import { useReading } from '@/features/learn/reading';
import { fmt } from '@/lib/dates';
import { useTheme } from '@/theme/ThemeProvider';

export default function ReadPage() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const { c } = useTheme();
  const { find, loading } = useReading();
  const a = find(id);
  if (!a) return <Page title="">{loading ? <Loading /> : <EmptyState icon={BookOpen} title="This page has moved" action="See all reading" onAction={() => router.replace('/learn')} />}</Page>;
  const by = [a.author ? `By ${a.author}` : null, a.reviewer ? `reviewed by ${a.reviewer}${a.reviewedOn ? ` on ${fmt(a.reviewedOn, { day: 'numeric', month: 'short', year: 'numeric' })}` : ''}` : null, a.minutes ? `${a.minutes} min` : null].filter(Boolean).join(' · ');
  return (
    <Page title={a.title} intro={by} right={<IconButton icon={Share2} label="Share this" onPress={() => void Share.share({ message: `${a.title}\n\n${(a.body ?? a.summary ?? '').replace(/^# /gm, '').replace(/^- /gm, '• ')}\n\nFrom Amruni Wellness. General information, not medical advice.` })} />}
      footer={<Button label="Find who can help" onPress={() => router.push('/triage')} />}>
      {!a.reviewer ? <Note tone="warning">Not yet reviewed by a clinician. General information only.</Note> : null}
      <View style={{ gap: 12 }}>
        {blocks(a.body ?? a.summary ?? '').map((b, i) => b.kind === 'h' ? <Text key={i} variant="title" accessibilityRole="header" style={{ marginTop: 12 }}>{b.text}</Text>
          : b.kind === 'li' ? <View key={i} style={{ flexDirection: 'row', gap: 12 }}><View style={{ width: 6, height: 6, borderRadius: 3, backgroundColor: c.brand, marginTop: 11 }} /><Text variant="bodyLg" style={{ flex: 1 }}>{b.text}</Text></View>
            : <Text key={i} variant="bodyLg">{b.text}</Text>)}
      </View>
      {a.url ? <Button label="Open the source" variant="tonal" size="md" onPress={() => void Linking.openURL(a.url!)} /> : null}
    </Page>
  );
}
