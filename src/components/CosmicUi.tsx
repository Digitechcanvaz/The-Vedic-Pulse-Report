import React, { useEffect, useRef, useState } from 'react';
import { Heart } from 'lucide-react';
import { ZODIAC_ORDER, zodiacPath } from './ZodiacIcons';

/**
 * Fades content up once when it scrolls into view via IntersectionObserver.
 * Falls back to visible immediately if reduced motion is preferred or observer is unavailable.
 */
export function Reveal({
  children,
  className = '',
  delayMs = 0,
}: {
  children: React.ReactNode;
  className?: string;
  delayMs?: number;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(() => {
    if (typeof window === 'undefined') return true;
    return (
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ||
      typeof IntersectionObserver === 'undefined'
    );
  });

  useEffect(() => {
    if (visible) return;
    const el = ref.current;
    if (!el) return;
    const io = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          setVisible(true);
          io.disconnect();
        }
      },
      { threshold: 0.12, rootMargin: '0px 0px -32px 0px' },
    );
    io.observe(el);
    return () => io.disconnect();
  }, [visible]);

  return (
    <div
      ref={ref}
      className={`vp-reveal ${visible ? 'is-visible' : ''} ${className}`}
      style={delayMs ? { transitionDelay: `${delayMs}ms` } : undefined}
    >
      {children}
    </div>
  );
}

/**
 * Thin gold divider with a small 8-point star centered in the middle.
 */
export function GoldDivider({ className = '', align = 'left' }: { className?: string; align?: 'left' | 'center' }) {
  return (
    <div
      aria-hidden="true"
      className={`flex items-center gap-2.5 ${align === 'center' ? 'justify-center mx-auto max-w-[240px]' : 'max-w-[200px]'} ${className}`}
    >
      <span className="h-px flex-1 bg-gradient-to-r from-transparent via-gold/65 to-gold" />
      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" className="shrink-0 text-gold">
        <path
          d="M12 2L13.9 9.1L21 11L13.9 12.9L12 20L10.1 12.9L3 11L10.1 9.1L12 2Z"
          fill="currentColor"
        />
      </svg>
      <span className="h-px flex-1 bg-gradient-to-l from-transparent via-gold/65 to-gold" />
    </div>
  );
}

/**
 * Small rotating gold/violet zodiac wheel icon for the Varshphal card.
 */
export function VarshphalIcon() {
  return (
    <svg
      width="32"
      height="32"
      viewBox="0 0 40 40"
      fill="none"
      aria-hidden="true"
      className="vp-icon-wheel shrink-0"
    >
      <circle cx="20" cy="20" r="17" stroke="url(#vpVarshGold)" strokeWidth="1.2" strokeOpacity="0.85" />
      <circle cx="20" cy="20" r="10.5" stroke="#A78BFA" strokeWidth="0.9" strokeOpacity="0.7" />
      <circle cx="20" cy="20" r="2.2" fill="#FFE3A3" />
      {ZODIAC_ORDER.map((sign, i) => {
        const angle = (i * 30 * Math.PI) / 180;
        const x1 = 20 + Math.cos(angle) * 10.5;
        const y1 = 20 + Math.sin(angle) * 10.5;
        const x2 = 20 + Math.cos(angle) * 17;
        const y2 = 20 + Math.sin(angle) * 17;
        const gx = 20 + Math.cos(angle + Math.PI / 12) * 13.8;
        const gy = 20 + Math.sin(angle + Math.PI / 12) * 13.8;
        return (
          <g key={sign}>
            <line x1={x1} y1={y1} x2={x2} y2={y2} stroke="#F5B942" strokeOpacity="0.35" strokeWidth="0.7" />
            <g transform={`translate(${gx - 2.3}, ${gy - 2.3}) scale(0.19)`} stroke="#FFE3A3" strokeWidth="3.6" fill="none">
              {zodiacPath(sign)}
            </g>
          </g>
        );
      })}
      <defs>
        <linearGradient id="vpVarshGold" x1="3" y1="3" x2="37" y2="37" gradientUnits="userSpaceOnUse">
          <stop stopColor="#FFE3A3" />
          <stop offset="1" stopColor="#7C3AED" />
        </linearGradient>
      </defs>
    </svg>
  );
}

/**
 * Clear 24px rose-gradient heart with one small dot orbiting it.
 */
export function LoveIcon() {
  return (
    <span className="relative w-8 h-8 inline-flex items-center justify-center shrink-0" aria-hidden="true">
      <svg width="32" height="32" viewBox="0 0 32 32" fill="none" className="absolute inset-0 overflow-visible">
        <defs>
          <linearGradient id="vpLoveHeartGrad" x1="4" y1="6" x2="28" y2="28" gradientUnits="userSpaceOnUse">
            <stop stopColor="#FDA4AF" />
            <stop offset="0.55" stopColor="#F43F5E" />
            <stop offset="1" stopColor="#DB2777" />
          </linearGradient>
        </defs>
        <circle cx="16" cy="16" r="14.5" stroke="#FB7185" strokeOpacity="0.28" strokeWidth="1" strokeDasharray="2 3" />
        <g className="vp-icon-orbit-dot">
          <circle cx="16" cy="1.5" r="2.2" fill="#FFE3A3" />
        </g>
      </svg>
      <Heart
        width={24}
        height={24}
        strokeWidth={1.6}
        fill="url(#vpLoveHeartGrad)"
        stroke="#FFE4E6"
        className="relative"
      />
    </span>
  );
}

/**
 * Glowing traditional diya with softly flickering flame for the Muhurat card.
 */
export function MuhuratIcon() {
  return (
    <svg width="32" height="32" viewBox="0 0 40 40" fill="none" aria-hidden="true" className="shrink-0">
      <circle cx="20" cy="14" r="10" fill="url(#vpDiyaGlow)" className="vp-icon-diya-glow" />
      <path
        d="M20 7.5C21.5 10.5 24 13 24 15.8C24 18.2 22.2 20 20 20C17.8 20 16 18.2 16 15.8C16 13 18.5 10.5 20 7.5Z"
        fill="url(#vpFlameGrad)"
        className="vp-icon-flame"
      />
      <path
        d="M20 12.2C20.9 13.8 21.8 15 21.8 16.4C21.8 17.5 21 18.3 20 18.3C19 18.3 18.2 17.5 18.2 16.4C18.2 15 19.1 13.8 20 12.2Z"
        fill="#FFF7DC"
        className="vp-icon-flame"
      />
      <path
        d="M8.5 22.5C11.5 24.4 28.5 24.4 31.5 22.5C30.4 27.6 26.1 31 20 31C13.9 31 9.6 27.6 8.5 22.5Z"
        fill="#0F766E"
        stroke="#5EEAD4"
        strokeWidth="1.2"
      />
      <path d="M10.5 23.2C14.5 24.6 25.5 24.6 29.5 23.2" stroke="#FFE3A3" strokeOpacity="0.65" strokeWidth="1" />
      <defs>
        <radialGradient id="vpDiyaGlow" cx="0" cy="0" r="1" gradientUnits="userSpaceOnUse" gradientTransform="translate(20 15) rotate(90) scale(10)">
          <stop stopColor="#FFE3A3" stopOpacity="0.55" />
          <stop offset="0.55" stopColor="#F5B942" stopOpacity="0.2" />
          <stop offset="1" stopColor="#F5B942" stopOpacity="0" />
        </radialGradient>
        <linearGradient id="vpFlameGrad" x1="20" y1="7.5" x2="20" y2="20" gradientUnits="userSpaceOnUse">
          <stop stopColor="#FFF7DC" />
          <stop offset="0.55" stopColor="#F5B942" />
          <stop offset="1" stopColor="#DB7706" />
        </linearGradient>
      </defs>
    </svg>
  );
}

const SPARKLES = Array.from({ length: 12 }, (_, i) => {
  const angle = (i * 30 * Math.PI) / 180;
  const dist = i % 2 === 0 ? 74 : 52;
  return {
    tx: Math.round(Math.cos(angle) * dist),
    ty: Math.round(Math.sin(angle) * dist),
    size: i % 3 === 0 ? 8 : 5,
    delay: (i % 4) * 35,
  };
});

/**
 * Brief celebratory burst of gold sparkles when the free preview card appears.
 */
export function SparkleBurst() {
  return (
    <div aria-hidden="true" className="vp-sparkle-burst">
      {SPARKLES.map((s, idx) => (
        <span
          key={idx}
          className="vp-sparkle"
          style={
            {
              width: `${s.size}px`,
              height: `${s.size}px`,
              '--tx': `${s.tx}px`,
              '--ty': `${s.ty}px`,
              animationDelay: `${s.delay}ms`,
            } as React.CSSProperties
          }
        />
      ))}
    </div>
  );
}
