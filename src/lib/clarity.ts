// src/lib/clarity.ts — Microsoft Clarity (free session recordings + heatmaps), loaded only on public marketing pages.
// Never on /report (the URL carries the customer's secret access key and the page shows birth details), /find-report or /admin.
// Those pages are always reached by a full page load (plain links / server redirects), so checking the path once at load is enough.
const CLARITY_ID = 'zvkk5gy1mt';
const BLOCKED = /^\/(report|find-report|admin)(\/|$)/;

export function loadClarity(): void {
  try {
    if (typeof window === 'undefined' || !CLARITY_ID) return;
    if (BLOCKED.test(window.location.pathname)) return;
    if (/^(localhost|127\.0\.0\.1)$/.test(window.location.hostname)) return;
    const start = () => {
      const w = window as unknown as { clarity?: { (...a: unknown[]): void; q?: unknown[] } };
      w.clarity = w.clarity || function (...a: unknown[]) { (w.clarity!.q = w.clarity!.q || []).push(a); };
      const s = document.createElement('script');
      s.async = true;
      s.src = `https://www.clarity.ms/tag/${CLARITY_ID}`;
      document.head.appendChild(s);
    };
    const later = () => ('requestIdleCallback' in window ? (window as unknown as { requestIdleCallback: (f: () => void, o: object) => void }).requestIdleCallback(start, { timeout: 4000 }) : setTimeout(start, 2000));
    if (document.readyState === 'complete') later(); else window.addEventListener('load', later, { once: true });
  } catch { /* analytics must never break the site */ }
}
