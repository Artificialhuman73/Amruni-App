import { useEffect } from 'react';
import { Pressable, View } from 'react-native';
import type { ComponentProps } from 'react';
import { Tabs, useRouter } from 'expo-router';
import Animated, { useAnimatedStyle, useSharedValue, withSpring } from 'react-native-reanimated';
import { useTheme } from '@/theme/ThemeProvider';
import { Text } from './Text';
import { Home, Video, Calendar, HeartPulse } from './icons';
import { tap, strong } from '@/lib/haptics';
import { useSnackbar } from './Snackbar';
import { RAIL_WIDTH, useLayout } from './layout';
import { spring } from '@/theme/tokens';

/**
 * Material 3 navigation bar, five columns: Home, Consult, SOS, Track, Help.
 * The pill indicator springs between destinations (firm, barely overshooting:
 * an emergency control should not feel playful); content crossfades, it does
 * not slide. SOS sits raised in the middle and is never a tab: it opens the
 * emergency screen, where the alert is sent by holding.
 */
const ITEMS = [
  { route: 'index', label: 'Home', Icon: Home, col: 0 },
  { route: 'consult', label: 'Consult', Icon: Video, col: 1 },
  { route: 'track', label: 'Track', Icon: Calendar, col: 3 },
  { route: 'help', label: 'Help', Icon: HeartPulse, col: 4 },
] as const;

type BottomTabBarProps = Parameters<NonNullable<ComponentProps<typeof Tabs>['tabBar']>>[0];

export const NAV_HEIGHT = 76;
const PILL_W = 56;

export function NavBar({ state, navigateToTab }: BottomTabBarProps) {
  const { c } = useTheme();
  const router = useRouter();
  const { insets, width, rail, short } = useLayout();
  const snack = useSnackbar();
  const col = width / 5;
  const row = short ? 58 : 72;
  const step = rail ? row : col;
  const at = (n: number) => (rail ? n * row + (row - 30) / 2 - 9 : n * col + (col - PILL_W) / 2);

  useEffect(() => { snack.setOffset(rail ? 0 : NAV_HEIGHT); return () => snack.setOffset(0); }, [snack, rail]);

  const activeName = state.routes[state.index]?.name;
  const active = ITEMS.find((i) => i.route === activeName);
  const x = useSharedValue(at(active?.col ?? 0));
  useEffect(() => {
    if (active) x.value = withSpring(at(active.col), spring.settle);
  }, [active, step, rail, x]); // eslint-disable-line react-hooks/exhaustive-deps
  const pill = useAnimatedStyle(() => ({ transform: rail ? [{ translateY: x.value }] : [{ translateX: x.value }], opacity: active ? 1 : 0 }));

  const cell = rail ? { width: RAIL_WIDTH, height: row } : { width: col, height: 60 };
  return (
    <View style={rail
      ? { width: RAIL_WIDTH + insets.left, paddingLeft: insets.left, paddingTop: insets.top, paddingBottom: insets.bottom, backgroundColor: c.nav, borderRightWidth: 1, borderRightColor: c.border, justifyContent: 'center' }
      : { height: NAV_HEIGHT + insets.bottom, paddingBottom: insets.bottom, backgroundColor: c.nav, borderTopWidth: 1, borderTopColor: c.border }}>
      <View style={{ flexDirection: rail ? 'column' : 'row', alignItems: 'center', height: rail ? row * 5 : NAV_HEIGHT }}>
      <Animated.View pointerEvents="none" style={[{ position: 'absolute', top: rail ? 0 : 10, left: rail ? (RAIL_WIDTH - PILL_W) / 2 : 0, width: PILL_W, height: 30, borderRadius: 15, backgroundColor: c.brandSoft }, pill]} />
      {[0, 1, 2, 3, 4].map((i) => {
        if (i === 2) {
          return (
            <View key="sos" style={[cell, { alignItems: 'center', justifyContent: 'center' }]}>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="SOS emergency"
                onPress={() => { strong(); router.push('/(app)/sos'); }}
                style={{ width: 56, height: 56, borderRadius: 28, backgroundColor: c.emergency, borderWidth: 4, borderColor: c.nav, marginTop: rail ? 0 : -30, transform: [{ scale: short && rail ? 0.88 : 1 }], alignItems: 'center', justifyContent: 'center', elevation: 6, shadowColor: c.emergency, shadowOpacity: 0.35, shadowRadius: 8, shadowOffset: { width: 0, height: 4 } }}
              >
                <Text variant="label" weight="bold" style={{ color: '#FFFFFF', fontSize: 13, letterSpacing: 0.5 }} maxFontSizeMultiplier={1.1}>SOS</Text>
              </Pressable>
            </View>
          );
        }
        const item = ITEMS.find((it) => it.col === i)!;
        const routeIndex = state.routes.findIndex((r: { name: string }) => r.name === item.route);
        const focused = state.index === routeIndex;
        return (
          <Pressable
            key={item.route}
            accessibilityRole="tab"
            accessibilityLabel={item.label}
            accessibilityState={{ selected: focused }}
            android_ripple={{ color: c.brandWash, borderless: true, radius: 36 }}
            onPress={() => { if (!focused) { tap(); navigateToTab(state.routes[routeIndex].key); } }}
            style={[cell, { alignItems: 'center', justifyContent: 'center', gap: 4, marginTop: rail ? 0 : 4 }]}
          >
            <View style={{ height: 30, justifyContent: 'center' }}>
              <item.Icon size={22} color={focused ? c.brand : c.inkSubtle} strokeWidth={focused ? 2.3 : 2} />
            </View>
            <Text variant="labelSm" weight={focused ? 'bold' : 'semi'} color={focused ? 'brand' : 'inkSubtle'} style={{ fontSize: 11.5 }} maxFontSizeMultiplier={1.2} numberOfLines={1}>{item.label}</Text>
          </Pressable>
        );
      })}
      </View>
    </View>
  );
}
