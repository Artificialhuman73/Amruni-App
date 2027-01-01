import { useEffect, useRef, useState, type ComponentRef, type ComponentType, type ReactNode, type Ref } from 'react';
import { StyleSheet, TextInput, View, useWindowDimensions, type KeyboardTypeOptions, type StyleProp, type TextInputProps, type ViewStyle } from 'react-native';
import Animated, { interpolateColor, useAnimatedStyle, useSharedValue, withSpring, withTiming } from 'react-native-reanimated';
import { useTheme } from '@/theme/ThemeProvider';
import { motion, radius, spring } from '@/theme/tokens';
import { fam } from '@/theme/type';
import { tap } from '@/lib/haptics';
import { useSpoken, useTr } from '@/lib/i18n';
import { Press } from './Press';
import { Text } from './Text';
import { Check } from './icons';

/* ─────────────────────────────────── Switch ───────────────────────────────── */

/** Material 3 switch, 52 × 32, brand-coloured. Used for every consent and setting. */
export function Switch({ value, onChange, label, disabled }: { value: boolean; onChange: (v: boolean) => void; label: string; disabled?: boolean }) {
  const { c } = useTheme();
  const tr = useTr();
  const p = useSharedValue(value ? 1 : 0);
  useEffect(() => { p.value = withTiming(value ? 1 : 0, { duration: motion.base, easing: motion.expo }); }, [value, p]);
  const track = useAnimatedStyle(() => ({ backgroundColor: interpolateColor(p.value, [0, 1], [c.borderStrong, c.brand]) }));
  const thumb = useAnimatedStyle(() => ({ transform: [{ translateX: 4 + p.value * 20 }], backgroundColor: p.value > 0.5 ? c.onBrand : '#FFFFFF' }));
  return (
    <Press
      accessibilityRole="switch"
      accessibilityLabel={tr(label)}
      accessibilityState={{ checked: value, disabled }}
      disabled={disabled}
      hitSlop={8}
      onPress={() => { tap(); onChange(!value); }}
      style={{ opacity: disabled ? 0.5 : 1 }}
    >
      <Animated.View style={[styles.track, track]}>
        <Animated.View style={[styles.thumb, thumb]} />
      </Animated.View>
    </Press>
  );
}

/* ──────────────────────────────────── Chip ────────────────────────────────── */

type ChipProps = {
  label: string;
  selected?: boolean;
  onPress?: () => void;
  /** `filter` selects to ink (a category row); `choice` selects to brand (a pick). `mood` takes literal colours. */
  kind?: 'filter' | 'choice' | 'mood';
  icon?: ComponentType<{ size?: number; color?: string }>;
  selectedBg?: string;
  idleBg?: string;
  fg?: string;
  selectedFg?: string;
  style?: StyleProp<ViewStyle>;
  /** What it is to a screen reader: one of a set, one of many, or a plain button. */
  role?: 'button' | 'radio' | 'checkbox';
};

export function Chip({ label, selected, onPress, kind = 'choice', icon: Icon, selectedBg, idleBg, fg, selectedFg, style, role = 'button' }: ChipProps) {
  const { c } = useTheme();
  const tr = useTr();
  const on = kind === 'filter' ? c.ink : kind === 'choice' ? c.brand : selectedBg ?? c.brand;
  const onText = kind === 'filter' ? c.bg : kind === 'choice' ? c.onBrand : selectedFg ?? '#FFFFFF';
  const idle = idleBg ?? c.surface;
  const idleText = fg ?? (kind === 'mood' ? c.ink : c.inkMuted);
  const border = selected ? on : kind === 'mood' ? 'transparent' : c.borderStrong;
  return (
    <Press to={0.96}
      hitSlop={{ top: 4, bottom: 4 }}
      accessibilityRole={role}
      accessibilityLabel={tr(label)}
      accessibilityState={role === 'button' ? { selected: !!selected } : { checked: !!selected }}
      onPress={() => { tap(); onPress?.(); }}
      android_ripple={{ color: c.brandWash }}
      style={[styles.chip, { backgroundColor: selected ? on : idle, borderColor: border }, style]}
    >
      {Icon ? <Icon size={15} color={selected ? onText : idleText} /> : null}
      <Text variant="label" weight={selected ? 'bold' : 'semi'} style={{ color: selected ? onText : idleText, fontSize: 13.5 }}>{label}</Text>
    </Press>
  );
}

/* ──────────────────────────────────── Field ───────────────────────────────── */

export type InputRef = ComponentRef<typeof TextInput>;

type FieldProps = Omit<TextInputProps, 'style'> & {
  label?: string;
  hint?: string;
  error?: string | null;
  prefix?: ReactNode;
  suffix?: ReactNode;
  multiline?: boolean;
  keyboardType?: KeyboardTypeOptions;
  height?: number;
  style?: StyleProp<ViewStyle>;
  mono?: boolean;
  inputRef?: Ref<InputRef>;
};

/** Labelled field with the design's focus ring: 1.5 dp rose outline and a soft wash. */
export function Field({ label, hint, error, prefix, suffix, multiline, height, style, mono, inputRef, onFocus, onBlur, ...rest }: FieldProps) {
  const { c } = useTheme();
  const [focused, setFocused] = useState(false);
  const tr = useTr();
  const h = height ?? (multiline ? 96 : 52);
  return (
    <View style={[{ gap: 6 }, style]}>
      {label ? <Text variant="label" color="inkMuted" style={{ color: c.onBrandSoft }}>{label}</Text> : null}
      <View
        style={[
          styles.field,
          {
            minHeight: h, backgroundColor: c.surface, borderColor: error ? c.emergency : focused ? c.brandMid : c.borderStrong,
            borderWidth: 1.5, alignItems: multiline ? 'flex-start' : 'center', paddingVertical: multiline ? 12 : 0,
          },
        ]}
      >
        {prefix}
        <TextInput
          ref={inputRef}
          accessibilityHint={error ? tr(error) : undefined}
          placeholderTextColor={c.inkSubtle}
          cursorColor={c.brand}
          selectionColor={c.brandWash}
          multiline={multiline}
          textAlignVertical={multiline ? 'top' : 'center'}
          onFocus={(e) => { setFocused(true); onFocus?.(e); }}
          onBlur={(e) => { setFocused(false); onBlur?.(e); }}
          style={{ flex: 1, color: c.ink, fontFamily: mono ? fam.sansMedium : fam.sansMedium, fontSize: 16, padding: 0, minHeight: multiline ? h - 24 : undefined, letterSpacing: mono ? 0.6 : 0 }}
          {...rest}
          accessibilityLabel={rest.accessibilityLabel ?? label ? tr(rest.accessibilityLabel ?? label ?? '') : undefined}
          placeholder={rest.placeholder ? tr(rest.placeholder) : undefined}
        />
        {suffix}
      </View>
      {error ? <Text variant="bodySm" color="alert" accessibilityLiveRegion="polite">{error}</Text> : hint ? <Text variant="labelSm" color="inkSubtle" weight="regular">{hint}</Text> : null}
    </View>
  );
}

/* ────────────────────────────────── Segmented ─────────────────────────────── */

export function Segmented<T extends string>({ options, value, onChange, label }: { options: { id: T; label: string }[]; value: T | null; onChange: (v: T) => void; label?: string }) {
  const { c } = useTheme();
  const [w, setW] = useState(0);
  // Room follows the length of the words, so "Homeopathy" is not squeezed into a "Yoga" sized slot.
  const weight = options.map((o) => 5 + o.label.length);
  const unit = w ? (w - 8 - 4 * (options.length - 1)) / weight.reduce((n, x) => n + x, 0) : 0;
  // With large text a word would break in half, so the choices stack two by two instead.
  const say = useSpoken();
  const { fontScale } = useWindowDimensions();
  const stacked = unit > 0 && options.some((o, i) => Math.max(...o.label.split(' ').map((x) => x.length)) * 7.6 * fontScale + 6 > weight[i] * unit);
  const index = options.findIndex((o) => o.id === value);
  const left = index < 0 ? 0 : weight.slice(0, index).reduce((n, x) => n + x * unit + 4, 0);
  const wide = index < 0 ? 0 : weight[index] * unit;
  const x = useSharedValue(0);
  const thick = useSharedValue(0);
  const placed = useRef(false);
  useEffect(() => {
    if (!wide) return;
    if (placed.current) { x.value = withSpring(left, spring.settle); thick.value = withSpring(wide, spring.settle); } else { x.value = left; thick.value = wide; placed.current = true; }
  }, [left, wide, x, thick]);
  const thumb = useAnimatedStyle(() => ({ width: thick.value, transform: [{ translateX: x.value }] }));
  return (
    <View accessibilityRole="tablist" accessibilityLabel={label ? say(label) : undefined} onLayout={(e) => setW(e.nativeEvent.layout.width)}
      style={{ flexDirection: 'row', flexWrap: stacked ? 'wrap' : 'nowrap', gap: 4, padding: 4, backgroundColor: c.surface2, borderRadius: 22 }}>
      {wide && !stacked ? <Animated.View pointerEvents="none" style={[{ position: 'absolute', top: 4, bottom: 4, left: 4, borderRadius: 18, backgroundColor: c.surface }, thumb]} /> : null}
      {options.map((o, i) => {
        const on = o.id === value;
        return (
          <Press
            // A new key, because a changed flex size is not laid out again on a view that is already there.
            key={`${o.id}${stacked ? ' stacked' : ''}`}
            accessibilityRole="tab"
            accessibilityState={{ selected: on }}
            hitSlop={{ top: 6, bottom: 6 }}
            onPress={() => { if (!on) { tap(); onChange(o.id); } }}
            style={{ flexGrow: stacked ? 1 : weight[i], flexBasis: stacked ? '45%' : 0, minHeight: 40, paddingHorizontal: 2, paddingVertical: 6, alignItems: 'center', justifyContent: 'center', borderRadius: 18, backgroundColor: stacked && on ? c.surface : undefined }}
          >
            <Text variant="label" weight={on ? 'bold' : 'semi'} align="center" color={on ? 'ink' : 'inkMuted'} style={{ fontSize: 13.5 }}>{o.label}</Text>
          </Press>
        );
      })}
    </View>
  );
}

/* ──────────────────────────────── Checkbox / Radio ────────────────────────── */

export function Radio({ selected }: { selected: boolean }) {
  const { c } = useTheme();
  return (
    <View style={{ width: 22, height: 22, borderRadius: 11, borderWidth: selected ? 7 : 1.5, borderColor: selected ? c.brand : c.borderStrong, backgroundColor: c.surface }} />
  );
}

/**
 * The colour is painted by the box itself and the border keeps its width, so the
 * fill always reaches the rounded corners. A separate layer that grows into place
 * left a pale gap at the edge, and could stop part of the way.
 */
export function Checkbox({ checked, color }: { checked: boolean; color?: string }) {
  const { c } = useTheme();
  const on = color ?? c.brand;
  return (
    <View style={{ width: 24, height: 24, borderRadius: 7, borderWidth: 2, borderColor: checked ? on : c.borderStrong, backgroundColor: checked ? on : c.surface, alignItems: 'center', justifyContent: 'center' }}>
      {checked ? <Check size={16} color={color ? '#FFFFFF' : c.onBrand} strokeWidth={3} /> : null}
    </View>
  );
}

/** Row used inside a Group: title, optional value line, trailing control. */
export function ListRow({ title, value, trailing, onPress, last, destructive, leading, minHeight = 56 }: {
  title: string; value?: string | null; trailing?: ReactNode; onPress?: () => void; last?: boolean; destructive?: boolean; leading?: ReactNode; minHeight?: number;
}) {
  const say = useSpoken();
  const { c } = useTheme();
  const body = (
    <View style={[styles.row, { minHeight, borderBottomColor: c.divider, borderBottomWidth: last ? 0 : StyleSheet.hairlineWidth * 2 }]}>
      {leading}
      <View style={{ flex: 1 }}>
        <Text variant="body" weight="semi" color={destructive ? 'alert' : 'ink'}>{title}</Text>
        {value ? <Text variant="bodySm" color="inkSubtle">{value}</Text> : null}
      </View>
      {trailing}
    </View>
  );
  if (!onPress) return body;
  return (
    <Press accessibilityRole="button" style={{ borderRadius: 14, overflow: 'hidden' }} accessibilityLabel={say(value ? `${title}. ${value}` : title)} onPress={() => { tap(); onPress(); }} android_ripple={{ color: c.brandWash }}>
      {body}
    </Press>
  );
}

const styles = StyleSheet.create({
  track: { width: 52, height: 32, borderRadius: 16, justifyContent: 'center' },
  thumb: { position: 'absolute', height: 24, width: 24, borderRadius: 12, shadowColor: '#000', shadowOpacity: 0.2, shadowRadius: 2, shadowOffset: { width: 0, height: 1 }, elevation: 2 },
  chip: { minHeight: 40, paddingHorizontal: 14, borderRadius: radius.full, borderWidth: 1.5, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6 },
  field: { flexDirection: 'row', gap: 12, paddingHorizontal: 16, borderRadius: 14 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 6 },
});
