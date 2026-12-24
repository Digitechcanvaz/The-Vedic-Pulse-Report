// Wraps a form field. When that field is flagged as missing, it scrolls into view, flashes, and shows its message underneath.
import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react';

export interface Flag { name: string; msg: string; tick: number }
export function useFlag(): { flagged: Flag | null; flag: (name: string, msg: string) => void; clearFlag: () => void } {
  const [flagged, setFlagged] = useState<Flag | null>(null);
  const flag = useCallback((name: string, msg: string) => setFlagged((f) => ({ name, msg, tick: (f?.tick ?? 0) + 1 })), []);
  const clearFlag = useCallback(() => setFlagged(null), []);
  return { flagged, flag, clearFlag };
}

export function Field({ name, flagged, showMsg = true, children }: { name: string; flagged: Flag | null; showMsg?: boolean; children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  const on = flagged?.name === name;
  const tick = on ? flagged.tick : 0;
  useEffect(() => {
    const el = ref.current;
    if (!tick || !el) return;
    const calm = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    el.scrollIntoView({ behavior: calm ? 'auto' : 'smooth', block: 'center' });
    // Restart the animation even if the same field is missed twice in a row.
    el.classList.remove('vp-flash');
    void el.offsetWidth;
    el.classList.add('vp-flash');
    const focus = window.setTimeout(() => el.querySelector<HTMLElement>('input:not([type=checkbox]):not([disabled]), textarea')?.focus({ preventScroll: true }), 500);
    // Another scroll can cut ours short (page change, keyboard opening). If the field is still not fully in view, jump to it.
    const settle = window.setTimeout(() => { const r = el.getBoundingClientRect(); if (r.top < 64 || r.bottom > window.innerHeight - 8) el.scrollIntoView({ block: 'center' }); }, 750);
    const done = window.setTimeout(() => el.classList.remove('vp-flash'), 2600);
    return () => { window.clearTimeout(focus); window.clearTimeout(settle); window.clearTimeout(done); el.classList.remove('vp-flash'); };
  }, [tick]);
  return (
    <div ref={ref} data-field={name} className="vp-field min-w-0">
      {children}
      {on && showMsg && <p role="alert" className="mt-1.5 text-sm text-red-200 font-semibold [overflow-wrap:anywhere]">{flagged.msg}</p>}
    </div>
  );
}
