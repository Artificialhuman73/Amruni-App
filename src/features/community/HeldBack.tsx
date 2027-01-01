import { openExternal } from '@/lib/openExternal';
import { useState } from 'react';
import { View } from 'react-native';
import { useRouter } from 'expo-router';
import { Button } from '@/ui/Button';
import { Sheet } from '@/ui/Sheet';
import { Text } from '@/ui/Text';
import type { Held } from '@/services/endpoints';
import { Phone } from '@/ui/icons';

/** Shown when a post is held back. For words about ending a life, the person who wrote them matters more than the post. */
export function HeldBack({ why, onClose }: { why: Held | null; onClose: () => void }) {
  const router = useRouter();
  // Kept while the sheet slides away, so its words do not change on the way out.
  const [last, setLast] = useState<Held>('care');
  if (why && why !== last) setLast(why);
  if (last === 'unkind') return (
    <Sheet visible={!!why} onClose={onClose} title="Not posted">
      <View style={{ gap: 16 }}>
        <Text variant="body">This could hurt whoever reads it. Swearing about your own day is fine here, but not at each other.</Text>
        <Button label="Got it" onPress={onClose} />
        <Button label="Having a hard time? Call 14416" icon={Phone} variant="text" size="md" onPress={() => void openExternal('tel:14416')} />
      </View>
    </Sheet>
  );
  return (
    <Sheet visible={!!why} onClose={onClose} title="We held this one back">
      <View style={{ gap: 12 }}>
        <Text variant="body">Some of these words are about ending a life, so we did not post them. If that is how you feel, please talk to someone now. You deserve help today.</Text>
        <Button label="Call Tele-MANAS, 14416" icon={Phone} onPress={() => void openExternal('tel:14416')} />
        <Button label="In danger right now? Call 112" variant="dangerSoft" size="md" onPress={() => void openExternal('tel:112')} />
        <Button label="See all support" variant="text" size="md" onPress={() => { onClose(); router.navigate('/(app)/(tabs)/help'); }} />
        <Text variant="bodySm" color="inkMuted">Tele-MANAS is free and open all day and night. Your words are still here if you want to change them.</Text>
      </View>
    </Sheet>
  );
}
