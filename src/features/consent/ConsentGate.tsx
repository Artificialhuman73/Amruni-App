import { useCallback, useRef, useState, type ReactNode } from 'react';
import { View } from 'react-native';
import { useQueryClient } from '@tanstack/react-query';
import { Sheet } from '@/ui/Sheet';
import { Text } from '@/ui/Text';
import { Button } from '@/ui/Button';
import { ShieldCheck } from '@/ui/icons';
import { useTheme } from '@/theme/ThemeProvider';
import { consentDef, NOTICE_VERSION } from '@/lib/consent';
import { consentApi, type ConsentPurpose } from '@/services/endpoints';
import { useConsents, qk } from '@/features/queries';
import { useApp } from '@/store/app';
import { confirm } from '@/lib/haptics';

/**
 * Consent at the moment it matters (SRS FR-010): before the first
 * consultation, before the first screening, before anything is shared. The
 * gate resolves true at once if she has already agreed to this purpose;
 * otherwise it raises a sheet saying exactly what she is agreeing to, and
 * records her answer with the notice version. Declining leaves her where she was.
 *
 *   const gate = useConsentGate('teleconsultation');
 *   if (!(await gate.ensure())) return;
 *   …
 *   return <>{…}{gate.sheet}</>;
 */
export function useConsentGate(purpose: ConsentPurpose): { ensure: () => Promise<boolean>; sheet: ReactNode } {
  const { c } = useTheme();
  const qc = useQueryClient();
  const consents = useConsents();
  const mirror = useApp((s) => s.prefs.consented);
  const patchPrefs = useApp((s) => s.patchPrefs);
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const resolver = useRef<((v: boolean) => void) | null>(null);
  const def = consentDef(purpose);

  const has = consents.pending[purpose]?.granted ?? (mirror[purpose] === NOTICE_VERSION || consents.data?.current?.[purpose]?.granted === true);

  const ensure = useCallback(() => {
    if (has) return Promise.resolve(true);
    return new Promise<boolean>((res) => { resolver.current = res; setOpen(true); });
  }, [has]);

  const finish = (v: boolean) => { setOpen(false); resolver.current?.(v); resolver.current = null; };

  const agree = async () => {
    setBusy(true);
    patchPrefs({ consented: { ...mirror, [purpose]: NOTICE_VERSION } });
    try { await consentApi.record({ purpose, granted: true, textVersion: NOTICE_VERSION }); await qc.invalidateQueries({ queryKey: qk.consents }); } catch { /* kept locally; the outbox retries */ }
    confirm();
    setBusy(false);
    finish(true);
  };

  const sheet = (
    <Sheet visible={open} onClose={() => finish(false)} title={def.title}>
      <View style={{ gap: 14, marginTop: 8 }}>
        <View style={{ flexDirection: 'row', gap: 12, padding: 14, borderRadius: 14, backgroundColor: c.brandSoft }}>
          <ShieldCheck size={22} color={c.brand} />
          <Text variant="body" color="onBrandSoft" style={{ flex: 1 }}>{def.body}</Text>
        </View>
        <Text variant="bodySm" color="inkSubtle">You can withdraw this any time in Settings › Consents. Notice {NOTICE_VERSION}.</Text>
        <Button label="I agree" onPress={agree} loading={busy} />
        <Button label="Not now" variant="outlined" size="md" onPress={() => finish(false)} />
      </View>
    </Sheet>
  );

  return { ensure, sheet };
}
