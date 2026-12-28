import type { ReactNode } from 'react';
import { RefreshControl, View } from 'react-native';
import { useState } from 'react';
import { Screen, AppBar } from './Screen';
import { Text } from './Text';
import { useTheme } from '@/theme/ThemeProvider';

/** The pushed screen: back, a serif title, one line of help, then content in an even rhythm. */
export function Page({ title, intro, right, footer, children, gap = 20, bar, onRefresh, wide, bg }: {
  title: string; intro?: string; right?: ReactNode; footer?: ReactNode; children: ReactNode; gap?: number; bar?: string; onRefresh?: () => Promise<unknown>; wide?: boolean; bg?: string;
}) {
  const { c } = useTheme();
  const [busy, setBusy] = useState(false);
  const pull = onRefresh ? async () => { setBusy(true); try { await onRefresh(); } finally { setBusy(false); } } : undefined;
  return (
    <Screen footer={footer} wide={wide} bg={bg} scrollProps={pull ? { refreshControl: <RefreshControl refreshing={busy} onRefresh={pull} tintColor={c.brand} colors={[c.brand]} /> } : undefined}>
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
