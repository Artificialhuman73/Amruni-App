import { View } from 'react-native';
import { IconButton } from '@/ui/IconButton';
import { Text } from '@/ui/Text';
import { Minus, Plus, Trash2 } from '@/ui/icons';
import { tap } from '@/lib/haptics';
import { useTheme } from '@/theme/ThemeProvider';
import { useTr } from '@/lib/i18n';
export function Qty({ value, max, name, onChange }: { value: number; max: number; name: string; onChange: (n: number) => void }) {
  const tr = useTr();
  const { c } = useTheme();
  const top = Math.min(10, max);
  return (
    <View accessibilityLabel={`${value} of ${name}`} style={{ flexDirection: 'row', alignItems: 'center', borderRadius: 24, borderWidth: 1, borderColor: c.border, backgroundColor: c.surface }}>
      <IconButton icon={value <= 1 ? Trash2 : Minus} size={18} label={value <= 1 ? tr('Remove {who}', { who: name }) : `One less ${name}`} onPress={() => { tap(); onChange(value - 1); }} />
      <Text variant="body" weight="bold" align="center" style={{ minWidth: 22 }} accessibilityLiveRegion="polite">{String(value)}</Text>
      <IconButton icon={Plus} size={18} label={`One more ${name}`} disabled={value >= top} onPress={() => { tap(); onChange(value + 1); }} />
    </View>
  );
}
