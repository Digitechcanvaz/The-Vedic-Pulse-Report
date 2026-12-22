import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  Clock,
  Compass,
  FileCheck2,
  FileText,
  ShieldCheck,
  Sparkles,
  Star,
} from 'lucide-react';
import { api, type ProductId } from '../lib/api';
import { store, type SavedReport } from '../lib/browser';
import { useConfig } from '../context/ConfigContext';
import { useI18n } from '../i18n';
import { HeroZodiacLayer } from '../components/CosmicBackground';
import {
  GoldDivider,
  LoveIcon,
  MuhuratIcon,
  Reveal,
  VarshphalIcon,
} from '../components/CosmicUi';
import {
  OfferPrice,
  formatOfferCountdownLabel,
  formatOfferLine,
  useOfferState,
} from '../components/OfferUi';

interface ReviewItem {
  displayName: string;
  city: string;
  rating: number;
  text: string;
  product: ProductId;
  createdAt: string;
}

export default function Home() {
  const { config } = useConfig();
  const offer = useOfferState();
  const { lang, t, tList } = useI18n();
  const year = config.forecastYear;
  const savedReports = store.get<SavedReport[]>('vp_reports', []);

  const [reviews, setReviews] = useState<ReviewItem[]>([]);
  const [delivered, setDelivered] = useState(0);
  const [openInside, setOpenInside] = useState<Record<string, boolean>>({ varshphal: true });
  const [openFaq, setOpenFaq] = useState<number | null>(0);

  // Sticky bottom CTA visibility: hidden when product cards are on screen OR any form field is focused
  const productsGridRef = useRef<HTMLDivElement>(null);
  const [cardsVisible, setCardsVisible] = useState(true);
  const [fieldFocused, setFieldFocused] = useState(false);

  useEffect(() => {
    const el = productsGridRef.current;
    if (!el || typeof IntersectionObserver === 'undefined') return;
    const io = new IntersectionObserver(
      (entries) => {
        setCardsVisible(entries.some((e) => e.isIntersecting));
      },
      { threshold: 0.01 },
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  useEffect(() => {
    const isField = (node: EventTarget | null) => {
      if (!(node instanceof HTMLElement)) return false;
      const tag = node.tagName;
      return tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || node.isContentEditable;
    };
    const onFocusIn = (e: FocusEvent) => {
      if (isField(e.target)) setFieldFocused(true);
    };
    const onFocusOut = () => {
      setTimeout(() => {
        setFieldFocused(isField(document.activeElement));
      }, 60);
    };
    document.addEventListener('focusin', onFocusIn);
    document.addEventListener('focusout', onFocusOut);
    return () => {
      document.removeEventListener('focusin', onFocusIn);
      document.removeEventListener('focusout', onFocusOut);
    };
  }, []);

  useEffect(() => {
    let active = true;
    api
      .reviews()
      .then((res) => {
        if (!active) return;
        setReviews(res.reviews ?? []);
        setDelivered(res.delivered ?? 0);
      })
      .catch(() => undefined);
    return () => {
      active = false;
    };
  }, []);

  const products: {
    id: ProductId;
    to: string;
    cardClass: string;
    iconBg: string;
    dotBg: string;
    renderIcon: () => React.ReactNode;
    price: number;
    regularPrice?: number;
    discountPct: number | null;
    showOffer: boolean;
    title: string;
    benefit: string;
    cta: string;
  }[] = [
    {
      id: 'varshphal',
      to: '/varshphal',
      cardClass: 'vp-product-card vp-product-card-varshphal',
      iconBg: 'bg-violet/20 border border-violet/35',
      dotBg: 'bg-violet',
      renderIcon: () => <VarshphalIcon />,
      ...offer.getProductPricing('varshphal'),
      title: t('products.varshphal.title', { year }),
      benefit: t('products.varshphal.benefit'),
      cta: t('products.varshphal.cta'),
    },
    {
      id: 'love',
      to: '/love',
      cardClass: 'vp-product-card vp-product-card-love',
      iconBg: 'bg-magenta/20 border border-magenta/35',
      dotBg: 'bg-magenta',
      renderIcon: () => <LoveIcon />,
      ...offer.getProductPricing('love'),
      title: t('products.love.title'),
      benefit: t('products.love.benefit'),
      cta: t('products.love.cta'),
    },
    {
      id: 'muhurat',
      to: '/muhurat',
      cardClass: 'vp-product-card vp-product-card-muhurat',
      iconBg: 'bg-teal/20 border border-teal/35',
      dotBg: 'bg-teal',
      renderIcon: () => <MuhuratIcon />,
      ...offer.getProductPricing('muhurat'),
      title: t('products.muhurat.title'),
      benefit: t('products.muhurat.benefit'),
      cta: t('products.muhurat.cta'),
    },
  ];
  const varshphalPrice = offer.getProductPricing('varshphal').price;

  const trustShort = tList<string>('home.trustShort');
  const trustIcons = [Compass, ShieldCheck, FileText];
  const howSteps = tList<{ title: string; desc: string }>('home.howSteps');
  const faqs = tList<{ q: string; a: string }>('home.faq');
  const showStickyCta = !cardsVisible && !fieldFocused;

  return (
    <div className="pb-24 lg:pb-0">
      {/* 1. First Screen: Headline -> Sub-line -> 3 Compact Cards -> 3-Col Trust Row */}
      <section className="vp-hero-screen relative overflow-hidden text-cosmic-text">
        <HeroZodiacLayer />

        <div
          id="products"
          className="vp-hero-wrap relative w-full max-w-[1100px] mx-auto px-4 sm:px-6 flex flex-col pt-4 sm:pt-5 pb-4 lg:pt-6 lg:pb-5 gap-3.5 sm:gap-4"
        >
          <div className="max-w-2xl flex flex-col gap-3.5 min-w-0">
            <h1 className="vp-hero-headline vp-fade-up" style={{ animationDelay: '0ms' }}>
              {t('home.heroTitle')}
            </h1>
            <p
              className="vp-hero-sub vp-fade-up text-muted"
              style={{ animationDelay: '70ms' }}
            >
              <span className="vp-hero-sub-full">{t('home.heroSub', { year })}</span>
              <span className="vp-hero-sub-short">Seedha pay, turant PDF.</span>
            </p>
          </div>

          <div
            ref={productsGridRef}
            className="grid grid-cols-1 lg:grid-cols-3 gap-[10px] lg:gap-4 min-w-0"
          >
            {products.map((p, idx) => (
              <Link
                key={p.id}
                to={p.to}
                className={`${p.cardClass} vp-hero-card-row vp-fade-up text-cosmic-text rounded-2xl px-3 py-2.5 lg:p-4 flex flex-row lg:flex-col items-center lg:items-stretch lg:justify-between gap-2 lg:gap-3.5 min-w-0 group`}
                style={{ animationDelay: `${110 + idx * 60}ms` }}
              >
                {/* Glowing 44px icon + title & benefit (no badge, never truncated) */}
                <div className="flex items-center gap-2.5 lg:gap-3 min-w-0 flex-1">
                  <span
                    className={`w-11 h-11 rounded-2xl ${p.iconBg} inline-flex items-center justify-center shrink-0`}
                  >
                    {p.renderIcon()}
                  </span>

                  <div className="min-w-0 flex-1 space-y-0.5">
                    <h2
                      className="font-display font-semibold text-cosmic-text leading-[1.15]"
                      style={{ fontSize: '17px' }}
                    >
                      {p.title}
                    </h2>
                    <p
                      className="text-muted leading-[1.3] [overflow-wrap:break-word]"
                      style={{ fontSize: '13.5px' }}
                    >
                      {p.benefit}
                    </p>
                  </div>
                </div>

                {/* Right on mobile: price pill + old price + stacked % OFF tag + chevron */}
                <div className="flex lg:hidden items-center gap-1 shrink-0">
                  <OfferPrice
                    price={p.price}
                    regularPrice={p.regularPrice}
                    discountPct={p.discountPct}
                    showOffer={p.showOffer}
                    variant="compact"
                    loaded={offer.loaded}
                  />
                  <ChevronRight className="w-[18px] h-[18px] text-gold-light/85 group-hover:translate-x-0.5 transition-transform shrink-0" />
                </div>

                {/* Bottom on desktop: price block + full-width shimmer CTA */}
                <div className="hidden lg:flex flex-col gap-2.5 pt-1">
                  <OfferPrice
                    price={p.price}
                    regularPrice={p.regularPrice}
                    discountPct={p.discountPct}
                    showOffer={p.showOffer}
                    variant="row"
                    loaded={offer.loaded}
                  />
                  <span className="vp-btn-shimmer w-full px-4 py-2 text-center text-sm inline-flex items-center justify-center gap-1.5">
                    <span>{p.cta}</span>
                    <ChevronRight className="w-4 h-4 shrink-0" />
                  </span>
                </div>
              </Link>
            ))}
          </div>

          {/* Live launch offer notice + minute countdown under cards */}
          {offer.active && offer.endsAt && (
            <div className="vp-hero-offer flex flex-wrap items-center justify-between gap-x-3 gap-y-1 text-[12.5px] sm:text-sm leading-snug text-cosmic-text/90 px-0.5 min-w-0">
              <span className="min-w-0 [overflow-wrap:break-word]">
                {formatOfferLine(offer.endsAt, lang)}
              </span>
              <span className="inline-flex items-center gap-1 text-emerald-300 font-semibold whitespace-nowrap">
                <Clock className="w-3.5 h-3.5 shrink-0" />
                <span>{formatOfferCountdownLabel(offer.msLeft, lang)}</span>
              </span>
            </div>
          )}

          {/* 3-column Trust Row directly under the cards */}
          <div className="vp-hero-trust grid grid-cols-3 gap-2 min-w-0 border-t border-cosmic-text/10 pt-3">
            {trustShort.slice(0, 3).map((item, i) => {
              const Icon = trustIcons[i] ?? ShieldCheck;
              return (
                <div
                  key={i}
                  className="flex flex-col sm:flex-row items-center justify-center gap-1 sm:gap-1.5 text-center sm:text-left min-w-0"
                >
                  <Icon className="w-4 h-4 text-gold shrink-0" />
                  <span className="text-[12px] sm:text-[13px] font-medium text-cosmic-text/90 leading-tight min-w-0 [overflow-wrap:break-word]">
                    {item}
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      <div
        className="max-w-[1100px] mx-auto px-4 sm:px-6 flex flex-col pt-3 sm:pt-4"
        style={{
          gap: 'clamp(36px, 6vw, 56px)',
        }}
      >
        {/* 3. How it works (starts immediately so its top peeks into the first screen) */}
        <section className="space-y-4 min-w-0">
          <div className="space-y-2.5">
            <h2
              className="font-display font-semibold text-cosmic-text leading-tight"
              style={{ fontSize: 'clamp(26px, 6vw, 38px)' }}
            >
              {t('home.howTitle')}
            </h2>
            <GoldDivider />
          </div>
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 min-w-0">
            {howSteps.map((step, idx) => (
              <div
                key={idx}
                role="button"
                tabIndex={0}
                onClick={() => document.getElementById('products')?.scrollIntoView({ behavior: 'smooth', block: 'start' })}
                onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); document.getElementById('products')?.scrollIntoView({ behavior: 'smooth', block: 'start' }); } }}
                className="vp-glass-card rounded-2xl p-5 space-y-2.5 min-w-0 cursor-pointer"
              >
                <span className="w-9 h-9 rounded-full bg-gradient-to-br from-violet to-magenta text-cosmic-text text-sm font-bold inline-flex items-center justify-center shadow-sm">
                  {idx + 1}
                </span>
                <h3 className="font-display text-2xl font-semibold text-cosmic-text">
                  {step.title.replace('{price}', varshphalPrice > 0 ? String(varshphalPrice) : '—')}
                </h3>
                <p className="text-sm text-muted">{step.desc}</p>
              </div>
            ))}
          </div>
        </section>

        {/* Saved reports on this device (kept below the opening screen) */}
        {savedReports.length > 0 && (
          <div className="vp-glass-card rounded-2xl p-4 flex flex-wrap items-center gap-2 text-sm min-w-0">
            <span className="font-semibold text-gold-light">{t('home.myReports')}:</span>
            {savedReports.slice(0, 4).map((r) => (
              <a
                key={r.id}
                href={`/report/${encodeURIComponent(r.id)}?k=${encodeURIComponent(r.k)}`}
                className="min-h-[48px] max-w-full px-4 py-2 rounded-full bg-space-900/70 border border-gold/25 text-cosmic-text font-medium hover:border-gold transition-colors inline-flex items-center [overflow-wrap:anywhere]"
              >
                {r.name.split(' ')[0]} · {r.product}
              </a>
            ))}
          </div>
        )}

        {/* 4. Why our charts are precise */}
        <Reveal className="vp-below-fold">
          <section className="vp-glass-card rounded-2xl border-violet/30 p-5 sm:p-8 space-y-4 min-w-0">
            <div className="flex items-center gap-2 text-gold-light text-sm font-semibold">
              <Sparkles className="w-4 h-4 text-gold shrink-0" />
              <span>KP + Swiss Ephemeris</span>
            </div>
            <div className="space-y-2.5">
              <h2
                className="font-display font-semibold text-cosmic-text leading-tight"
                style={{ fontSize: 'clamp(26px, 6vw, 38px)' }}
              >
                {t('home.precisionTitle')}
              </h2>
              <GoldDivider />
            </div>
            <div className="space-y-3 text-sm sm:text-base text-cosmic-text/90 max-w-3xl">
              <p>{t('home.precisionP1')}</p>
              <p>{t('home.precisionP2')}</p>
              <p className="font-semibold text-gold-light">{t('home.precisionP3')}</p>
            </div>
            <div className="pt-1">
              <span className="inline-flex items-center gap-2 px-4 py-2.5 rounded-2xl sm:rounded-full bg-gold/15 border border-gold/40 text-gold-light text-sm font-medium max-w-full">
                <Clock className="w-4 h-4 text-gold shrink-0" />
                <span>{t('home.precisionChip')}</span>
              </span>
            </div>
          </section>
        </Reveal>

        {/* 5. What's inside each report */}
        <Reveal className="vp-below-fold">
          <section className="space-y-4 min-w-0">
            <div className="space-y-2.5">
              <h2
                className="font-display font-semibold text-cosmic-text leading-tight"
                style={{ fontSize: 'clamp(26px, 6vw, 38px)' }}
              >
                {t('home.insideTitle')}
              </h2>
              <GoldDivider />
            </div>
            <div className="space-y-3 min-w-0">
              {products.map((p) => {
                const isOpen = !!openInside[p.id];
                const bullets = tList<string>(`products.${p.id}.bullets`);
                return (
                  <div key={p.id} className="vp-glass-card rounded-2xl overflow-hidden min-w-0">
                    <button
                      type="button"
                      aria-expanded={isOpen}
                      onClick={() => setOpenInside((prev) => ({ ...prev, [p.id]: !prev[p.id] }))}
                      className="w-full min-h-[56px] px-4 sm:px-5 py-3.5 flex items-center justify-between gap-3 text-left cursor-pointer hover:bg-cosmic-text/5 transition-colors"
                    >
                      <div className="flex items-center gap-2.5 flex-wrap min-w-0">
                        <span className={`w-3 h-3 rounded-full shrink-0 ${p.dotBg}`} />
                        <span className="font-display text-xl sm:text-2xl font-semibold text-cosmic-text leading-tight">
                          {p.title}
                        </span>
                        <OfferPrice
                          price={p.price}
                          regularPrice={p.regularPrice}
                          discountPct={p.discountPct}
                          showOffer={p.showOffer}
                          variant="row"
                          loaded={offer.loaded}
                        />
                      </div>
                      <ChevronDown
                        className={`w-5 h-5 text-muted transition-transform shrink-0 ${isOpen ? 'rotate-180' : ''}`}
                      />
                    </button>
                    {isOpen && (
                      <div className="px-4 sm:px-5 pb-5 pt-3 space-y-3 border-t border-cosmic-text/10">
                        <ul className="space-y-2 text-sm text-cosmic-text/90">
                          {bullets.map((b, i) => (
                            <li key={i} className="flex items-start gap-2 min-w-0">
                              <CheckCircle2 className="w-4 h-4 text-teal shrink-0 mt-1" />
                              <span className="min-w-0">{b}</span>
                            </li>
                          ))}
                        </ul>
                        <Link
                          to={p.to}
                          className="inline-flex min-h-[48px] px-5 py-2 items-center justify-center rounded-full bg-violet text-cosmic-text text-sm font-semibold hover:bg-violet/85 transition-colors text-center"
                        >
                          {p.cta}
                        </Link>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </section>
        </Reveal>

        {/* 6. Sample reports */}
        <Reveal className="vp-below-fold">
          <section className="vp-glass-card rounded-2xl border-teal/35 p-5 sm:p-8 space-y-4 min-w-0">
            <div className="flex flex-wrap items-center justify-between gap-2 min-w-0">
              <div className="space-y-2 min-w-0">
                <h2
                  className="font-display font-semibold text-cosmic-text leading-tight"
                  style={{ fontSize: 'clamp(26px, 5.5vw, 34px)' }}
                >
                  {t('home.sampleTitle')}
                </h2>
                <GoldDivider />
              </div>
              <span className="px-3 py-1 rounded-full bg-space-900/70 border border-teal/35 text-sm font-semibold text-teal">
                {t('home.sampleRibbon')}
              </span>
            </div>
            <p className="text-sm sm:text-base text-muted">{t('home.sampleDesc')}</p>
            <div className="flex flex-wrap gap-3">
              <Link
                to="/sample/varshphal"
                className="min-h-[48px] max-w-full px-4 py-2 rounded-full bg-space-900/65 border border-cosmic-text/20 text-cosmic-text text-sm font-semibold inline-flex items-center gap-2 hover:border-gold transition-colors leading-tight"
              >
                <FileCheck2 className="w-4 h-4 text-gold shrink-0" />
                <span className="min-w-0 [overflow-wrap:anywhere]">{t('home.sampleLinkVarshphal')}</span>
              </Link>
              <Link
                to="/sample/love"
                className="min-h-[48px] max-w-full px-4 py-2 rounded-full bg-space-900/65 border border-cosmic-text/20 text-cosmic-text text-sm font-semibold inline-flex items-center gap-2 hover:border-gold transition-colors leading-tight"
              >
                <FileCheck2 className="w-4 h-4 text-gold shrink-0" />
                <span className="min-w-0 [overflow-wrap:anywhere]">{t('home.sampleLinkLove')}</span>
              </Link>
              <Link
                to="/sample/muhurat"
                className="min-h-[48px] max-w-full px-4 py-2 rounded-full bg-space-900/65 border border-cosmic-text/20 text-cosmic-text text-sm font-semibold inline-flex items-center gap-2 hover:border-gold transition-colors leading-tight"
              >
                <FileCheck2 className="w-4 h-4 text-gold shrink-0" />
                <span className="min-w-0 [overflow-wrap:anywhere]">{t('home.sampleLinkMuhurat')}</span>
              </Link>
            </div>
          </section>
        </Reveal>

        {/* 7. Honest Reviews / Counter */}
        <Reveal className="vp-below-fold">
          <section className="space-y-4 min-w-0">
            {delivered >= 100 && (
              <p className="text-sm font-semibold text-gold-light">
                {t('home.deliveredCount', { count: delivered })}
              </p>
            )}
            {reviews.length >= 3 ? (
              <>
                <div className="space-y-2.5">
                  <h2
                    className="font-display font-semibold text-cosmic-text leading-tight"
                    style={{ fontSize: 'clamp(26px, 5.5vw, 34px)' }}
                  >
                    {t('home.reviewsTitle')}
                  </h2>
                  <GoldDivider />
                </div>
                <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 min-w-0">
                  {reviews.slice(0, 6).map((r, i) => (
                    <div key={i} className="vp-glass-card rounded-2xl p-5 space-y-2 min-w-0">
                      <div className="flex items-center gap-1 text-gold" aria-label={`${r.rating} out of 5 stars`}>
                        {Array.from({ length: r.rating }).map((_, idx) => (
                          <Star key={idx} className="w-4 h-4 fill-gold text-gold" />
                        ))}
                      </div>
                      <p className="text-sm text-cosmic-text/90">{r.text}</p>
                      <p className="text-sm text-muted font-medium">
                        — {r.displayName}
                        {r.city ? `, ${r.city}` : ''} · {r.product}
                      </p>
                    </div>
                  ))}
                </div>
              </>
            ) : (
              <div className="vp-glass-card rounded-2xl p-5 text-sm text-muted flex items-center gap-3 min-w-0">
                <span className="vp-trust-circle w-9 h-9 rounded-full inline-flex items-center justify-center shrink-0">
                  <ShieldCheck className="w-5 h-5 text-teal" />
                </span>
                <span className="min-w-0">{t('home.noFakeTrust')}</span>
              </div>
            )}
          </section>
        </Reveal>

        {/* 8. FAQ */}
        <Reveal className="vp-below-fold">
          <section className="space-y-4 min-w-0">
            <div className="space-y-2.5">
              <h2
                className="font-display font-semibold text-cosmic-text leading-tight"
                style={{ fontSize: 'clamp(26px, 6vw, 38px)' }}
              >
                {t('home.faqTitle')}
              </h2>
              <GoldDivider />
            </div>
            <div className="space-y-2.5 min-w-0">
              {faqs.map((item, idx) => {
                const isOpen = openFaq === idx;
                return (
                  <div key={idx} className="vp-glass-card rounded-2xl overflow-hidden min-w-0">
                    <button
                      type="button"
                      aria-expanded={isOpen}
                      onClick={() => setOpenFaq(isOpen ? null : idx)}
                      className="w-full min-h-[52px] px-4 sm:px-5 py-3.5 flex items-center justify-between gap-3 text-left font-semibold text-cosmic-text cursor-pointer hover:bg-cosmic-text/5 transition-colors"
                    >
                      <span className="text-sm sm:text-base min-w-0">{item.q}</span>
                      <ChevronDown
                        className={`w-5 h-5 text-muted shrink-0 transition-transform ${isOpen ? 'rotate-180' : ''}`}
                      />
                    </button>
                    {isOpen && (
                      <div className="px-4 sm:px-5 pb-4 pt-2 text-sm text-muted leading-relaxed border-t border-cosmic-text/10">
                        {item.a}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </section>
        </Reveal>

        {/* 9. Final CTA */}
        <Reveal className="vp-below-fold">
          <section className="vp-glass-card rounded-2xl border-gold/30 p-5 sm:p-10 text-center space-y-4 min-w-0">
            <div className="space-y-2.5">
              <h2
                className="font-display font-semibold text-cosmic-text leading-tight"
                style={{ fontSize: 'clamp(26px, 6vw, 38px)' }}
              >
                {t('home.finalTitle')}
              </h2>
              <GoldDivider align="center" />
            </div>
            <p className="text-sm sm:text-base text-muted max-w-xl mx-auto">{t('home.finalSub')}</p>
            <div className="flex flex-col sm:flex-row flex-wrap justify-center gap-3 pt-1">
              {products.map((p) => (
                <Link
                  key={p.id}
                  to={p.to}
                  className="vp-btn-shimmer w-full sm:w-auto max-w-full px-5 py-2 text-sm sm:text-base leading-tight text-center inline-flex items-center justify-center"
                >
                  {p.title} — ₹{p.price > 0 ? p.price : '—'}
                </Link>
              ))}
            </div>
          </section>
        </Reveal>
      </div>

      {/* Sticky mobile bottom CTA (hidden while product cards are visible or any field is focused) */}
      <div
        aria-hidden={!showStickyCta}
        className={`vp-sticky-bar fixed bottom-0 left-0 right-0 z-30 lg:hidden border-t border-cosmic-text/15 px-4 pt-2.5 transition-all duration-300 ${
          showStickyCta ? 'translate-y-0 opacity-100' : 'translate-y-full opacity-0 pointer-events-none'
        }`}
        style={{
          paddingBottom: 'max(10px, env(safe-area-inset-bottom))',
        }}
      >
        <a
          href="#products"
          tabIndex={showStickyCta ? 0 : -1}
          className="vp-btn-shimmer w-full px-4 py-2 text-center text-sm sm:text-base leading-tight inline-flex items-center justify-center"
        >
          {t('home.stickyCta', { year, price: varshphalPrice > 0 ? varshphalPrice : '—' })}
        </a>
      </div>
    </div>
  );
}
