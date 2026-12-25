// src/lib/browser.ts — in-app browser detection (Instagram/Facebook), escape to Chrome, storage helpers, tracking params.
export const isInAppBrowser = (): boolean => /FBAN|FBAV|FB_IAB|FBIOS|FB4A|Instagram|Messenger|Threads/i.test(navigator.userAgent);
export const isAndroid = (): boolean => /Android/i.test(navigator.userAgent);
export const isIOS = (): boolean => /iPhone|iPad|iPod/i.test(navigator.userAgent);

/** Opens the current (or given) https URL in Chrome on Android. On iOS there is no reliable way: show instructions instead. */
export function openInExternalBrowser(url: string = location.href): boolean {
  if (!isAndroid()) return false;
  const u = new URL(url);
  const intent = `intent://${u.host}${u.pathname}${u.search}#Intent;scheme=https;package=com.android.chrome;S.browser_fallback_url=${encodeURIComponent(u.href)};end`;
  location.href = intent;
  return true;
}

const safe = <T>(fn: () => T, fallback: T): T => { try { return fn(); } catch { return fallback; } };
export const store = {
  get<T>(key: string, fallback: T): T { return safe(() => { const v = localStorage.getItem(key); return v ? (JSON.parse(v) as T) : fallback; }, fallback); },
  set(key: string, value: unknown): void { safe(() => localStorage.setItem(key, JSON.stringify(value)), undefined); },
};
export interface SavedReport { id: string; k: string; product: string; name: string; createdAt: string }
export function rememberReport(r: SavedReport): void {
  const list = store.get<SavedReport[]>('vp_reports', []).filter((x) => x.id !== r.id);
  store.set('vp_reports', [r, ...list].slice(0, 20));
}

function getCookie(name: string): string | undefined {
  return document.cookie.split('; ').find((c) => c.startsWith(`${name}=`))?.split('=')[1];
}
/** Call once on app start: keeps fbclid as _fbc and utm_* params for the order (used by Meta Conversions API). */
export function captureTracking(): void {
  const p = new URLSearchParams(location.search);
  const fbclid = p.get('fbclid');
  if (fbclid && !getCookie('_fbc')) document.cookie = `_fbc=fb.1.${Date.now()}.${fbclid}; max-age=${90 * 86400}; path=/; SameSite=Lax`;
  const utm: Record<string, string> = {};
  for (const k of ['utm_source', 'utm_medium', 'utm_campaign', 'utm_content', 'utm_term']) { const v = p.get(k); if (v) utm[k] = v.slice(0, 200); }
  if (Object.keys(utm).length) safe(() => sessionStorage.setItem('vp_utm', JSON.stringify(utm)), undefined);
}
export function trackingForOrder(): { fbp?: string; fbc?: string; utm?: Record<string, string> } {
  const utm = safe(() => JSON.parse(sessionStorage.getItem('vp_utm') ?? 'null') as Record<string, string> | null, null);
  return { fbp: getCookie('_fbp'), fbc: getCookie('_fbc'), utm: utm ?? undefined };
}
/** Safe file name: letters, digits, spaces, dot, dash, underscore only. */
export const safeFileName = (s: string): string => s.normalize('NFKD').replace(/[^\p{L}\p{N} ._-]/gu, '').replace(/\s+/g, ' ').trim().slice(0, 60) || 'report';

/** True when the visitor tapped the main button on the static first screen before the app had finished loading. */
export function tappedEarly(): boolean { return (window as unknown as { __vpStart?: boolean }).__vpStart === true; }
export function clearEarlyTap(): void { (window as unknown as { __vpStart?: boolean }).__vpStart = false; }
