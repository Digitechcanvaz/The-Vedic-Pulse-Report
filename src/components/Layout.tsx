import React, { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { ChevronDown, Globe, Search } from 'lucide-react';
import { Logo } from './Logo';
import { CosmicBackground } from './CosmicBackground';
import { useI18n } from '../i18n';
import { useConfig } from '../context/ConfigContext';
import type { Lang } from '../lib/api';

const LANGS: { id: Lang; label: string; menuLabel: string }[] = [
  { id: 'en', label: 'English', menuLabel: 'English' },
  { id: 'hi', label: 'हिं', menuLabel: 'हिन्दी' },
  { id: 'bn', label: 'বাং', menuLabel: 'বাংলা' },
  { id: 'hn', label: 'Hinglish', menuLabel: 'Hinglish' },
];

export function Layout({ children }: { children: React.ReactNode }) {
  const { lang, setLang, t } = useI18n();
  const { config } = useConfig();
  const biz = config.business;
  const year = new Date().getFullYear();

  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);
  const activeLang = LANGS.find((l) => l.id === lang) ?? LANGS[0];

  useEffect(() => {
    if (!menuOpen) return;
    const onOutside = (e: Event) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) setMenuOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMenuOpen(false);
    };
    document.addEventListener('pointerdown', onOutside);
    document.addEventListener('touchstart', onOutside, { passive: true });
    document.addEventListener('mousedown', onOutside);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('pointerdown', onOutside);
      document.removeEventListener('touchstart', onOutside);
      document.removeEventListener('mousedown', onOutside);
      document.removeEventListener('keydown', onKey);
    };
  }, [menuOpen]);

  return (
    <div className="vp-app-shell relative flex flex-col text-cosmic-text">
      <CosmicBackground />

      <header
        className="vp-header-glass sticky top-0 z-40 border-b border-cosmic-text/10"
        style={{
          paddingTop: 'env(safe-area-inset-top)',
        }}
      >
        <div
          className="vp-header-inner max-w-[1100px] mx-auto px-3 sm:px-6 flex flex-wrap items-center justify-between gap-x-1.5 sm:gap-x-2 gap-y-1 min-w-0 min-h-[56px] sm:min-h-[64px]"
          style={{
            paddingLeft: 'max(12px, env(safe-area-inset-left))',
            paddingRight: 'max(12px, env(safe-area-inset-right))',
          }}
        >
          <Link to="/" aria-label={t('nav.home')} className="min-h-[48px] flex items-center shrink-0 min-w-0">
            <Logo />
          </Link>

          <div className="flex items-center gap-1 sm:gap-2.5 shrink-0 min-w-0">
            {/* Compact globe dropdown menu on phones & tablets (< 1024px) */}
            <div ref={menuRef} className="relative lg:hidden">
              <button
                type="button"
                aria-label={t('nav.langLabel')}
                aria-haspopup="menu"
                aria-expanded={menuOpen}
                onClick={() => setMenuOpen((o) => !o)}
                className="min-h-[48px] px-2 sm:px-2.5 rounded-full bg-space-800/80 border border-gold/40 text-gold-light text-[13px] sm:text-sm font-semibold inline-flex items-center gap-1 sm:gap-1.5 hover:border-gold cursor-pointer whitespace-nowrap"
              >
                <Globe className="w-4 h-4 text-gold shrink-0" />
                <span>{activeLang.id === 'en' ? 'English' : activeLang.menuLabel}</span>
                <ChevronDown className={`w-3.5 h-3.5 text-gold-light/85 shrink-0 transition-transform ${menuOpen ? 'rotate-180' : ''}`} />
              </button>

              {menuOpen && (
                <div
                  role="menu"
                  aria-label={t('nav.langLabel')}
                  className="absolute right-0 mt-1.5 min-w-[152px] rounded-2xl border border-gold/30 shadow-2xl p-1.5 z-50"
                  style={{ backgroundColor: 'rgba(17, 13, 51, 0.96)' }}
                >
                  {LANGS.map((item) => {
                    const active = lang === item.id;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        role="menuitemradio"
                        aria-checked={active}
                        onClick={() => {
                          setLang(item.id);
                          setMenuOpen(false);
                        }}
                        className={`w-full min-h-[44px] px-3 rounded-xl text-left text-sm font-medium transition-colors cursor-pointer flex items-center justify-between gap-2 ${
                          active
                            ? 'bg-gradient-to-r from-gold to-gold-light text-space-900 font-semibold'
                            : 'text-cosmic-text hover:bg-space-900/70'
                        }`}
                      >
                        <span>{item.menuLabel}</span>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Pill buttons on desktop (1024px+) */}
            <div
              role="group"
              aria-label={t('nav.langLabel')}
              className="hidden lg:inline-flex items-center gap-0.5 rounded-full bg-space-800/80 border border-cosmic-text/15 p-0.5"
            >
              {LANGS.map((item) => {
                const active = lang === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setLang(item.id)}
                    aria-pressed={active}
                    className={`min-h-[48px] px-2.5 rounded-full text-sm font-medium transition-colors cursor-pointer whitespace-nowrap ${
                      active
                        ? 'bg-gradient-to-r from-gold to-gold-light text-space-900 font-semibold shadow-xs'
                        : 'text-muted hover:text-cosmic-text'
                    }`}
                  >
                    {item.label}
                  </button>
                );
              })}
            </div>

            <Link
              to="/find-report"
              aria-label={t('nav.findReport')}
              className="min-h-[48px] min-w-[40px] sm:min-w-[48px] px-1.5 sm:px-3.5 rounded-full inline-flex items-center justify-center gap-1.5 text-sm font-medium text-gold-light hover:bg-space-800/80 transition-colors whitespace-nowrap"
            >
              <Search className="w-4 h-4 shrink-0" />
              <span className="hidden md:inline">{t('nav.findReport')}</span>
            </Link>
          </div>
        </div>
      </header>

      <main className="flex-1 min-w-0">{children}</main>

      <footer
        className="text-cosmic-text/90 mt-16 border-t border-gold/20"
        style={{ backgroundColor: 'rgba(7, 6, 26, 0.94)', paddingBottom: 'env(safe-area-inset-bottom)' }}
      >
        <div className="max-w-[1100px] mx-auto px-4 sm:px-6 py-10 space-y-8 min-w-0">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 min-w-0">
            <div className="min-w-0">
              <Logo light />
              <p className="text-sm text-muted mt-1.5">{t('footer.tagline')}</p>
            </div>
            <div className="text-sm text-muted space-y-1 sm:text-right min-w-0 break-words">
              <p className="font-medium text-cosmic-text">{biz.legalName}</p>
              <p>{biz.address}</p>
              {(biz.email || biz.phone) && (
                <p>
                  {biz.email && (
                    <a href={`mailto:${biz.email}`} className="underline text-gold-light hover:text-gold break-all">
                      {biz.email}
                    </a>
                  )}
                  {biz.email && biz.phone ? ' · ' : ''}
                  {biz.phone && <span>{biz.phone}</span>}
                </p>
              )}
            </div>
          </div>

          <nav aria-label="Footer navigation" className="flex flex-wrap gap-x-5 gap-y-1 text-sm text-cosmic-text/85">
            <Link to="/tarot" className="min-h-[48px] inline-flex items-center font-semibold text-gold-light underline-offset-4 hover:underline">
              Tarot Reading
            </Link>
            <Link to="/varshphal" className="min-h-[48px] inline-flex items-center hover:text-gold-light underline-offset-4 hover:underline">
              Varshphal {config.forecastYear}
            </Link>
            <Link to="/love" className="min-h-[48px] inline-flex items-center hover:text-gold-light underline-offset-4 hover:underline">
              Love Compatibility
            </Link>
            <Link to="/muhurat" className="min-h-[48px] inline-flex items-center hover:text-gold-light underline-offset-4 hover:underline">
              Shubh Muhurat
            </Link>
            <Link to="/about" className="min-h-[48px] inline-flex items-center hover:text-gold-light underline-offset-4 hover:underline">
              {t('footer.about')}
            </Link>
            <Link to="/pricing" className="min-h-[48px] inline-flex items-center hover:text-gold-light underline-offset-4 hover:underline">
              {t('footer.pricing')}
            </Link>
            <Link to="/contact" className="min-h-[48px] inline-flex items-center hover:text-gold-light underline-offset-4 hover:underline">
              {t('footer.contact')}
            </Link>
            <Link to="/terms" className="min-h-[48px] inline-flex items-center hover:text-gold-light underline-offset-4 hover:underline">
              {t('footer.terms')}
            </Link>
            <Link to="/privacy" className="min-h-[48px] inline-flex items-center hover:text-gold-light underline-offset-4 hover:underline">
              {t('footer.privacy')}
            </Link>
            <Link to="/refund-policy" className="min-h-[48px] inline-flex items-center hover:text-gold-light underline-offset-4 hover:underline">
              {t('footer.refund')}
            </Link>
            <Link to="/shipping-policy" className="min-h-[48px] inline-flex items-center hover:text-gold-light underline-offset-4 hover:underline">
              {t('footer.shipping')}
            </Link>
            <Link to="/disclaimer" className="min-h-[48px] inline-flex items-center hover:text-gold-light underline-offset-4 hover:underline">
              {t('footer.disclaimer')}
            </Link>
            <Link to="/find-report" className="min-h-[48px] inline-flex items-center hover:text-gold-light underline-offset-4 hover:underline">
              {t('footer.findReport')}
            </Link>
            <Link to="/sitemap" className="min-h-[48px] inline-flex items-center hover:text-gold-light underline-offset-4 hover:underline">
              Sitemap
            </Link>
          </nav>

          <div className="pt-4 border-t border-cosmic-text/10 grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm text-cosmic-text/80">
            <div className="space-y-1.5">
              <p className="font-semibold text-gold-light">2027 Shubh Muhurat Calendars</p>
              <div className="flex flex-wrap gap-x-4 gap-y-1">
                <Link to="/griha-pravesh-muhurat-2027" className="min-h-[40px] inline-flex items-center hover:text-gold-light underline-offset-4 hover:underline">Griha Pravesh 2027</Link>
                <Link to="/gaadi-kharidne-ka-shubh-muhurat-2027" className="min-h-[40px] inline-flex items-center hover:text-gold-light underline-offset-4 hover:underline">Vehicle Muhurat 2027</Link>
                <Link to="/business-shuru-karne-ka-muhurat-2027" className="min-h-[40px] inline-flex items-center hover:text-gold-light underline-offset-4 hover:underline">Business Muhurat 2027</Link>
                <Link to="/shaadi-muhurat-2027" className="min-h-[40px] inline-flex items-center hover:text-gold-light underline-offset-4 hover:underline">Wedding Muhurat 2027</Link>
                <Link to="/sagai-engagement-muhurat-2027" className="min-h-[40px] inline-flex items-center hover:text-gold-light underline-offset-4 hover:underline">Engagement Muhurat 2027</Link>
                <Link to="/kharmas-chaturmas-2027-dates" className="min-h-[40px] inline-flex items-center hover:text-gold-light underline-offset-4 hover:underline">Kharmas &amp; Chaturmas 2027</Link>
              </div>
            </div>
            <div className="space-y-1.5">
              <p className="font-semibold text-gold-light">Astrology Guides</p>
              <div className="flex flex-wrap gap-x-4 gap-y-1">
                <Link to="/varshphal-2027" className="min-h-[40px] inline-flex items-center hover:text-gold-light underline-offset-4 hover:underline">Varshphal 2027 Guide</Link>
                <Link to="/guna-milan-kya-hai" className="min-h-[40px] inline-flex items-center hover:text-gold-light underline-offset-4 hover:underline">What Is Guna Milan?</Link>
                <Link to="/love-compatibility-by-date-of-birth" className="min-h-[40px] inline-flex items-center hover:text-gold-light underline-offset-4 hover:underline">Love Compatibility by DOB</Link>
                <Link to="/kp-astrology-kya-hai" className="min-h-[40px] inline-flex items-center hover:text-gold-light underline-offset-4 hover:underline">What Is KP Astrology?</Link>
              </div>
            </div>
          </div>

          <div className="pt-5 border-t border-cosmic-text/15 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 text-sm text-muted">
            <div className="flex flex-wrap gap-x-4 gap-y-1">
              <span>{t('footer.razorpay')}</span>
              <span>
                {t('footer.swisseph')}
                {config.sourceCodeUrl && (
                  <>
                    {' — '}
                    <a
                      href={config.sourceCodeUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="underline text-gold-light hover:text-gold"
                    >
                      {t('footer.sourceCode')}
                    </a>
                  </>
                )}
              </span>
              <span>{t('footer.geonames')}</span>
            </div>
            <p>© {year} {config.brand}</p>
          </div>
        </div>
      </footer>
    </div>
  );
}
