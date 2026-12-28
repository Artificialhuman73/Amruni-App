import { View } from 'react-native';
import type { ComponentType, ReactNode } from 'react';
import { ListRow, Switch } from './Controls';
import { ChevronRight } from './icons';
import { Text } from './Text';
import { useTheme } from '@/theme/ThemeProvider';

type IconT = ComponentType<{ size?: number; color?: string; strokeWidth?: number }>;
export type Tone = 'brand' | 'sky' | 'mauve' | 'success' | 'warning' | 'neutral';

export function useTone(tone: Tone): [string, string] {
  const { c } = useTheme();
  return ({ brand: [c.brandSoft, c.brand], sky: [c.skySoft, c.sky], mauve: [c.mauveSoft, c.mauve], success: [c.successSoft, c.success], warning: [c.warningSoft, c.warning], neutral: [c.surface2, c.inkMuted] } as Record<Tone, [string, string]>)[tone];
}

export function IconTile({ icon: Icon, tone = 'neutral', size = 40 }: { icon: IconT; tone?: Tone; size?: number }) {
  const [bg, fg] = useTone(tone);
  return <View style={{ width: size, height: size, borderRadius: size * 0.3, backgroundColor: bg, alignItems: 'center', justifyContent: 'center' }}><Icon size={size * 0.48} color={fg} strokeWidth={1.9} /></View>;
}

/** A row that goes somewhere. */
export function LinkRow({ icon, tone, title, value, onPress, last, end }: { icon?: IconT; tone?: Tone; title: string; value?: string | null; onPress: () => void; last?: boolean; end?: ReactNode }) {
  const { c } = useTheme();
  return (
    <ListRow title={title} value={value ?? undefined} onPress={onPress} last={last} minHeight={value ? 64 : 56}
      leading={icon ? <IconTile icon={icon} tone={tone} /> : undefined}
      trailing={end ?? <ChevronRight size={18} color={c.inkSubtle} />} />
  );
}

export function SwitchRow({ title, desc, value, onChange, last, disabled }: { title: string; desc?: string; value: boolean; onChange: (v: boolean) => void; last?: boolean; disabled?: boolean }) {
  const { c } = useTheme();
  return (
    <View style={{ minHeight: 60, flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 10, borderBottomWidth: last ? 0 : 1, borderBottomColor: c.divider }}>
      <View style={{ flex: 1 }}>
        <Text variant="body" weight="semi">{title}</Text>
        {desc ? <Text variant="bodySm" color="inkSubtle" style={{ marginTop: 1 }}>{desc}</Text> : null}
      </View>
      <Switch label={title} value={value} onChange={onChange} disabled={disabled} />
    </View>
  );
}

/** A label and what it is worth, in a receipt or a summary. */
export function Pair({ label, value, strong }: { label: string; value?: ReactNode; strong?: boolean }) {
  if (value == null || value === '') return null;
  return (
    <View style={{ flexDirection: 'row', gap: 16, justifyContent: 'space-between', paddingVertical: 5 }}>
      <Text variant="bodySm" color="inkMuted" style={{ flexShrink: 0 }}>{label}</Text>
      {typeof value === 'string' || typeof value === 'number' ? <Text variant={strong ? 'body' : 'bodySm'} weight={strong ? 'bold' : 'semi'} align="right" style={{ flex: 1 }}>{String(value)}</Text> : value}
    </View>
  );
}

/** A quiet note: what this is and is not. */
export function Note({ children, tone = 'neutral', icon: Icon }: { children: ReactNode; tone?: 'neutral' | 'warning' | 'brand'; icon?: IconT }) {
  const { c } = useTheme();
  const [bg, fg] = tone === 'warning' ? [c.warningBg, c.warningInk] : tone === 'brand' ? [c.brandSoft, c.onBrandSoft] : [c.surface2, c.inkMuted];
  return (
    <View style={{ flexDirection: 'row', gap: 10, padding: 14, borderRadius: 14, backgroundColor: bg }}>
      {Icon ? <Icon size={18} color={fg} strokeWidth={2} /> : null}
      <Text variant="bodySm" style={{ flex: 1, color: fg }}>{children}</Text>
    </View>
  );
}
