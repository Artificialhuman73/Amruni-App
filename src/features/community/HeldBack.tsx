import { Linking, View } from 'react-native';
import { useRouter } from 'expo-router';
import { Button } from '@/ui/Button';
import { Sheet } from '@/ui/Sheet';
import { Text } from '@/ui/Text';
import { Phone } from '@/ui/icons';

/** Shown when the safety check holds a post back. The person who wrote it matters more than the post. */
export function HeldBack({ visible, onClose }: { visible: boolean; onClose: () => void }) {
  const router = useRouter();
  return (
    <Sheet visible={visible} onClose={onClose} title="We held this one back">
      <View style={{ gap: 12 }}>
        <Text variant="body">Some of these words are about ending a life, so we did not post them. If that is how you feel, please talk to someone now. You deserve help today.</Text>
        <Button label="Call Tele-MANAS, 14416" icon={Phone} onPress={() => void Linking.openURL('tel:14416')} />
        <Button label="In danger right now? Call 112" variant="dangerSoft" size="md" onPress={() => void Linking.openURL('tel:112')} />
        <Button label="See all support" variant="text" size="md" onPress={() => { onClose(); router.navigate('/(app)/(tabs)/help'); }} />
        <Text variant="bodySm" color="inkMuted">Tele-MANAS is free and open all day and night. Your words are still here if you want to change them.</Text>
      </View>
    </Sheet>
  );
}
