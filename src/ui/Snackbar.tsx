import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { AccessibilityInfo, Keyboard, View } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme } from '@/theme/ThemeProvider';
import { motion, radius } from '@/theme/tokens';
import { Press } from './Press';
import { Text } from './Text';

type Item = { id: number; text: string; action?: { label: string; onPress: () => void } };
type Ctx = { show: (text: string, action?: Item['action']) => void; reserve: (who: string, n: number) => void };

/** A pop-up is its own window above the page, so a message goes to whichever is on top, whoever asked for it. */
type Show = (text: string, action?: Item['action'], quiet?: boolean) => void;
const hosts: { show: Show }[] = [];
const showOnTop: Ctx['show'] = (text, action) => hosts[hosts.length - 1]?.show(text, action);

const SnackbarContext = createContext<Ctx>({ show: () => undefined, reserve: () => undefined });
export const useSnackbar = () => useContext(SnackbarContext);

/**
 * Transient feedback: a Material snackbar, 4 s, with an optional action ("Undo").
 * Announced to TalkBack. Sits above the dock or a page's button: whatever
 * is there reserves its height.
 */
export function SnackbarProvider({ children, active = true }: { children: ReactNode; active?: boolean }) {
  const { c } = useTheme();
  const insets = useSafeAreaInsets();
  const [item, setItem] = useState<Item | null>(null);
  const [held, setHeld] = useState<Record<string, number>>({});
  const offset = Math.max(0, ...Object.values(held));
  const [keys, setKeys] = useState(0);
  useEffect(() => {
    const up = Keyboard.addListener('keyboardDidShow', (e) => setKeys(e.endCoordinates.height));
    const down = Keyboard.addListener('keyboardDidHide', () => setKeys(0));
    return () => { up.remove(); down.remove(); };
  }, []);
  const reserve = useCallback((who: string, n: number) => setHeld((h) => {
    if ((h[who] ?? 0) === n) return h;
    const { [who]: _gone, ...rest } = h;
    return n ? { ...rest, [who]: n } : rest;
  }), []);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const y = useSharedValue(120);
  const o = useSharedValue(0);
  const seq = useRef(0);

  const hide = useCallback(() => {
    y.value = withTiming(40, { duration: motion.base });
    o.value = withTiming(0, { duration: motion.base }, (done) => { if (done) scheduleOnRN(setItem, null); });
  }, [y, o]);

  const live = useRef<Item | null>(null);
  const show = useCallback<Show>((text, action, quiet) => {
    if (timer.current) clearTimeout(timer.current);
    live.current = { id: ++seq.current, text, action };
    setItem(live.current);
    y.value = 80; o.value = 0;
    y.value = withTiming(0, { duration: motion.slow, easing: motion.expo });
    o.value = withTiming(1, { duration: motion.base });
    if (!quiet) AccessibilityInfo.announceForAccessibility(text);
    timer.current = setTimeout(() => { live.current = null; hide(); }, 4000);
  }, [hide, y, o]);

  useEffect(() => () => { if (timer.current) clearTimeout(timer.current); }, []);
  useEffect(() => {
    if (!active) return undefined;
    const me = { show };
    hosts.push(me);
    return () => {
      hosts.splice(hosts.indexOf(me), 1);
      // "Saved" and closing the pop-up happen together: the page underneath takes the message over.
      if (live.current) { hosts[hosts.length - 1]?.show(live.current.text, live.current.action, true); live.current = null; }
    };
  }, [active, show]);

  const style = useAnimatedStyle(() => ({ transform: [{ translateY: y.value }], opacity: o.value }));
  const ctx = useMemo(() => ({ show: showOnTop, reserve }), [reserve]);

  return (
    <SnackbarContext.Provider value={ctx}>
      {children}
      {item ? (
        <Animated.View
          accessibilityLiveRegion="polite"
          style={[{ position: 'absolute', left: 12, right: 12, bottom: keys + insets.bottom + 16 + offset, zIndex: 100 }, style]}
          pointerEvents="box-none"
        >
          <View style={{ minHeight: 52, borderRadius: radius.md, backgroundColor: c.toast, flexDirection: 'row', alignItems: 'center', paddingLeft: 16, paddingRight: 6, elevation: 6 }}>
            <Text variant="body" style={{ flex: 1, color: c.onToast, paddingVertical: 12 }}>{item.text}</Text>
            {item.action ? (
              <Press accessibilityRole="button" onPress={() => { live.current = null; item.action?.onPress(); hide(); }} style={{ minHeight: 48, paddingHorizontal: 12, justifyContent: 'center' }}>
                <Text variant="label" weight="bold" style={{ color: c.toastAction }}>{item.action.label}</Text>
              </Press>
            ) : null}
          </View>
        </Animated.View>
      ) : null}
    </SnackbarContext.Provider>
  );
}
