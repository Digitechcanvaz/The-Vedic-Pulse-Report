// src/lib/razorpay.ts — loads Razorpay Standard Checkout only when the user pays.
import type { OrderResponse } from './api';

declare global { interface Window { Razorpay?: new (opts: Record<string, unknown>) => { open: () => void; on: (evt: string, cb: (r: unknown) => void) => void } } }
let loading: Promise<void> | null = null;
export function loadRazorpay(): Promise<void> {
  if (window.Razorpay) return Promise.resolve();
  if (!loading) {
    loading = new Promise((resolve, reject) => {
      const s = document.createElement('script');
      s.src = 'https://checkout.razorpay.com/v1/checkout.js';
      s.async = true;
      s.onload = () => resolve();
      s.onerror = () => { loading = null; reject(new Error('Could not load the payment window. Please check your internet and try again.')); };
      document.head.appendChild(s);
    });
  }
  return loading;
}
/** Opens checkout. With redirect:true Razorpay posts the result to callback_url, and the server redirects to the report. */
export async function openCheckout(o: OrderResponse, onDismiss: () => void, onFailed: (msg: string) => void): Promise<void> {
  await loadRazorpay();
  if (!window.Razorpay) throw new Error('Payment window not available');
  const rzp = new window.Razorpay({ ...o.checkout, modal: { ondismiss: onDismiss, confirm_close: true }, retry: { enabled: true } });
  rzp.on('payment.failed', (r: unknown) => onFailed((r as { error?: { description?: string } })?.error?.description ?? 'Payment failed. Please try again.'));
  rzp.open();
}
