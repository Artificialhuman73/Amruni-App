import { View } from 'react-native';
import { Image } from 'expo-image';
import { useApp } from '@/store/app';
import { useTheme } from '@/theme/ThemeProvider';
import { Text } from '@/ui/Text';

/** The person's own picture, or their initial. */
export function PhotoAvatar({ size = 48 }: { size?: number }) {
  const { c } = useTheme();
  const photo = useApp((s) => s.profile.photo);
  const name = useApp((s) => s.user.name);
  return (
    <View style={{ width: size, height: size, borderRadius: size / 2, backgroundColor: c.brandSoft, alignItems: 'center', justifyContent: 'center', overflow: 'hidden' }}>
      {photo ? <Image source={{ uri: photo }} style={{ width: size, height: size }} contentFit="cover" transition={150} accessibilityLabel="Your photo" />
        : <Text variant="title" color="brand" style={{ fontSize: size * 0.38, lineHeight: size * 0.5 }}>{(name || 'A')[0].toUpperCase()}</Text>}
    </View>
  );
}
