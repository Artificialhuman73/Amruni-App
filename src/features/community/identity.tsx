import { useState } from 'react';
import { View } from 'react-native';
import { Text } from '@/ui/Text';
import { Button } from '@/ui/Button';
import { useApp } from '@/store/app';
import { useTheme } from '@/theme/ThemeProvider';
import { Avatar } from './Avatar';

/**
 * Turning anonymity off is the one moment someone could name themselves in a
 * thread by accident. It is explained twice per account, then trusted.
 */
export function useIdentityGuard() {
  const seen = useApp((s) => s.settings.identityWarningSeen || 0);
  const patch = useApp((s) => s.patchSettings);
  const [pending, setPending] = useState<(() => void) | null>(null);
  return {
    asking: !!pending,
    /** Runs `go` at once, or after she has read what it means. */
    guard: (go: () => void) => (seen < 2 ? setPending(() => go) : go()),
    confirm: () => { patch({ identityWarningSeen: seen + 1 }); pending?.(); setPending(null); },
    cancel: () => setPending(null),
  };
}

function Mock({ name, anonymous }: { name: string; anonymous: boolean }) {
  const { c } = useTheme();
  return (
    <View style={{ flex: 1, padding: 12, borderRadius: 14, borderWidth: 1, borderColor: c.border, backgroundColor: c.surface, gap: 8 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
        <Avatar name={name} anonymous={anonymous} size={28} />
        <Text variant="labelSm" weight="bold" numberOfLines={1} style={{ flex: 1 }}>{name}</Text>
      </View>
      <View style={{ height: 6, borderRadius: 3, backgroundColor: c.surface2 }} />
      <View style={{ height: 6, width: '70%', borderRadius: 3, backgroundColor: c.surface2 }} />
      <Text variant="labelSm" color={anonymous ? 'successInk' : 'warningInk'}>{anonymous ? 'Your name is hidden' : 'Your real name shows'}</Text>
    </View>
  );
}

/** Her own post, before and after. Goes inside a sheet titled "You're about to post as yourself". */
export function IdentityWarning({ onConfirm, onCancel }: { onConfirm: () => void; onCancel: () => void }) {
  const name = useApp((s) => s.user.name);
  return (
    <View style={{ gap: 16 }}>
      <Text variant="body" color="inkMuted">This post will show your real name to everyone in the community, not your anonymous one.</Text>
      <View style={{ flexDirection: 'row', gap: 12 }}><Mock name="VioletHarbor192" anonymous /><Mock name={name || 'You'} anonymous={false} /></View>
      <View style={{ gap: 10 }}><Button label="Stay anonymous" onPress={onCancel} /><Button label={`Post as ${name || 'myself'}`} variant="outlined" size="md" onPress={onConfirm} /></View>
    </View>
  );
}
