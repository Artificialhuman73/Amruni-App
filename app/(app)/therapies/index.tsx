import { View } from 'react-native';
import { useRouter } from 'expo-router';
import { Page } from '@/ui/Page';
import { Text } from '@/ui/Text';
import { Card } from '@/ui/Surface';
import { IconTile, Note, type Tone } from '@/ui/Rows';
import { ChevronRight, Droplet, Flower2, Leaf, Wind } from '@/ui/icons';
import { THERAPIES } from '@/data/therapies';
import { useTheme } from '@/theme/ThemeProvider';

export const LOOKS: Record<string, [typeof Leaf, Tone]> = { yoga: [Flower2, 'brand'], reiki: [Wind, 'mauve'], ayurveda: [Leaf, 'success'], homeopathy: [Droplet, 'sky'] };
export default function Therapies() {
  const router = useRouter();
  const { c } = useTheme();
  return (
    <Page title="Holistic wellness" intro="Relax. Breathe. Reconnect with yourself.">
      <View style={{ gap: 12 }}>
        {THERAPIES.map((t) => (
          <Card key={t.id} padded={18} onPress={() => router.push({ pathname: '/therapies/[id]', params: { id: t.id } })} label={`${t.name}. ${t.line}`}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 16 }}>
              <IconTile icon={LOOKS[t.id][0]} tone={LOOKS[t.id][1]} size={56} />
              <View style={{ flex: 1 }}><Text variant="title">{t.name}</Text><Text variant="body" color="inkMuted">{t.line}</Text></View>
              <ChevronRight size={18} color={c.inkSubtle} />
            </View>
          </Card>
        ))}
      </View>
      <Note>These sit beside medical care. They do not replace a diagnosis, a doctor or a prescribed medicine.</Note>
    </Page>
  );
}
