import { View } from 'react-native';
import { Baby, Brain, Droplet, Flame, Package, Users } from '@/ui/icons';
import { useTone, type Tone } from '@/ui/Rows';
/** Until the clinic sends photographs, each category has its own drawing on its own ground. */
const LOOK: Record<string, [typeof Baby, Tone]> = { 'Period care': [Droplet, 'brand'], Menopause: [Flame, 'warning'], Postpartum: [Baby, 'mauve'], 'Mental wellness': [Brain, 'sky'], Corporate: [Users, 'success'] };
export function KitArt({ category, size = 76 }: { category: string; size?: number }) {
  const [Icon, tone] = LOOK[category] ?? [Package, 'neutral'];
  const [bg, fg] = useTone(tone);
  return <View style={{ width: size, height: size, borderRadius: size * 0.22, backgroundColor: bg, alignItems: 'center', justifyContent: 'center' }}><Icon size={size * 0.42} color={fg} strokeWidth={1.5} /></View>;
}
