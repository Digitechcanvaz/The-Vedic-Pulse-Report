import { useEffect, useRef, useState } from 'react';
import type { Lang, ProductId } from '../lib/api';
import { useConfig } from '../context/ConfigContext';

const IST_TZ = 'Asia/Kolkata';

export function discountPercent(regularPrice?: number, launchPrice?: number): number | null {
  if (
    typeof regularPrice !== 'number' ||
    typeof launchPrice !== 'number' ||
    regularPrice <= 0 ||
    launchPrice >= regularPrice
  ) {
    return null;
  }
  return Math.round(((regularPrice - launchPrice) / regularPrice) * 100);
}

/** Format an ISO timestamp in en-IN IST into date, time, and next-day label for offer copy. */
export function formatOfferDates(endsAtIso: string): {
  dateLabel: string;
  timeLabel: string;
  nextDayLabel: string;
  fullIstLabel: string;
} | null {
  const ms = Date.parse(endsAtIso);
  if (!Number.isFinite(ms)) return null;
  const end = new Date(ms);
  const nextDay = new Date(ms + 60_000);

  const dateLabel = new Intl.DateTimeFormat('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    timeZone: IST_TZ,
  }).format(end);

  const timeParts = new Intl.DateTimeFormat('en-IN', {
    hour: 'numeric',
    minute: '2-digit',
    hour12: true,
    timeZone: IST_TZ,
  }).formatToParts(end);

  const hour = timeParts.find((p) => p.type === 'hour')?.value ?? '';
  const minute = timeParts.find((p) => p.type === 'minute')?.value ?? '';
  const dayPeriod = (timeParts.find((p) => p.type === 'dayPeriod')?.value ?? '').toUpperCase();
  const time12 = `${hour}:${minute}`;
  const timeLabel = `${time12} ${dayPeriod}`.trim();

  const nextDayLabel = new Intl.DateTimeFormat('en-IN', {
    day: 'numeric',
    month: 'short',
    timeZone: IST_TZ,
  }).format(nextDay);

  return {
    dateLabel,
    timeLabel,
    nextDayLabel,
    fullIstLabel: `${dateLabel}, ${timeLabel} IST`,
  };
}

export function formatOfferLine(endsAtIso: string, lang: Lang): string {
  const d = formatOfferDates(endsAtIso);
  if (!d) return '';
  const timeOnly = d.timeLabel.replace(/\s*(AM|PM)$/i, '').trim();
  if (lang === 'hn') {
    return `Launch offer ${d.dateLabel} raat ${timeOnly} baje tak. ${d.nextDayLabel} se regular price.`;
  }
  if (lang === 'hi') {
    return `लॉन्च ऑफर ${d.dateLabel} रात ${timeOnly} बजे तक। ${d.nextDayLabel} से नियमित मूल्य।`;
  }
  if (lang === 'bn') {
    return `লঞ্চ অফার ${d.dateLabel} রাত ${timeOnly} পর্যন্ত। ${d.nextDayLabel} থেকে নিয়মিত মূল্য।`;
  }
  return `Launch offer till ${d.dateLabel}, ${d.timeLabel}. Regular price from ${d.nextDayLabel}.`;
}

export function formatOfferCountdownLabel(msLeft: number, lang: Lang): string {
  const totalMinutes = Math.max(0, Math.ceil(msLeft / 60_000));
  const days = Math.floor(totalMinutes / (60 * 24));
  const hours = Math.floor((totalMinutes % (60 * 24)) / 60);
  const mins = totalMinutes % 60;
  const parts: string[] = [];
  if (days > 0) parts.push(`${days}d`);
  if (days > 0 || hours > 0) parts.push(`${hours}h`);
  parts.push(`${mins}m`);
  const span = parts.join(' ');
  if (lang === 'hn') return `Offer khatam hone mein: ${span}`;
  if (lang === 'hi') return `ऑफर समाप्त होने में: ${span}`;
  if (lang === 'bn') return `অফার শেষ হতে বাকি: ${span}`;
  return `Offer ends in: ${span}`;
}

export function formatPriceChangedMsg(newPrice: number, lang: Lang): string {
  if (lang === 'hn') return `Offer khatam ho gaya. Ab price ₹${newPrice} hai.`;
  if (lang === 'hi') return `ऑफर समाप्त हो गया है। अब मूल्य ₹${newPrice} है।`;
  if (lang === 'bn') return `অফার শেষ হয়ে গেছে। এখন মূল্য ₹${newPrice}।`;
  return `The launch offer has ended. The price is now ₹${newPrice}.`;
}

/**
 * Live launch-offer hook driven solely by /api/public-config.
 * Ticks every minute and triggers a single config reload when offer.endsAt reaches zero.
 */
export function useOfferState() {
  const { config, loaded, refreshConfig } = useConfig();
  const [now, setNow] = useState(() => Date.now());
  const reloadedForRef = useRef<string | null>(null);

  const serverOfferActive = config.offer?.active === true;
  const endsAt = config.offer?.endsAt ?? '';
  const endMs = endsAt ? Date.parse(endsAt) : NaN;
  const msLeft = Number.isFinite(endMs) ? Math.max(0, endMs - now) : 0;
  const active = loaded && serverOfferActive && Number.isFinite(endMs) && msLeft > 0;

  useEffect(() => {
    if (!serverOfferActive || !Number.isFinite(endMs)) return;

    const tick = () => {
      const t = Date.now();
      setNow(t);
      if (t >= endMs && reloadedForRef.current !== endsAt) {
        reloadedForRef.current = endsAt;
        void refreshConfig();
      }
    };

    tick();
    const id = window.setInterval(tick, 60_000);
    // Also schedule a precise wake-up if ending within 24 hours
    const remaining = endMs - Date.now();
    const expiryTimer =
      remaining > 0 && remaining <= 86_400_000 ? window.setTimeout(tick, remaining + 250) : null;

    return () => {
      window.clearInterval(id);
      if (expiryTimer !== null) window.clearTimeout(expiryTimer);
    };
  }, [serverOfferActive, endMs, endsAt, refreshConfig]);

  const getProductPricing = (id: ProductId) => {
    const prod = config.products[id];
    const hasRegular = typeof prod.regularPrice === 'number' && prod.regularPrice > 0;
    const expiredLocally = serverOfferActive && Number.isFinite(endMs) && msLeft <= 0;
    const currentPrice = expiredLocally && hasRegular ? prod.regularPrice! : prod.price;
    const regularPrice = hasRegular ? prod.regularPrice! : undefined;
    const launchPrice =
      typeof prod.launchPrice === 'number' && prod.launchPrice > 0 ? prod.launchPrice : undefined;
    const pct = active ? discountPercent(regularPrice, launchPrice ?? currentPrice) : null;
    const showOffer =
      active && regularPrice !== undefined && regularPrice > currentPrice && pct !== null && pct > 0;

    return {
      price: currentPrice,
      regularPrice,
      launchPrice,
      discountPct: showOffer ? pct : null,
      showOffer,
    };
  };

  return {
    loaded,
    active,
    endsAt,
    msLeft,
    getProductPricing,
    refreshConfig,
  };
}

interface OfferPriceProps {
  price: number;
  regularPrice?: number;
  discountPct: number | null;
  showOffer: boolean;
  /** compact = mobile home card row; row = inline desktop/accordion; detail = product page header */
  variant?: 'compact' | 'row' | 'detail';
  loaded?: boolean;
}

export function OfferPrice({
  price,
  regularPrice,
  discountPct,
  showOffer,
  variant = 'row',
  loaded = true,
}: OfferPriceProps) {
  if (!loaded || price <= 0) {
    return (
      <span
        className="vp-price-pill px-2.5 py-1 font-bold text-sm whitespace-nowrap opacity-60"
        aria-label="Loading price"
      >
        ₹—
      </span>
    );
  }

  if (!showOffer) {
    return (
      <span
        className={`vp-price-pill font-bold whitespace-nowrap ${
          variant === 'detail' ? 'px-3 py-0.5 text-lg' : variant === 'compact' ? 'px-2.5 py-1 text-sm' : 'px-3 py-1 text-base'
        }`}
      >
        ₹{price}
      </span>
    );
  }

  if (variant === 'compact') {
    return (
      <div className="flex flex-col items-end gap-[6px] shrink-0">
        <div className="flex items-center gap-[8px]">
          <span className="vp-price-pill px-2.5 py-0.5 font-bold text-sm whitespace-nowrap leading-snug">
            ₹{price}
          </span>
          {regularPrice !== undefined && (
            <span className="text-[13px] text-muted line-through whitespace-nowrap leading-none">
              ₹{regularPrice}
            </span>
          )}
        </div>
        {discountPct !== null && (
          <span className="px-1.5 py-[1px] rounded bg-emerald-500/20 border border-emerald-400/45 text-emerald-300 text-[10.5px] font-bold whitespace-nowrap leading-tight tracking-wide">
            {discountPct}% OFF
          </span>
        )}
      </div>
    );
  }

  return (
    <div className="flex flex-col items-start gap-[6px] shrink-0">
      <div className="flex items-center gap-[8px]">
        <span
          className={`vp-price-pill font-bold whitespace-nowrap ${
            variant === 'detail' ? 'px-3 py-0.5 text-lg' : 'px-3 py-1 text-base'
          }`}
        >
          ₹{price}
        </span>
        {regularPrice !== undefined && (
          <span className="text-[13px] text-muted line-through whitespace-nowrap leading-none">
            ₹{regularPrice}
          </span>
        )}
      </div>
      {discountPct !== null && (
        <span className="px-2 py-0.5 rounded-md bg-emerald-500/20 border border-emerald-400/45 text-emerald-300 text-xs font-bold whitespace-nowrap leading-tight">
          {discountPct}% OFF
        </span>
      )}
    </div>
  );
}
