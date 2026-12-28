import { KeyboardAvoidingView, ScrollView, StyleSheet, View, type ScrollViewProps, type StyleProp, type ViewStyle } from 'react-native';
import { useFocusEffect, useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { LinearGradient } from 'expo-linear-gradient';
import { useCallback, useId, useState, type ReactNode } from 'react';
import { useTheme } from '@/theme/ThemeProvider';
import { GUTTER } from '@/theme/tokens';
import { IconButton } from './IconButton';
import { ChevronLeft } from './icons';
import { Text } from './Text';
import { useSnackbar } from './Snackbar';
import { COLUMN, useLayout, WIDE } from './layout';

type ScreenProps = {
  children: ReactNode;
  scroll?: boolean;
  /** Onboarding and sign-in sit on the pinker ground. */
  soft?: boolean;
  bg?: string;
  /** Content for the bottom: a primary action that must stay above the keyboard. */
  footer?: ReactNode;
  /** Draw nothing under the status bar; used by full-bleed photo screens. */
  bare?: boolean;
  padded?: boolean;
  contentStyle?: StyleProp<ViewStyle>;
  scrollProps?: ScrollViewProps;
  keyboard?: boolean;
  statusStyle?: 'auto' | 'light' | 'dark';
  /** Tab screens leave room for the navigation bar and SOS. */
  tabbed?: boolean;
  /** Content that lays itself out in columns may use more than the reading measure. */
  wide?: boolean;
};

/**
 * Edge-to-edge screen: the system bars are transparent and the insets are
 * applied here, once, so content never hides behind the status bar, the
 * gesture bar or the keyboard.
 */
export function Screen({
  children, scroll = true, soft, bg, footer, bare, padded = true, contentStyle, scrollProps, keyboard = true, statusStyle = 'auto', tabbed, wide,
}: ScreenProps) {
  const { c } = useTheme();
  const { insets, rail } = useLayout();
  const background = bg ?? (soft ? c.bgSoft : c.bg);
  const top = bare ? 0 : insets.top;
  // On a tab screen the side rail already sits past the cutout.
  const left = tabbed && rail ? 0 : insets.left;
  const sides = { paddingLeft: left + (padded ? GUTTER : 0), paddingRight: insets.right + (padded ? GUTTER : 0) };
  const column = { width: '100%' as const, maxWidth: wide ? WIDE : COLUMN, alignSelf: 'center' as const };
  const below = insets.bottom + (tabbed ? (rail ? 32 : 112) : 28);

  const body = scroll ? (
    <ScrollView
      keyboardShouldPersistTaps="handled"
      showsVerticalScrollIndicator={false}
      {...scrollProps}
      contentContainerStyle={[{ paddingTop: top + (padded ? 8 : 0), paddingBottom: footer ? 24 : below, flexGrow: 1 }, sides, scrollProps?.contentContainerStyle]}
    >
      <View style={[column, { flexGrow: 1 }, contentStyle]}>{children}</View>
    </ScrollView>
  ) : (
    <View style={[{ flex: 1, paddingTop: top + (padded ? 8 : 0) }, sides]}><View style={[column, { flex: 1 }, contentStyle]}>{children}</View></View>
  );

  const id = useId();
  const { reserve } = useSnackbar();
  const [tall, setTall] = useState(0);
  // Messages sit above this page's button, but only while the page is the one in view.
  const room = footer ? tall : 0;
  useFocusEffect(useCallback(() => { reserve(id, room); return () => reserve(id, 0); }, [reserve, id, room]));

  const inner = (
    <>
      <View style={{ flex: 1 }}>
        {body}
        {/* The same soft edge where the page meets the button below it. */}
        {scroll && footer ? <LinearGradient pointerEvents="none" colors={[`${background}00`, background]} style={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: 20 }} /> : null}
      </View>
      {footer ? <View onLayout={(e) => setTall(Math.max(0, Math.round(e.nativeEvent.layout.height - insets.bottom - 8)))} style={[sides, { paddingTop: 4, paddingBottom: Math.max(insets.bottom, 12) + 8 }]}><View style={column}>{footer}</View></View> : null}
    </>
  );

  return (
    <View style={[styles.root, { backgroundColor: background }]}>
      <StatusBar style={statusStyle} />
      {/* Edge-to-edge windows are not resized for the keyboard, so both platforms pad for it. */}
      {keyboard ? <KeyboardAvoidingView style={{ flex: 1 }} behavior="padding">{inner}</KeyboardAvoidingView> : inner}
      {/* Scrolled content fades out before the clock and battery instead of running through them. */}
      {scroll && !bare && insets.top ? (
        <View pointerEvents="none" style={{ position: 'absolute', top: 0, left: 0, right: 0 }}>
          <View style={{ height: insets.top, backgroundColor: background }} />
          <LinearGradient colors={[background, `${background}00`]} style={{ height: 14 }} />
        </View>
      ) : null}
    </View>
  );
}

/** Top app bar: a 48 dp back target (the system Back gesture also works) and a title. */
export function AppBar({ title, onBack, right, tone }: { title?: string; onBack?: () => void; right?: ReactNode; tone?: string }) {
  const router = useRouter();
  const { c } = useTheme();
  const color = tone ?? c.ink;
  return (
    <View style={styles.bar}>
      <IconButton icon={ChevronLeft} label="Go back" color={color} onPress={onBack ?? (() => (router.canGoBack() ? router.back() : router.replace('/')))} />
      <Text variant="titleSm" accessibilityRole="header" style={{ flex: 1, color }} numberOfLines={1}>{title ?? ''}</Text>
      {right}
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  bar: { flexDirection: 'row', alignItems: 'center', height: 48, marginLeft: -12, gap: 4 },
});
