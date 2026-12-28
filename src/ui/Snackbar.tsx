import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { Pressable, View } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { AccessibilityInfo } from 'react-native';
import { useTheme } from '@/theme/ThemeProvider';
import { motion, radius } from '@/theme/tokens';
import { Text } from './Text';

type Item = { id: number; text: string; action?: { label: string; onPress: () => void } };
type Ctx = { show: (text: string, action?: Item['action']) => void; setOffset: (n: number) => void };

const SnackbarContext = createContext<Ctx>({ show: () => undefined, setOffset: () => undefined });
export const useSnackbar = () => useContext(SnackbarContext);

/**
 * Transient feedback: a Material snackbar, 4 s, with an optional action ("Undo").
 * Announced to TalkBack. Sits above the navigation bar when a screen reports one.
 */
export function SnackbarProvider({ children }: { children: ReactNode }) {
  const { c } = useTheme();
  const insets = useSafeAreaInsets();
  const [item, setItem] = useState<Item | null>(null);
  const [offset, setOffset] = useState(0);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const y = useSharedValue(120);
  const o = useSharedValue(0);
  const seq = useRef(0);

  const hide = useCallback(() => {
    y.value = withTiming(40, { duration: motion.base });
    o.value = withTiming(0, { duration: motion.base }, (done) => { if (done) setItem(null); });
  }, [y, o]);

  const show = useCallback((text: string, action?: Item['action']) => {
    if (timer.current) clearTimeout(timer.current);
    setItem({ id: ++seq.current, text, action });
    y.value = 80; o.value = 0;
    y.value = withTiming(0, { duration: motion.slow, easing: motion.expo });
    o.value = withTiming(1, { duration: motion.base });
    AccessibilityInfo.announceForAccessibility(text);
    timer.current = setTimeout(hide, 4000);
  }, [hide, y, o]);

  useEffect(() => () => { if (timer.current) clearTimeout(timer.current); }, []);

  const style = useAnimatedStyle(() => ({ transform: [{ translateY: y.value }], opacity: o.value }));
  const ctx = useMemo(() => ({ show, setOffset }), [show]);

  return (
    <SnackbarContext.Provider value={ctx}>
      {children}
      {item ? (
        <Animated.View
          accessibilityLiveRegion="polite"
          style={[{ position: 'absolute', left: 12, right: 12, bottom: insets.bottom + 16 + offset, zIndex: 100 }, style]}
          pointerEvents="box-none"
        >
          <View style={{ minHeight: 52, borderRadius: radius.md, backgroundColor: c.toast, flexDirection: 'row', alignItems: 'center', paddingLeft: 16, paddingRight: 6, elevation: 6 }}>
            <Text variant="body" style={{ flex: 1, color: c.onToast, paddingVertical: 12 }}>{item.text}</Text>
            {item.action ? (
              <Pressable accessibilityRole="button" onPress={() => { item.action?.onPress(); hide(); }} style={{ minHeight: 48, paddingHorizontal: 12, justifyContent: 'center' }}>
                <Text variant="label" weight="bold" style={{ color: c.toastAction }}>{item.action.label}</Text>
              </Pressable>
            ) : null}
          </View>
        </Animated.View>
      ) : null}
    </SnackbarContext.Provider>
  );
}
