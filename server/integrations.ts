// server/integrations.ts — optional Meta Conversions API (Purchase) and Resend email. Both are skipped if their env vars are missing.
import { createHash } from 'node:crypto';
import { BUSINESS, SITE_URL, env } from './config.js';
import type { OrderDoc } from './db.js';

const h = (s: string): string => createHash('sha256').update(s.trim().toLowerCase()).digest('hex');

export async function sendMetaPurchase(o: OrderDoc): Promise<boolean> {
  const pixel = env('META_PIXEL_ID'), token = env('META_CAPI_TOKEN');
  if (!pixel || !token) return false;
  const phone = o.customer.phone.replace(/\D/g, '');
  const userData: Record<string, unknown> = {
    em: [h(o.customer.email)], ph: [h(phone.length === 10 ? `91${phone}` : phone)], country: [h('in')],
    client_ip_address: o.tracking?.ip, client_user_agent: o.tracking?.ua, fbp: o.tracking?.fbp, fbc: o.tracking?.fbc,
  };
  const payload: Record<string, unknown> = {
    data: [{
      event_name: 'Purchase', event_time: Math.floor(Date.now() / 1000), event_id: o.id, action_source: 'website',
      event_source_url: `${SITE_URL}/report/${o.id}`, user_data: userData,
      custom_data: { currency: 'INR', value: o.amountPaise / 100, content_ids: [o.product], content_type: 'product', order_id: o.id },
    }],
  };
  if (env('META_TEST_EVENT_CODE')) payload.test_event_code = env('META_TEST_EVENT_CODE');
  try {
    const res = await fetch(`https://graph.facebook.com/${env('META_GRAPH_VERSION', 'v26.0')}/${pixel}/events?access_token=${encodeURIComponent(token)}`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload) });
    if (!res.ok) console.warn('[capi] failed', res.status, await res.text().catch(() => ''));
    return res.ok;
  } catch (e) { console.warn('[capi] error', e); return false; }
}

export async function sendEmail(to: string, subject: string, html: string): Promise<boolean> {
  const key = env('RESEND_API_KEY'), from = env('EMAIL_FROM');
  if (!key || !from || !to) return false;
  try {
    const res = await fetch('https://api.resend.com/emails', { method: 'POST', headers: { Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' }, body: JSON.stringify({ from, to: [to], subject, html, reply_to: BUSINESS.email || undefined }) });
    if (!res.ok) console.warn('[email] failed', res.status, await res.text().catch(() => ''));
    return res.ok;
  } catch (e) { console.warn('[email] error', e); return false; }
}

export function reminderHtml(m: { title: string; line: string; button: string; why: string; stop: string; link: string; stopLink: string }): string {
  const esc = (s: string): string => s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c] as string);
  return `<div style="font-family:Arial,sans-serif;max-width:520px;margin:auto;color:#2a1230">
  <h2 style="color:#5b2a5e">${esc(m.title)}</h2>
  <p style="font-size:18px;line-height:1.6">${esc(m.line)}</p>
  <p><a href="${esc(m.link)}" style="background:#f3b27a;color:#2a1230;padding:12px 20px;border-radius:999px;text-decoration:none;font-weight:bold">${esc(m.button)}</a></p>
  <p style="font-size:12px;color:#777">${esc(BUSINESS.brand)}, ${esc(BUSINESS.address)}. ${esc(m.why)} <a href="${esc(m.stopLink)}" style="color:#777">${esc(m.stop)}</a></p></div>`;
}

export function reportEmailHtml(name: string, productName: string, link: string): string {
  const esc = (s: string): string => s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c] as string);
  return `<div style="font-family:Arial,sans-serif;max-width:520px;margin:auto;color:#1f1d3a">
  <h2 style="color:#2b2766">${esc(BUSINESS.brand)}</h2>
  <p>Namaste ${esc(name)},</p>
  <p>Thank you for your purchase. Your <b>${esc(productName)}</b> is ready.</p>
  <p><a href="${link}" style="background:#e8a33d;color:#1f1d3a;padding:12px 20px;border-radius:8px;text-decoration:none;font-weight:bold">Open my report</a></p>
  <p style="font-size:13px;color:#555">Keep this email: the button always opens your report and the PDF download. If you open it inside Instagram or Facebook, choose "Open in browser" to download the PDF.</p>
  <p style="font-size:12px;color:#777">${esc(BUSINESS.legalName)}, ${esc(BUSINESS.address)}${BUSINESS.email ? ' · ' + esc(BUSINESS.email) : ''}</p></div>`;
}
