import React, { Component, useEffect, useRef, useState } from 'react';
import { ZODIAC_ORDER, ZodiacIcon, zodiacPath } from './ZodiacIcons';

class CosmicErrorBoundary extends Component<
  { children: React.ReactNode },
  { hasError: boolean }
> {
  state = { hasError: false };

  static getDerivedStateFromError(): { hasError: boolean } {
    return { hasError: true };
  }

  componentDidCatch(): void {
    // Render nothing if the cosmic backdrop fails in an in-app WebView
  }

  render() {
    if (this.state.hasError) return null;
    return this.props.children;
  }
}

interface Star {
  x: number;
  y: number;
  r: number;
  layer: 0 | 1 | 2;
  speedX: number;
  speedY: number;
  phase: number;
  twinkleSpeed: number;
  hue: string;
}

interface CosmicRay {
  x: number;
  y: number;
  dx: number;
  dy: number;
  len: number;
  age: number;
  life: number;
}

const STAR_COLORS = ['#F4F1FF', '#FFE3A3', '#D6CEFF', '#9FEAE2'];

function makeStars(count: number, w: number, h: number): Star[] {
  const stars: Star[] = [];
  for (let i = 0; i < count; i++) {
    const roll = Math.random();
    const layer: 0 | 1 | 2 = roll < 0.52 ? 0 : roll < 0.84 ? 1 : 2;
    const r = layer === 0 ? 0.65 + Math.random() * 0.5 : layer === 1 ? 0.95 + Math.random() * 0.75 : 1.45 + Math.random() * 0.9;
    const drift = layer === 0 ? 2.5 : layer === 1 ? 6 : 11;
    stars.push({
      x: Math.random() * w,
      y: Math.random() * h,
      r,
      layer,
      speedX: drift * (0.4 + Math.random() * 0.6),
      speedY: drift * 0.25 * (Math.random() - 0.35),
      phase: Math.random() * Math.PI * 2,
      twinkleSpeed: 0.55 + Math.random() * 1.1,
      hue: STAR_COLORS[Math.floor(Math.random() * STAR_COLORS.length)],
    });
  }
  return stars;
}

/**
 * Fixed full-viewport cosmic backdrop behind every page:
 * - 3 soft CSS nebula clouds (violet, magenta, teal)
 * - Canvas starfield (3 depth layers, twinkle + slow drift)
 * - Diagonal gold-to-transparent cosmic ray streaks every 4-7 s
 * Respects prefers-reduced-motion, visibilityState, DPR <= 2, and 30 fps cap on low-core phones.
 */
function CosmicBackgroundInner() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [reducedMotion, setReducedMotion] = useState(false);

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const sync = () => setReducedMotion(mq.matches);
    sync();
    if (mq.addEventListener) {
      mq.addEventListener('change', sync);
      return () => mq.removeEventListener('change', sync);
    }
    if (mq.addListener) {
      mq.addListener(sync);
      return () => mq.removeListener(sync);
    }
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    let ctx: CanvasRenderingContext2D | null = null;
    try {
      ctx = canvas.getContext('2d', { alpha: true });
    } catch {
      return;
    }
    if (!ctx) return;

    const isMobile = window.innerWidth < 768;
    const cores = navigator.hardwareConcurrency || 4;
    const targetFps = isMobile && cores <= 4 ? 30 : 60;
    const minFrameMs = 1000 / targetFps;

    let width = window.innerWidth;
    let height = window.innerHeight;
    let dpr = Math.min(window.devicePixelRatio || 1, 2);
    let stars = makeStars(isMobile ? 120 : 220, width, height);
    let rays: CosmicRay[] = [];
    let nextRayIn = 3.5 + Math.random() * 2.5;
    let rafId = 0;
    let lastTs = 0;
    let paused = document.hidden;
    let disposed = false;

    const resize = () => {
      width = window.innerWidth;
      height = window.innerHeight;
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const count = width < 768 ? 120 : 220;
      if (Math.abs(stars.length - count) > 40) {
        stars = makeStars(count, width, height);
      }
    };

    const drawStatic = () => {
      ctx.clearRect(0, 0, width, height);
      for (const s of stars) {
        const baseAlpha = s.layer === 0 ? 0.35 : s.layer === 1 ? 0.58 : 0.85;
        ctx.globalAlpha = baseAlpha;
        ctx.fillStyle = s.hue;
        ctx.beginPath();
        ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
    };

    const spawnRay = () => {
      const mobileNow = width < 768;
      if (mobileNow && rays.length >= 1) return;
      if (rays.length >= 2) return;
      const startX = -60 + Math.random() * (width * 0.72);
      const startY = Math.random() * (height * 0.42);
      const angle = (22 + Math.random() * 14) * (Math.PI / 180);
      const speed = 520 + Math.random() * 240;
      rays.push({
        x: startX,
        y: startY,
        dx: Math.cos(angle) * speed,
        dy: Math.sin(angle) * speed,
        len: mobileNow ? 110 + Math.random() * 50 : 160 + Math.random() * 90,
        age: 0,
        life: 0.9 + Math.random() * 0.45,
      });
    };

    const tick = (ts: number) => {
      if (disposed || paused) return;
      if (!lastTs) lastTs = ts;
      const elapsedMs = ts - lastTs;
      if (elapsedMs < minFrameMs) {
        rafId = requestAnimationFrame(tick);
        return;
      }
      const dt = Math.min(elapsedMs / 1000, 0.1);
      lastTs = ts;
      const tSec = ts / 1000;

      ctx.clearRect(0, 0, width, height);

      // Stars
      for (const s of stars) {
        s.x += s.speedX * dt;
        s.y += s.speedY * dt;
        if (s.x > width + 4) s.x = -4;
        if (s.x < -4) s.x = width + 4;
        if (s.y > height + 4) s.y = -4;
        if (s.y < -4) s.y = height + 4;

        const base = s.layer === 0 ? 0.25 : s.layer === 1 ? 0.46 : 0.72;
        const amp = s.layer === 0 ? 0.18 : s.layer === 1 ? 0.28 : 0.28;
        const alpha = base + amp * Math.sin(tSec * s.twinkleSpeed + s.phase);
        ctx.globalAlpha = Math.max(0.08, Math.min(1, alpha));
        ctx.fillStyle = s.hue;
        ctx.beginPath();
        ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
        ctx.fill();
      }

      // Cosmic rays (every 4-7 s)
      nextRayIn -= dt;
      if (nextRayIn <= 0) {
        spawnRay();
        nextRayIn = 4 + Math.random() * 3;
      }

      for (let i = rays.length - 1; i >= 0; i--) {
        const ray = rays[i];
        ray.age += dt;
        ray.x += ray.dx * dt;
        ray.y += ray.dy * dt;
        const p = ray.age / ray.life;
        if (p >= 1) {
          rays.splice(i, 1);
          continue;
        }
        const opacity = p < 0.2 ? p / 0.2 : 1 - (p - 0.2) / 0.8;
        const norm = Math.hypot(ray.dx, ray.dy) || 1;
        const tx = ray.x - (ray.dx / norm) * ray.len;
        const ty = ray.y - (ray.dy / norm) * ray.len;

        const grad = ctx.createLinearGradient(ray.x, ray.y, tx, ty);
        grad.addColorStop(0, `rgba(255, 227, 163, ${Math.min(1, opacity * 0.95)})`);
        grad.addColorStop(0.3, `rgba(245, 185, 66, ${opacity * 0.6})`);
        grad.addColorStop(1, 'rgba(245, 185, 66, 0)');

        ctx.globalAlpha = 1;
        ctx.strokeStyle = grad;
        ctx.lineWidth = 1.6;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(tx, ty);
        ctx.lineTo(ray.x, ray.y);
        ctx.stroke();
      }

      ctx.globalAlpha = 1;
      rafId = requestAnimationFrame(tick);
    };

    const startLoop = () => {
      if (disposed) return;
      resize();
      if (reducedMotion) {
        drawStatic();
        return;
      }
      lastTs = 0;
      if (!paused) rafId = requestAnimationFrame(tick);
    };

    const onVisibility = () => {
      paused = document.hidden;
      if (paused) {
        cancelAnimationFrame(rafId);
      } else if (!reducedMotion && !disposed) {
        lastTs = 0;
        rafId = requestAnimationFrame(tick);
      }
    };

    const onResize = () => {
      resize();
      if (reducedMotion) drawStatic();
    };

    document.addEventListener('visibilitychange', onVisibility);
    window.addEventListener('resize', onResize, { passive: true });

    // Defer canvas start until after first paint; safe fallback for iPhones (no requestIdleCallback)
    const win = window as Window & {
      requestIdleCallback?: (cb: () => void, opts?: { timeout: number }) => number;
      cancelIdleCallback?: (id: number) => void;
    };
    const hasNativeIdle = typeof win.requestIdleCallback === 'function';
    const idle = hasNativeIdle
      ? (cb: () => void) => win.requestIdleCallback!(cb, { timeout: 300 })
      : (cb: () => void) => window.setTimeout(cb, 300);
    const scheduleId = idle(() => {
      try {
        startLoop();
      } catch {
        // Silently skip canvas animation if WebView throws
      }
    });

    return () => {
      disposed = true;
      cancelAnimationFrame(rafId);
      if (hasNativeIdle && typeof win.cancelIdleCallback === 'function') {
        win.cancelIdleCallback(scheduleId);
      } else {
        clearTimeout(scheduleId);
      }
      document.removeEventListener('visibilitychange', onVisibility);
      window.removeEventListener('resize', onResize);
    };
  }, [reducedMotion]);

  return (
    <div className="vp-cosmic-bg" aria-hidden="true">
      {/* Base deep-space radial gradient */}
      <div className="vp-cosmic-base" />
      {/* 3 soft nebula clouds animated with CSS transform only */}
      <div className="vp-nebula vp-nebula-violet" />
      <div className="vp-nebula vp-nebula-magenta" />
      <div className="vp-nebula vp-nebula-teal" />
      {/* Twinkling starfield + diagonal cosmic rays */}
      <canvas ref={canvasRef} className="vp-cosmic-canvas" />
    </div>
  );
}

export function CosmicBackground() {
  return (
    <CosmicErrorBoundary>
      <CosmicBackgroundInner />
    </CosmicErrorBoundary>
  );
}

const FLOATING_GLYPHS: {
  sign: (typeof ZODIAC_ORDER)[number];
  left: string;
  size: number;
  delay: string;
  duration: string;
}[] = [
  { sign: 'mesha', left: '6%', size: 22, delay: '0s', duration: '18s' },
  { sign: 'karka', left: '19%', size: 18, delay: '-5s', duration: '21s' },
  { sign: 'tula', left: '34%', size: 20, delay: '-11s', duration: '19s' },
  { sign: 'vrishchika', left: '51%', size: 17, delay: '-3s', duration: '23s' },
  { sign: 'dhanu', left: '68%', size: 21, delay: '-8s', duration: '20s' },
  { sign: 'kumbha', left: '82%', size: 19, delay: '-14s', duration: '22s' },
  { sign: 'meena', left: '93%', size: 22, delay: '-6s', duration: '17s' },
];

/**
 * Large rotating thin-gold zodiac wheel (120 s rotation) with all 12 rashi line icons
 * and 7 small gently rising rashi glyphs behind the Home hero.
 */
function HeroZodiacLayerInner() {
  return (
    <div className="vp-hero-zodiac" aria-hidden="true">
      {/* Floating rashi signs */}
      <div className="vp-float-layer">
        {FLOATING_GLYPHS.map((g) => (
          <span
            key={g.sign}
            className="vp-float-glyph"
            style={{
              left: g.left,
              animationDelay: g.delay,
              animationDuration: g.duration,
            }}
          >
            <ZodiacIcon sign={g.sign} size={g.size} strokeWidth={1.3} />
          </span>
        ))}
      </div>

      {/* Rotating zodiac wheel */}
      <svg viewBox="0 0 600 600" className="vp-zodiac-wheel" fill="none">
        <circle cx="300" cy="300" r="276" stroke="currentColor" strokeOpacity="0.28" strokeWidth="1" />
        <circle cx="300" cy="300" r="230" stroke="currentColor" strokeOpacity="0.22" strokeWidth="1" />
        <circle
          cx="300"
          cy="300"
          r="176"
          stroke="currentColor"
          strokeOpacity="0.2"
          strokeWidth="0.9"
          strokeDasharray="4 6"
        />
        <circle cx="300" cy="300" r="102" stroke="currentColor" strokeOpacity="0.16" strokeWidth="0.9" />

        {ZODIAC_ORDER.map((sign, i) => {
          const deg = i * 30;
          const rad = ((deg - 90 + 15) * Math.PI) / 180;
          const lineRad = ((deg - 90) * Math.PI) / 180;
          const gx = 300 + Math.cos(rad) * 253;
          const gy = 300 + Math.sin(rad) * 253;
          const x1 = 300 + Math.cos(lineRad) * 176;
          const y1 = 300 + Math.sin(lineRad) * 176;
          const x2 = 300 + Math.cos(lineRad) * 276;
          const y2 = 300 + Math.sin(lineRad) * 276;

          return (
            <g key={sign}>
              <line
                x1={x1}
                y1={y1}
                x2={x2}
                y2={y2}
                stroke="currentColor"
                strokeOpacity="0.16"
                strokeWidth="0.8"
              />
              <g
                transform={`translate(${gx} ${gy}) rotate(${deg + 15}) scale(0.95) translate(-12 -12)`}
                stroke="currentColor"
                strokeOpacity="0.52"
                strokeWidth="1.5"
                strokeLinecap="round"
                strokeLinejoin="round"
                fill="none"
              >
                <path d={zodiacPath(sign)} />
              </g>
            </g>
          );
        })}
      </svg>
    </div>
  );
}

export function HeroZodiacLayer() {
  return (
    <CosmicErrorBoundary>
      <HeroZodiacLayerInner />
    </CosmicErrorBoundary>
  );
}
