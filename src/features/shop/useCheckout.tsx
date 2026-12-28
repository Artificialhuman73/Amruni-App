import { useRef, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { useSnackbar } from '@/ui/Snackbar';
import { PaymentSheet } from '@/features/consult/PaymentSheet';
import { shopApi, type Payment, type Purchase } from '@/services/endpoints';
import { apiError, statusOf } from '@/services/http';
import { confirm, warn } from '@/lib/haptics';
import { useApp } from '@/store/app';

type Settled = { providerPaymentId: string; signature: string };

/**
 * One way to pay for a plan, a program or an order. If money was taken but the
 * confirmation did not reach us, the next tap finishes that payment first, so
 * nobody pays twice.
 */
export function useCheckout(what: string, onDone: (p: Purchase) => void) {
  const qc = useQueryClient();
  const snack = useSnackbar();
  const name = useApp((s) => s.user.name) ?? '';
  const phone = useApp((s) => s.phone) ?? '';
  const [busy, setBusy] = useState(false);
  const [paying, setPaying] = useState<Payment | null>(null);
  const open = useRef<{ payment: Payment; settled?: Settled } | null>(null);

  const finish = async () => {
    const { payment, settled } = open.current!;
    const bought = await shopApi.confirm(payment.paymentId, settled);
    open.current = null;
    await Promise.all(['subscription', 'purchases', 'programs', 'products'].map((k) => qc.invalidateQueries({ queryKey: [k] })));
    confirm();
    // Until the clinic switches Razorpay on, the server settles by itself. Say so.
    if (payment.provider === 'mock' && payment.amount > 0) snack.show('Test payment. No money was taken.');
    onDone(bought);
  };
  const pay = async (start: () => Promise<Payment>) => {
    if (busy) return;
    setBusy(true);
    try {
      if (!open.current?.settled) {
        const payment = await start();
        open.current = { payment };
        if (payment.provider === 'razorpay') { setPaying(payment); return; }
      }
      await finish();
    } catch (e) {
      warn();
      snack.show([404, 405].includes(statusOf(e) ?? 0) && !open.current ? 'This is not switched on at the clinic yet. You have not been charged.' : apiError(e, open.current?.settled ? 'We have your payment but could not finish. Tap again and we will pick up from there.' : 'That did not go through. You have not been charged.'));
    } finally { setBusy(false); }
  };
  const sheet = (
    <PaymentSheet visible={!!paying} payment={paying} name={name} phone={phone} what={what}
      onPaid={async (settled) => {
        setPaying(null); setBusy(true);
        if (open.current) open.current.settled = settled;
        try { await finish(); } catch { warn(); snack.show('We have your payment but could not finish. Tap again and we will pick up from there.'); } finally { setBusy(false); }
      }}
      onClose={(why) => { setPaying(null); if (why) snack.show(why); }} />
  );
  return { pay, busy, sheet };
}
