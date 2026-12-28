import { useMemo } from 'react';
import { ActivityIndicator, Linking, View } from 'react-native';
import { WebView, type WebViewMessageEvent } from 'react-native-webview';
import { Sheet } from '@/ui/Sheet';
import { Text } from '@/ui/Text';
import { Button } from '@/ui/Button';
import { useTheme } from '@/theme/ThemeProvider';
import type { Payment } from '@/services/endpoints';

/**
 * Razorpay Standard Checkout inside a WebView, used only when the server
 * issued a real order (`provider: 'razorpay'`). The mock provider never shows
 * this: it settles straight away. The page is built here from the order the
 * server returned; no secret is in the app, only the public key id.
 *
 * UPI apps open through `intent:` / `upi:` links, which a WebView cannot load,
 * so those are handed to Android. Untested against live keys: verify with a
 * ₹1 order before launch.
 */
export type PaidResult = { providerPaymentId: string; signature: string };

const js = (v: unknown) => JSON.stringify(v).replace(/</g, '\\u003c');
const html = (p: Payment, name: string, phone: string, what: string) => `<!doctype html><html><head><meta name="viewport" content="width=device-width,initial-scale=1"><style>body{margin:0;background:#FAF6F7;font-family:sans-serif}</style></head><body>
<script src="https://checkout.razorpay.com/v1/checkout.js"></script>
<script>
  function post(o){ window.ReactNativeWebView.postMessage(JSON.stringify(o)); }
  var rzp = new Razorpay({
    key: ${js(p.keyId ?? '')}, order_id: ${js(p.orderId)}, amount: ${Math.round(p.amount * 100)}, currency: 'INR',
    name: 'Amruni', description: ${js(what)}, prefill: { name: ${js(name)}, contact: ${js(phone)} },
    theme: { color: '#A42A5E' },
    handler: function (r) { post({ ok: true, id: r.razorpay_payment_id, sig: r.razorpay_signature }); },
    modal: { ondismiss: function () { post({ ok: false, dismissed: true }); } }
  });
  rzp.on('payment.failed', function (e) { post({ ok: false, error: e.error && e.error.description }); });
  rzp.open();
</script></body></html>`;

export function PaymentSheet({ visible, payment, name, phone, what = 'Consultation', onPaid, onClose }: {
  visible: boolean; payment: Payment | null; name: string; phone: string; what?: string; onPaid: (r: PaidResult) => void; onClose: (reason?: string) => void;
}) {
  const { c } = useTheme();
  const source = useMemo(() => (payment ? { html: html(payment, name, phone, what), baseUrl: 'https://checkout.razorpay.com' } : null), [payment, name, phone, what]);

  const onMessage = (e: WebViewMessageEvent) => {
    try {
      const m = JSON.parse(e.nativeEvent.data) as { ok: boolean; id?: string; sig?: string; dismissed?: boolean; error?: string };
      if (m.ok && m.id && m.sig) onPaid({ providerPaymentId: m.id, signature: m.sig });
      else onClose(m.dismissed ? undefined : m.error ?? 'The payment did not go through.');
    } catch { onClose('The payment did not go through.'); }
  };

  return (
    <Sheet visible={visible && !!source} onClose={() => onClose()} title="Payment" max={0.92} scroll={false}>
      <View style={{ height: 520, marginTop: 8, borderRadius: 16, overflow: 'hidden', backgroundColor: c.bg }}>
        {source ? (
          <WebView
            originWhitelist={['*']}
            source={source}
            onMessage={onMessage}
            startInLoadingState
            renderLoading={() => <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}><ActivityIndicator color={c.brand} /></View>}
            onShouldStartLoadWithRequest={(req) => {
              if (/^https?:/i.test(req.url) || req.url === 'about:blank') return true;
              void Linking.openURL(req.url).catch(() => undefined);
              return false;
            }}
            setSupportMultipleWindows={false}
          />
        ) : null}
      </View>
      <Text variant="bodySm" color="inkSubtle" style={{ marginTop: 10 }}>Payments are handled by Razorpay. Amruni never sees your card or UPI details.</Text>
      <Button label="Cancel payment" variant="text" onPress={() => onClose()} />
    </Sheet>
  );
}
