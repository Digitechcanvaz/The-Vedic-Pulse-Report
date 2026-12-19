// src/lib/pixel.ts — Meta Pixel, loaded after the page is interactive so it never slows the first paint.
declare global { interface Window { fbq?: ((...args: unknown[]) => void) & { callMethod?: unknown; queue?: unknown[]; loaded?: boolean; version?: string; push?: unknown } ; _fbq?: unknown } }
let started = false;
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
    window.fbq?.('track', 'PageView');
  };
  const idle = (cb: () => void): void => { const w = window as Window & { requestIdleCallback?: (c: () => void, o?: { timeout: number }) => void }; if (w.requestIdleCallback) w.requestIdleCallback(cb, { timeout: 3000 }); else setTimeout(cb, 1500); };
  if (document.readyState === 'complete') idle(start); else window.addEventListener('load', () => idle(start), { once: true });
}
export function track(event: 'PageView' | 'ViewContent' | 'Lead' | 'InitiateCheckout' | 'Purchase', params?: Record<string, unknown>, eventId?: string): void {
  window.fbq?.('track', event, params ?? {}, eventId ? { eventID: eventId } : undefined);
}
