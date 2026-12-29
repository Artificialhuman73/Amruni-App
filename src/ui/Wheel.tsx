import { memo, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { PixelRatio, Pressable, View, type AccessibilityActionEvent } from 'react-native';
import Animated, { interpolate, Extrapolation, useAnimatedRef, useAnimatedScrollHandler, useAnimatedStyle, useReducedMotion, useSharedValue, type SharedValue } from 'react-native-reanimated';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import { scheduleOnRN } from 'react-native-worklets';
import { useTheme } from '@/theme/ThemeProvider';
import { fam } from '@/theme/type';
import { useTr } from '@/lib/i18n';
import { tap } from '@/lib/haptics';
import { SheetDrag } from './hold';

/** Whole device pixels: Android snaps in whole pixels, and half a pixel a row drifts by a row over a century of years. */
export const ROW = PixelRatio.roundToNearestPixel(44);
const SHOWN = 5;
export const WHEEL_H = ROW * SHOWN;

/** One row on the drum: it tilts away and fades as it leaves the middle. */
const Row = memo(function Row({ label, i, y, flat, onPress, align }: { label: string; i: number; y: SharedValue<number>; flat: boolean; onPress: (i: number) => void; align: 'center' | 'left' | 'right' }) {
  const { c } = useTheme();
  const a = useAnimatedStyle(() => {
    const off = i - y.value / ROW;
    if (Math.abs(off) > 4) return { opacity: 0, transform: [{ perspective: 600 }, { rotateX: '0deg' }, { scale: 1 }] };
    const d = Math.abs(off);
    return {
      opacity: interpolate(d, [0, 1, 2, 3], [1, 0.45, 0.2, 0], Extrapolation.CLAMP),
      transform: [{ perspective: 600 }, { rotateX: flat ? '0deg' : `${interpolate(off, [-3, 3], [62, -62], Extrapolation.CLAMP)}deg` }, { scale: interpolate(d, [0, 1, 2], [1, 0.94, 0.86], Extrapolation.CLAMP) }],
    };
  });
  return (
    <Pressable onPress={() => onPress(i)} importantForAccessibility="no" accessible={false} style={{ height: ROW, justifyContent: 'center' }}>
      <Animated.Text maxFontSizeMultiplier={1.2} numberOfLines={1} style={[{ fontFamily: fam.sansSemi, fontSize: 20, lineHeight: 28, color: c.ink, textAlign: align, fontVariant: ['tabular-nums'] }, a]}>{label}</Animated.Text>
    </Pressable>
  );
});

/**
 * A rolling column, the way a phone sets a time: it tracks the finger, carries
 * the flick, settles on a row, and ticks once for each row that passes. TalkBack
 * and VoiceOver see one adjustable control and swipe up or down to change it.
 */
export function Wheel({ items, index, onIndex, label, flex = 1, align = 'center' }: {
  items: string[]; index: number; onIndex: (i: number) => void; label: string; flex?: number; align?: 'center' | 'left' | 'right';
}) {
  const tr = useTr();
  const reduce = useReducedMotion();
  const drag = useContext(SheetDrag);
  const mine = useMemo(() => (drag ? Gesture.Native().blocksExternalGesture(drag) : null), [drag]);
  const ref = useAnimatedRef<Animated.ScrollView>();
  const y = useSharedValue(index * ROW);
  const last = useSharedValue(index);
  const at = useRef(index);
  const [start] = useState(index);

  // Moved from outside (31 becomes 30 in a shorter month): follow.
  useEffect(() => {
    if (at.current === index) return;
    at.current = index;
    ref.current?.scrollTo({ y: index * ROW, animated: !reduce });
  }, [index, reduce, ref]);

  const settle = useCallback((offset: number) => {
    const i = Math.max(0, Math.min(items.length - 1, Math.round(offset / ROW)));
    at.current = i;
    onIndex(i);
  }, [items.length, onIndex]);
  const go = useCallback((i: number) => {
    const to = Math.max(0, Math.min(items.length - 1, i));
    ref.current?.scrollTo({ y: to * ROW, animated: !reduce });
    at.current = to;
    onIndex(to);
  }, [items.length, onIndex, reduce, ref]);

  const onScroll = useAnimatedScrollHandler((e) => {
    y.value = e.contentOffset.y;
    const i = Math.round(e.contentOffset.y / ROW);
    if (i !== last.value) { last.value = i; scheduleOnRN(tap); }
  });

  const column = (
    <Animated.ScrollView
      ref={ref}
      nestedScrollEnabled
      showsVerticalScrollIndicator={false}
      snapToInterval={ROW}
      decelerationRate="fast"
      overScrollMode="never"
      contentOffset={{ x: 0, y: start * ROW }}
      contentContainerStyle={{ paddingVertical: ROW * 2 }}
      onScroll={onScroll}
      scrollEventThrottle={16}
      onMomentumScrollEnd={(e) => settle(e.nativeEvent.contentOffset.y)}
      onScrollEndDrag={(e) => { if (Math.abs(e.nativeEvent.velocity?.y ?? 0) < 0.05) settle(e.nativeEvent.contentOffset.y); }}
    >
      {items.map((t, i) => <Row key={t} label={t} i={i} y={y} flat={reduce} onPress={go} align={align} />)}
    </Animated.ScrollView>
  );
  return (
    <View
      style={{ flex, height: WHEEL_H }}
      accessible accessibilityRole="adjustable" accessibilityLabel={tr(label)} accessibilityValue={{ text: items[index] }}
      accessibilityActions={[{ name: 'increment' }, { name: 'decrement' }]}
      onAccessibilityAction={(e: AccessibilityActionEvent) => go(index + (e.nativeEvent.actionName === 'increment' ? 1 : -1))}
    >
      {mine ? <GestureDetector gesture={mine}>{column}</GestureDetector> : column}
    </View>
  );
}
