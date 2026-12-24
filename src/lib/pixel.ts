// src/lib/pixel.ts — Meta Pixel, loaded after the page is interactive so it never slows the first paint.
declare global { interface Window { fbq?: ((...args: unknown[]) => void) & { callMethod?: unknown; queue?: unknown[]; loaded?: boolean; version?: string; push?: unknown } ; _fbq?: unknown } }
let started = false;
let ready = false;
const pending: Array<[string, Record<string, unknown> | undefined, string | undefined]> = [];
export function initPixel(pixelId: string): void {
  if (started || !pixelId) return;
  started = true;
  const start = (): void => {
    /* eslint-disable */
    (function (f: any, b: Document, e: string, v: string) {
      if (f.fbq) return;
      const n: any = (f.fbq = function (...args: unknown[]) { n.callMethod ? n.callMethod.apply(n, args) : n.queue.push(args); });
      if (!f._fbq) f._fbq = n;
      n.push = n; n.loaded = true; n.version = '2.0'; n.queue = [];
      const t = b.createElement(e) as HTMLScriptElement; t.async = true; t.src = v;
      const s = b.getElementsByTagName(e)[0]; s.parentNode!.insertBefore(t, s);
    })(window, document, 'script', 'https://connect.facebook.net/en_US/fbevents.js');
    /* eslint-enable */
    window.fbq?.('init', pixelId);
    ready = true;
    // Send whatever happened before the Pixel was ready (page view, ViewContent, Purchase), in order.
    const queued = pending.splice(0);
    if (!queued.some((q) => q[0] === 'PageView')) window.fbq?.('track', 'PageView');
    for (const [ev, params, eventId] of queued) window.fbq?.('track', ev, params ?? {}, eventId ? { eventID: eventId } : undefined);
  };
  const idle = (cb: () => void): void => { const w = window as Window & { requestIdleCallback?: (c: () => void, o?: { timeout: number }) => void }; if (w.requestIdleCallback) w.requestIdleCallback(cb, { timeout: 3000 }); else setTimeout(cb, 1500); };
  if (document.readyState === 'complete') idle(start); else window.addEventListener('load', () => idle(start), { once: true });
}
export function track(event: 'PageView' | 'ViewContent' | 'Lead' | 'InitiateCheckout' | 'Purchase', params?: Record<string, unknown>, eventId?: string): void {
  // The Pixel loads after the page is idle, so early events wait here instead of being dropped.
  if (!ready) { if (pending.length < 30) pending.push([event, params, eventId]); return; }
  window.fbq?.('track', event, params ?? {}, eventId ? { eventID: eventId } : undefined);
}

/** One Lead per visitor per product, so Meta optimises on people and not on repeat taps or page refreshes. */
export function trackLeadOnce(product: string): void {
  const key = `vp_lead_${product}`;
  try { if (localStorage.getItem(key)) return; localStorage.setItem(key, '1'); } catch { /* storage blocked: still count it */ }
  track('Lead', { content_ids: [product] });
}
