import { useEffect, useState, type ReactNode } from 'react';
import { useLocked } from '@/lib/lock';
import { BackHandler, KeyboardAvoidingView, Modal, Pressable, StyleSheet, View, type ViewProps } from 'react-native';
import Animated, { useAnimatedScrollHandler, useAnimatedStyle, useReducedMotion, useSharedValue, withSpring, withTiming } from 'react-native-reanimated';
import { Gesture, GestureDetector, GestureHandlerRootView } from 'react-native-gesture-handler';
import { scheduleOnRN } from 'react-native-worklets';
import { useTheme } from '@/theme/ThemeProvider';
import { motion, radius, shadow, spring } from '@/theme/tokens';
import { SnackbarProvider, useSnackbar } from './Snackbar';
import { LockCover } from './LockCover';
import { SheetHold } from './hold';
import { Text } from './Text';
import { useLayout } from './layout';

type Props = {
  visible: boolean;
  onClose: () => void;
  title?: string;
  children: ReactNode;
  /** Max height as a fraction of the window. */
  max?: number;
  /** Colours for a sheet that belongs to a mood field. */
  bg?: string;
  /** Off for content that manages its own scrolling (a web view). */
  scroll?: boolean;
  /** Pinned under the scrolling content: the one action the sheet is for. */
  footer?: ReactNode;
};

/** iOS refuses to open one window while another is still closing, so a sheet waits for its turn. */
let closing = 0;
const waiting = new Set<() => void>();
const hold = () => { closing += 1; let done = false; return () => { if (done) return; done = true; closing -= 1; if (!closing) waiting.forEach((go) => go()); }; };

const project = (v: number) => { 'worklet'; return (v / 1000) * 0.99 / (1 - 0.99); };
const rubber = (over: number, dim: number) => { 'worklet'; return (over * dim * 0.55) / (dim + 0.55 * Math.abs(over)); };

/** Keeps messages clear of the sheet's own button. */
function Foot(p: ViewProps) {
  const { reserve } = useSnackbar();
  const { insets } = useLayout();
  useEffect(() => () => reserve('sheet', 0), [reserve]);
  return <View {...p} onLayout={(e) => reserve('sheet', Math.max(0, Math.round(e.nativeEvent.layout.height - insets.bottom - 12)))} />;
}

/**
 * Modal bottom sheet. A real Modal, so system Back closes it. It follows the
 * finger 1:1, resists when pulled past its top, and on release goes where the
 * flick was heading, at the speed it was thrown. Content scrolls first; the
 * sheet only moves once the content is at its top.
 */
export function Sheet({ visible, onClose, title, children, max = 0.9, bg, scroll = true, footer }: Props) {
  const { c } = useTheme();
  const { height, insets, wide } = useLayout();
  const reduce = useReducedMotion();
  const locked = useLocked();
  const [mounted, setMounted] = useState(false);
  const y = useSharedValue(height);
  const shade = useSharedValue(0);
  const panelH = useSharedValue(height);
  const scrollY = useSharedValue(0);
  const base = useSharedValue(0);
  const held = useSharedValue(false);

  useEffect(() => {
    if (!visible || mounted) return undefined;
    let raf = 0;
    const go = () => { cancelAnimationFrame(raf); raf = requestAnimationFrame(() => { if (!closing) setMounted(true); }); };
    go();
    waiting.add(go);
    return () => { waiting.delete(go); cancelAnimationFrame(raf); };
  }, [visible, mounted]);
  useEffect(() => {
    if (!mounted) return undefined;
    const free = visible ? null : hold();
    return () => { setTimeout(free ?? hold(), 80); };
  }, [visible, mounted]);
  useEffect(() => {
    if (visible && !mounted) return;
    if (visible) {
      scrollY.value = 0;
      y.value = reduce ? 0 : withSpring(0, spring.settle);
      shade.value = withTiming(1, { duration: motion.slow });
    } else if (mounted) {
      shade.value = withTiming(0, { duration: motion.base }, (done) => { if (done) scheduleOnRN(setMounted, false); });
      if (!reduce) y.value = withTiming(height, { duration: motion.base + 40 });
    }
  }, [visible, mounted]); // eslint-disable-line react-hooks/exhaustive-deps

  const onScroll = useAnimatedScrollHandler((e) => { scrollY.value = e.contentOffset.y; });
  const native = Gesture.Native();
  const pan = Gesture.Pan()
    .activeOffsetY([-12, 12])
    .failOffsetX([-28, 28])
    .simultaneousWithExternalGesture(native)
    .onStart((e) => { base.value = e.translationY; })
    .onUpdate((e) => {
      if (held.value || scrollY.value > 0.5) { base.value = e.translationY; return; }
      const d = e.translationY - base.value;
      y.value = d >= 0 ? d : scroll ? 0 : -rubber(-d, 160);
    })
    .onEnd((e) => {
      const v = held.value || scrollY.value > 0.5 ? 0 : e.velocityY;
      if (y.value + project(v) > panelH.value * 0.45) scheduleOnRN(onClose);
      else y.value = withSpring(0, { ...spring.settle, velocity: v });
    })
    .onFinalize(() => { held.value = false; });

  const panel = useAnimatedStyle(() => ({ transform: [{ translateY: y.value }], opacity: reduce ? shade.value : 1 }));
  const dim = useAnimatedStyle(() => ({ opacity: shade.value * (1 - Math.min(0.6, Math.max(0, y.value / panelH.value) * 0.6)) }));

  if (!mounted) return null;
  const pad = { paddingHorizontal: 20 };
  return (
    <Modal transparent visible statusBarTranslucent navigationBarTranslucent animationType="none" onRequestClose={() => { if (locked) BackHandler.exitApp(); else onClose(); }} supportedOrientations={['portrait', 'landscape']}>
      <GestureHandlerRootView style={StyleSheet.absoluteFill}>
        <View style={StyleSheet.absoluteFill} importantForAccessibility={locked ? 'no-hide-descendants' : 'auto'} accessibilityElementsHidden={locked}>
        <SnackbarProvider active={visible}>
          <Animated.View style={[StyleSheet.absoluteFill, { backgroundColor: c.scrim }, dim]}>
            <Pressable style={StyleSheet.absoluteFill} onPress={onClose} accessibilityLabel="Close" accessibilityRole="button" />
          </Animated.View>
          <KeyboardAvoidingView behavior="padding" style={[styles.anchor, { paddingTop: insets.top + 8 }]} pointerEvents="box-none">
            <GestureDetector gesture={pan}>
              <Animated.View
                accessibilityViewIsModal
                onLayout={(e) => { panelH.value = e.nativeEvent.layout.height; }}
                style={[
                  styles.panel, shadow.sheet, wide && styles.wide,
                  { backgroundColor: bg ?? c.surface, maxHeight: Math.min(height * max, height - insets.top - 8) },
                  panel,
                ]}
              >
                <View style={[styles.grabber, { backgroundColor: c.borderStrong }]} />
                {title ? <Text variant="title" accessibilityRole="header" style={[pad, { marginBottom: 8 }]}>{title}</Text> : null}
                {scroll ? (
                  <GestureDetector gesture={native}>
                    <Animated.ScrollView onScroll={onScroll} scrollEventThrottle={16} bounces={false} overScrollMode="never" keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}
                      style={{ flexGrow: 0, flexShrink: 1 }} contentContainerStyle={[pad, { paddingTop: 4, paddingBottom: footer ? 16 : Math.max(insets.bottom, 12) + 12 }]}>
                      <SheetHold.Provider value={held}>{children}</SheetHold.Provider>
                    </Animated.ScrollView>
                  </GestureDetector>
                ) : <View style={[pad, { flexShrink: 1, paddingBottom: footer ? 12 : Math.max(insets.bottom, 12) + 12 }]}><SheetHold.Provider value={held}>{children}</SheetHold.Provider></View>}
                {footer ? <Foot style={[pad, { paddingTop: 10, paddingBottom: Math.max(insets.bottom, 12) + 12, borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: c.divider }]}>{footer}</Foot> : null}
              </Animated.View>
            </GestureDetector>
          </KeyboardAvoidingView>
        </SnackbarProvider>
        </View>
        {locked ? <LockCover /> : null}
      </GestureHandlerRootView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  anchor: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, justifyContent: 'flex-end' },
  // Shrinks when the keyboard takes its share, so the title and the button both stay on screen.
  panel: { flexShrink: 1, width: '100%', alignSelf: 'center', borderTopLeftRadius: radius.sheet, borderTopRightRadius: radius.sheet, paddingTop: 10, overflow: 'hidden' },
  wide: { maxWidth: 560 },
  grabber: { width: 32, height: 4, borderRadius: 2, alignSelf: 'center', marginBottom: 14 },
});
