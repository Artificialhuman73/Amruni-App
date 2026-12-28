import { useEffect, useState, type ReactNode } from 'react';
import { KeyboardAvoidingView, Modal, Pressable, StyleSheet, View } from 'react-native';
import Animated, { useAnimatedScrollHandler, useAnimatedStyle, useReducedMotion, useSharedValue, withSpring, withTiming } from 'react-native-reanimated';
import { Gesture, GestureDetector, GestureHandlerRootView } from 'react-native-gesture-handler';
import { scheduleOnRN } from 'react-native-worklets';
import { useTheme } from '@/theme/ThemeProvider';
import { motion, radius, shadow, spring } from '@/theme/tokens';
import { SnackbarProvider } from './Snackbar';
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

const project = (v: number) => { 'worklet'; return (v / 1000) * 0.99 / (1 - 0.99); };
const rubber = (over: number, dim: number) => { 'worklet'; return (over * dim * 0.55) / (dim + 0.55 * Math.abs(over)); };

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
  const [mounted, setMounted] = useState(visible);
  const y = useSharedValue(height);
  const shade = useSharedValue(0);
  const panelH = useSharedValue(height);
  const scrollY = useSharedValue(0);
  const base = useSharedValue(0);

  if (visible && !mounted) setMounted(true);
  useEffect(() => {
    if (visible) {
      scrollY.value = 0;
      y.value = reduce ? 0 : withSpring(0, spring.settle);
      shade.value = withTiming(1, { duration: motion.slow });
    } else if (mounted) {
      shade.value = withTiming(0, { duration: motion.base }, (done) => { if (done) scheduleOnRN(setMounted, false); });
      if (!reduce) y.value = withTiming(height, { duration: motion.base + 40 });
    }
  }, [visible]); // eslint-disable-line react-hooks/exhaustive-deps

  const onScroll = useAnimatedScrollHandler((e) => { scrollY.value = e.contentOffset.y; });
  const native = Gesture.Native();
  const pan = Gesture.Pan()
    .activeOffsetY([-12, 12])
    .failOffsetX([-28, 28])
    .simultaneousWithExternalGesture(native)
    .onStart((e) => { base.value = e.translationY; })
    .onUpdate((e) => {
      if (scrollY.value > 0.5) { base.value = e.translationY; return; }
      const d = e.translationY - base.value;
      y.value = d >= 0 ? d : scroll ? 0 : -rubber(-d, 160);
    })
    .onEnd((e) => {
      const v = scrollY.value > 0.5 ? 0 : e.velocityY;
      if (y.value + project(v) > panelH.value * 0.45) scheduleOnRN(onClose);
      else y.value = withSpring(0, { ...spring.settle, velocity: v });
    });

  const panel = useAnimatedStyle(() => ({ transform: [{ translateY: y.value }], opacity: reduce ? shade.value : 1 }));
  const dim = useAnimatedStyle(() => ({ opacity: shade.value * (1 - Math.min(0.6, Math.max(0, y.value / panelH.value) * 0.6)) }));

  if (!mounted) return null;
  const pad = { paddingHorizontal: 20 };
  return (
    <Modal transparent visible statusBarTranslucent navigationBarTranslucent animationType="none" onRequestClose={onClose} supportedOrientations={['portrait', 'landscape']}>
      <GestureHandlerRootView style={StyleSheet.absoluteFill}>
        <SnackbarProvider>
          <Animated.View style={[StyleSheet.absoluteFill, { backgroundColor: c.scrim }, dim]}>
            <Pressable style={StyleSheet.absoluteFill} onPress={onClose} accessibilityLabel="Close" accessibilityRole="button" />
          </Animated.View>
          <KeyboardAvoidingView behavior="padding" style={styles.anchor} pointerEvents="box-none">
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
                      {children}
                    </Animated.ScrollView>
                  </GestureDetector>
                ) : <View style={[pad, { flexShrink: 1, paddingBottom: footer ? 12 : Math.max(insets.bottom, 12) + 12 }]}>{children}</View>}
                {footer ? <View style={[pad, { paddingTop: 10, paddingBottom: Math.max(insets.bottom, 12) + 12, borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: c.divider }]}>{footer}</View> : null}
              </Animated.View>
            </GestureDetector>
          </KeyboardAvoidingView>
        </SnackbarProvider>
      </GestureHandlerRootView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  anchor: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, justifyContent: 'flex-end' },
  panel: { width: '100%', alignSelf: 'center', borderTopLeftRadius: radius.sheet, borderTopRightRadius: radius.sheet, paddingTop: 10, overflow: 'hidden' },
  wide: { maxWidth: 560 },
  grabber: { width: 32, height: 4, borderRadius: 2, alignSelf: 'center', marginBottom: 14 },
});
