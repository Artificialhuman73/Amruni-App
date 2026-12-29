import type { ReactNode } from 'react';
import { RefreshControl, View, type ScrollViewProps } from 'react-native';
import { useState } from 'react';
import { Screen, AppBar } from './Screen';
import { Press } from './Press';
import { Text } from './Text';
import { ChevronDown, ChevronUp } from './icons';
import { tap } from '@/lib/haptics';
import { useTheme } from '@/theme/ThemeProvider';

/** The pushed screen: back, a serif title, one line of help, then content in an even rhythm. */
export function Page({ title, intro, right, footer, children, gap = 20, bar, onRefresh, wide, bg, onScroll }: {
  title: string; intro?: string; right?: ReactNode; footer?: ReactNode; children: ReactNode; gap?: number; bar?: string; onRefresh?: () => Promise<unknown>; wide?: boolean; bg?: string; onScroll?: ScrollViewProps['onScroll'];
}) {
  const { c } = useTheme();
  const [busy, setBusy] = useState(false);
  const pull = onRefresh ? async () => { setBusy(true); try { await onRefresh(); } finally { setBusy(false); } } : undefined;
  return (
    <Screen footer={footer} wide={wide} bg={bg} scrollProps={{ ...(onScroll ? { onScroll, scrollEventThrottle: 16 } : null), ...(pull ? { refreshControl: <RefreshControl refreshing={busy} onRefresh={pull} tintColor={c.brand} colors={[c.brand]} /> } : null) }}>
      <AppBar title={bar} right={right} />
      <View style={{ gap, paddingTop: 4 }}>
        <View style={{ gap: 6 }}>
          {title ? <Text variant="headline" accessibilityRole="header">{title}</Text> : null}
          {intro ? <Text variant="body" color="inkMuted">{intro}</Text> : null}
        </View>
        {children}
      </View>
    </Screen>
  );
}

/** A titled part of a page: the label sits close to its content, far from the part above. */
export function Section({ title, action, children, hint }: { title?: string; action?: ReactNode; children: ReactNode; hint?: string }) {
  return (
    <View style={{ gap: 10 }}>
      {title ? (
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 28 }}>
          <Text variant="titleSm" accessibilityRole="header" style={{ flex: 1 }}>{title}</Text>
          {action}
        </View>
      ) : null}
      {hint ? <Text variant="bodySm" color="inkMuted" style={{ marginTop: -4 }}>{hint}</Text> : null}
      {children}
    </View>
  );
}

/** A part most people do not need every time: its title and a line about what is inside, opened by a tap. */
export function Fold({ title, line, open, onToggle, children }: { title: string; line?: string; open: boolean; onToggle: () => void; children: ReactNode }) {
  const { c } = useTheme();
  const Icon = open ? ChevronUp : ChevronDown;
  return (
    <View style={{ borderRadius: 18, borderWidth: 1, borderColor: c.border, backgroundColor: open ? 'transparent' : c.surface, overflow: 'hidden' }}>
      <Press accessibilityRole="button" accessibilityState={{ expanded: open }} onPress={() => { tap(); onToggle(); }} android_ripple={{ color: c.brandWash }}
        style={{ minHeight: 60, flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 16, paddingVertical: 10 }}>
        <View style={{ flex: 1 }}>
          <Text variant="titleSm">{title}</Text>
          {line && !open ? <Text variant="bodySm" color="inkMuted">{line}</Text> : null}
        </View>
        <Icon size={18} color={c.inkSubtle} />
      </Press>
      {open ? <View style={{ gap: 14, paddingHorizontal: 16, paddingBottom: 18, paddingTop: 4 }}>{children}</View> : null}
    </View>
  );
}
