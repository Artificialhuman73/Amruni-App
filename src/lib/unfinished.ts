import { useEffect } from 'react';
import { AppState } from 'react-native';
import { useQueryClient } from '@tanstack/react-query';
import { bookingApi, shopApi, type Payment } from '@/services/endpoints';
import { statusOf } from '@/services/http';
import { useSnackbar } from '@/ui/Snackbar';
import { useApp } from '@/store/app';
import { useCart } from '@/store/cart';
import { readJSON, writeJSON } from './storage';

/**
 * Payments that were taken but that the clinic has not confirmed yet, usually because the signal dropped
 * at that moment. They are kept on the phone and finished by themselves, so nobody pays twice. Confirming
 * the same payment again is safe: the server answers with what it already has.
 */
/** What an order is called on the payment page. Finishing one empties the cart, so it cannot be ordered again by mistake. */
export const STORE_ORDER = 'Wellness store order';
const KEY = 'amruni_unfinished_payments';
export type Settled = { providerPaymentId: string; signature: string };
export type Unfinished = { kind: 'visit' | 'shop'; what: string; phone: string | null; payment: Payment; settled: Settled };

let last: Promise<unknown> = Promise.resolve();
const change = (fn: (l: Unfinished[]) => Unfinished[]) => {
  const run = last.then(async () => writeJSON(KEY, fn(await readJSON<Unfinished[]>(KEY, []))));
  last = run;
  return run;
};
export const keepUnfinished = (u: Omit<Unfinished, 'phone'>) => change((l) => [...l.filter((x) => x.payment.paymentId !== u.payment.paymentId), { ...u, phone: useApp.getState().phone }]);
export const dropUnfinished = (paymentId: string) => change((l) => l.filter((x) => x.payment.paymentId !== paymentId));
/** Only the person who paid: phones are shared. */
const mine = async () => (await readJSON<Unfinished[]>(KEY, [])).filter((x) => x.phone === useApp.getState().phone);
export const findUnfinished = async (kind: Unfinished['kind'], what: string) => (await mine()).find((x) => x.kind === kind && x.what === what) ?? null;

/** The server looked at it and said no: asking again will not change that. */
export const refused = (e: unknown) => [400, 409, 422].includes(statusOf(e) ?? 0);

/** Finishes what is left over when the app opens or comes back. */
export function useFinishPayments() {
  const qc = useQueryClient();
  const snack = useSnackbar();
  useEffect(() => {
    let busy = false;
    const run = async () => {
      if (busy) return;
      busy = true;
      try {
        for (const u of await mine()) {
          try {
            await (u.kind === 'visit' ? bookingApi.confirmPayment(u.payment.paymentId, u.settled) : shopApi.confirm(u.payment.paymentId, u.settled));
            await dropUnfinished(u.payment.paymentId);
            if (u.what === STORE_ORDER) useCart.getState().clear();
            await qc.invalidateQueries();
            snack.show(`Your payment for ${u.what} went through.`);
          } catch (e) { if (refused(e)) await dropUnfinished(u.payment.paymentId); }
        }
      } finally { busy = false; }
    };
    void run();
    const sub = AppState.addEventListener('change', (s) => { if (s === 'active') void run(); });
    return () => sub.remove();
  }, [qc, snack]);
}
