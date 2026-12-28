import { useRef, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { useSnackbar } from '@/ui/Snackbar';
import { PaymentSheet } from '@/features/consult/PaymentSheet';
import { shopApi, type Payment, type Purchase } from '@/services/endpoints';
import { apiError, statusOf } from '@/services/http';
import { confirm, warn } from '@/lib/haptics';
import { useApp } from '@/store/app';
import { useCart } from '@/store/cart';
import { findUnfinished, finishPaid, PaidError, type Settled } from '@/lib/unfinished';

/**
 * One way to pay for a plan, a program or an order. If money was taken but the
 * confirmation did not reach us, the next tap finishes that payment first, so
 * nobody pays twice.
 */
export function useCheckout(what: string, onDone: (p: Purchase) => void, items?: Record<string, number>, ownBuzz = false) {
  const qc = useQueryClient();
  const snack = useSnackbar();
  const name = useApp((s) => s.user.name) ?? '';
  const phone = useApp((s) => s.phone) ?? '';
  const [busy, setBusy] = useState(false);
  const [paying, setPaying] = useState<Payment | null>(null);
  const open = useRef<{ payment: Payment; settled?: Settled; items?: Record<string, number> } | null>(null);

  const finish = async () => {
    const { payment, settled, items: ordered } = open.current!;
    let bought: Purchase;
    if (settled) {
      try { bought = await finishPaid<Purchase>({ kind: 'shop', what, payment, settled, items: ordered }); }
      catch (e) { if (e instanceof PaidError && e.stuck) open.current = null; throw e; }
    } else { bought = await shopApi.confirm(payment.paymentId); if (ordered) await useCart.getState().bought(ordered); }
    open.current = null;
    // An order ends on a page that plays its own.
    if (!ownBuzz) confirm();
    // Until the clinic switches Razorpay on, the server settles by itself. Say so.
    if (payment.provider === 'mock' && payment.amount > 0) snack.show('Test payment. No money was taken.');
    // Say it worked first. On a weak signal the lists below can take half a minute.
    onDone(bought);
    await Promise.all(['subscription', 'purchases', 'programs', 'products'].map((k) => qc.invalidateQueries({ queryKey: [k] })));
  };
  const pay = async (start: () => Promise<Payment>) => {
    if (busy) return;
    setBusy(true);
    try {
      open.current ??= await findUnfinished('shop', what);
      if (!open.current?.settled) {
        const payment = await start();
        open.current = { payment, items };
        if (payment.provider === 'razorpay') { setPaying(payment); return; }
      }
      await finish();
    } catch (e) {
      warn();
      snack.show(e instanceof PaidError ? e.message : [404, 405].includes(statusOf(e) ?? 0) && !open.current ? 'This is not switched on at the clinic yet. You have not been charged.' : apiError(e, 'That did not go through. You have not been charged.'));
    } finally { setBusy(false); }
  };
  const sheet = (
    <PaymentSheet visible={!!paying} payment={paying} name={name} phone={phone} what={what}
      onPaid={async (settled) => {
        setPaying(null); setBusy(true);
        if (open.current) open.current.settled = settled;
        try { await finish(); } catch (e) { warn(); snack.show(e instanceof PaidError ? e.message : apiError(e)); } finally { setBusy(false); }
      }}
      onClose={(why) => { setPaying(null); if (why) snack.show(why); }} />
  );
  return { pay, busy, sheet };
}
