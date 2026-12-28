import { useCallback, useEffect, useState } from 'react';
import { AppState } from 'react-native';
import { useFocusEffect } from 'expo-router';
import { useQueryClient } from '@tanstack/react-query';
import { bookingApi, shopApi, type Appointment, type Payment, type Purchase } from '@/services/endpoints';
import { statusOf } from '@/services/http';
import { useSnackbar } from '@/ui/Snackbar';
import { useApp } from '@/store/app';
import { useCart } from '@/store/cart';
import { useLocked } from './lock';
import { onOnlineChange } from './network';
import { readJSON, writeJSON } from './storage';

/**
 * Payments that were taken but that the clinic has not confirmed yet, usually because the signal dropped
 * at that moment. They are kept on the phone and finished by themselves, so nobody pays twice. Confirming
 * the same payment again is safe: the server answers with what it already has. One the server refuses is
 * kept too, with its number, because somebody has paid and has nothing to show for it.
 */
const KEY = 'amruni_unfinished_payments';
export const STORE_ORDER = 'Wellness store order';
export type Settled = { providerPaymentId: string; signature: string };
export type Unfinished = {
  kind: 'visit' | 'shop'; what: string; phone: string | null; payment: Payment; settled: Settled;
  /** What a store order was for, by product. */ items?: Record<string, number>;
  /** The server looked at it and said no. A person has to sort it out. */ stuck?: boolean;
};

let last: Promise<unknown> = Promise.resolve();
const change = (fn: (l: Unfinished[]) => Unfinished[]) => {
  const run = last.then(async () => writeJSON(KEY, fn(await readJSON<Unfinished[]>(KEY, []))));
  last = run;
  return run;
};
const put = (u: Unfinished) => change((l) => [...l.filter((x) => x.payment.paymentId !== u.payment.paymentId), u]);
export const dropUnfinished = (paymentId: string) => change((l) => l.filter((x) => x.payment.paymentId !== paymentId));
/** Only the person who paid: phones are shared. */
const mine = async () => (await readJSON<Unfinished[]>(KEY, [])).filter((x) => x.phone === useApp.getState().phone);
export const findUnfinished = async (kind: Unfinished['kind'], what: string) => (await mine()).find((x) => x.kind === kind && x.what === what && !x.stuck) ?? null;

/** Money was taken and this step did not finish. The message always says so. */
export class PaidError extends Error {
  stuck: boolean;
  constructor(stuck: boolean) {
    super(stuck ? 'Your payment was taken, but the clinic could not match it. Its number is saved in Plan and payments.' : 'We have your payment, but could not confirm it yet. We will keep trying, and you will not pay twice.');
    this.stuck = stuck;
  }
}

/** Written down first, then confirmed. Whatever happens after the money is taken, there is a record of it. */
export async function finishPaid<T extends Appointment | Purchase>(u: Omit<Unfinished, 'phone' | 'stuck'>): Promise<T> {
  const rec: Unfinished = { ...u, phone: useApp.getState().phone };
  await put(rec);
  try {
    const id = u.payment.paymentId;
    const got = await (u.kind === 'visit' ? bookingApi.confirmPayment(id, u.settled) : shopApi.confirm(id, u.settled));
    await dropUnfinished(id);
    if (u.items) await useCart.getState().bought(u.items);
    return got as T;
  } catch (e) {
    const stuck = [400, 409, 422].includes(statusOf(e) ?? 0);
    if (stuck) await put({ ...rec, stuck });
    throw new PaidError(stuck);
  }
}

/** Finishes what is left over when the app opens, comes back or gets a signal. Waits while the app is locked: the message names the doctor. */
export function useFinishPayments() {
  const qc = useQueryClient();
  const snack = useSnackbar();
  const locked = useLocked();
  useEffect(() => {
    if (locked) return undefined;
    let busy = false;
    const run = async () => {
      if (busy) return;
      busy = true;
      try {
        for (const u of (await mine()).filter((x) => !x.stuck)) {
          try { await finishPaid(u); await qc.invalidateQueries(); snack.show(`Your payment for ${u.what} went through.`); }
          catch (e) { if (e instanceof PaidError && e.stuck) snack.show(e.message); }
        }
      } finally { busy = false; }
    };
    void run();
    const sub = AppState.addEventListener('change', (s) => { if (s === 'active') void run(); });
    const net = onOnlineChange((on) => { if (on) void run(); });
    return () => { sub.remove(); net(); };
  }, [qc, snack, locked]);
}

/** Everything still open, for Plan and payments. */
export function useOpenPayments() {
  const [list, setList] = useState<Unfinished[]>([]);
  const load = useCallback(() => { void mine().then(setList); }, []);
  useFocusEffect(load);
  return { list, sorted: async (id: string) => { await dropUnfinished(id); load(); } };
}
