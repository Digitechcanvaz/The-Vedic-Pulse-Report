// server/payments.ts — Razorpay Orders API + signature checks (no SDK needed).
import { createHmac, timingSafeEqual, randomBytes, createHash } from 'node:crypto';
import { env, paymentMode } from './config.js';

const API = 'https://api.razorpay.com/v1';
const auth = (): string => 'Basic ' + Buffer.from(`${env('RAZORPAY_KEY_ID')}:${env('RAZORPAY_KEY_SECRET')}`).toString('base64');

export function safeEqualHex(a: string, b: string): boolean {
  const x = Buffer.from(a || '', 'utf8'), y = Buffer.from(b || '', 'utf8');
  return x.length === y.length && timingSafeEqual(x, y);
}
export const sha256 = (s: string): string => createHash('sha256').update(s).digest('hex');
export const newAccessKey = (): string => randomBytes(24).toString('base64url');
export const newOrderId = (): string => 'VP' + Date.now().toString(36).toUpperCase() + randomBytes(3).toString('hex').toUpperCase();

export async function createRazorpayOrder(amountPaise: number, receipt: string, notes: Record<string, string>): Promise<{ id: string; amount: number; currency: string }> {
  if (paymentMode() === 'demo') return { id: `order_demo_${receipt}`, amount: amountPaise, currency: 'INR' };
  const res = await fetch(`${API}/orders`, {
    method: 'POST', headers: { Authorization: auth(), 'Content-Type': 'application/json' },
    body: JSON.stringify({ amount: amountPaise, currency: 'INR', receipt: receipt.slice(0, 40), notes }),
  });
  const body = (await res.json().catch(() => ({}))) as { id?: string; amount?: number; currency?: string; error?: { description?: string } };
  if (!res.ok || !body.id) throw new Error(`Razorpay order failed: ${res.status} ${body.error?.description ?? ''}`);
  return { id: body.id, amount: body.amount ?? amountPaise, currency: body.currency ?? 'INR' };
}

/** Checkout success signature = HMAC_SHA256(order_id + "|" + payment_id, key_secret) */
export function verifyCheckoutSignature(razorpayOrderId: string, paymentId: string, signature: string): boolean {
  const secret = env('RAZORPAY_KEY_SECRET');
  if (!secret || !signature) return false;
  const expected = createHmac('sha256', secret).update(`${razorpayOrderId}|${paymentId}`).digest('hex');
  return safeEqualHex(expected, signature);
}
/** Webhook signature = HMAC_SHA256(raw request body, webhook_secret) */
export function verifyWebhookSignature(rawBody: Buffer, signature: string): boolean {
  const secret = env('RAZORPAY_WEBHOOK_SECRET');
  if (!secret) return false;
  const expected = createHmac('sha256', secret).update(rawBody).digest('hex');
  return safeEqualHex(expected, signature);
}

export async function fetchPayment(paymentId: string): Promise<{ id: string; order_id: string; status: string; amount: number; email?: string; contact?: string } | null> {
  if (paymentMode() === 'demo') return null;
  const res = await fetch(`${API}/payments/${encodeURIComponent(paymentId)}`, { headers: { Authorization: auth() } });
  if (!res.ok) return null;
  return (await res.json()) as { id: string; order_id: string; status: string; amount: number; email?: string; contact?: string };
}
export async function fetchOrderPayments(razorpayOrderId: string): Promise<{ id: string; status: string; amount: number }[]> {
  if (paymentMode() === 'demo') return [];
  const res = await fetch(`${API}/orders/${encodeURIComponent(razorpayOrderId)}/payments`, { headers: { Authorization: auth() } });
  if (!res.ok) return [];
  const body = (await res.json()) as { items?: { id: string; status: string; amount: number }[] };
  return body.items ?? [];
}
export async function refundPayment(paymentId: string): Promise<{ ok: boolean; message: string }> {
  if (paymentMode() === 'demo') return { ok: true, message: 'demo refund' };
  const res = await fetch(`${API}/payments/${encodeURIComponent(paymentId)}/refund`, { method: 'POST', headers: { Authorization: auth(), 'Content-Type': 'application/json' }, body: JSON.stringify({ speed: 'normal' }) });
  const body = (await res.json().catch(() => ({}))) as { id?: string; error?: { description?: string } };
  return { ok: res.ok, message: body.id ?? body.error?.description ?? String(res.status) };
}
