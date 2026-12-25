import { useEffect, useRef, useState } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import {
  Check,
  CheckCircle2,
  Copy,
  Download,
  ExternalLink,
  Loader2,
  MessageCircle,
  Sparkles,
  Star,
  X,
} from 'lucide-react';
import { api, ApiError, type ProductId, type ReportResponse } from '../lib/api';
import {
  isAndroid,
  isInAppBrowser,
  openInExternalBrowser,
  rememberReport,
  safeFileName,
  store,
} from '../lib/browser';
import { downloadReportPdf } from '../lib/pdf';
import { track } from '../lib/pixel';
import { useConfig } from '../context/ConfigContext';
import { pack, translateIn, useI18n } from '../i18n';
import { fill as fillCopy, manifestCopy } from '../i18n/manifestCopy';
import { PetalRing } from '../components/PetalRing';
import type { Lang } from '../lib/api';
import { ReportView } from '../components/ReportView';

export default function ReportPage() {
  const { id = '' } = useParams();
  const [searchParams] = useSearchParams();
  const k = searchParams.get('k') ?? '';
  const { config } = useConfig();
  const { t } = useI18n();

  const [resp, setResp] = useState<ReportResponse | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [animStep, setAnimStep] = useState(0);
  const [copied, setCopied] = useState(false);
  const [pdfBusy, setPdfBusy] = useState(false);
  const [pdfErr, setPdfErr] = useState<string | null>(null);
  const [inAppSheet, setInAppSheet] = useState(false);

  // Review state
  const [rating, setRating] = useState(5);
  const [revText, setRevText] = useState('');
  const [revName, setRevName] = useState('');
  const [revCity, setRevCity] = useState('');
  const [revConsent, setRevConsent] = useState(false);
  const [revBusy, setRevBusy] = useState(false);
  const [revErr, setRevErr] = useState<string | null>(null);
  const [revDone, setRevDone] = useState(false);

  const pdfRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const timer = setInterval(() => {
      setAnimStep((s) => (s < 2 ? s + 1 : s));
    }, 3500);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    if (!id || !k) {
      setErr('Missing report link parameters.');
      return;
    }
    let cancelled = false;
    let pollTimer: ReturnType<typeof setTimeout> | null = null;
    const startedAt = Date.now();

    const fetchStatus = async () => {
      try {
        const res = await api.report(id, k);
        if (cancelled) return;
        setResp(res);
        setErr(null);

        rememberReport({
          id: res.order.id,
          k,
          product: res.order.product,
          name: res.order.customerName,
          createdAt: res.order.createdAt,
        });
        setRevName((prev) => prev || res.order.customerName.split(' ')[0] || '');

        if (res.status === 'ready' && res.report) {
          const pKey = `vp_purchase_${res.order.id}`;
          if (!store.get<boolean>(pKey, false)) {
            track(
              'Purchase',
              { value: res.order.amount, currency: 'INR', content_ids: [res.order.product] },
              res.order.id,
            );
            store.set(pKey, true);
          }
          return;
        }

        if (res.status === 'generating' && Date.now() - startedAt < 6 * 60 * 1000) {
          pollTimer = setTimeout(fetchStatus, 4000);
        }
      } catch (e) {
        if (cancelled) return;
        setErr(e instanceof ApiError ? e.message : 'Could not load your report.');
      }
    };

    fetchStatus();
    return () => {
      cancelled = true;
      if (pollTimer) clearTimeout(pollTimer);
    };
  }, [id, k]);

  const handleDownloadPdf = async () => {
    if (!resp?.report) return;
    if (isInAppBrowser()) {
      setInAppSheet(true);
      return;
    }
    const el = pdfRef.current;
    if (!el) return;
    setPdfBusy(true);
    setPdfErr(null);
    try {
      const first = resp.order.customerName.trim().split(/\s+/)[0] || 'report';
      const file = safeFileName(`The Vedic Pulse ${resp.order.productName} ${first}`);
      await downloadReportPdf(el, file);
    } catch {
      setPdfErr('Could not generate the PDF in this browser. Please try opening this link in Chrome.');
    } finally {
      setPdfBusy(false);
    }
  };

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(location.href);
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    } catch {
      /* ignore */
    }
  };

  const handleReviewSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!resp) return;
    setRevErr(null);
    if (revText.trim().length < 10) {
      setRevErr('Please write at least 10 characters.');
      return;
    }
    if (revName.trim().length < 2) {
      setRevErr('Please enter your first name.');
      return;
    }
    if (!revConsent) {
      setRevErr('Please tick the permission checkbox.');
      return;
    }
    setRevBusy(true);
    try {
      await api.postReview({
        orderId: resp.order.id,
        k,
        rating,
        text: revText.trim(),
        displayName: revName.trim(),
        city: revCity.trim(),
        consentToPublish: true,
      });
      setRevDone(true);
    } catch (e2) {
      setRevErr(e2 instanceof ApiError ? e2.message : 'Could not save review.');
    } finally {
      setRevBusy(false);
    }
  };

  if (err) {
    return (
      <div className="max-w-lg mx-auto px-4 py-12 text-center space-y-4">
        <div className="vp-glass-card rounded-2xl p-6 space-y-3">
          <p className="text-red-300 font-medium">{err}</p>
          <Link
            to="/find-report"
            className="inline-flex min-h-[48px] px-5 items-center justify-center rounded-xl bg-violet text-cosmic-text font-semibold hover:bg-violet/90"
          >
            {t('nav.findReport')}
          </Link>
        </div>
      </div>
    );
  }

  if (!resp || resp.status === 'generating') {
    const mc = manifestCopy(resp?.order.language ?? 'hn');
    const progressSteps = resp?.order.product === 'manifest' ? [mc.gen1, mc.gen2, mc.gen3] : resp?.order.product === 'tarot'
      ? pack(resp.order.language as Lang)?.tarotSteps ?? (resp.order.language === 'en' ? ['Opening your three closed cards', 'Reading all six cards together', 'Writing your answer (30–90 seconds)'] : ['Aapke 3 band cards khul rahe hain', 'Chhe cards ko ek saath padha ja raha hai', 'Aapka jawab likha ja raha hai (30–90 seconds)'])
      : [t('report.step1'), t('report.step2'), t('report.step3')];
    if (resp?.order.product === 'manifest') return (
      <div className="mnf-stage"><div className="mnf-dawn min-h-[80vh] flex flex-col items-center justify-center gap-7 px-5 text-center" role="status" aria-live="polite">
        <PetalRing lit={21} rise className="w-52 h-auto mnf-breathe" />
        <h1 className="font-display text-3xl font-semibold">{fillCopy(mc.forT, { n: resp.order.customerName.trim().split(/\s+/)[0] })}</h1>
        <ol className="p-0 list-none space-y-2.5 text-left">{progressSteps.map((x, i) => <li key={x} className={`flex items-center gap-3 ${i <= animStep ? '' : 'opacity-50'}`}>{i < animStep ? <CheckCircle2 className="w-5 h-5 shrink-0 text-[#f7c391]" /> : i === animStep ? <Loader2 className="w-5 h-5 shrink-0 animate-spin text-[#f7c391]" /> : <span className="w-5 h-5 shrink-0 rounded-full border border-current" />}{x}</li>)}</ol>
        <p className="text-sm mnf-soft max-w-[380px]">{translateIn(resp.order.language, 'report.generatingNote')}</p>
      </div></div>
    );
    return (
      <div className="max-w-lg mx-auto px-4 py-12">
        <div className="vp-glass-card rounded-2xl p-6 sm:p-8 space-y-6">
          <div className="flex items-center gap-3">
            <Loader2 className="w-7 h-7 text-indigo animate-spin shrink-0" />
            <h1 className="font-display text-2xl sm:text-3xl font-semibold text-night">
              {resp?.order.productName ?? 'Preparing your report'}
            </h1>
          </div>

          <div className="space-y-3">
            {progressSteps.map((label, idx) => {
              const done = idx < animStep;
              const current = idx === animStep;
              return (
                <div
                  key={idx}
                  className={`flex items-center gap-3 p-3.5 rounded-xl border ${
                    done
                      ? 'bg-sage/40 border-night/10 text-night'
                      : current
                        ? 'bg-sky/50 border-indigo/30 text-indigo font-semibold'
                        : 'bg-cream/50 border-night/5 text-muted'
                  }`}
                >
                  {done ? (
                    <CheckCircle2 className="w-5 h-5 text-teal shrink-0" />
                  ) : current ? (
                    <Loader2 className="w-5 h-5 animate-spin shrink-0" />
                  ) : (
                    <span className="w-5 h-5 rounded-full border border-night/20 shrink-0" />
                  )}
                  <span className="text-sm">{label}</span>
                </div>
              );
            })}
          </div>

          <p className="text-sm text-muted">{t('report.generatingNote')}</p>
        </div>
      </div>
    );
  }

  if (resp.status === 'unpaid') {
    return (
      <div className="max-w-lg mx-auto px-4 py-12">
        <div className="vp-glass-card rounded-2xl p-6 space-y-4 text-center">
          <h1 className="font-display text-3xl font-semibold text-night">{t('report.unpaidTitle')}</h1>
          <p className="text-sm text-muted">{t('report.unpaidBody')}</p>
          <Link
            to={`/${resp.order.product}`}
            className="inline-flex min-h-[48px] px-5 items-center justify-center rounded-xl bg-gold text-space-900 font-semibold hover:bg-gold-light"
          >
            {t('report.retryOrder')}
          </Link>
        </div>
      </div>
    );
  }

  if (resp.status === 'failed') {
    const biz = config.business;
    return (
      <div className="max-w-lg mx-auto px-4 py-12">
        <div className="vp-glass-card rounded-2xl border-red-400/40 p-6 space-y-4">
          <h1 className="font-display text-3xl font-semibold text-night">{t('report.failedTitle')}</h1>
          <p className="text-sm text-ink">{t('report.failedBody')}</p>
          <div className="text-sm font-mono bg-cream rounded-xl p-3 [overflow-wrap:anywhere]">
            {t('report.orderId')}: {resp.order.id}
          </div>
          <div className="flex flex-wrap gap-3">
            {biz.whatsapp && (
              <a
                href={`https://wa.me/${biz.whatsapp}?text=${encodeURIComponent(`Help with order ${resp.order.id}`)}`}
                target="_blank"
                rel="noopener noreferrer"
                className="min-h-[48px] px-4 rounded-xl bg-emerald-700 text-white text-sm font-semibold inline-flex items-center gap-2"
              >
                <MessageCircle className="w-4 h-4 shrink-0" />
                WhatsApp Support
              </a>
            )}
            <a
              href={`mailto:${biz.email || 'support@thevedicpulse.in'}?subject=${encodeURIComponent(`Order ${resp.order.id}`)}`}
              className="min-h-[48px] px-4 py-2 rounded-xl bg-violet text-cosmic-text text-sm font-semibold inline-flex items-center hover:bg-violet/90 break-all"
            >
              {biz.email || 'support@thevedicpulse.in'}
            </a>
          </div>
        </div>
      </div>
    );
  }

  if (resp.status === 'refunded' || !resp.report) {
    return (
      <div className="max-w-lg mx-auto px-4 py-12">
        <div className="vp-glass-card rounded-2xl p-6 space-y-3 text-center">
          <h1 className="font-display text-3xl font-semibold text-night">{t('report.refundedTitle')}</h1>
          <p className="text-sm text-muted">{t('report.refundedBody')}</p>
        </div>
      </div>
    );
  }

  const otherProducts = (['varshphal', 'love', 'muhurat'] as ProductId[]).filter(
    (p) => p !== resp.order.product,
  );
  const whatsappShare = `https://wa.me/?text=${encodeURIComponent(
    `${resp.order.productName} — ${location.href}`,
  )}`;

  return (
    <div className="pb-12">
      {/* Sticky action bar */}
      <div
        className="vp-sticky-bar sticky top-[56px] sm:top-16 z-30 border-b border-cosmic-text/10"
      >
        <div className="max-w-[900px] mx-auto px-3 sm:px-6 py-2.5 flex flex-wrap items-center justify-between gap-2 min-w-0">
          <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto min-w-0">
            <button
              type="button"
              disabled={pdfBusy}
              onClick={handleDownloadPdf}
              className="basis-full sm:basis-auto min-h-[48px] px-3.5 py-2 rounded-full bg-gold text-space-900 font-semibold text-sm inline-flex items-center justify-center gap-2 hover:bg-gold-light cursor-pointer disabled:opacity-60 text-center leading-tight"
            >
              {pdfBusy ? <Loader2 className="w-4 h-4 animate-spin shrink-0" /> : <Download className="w-4 h-4 shrink-0" />}
              <span>{pdfBusy ? t('report.buildingPdf') : t('report.downloadPdf')}</span>
            </button>

            <a
              href={whatsappShare}
              target="_blank"
              rel="noopener noreferrer"
              className="min-h-[48px] px-3.5 py-2 rounded-full bg-emerald-700 text-white font-semibold text-sm inline-flex items-center gap-1.5"
            >
              <MessageCircle className="w-4 h-4 shrink-0" />
              <span className="hidden sm:inline">{t('report.saveWhatsapp')}</span>
              <span className="sm:hidden">WhatsApp</span>
            </a>

            <button
              type="button"
              onClick={handleCopy}
              className="min-h-[48px] px-3.5 py-2 rounded-full border border-night/20 text-night font-semibold text-sm inline-flex items-center gap-1.5 cursor-pointer"
            >
              {copied ? <Check className="w-4 h-4 text-teal shrink-0" /> : <Copy className="w-4 h-4 shrink-0" />}
              <span>{copied ? t('report.copied') : t('report.copyLink')}</span>
            </button>
          </div>

          {config.paymentMode !== 'demo' && (
            <p className="text-sm text-muted [overflow-wrap:anywhere]">{t('report.emailedTo', { email: resp.order.email })}</p>
          )}
        </div>
        {pdfErr && (
          <div className="max-w-[900px] mx-auto px-4 sm:px-6 pb-2 text-sm text-red-300 font-medium">{pdfErr}</div>
        )}
      </div>

      {/* Main report content */}
      <div className="max-w-[900px] mx-auto px-4 sm:px-6 pt-6 space-y-8">
        <ReportView order={resp.order} report={resp.report} config={config} ticks={resp.ticks} k={k} onPdf={() => void handleDownloadPdf()} pdfBusy={pdfBusy} />

        {/* Add-on card */}
        {resp.order.product !== 'manifest' && <section className="vp-glass-card rounded-2xl border-gold/25 p-5 sm:p-6 space-y-3">
          <div className="flex items-center gap-2 text-indigo font-semibold">
            <Sparkles className="w-4 h-4 text-gold" />
            <span>{t('report.addonTitle', { price: config.addonPrice })}</span>
          </div>
          <p className="text-sm text-ink">{t('report.addonSub')}</p>
          <div className="flex flex-wrap gap-3">
            {otherProducts.map((p) => (
              <Link
                key={p}
                to={`/${p}?addon=${encodeURIComponent(resp.order.id)}&k=${encodeURIComponent(k)}`}
                className="min-h-[48px] px-4 rounded-full bg-violet text-cosmic-text text-sm font-semibold inline-flex items-center hover:bg-violet/90 transition-colors"
              >
                {t('report.addonCta', {
                  name: config.products[p].name,
                  price: config.addonPrice,
                })}
              </Link>
            ))}
          </div>
        </section>}

        {/* Review form */}
        <section className="vp-glass-card rounded-2xl p-5 sm:p-6 space-y-4">
          <h2 className="font-display text-2xl font-semibold text-night">{t('report.reviewTitle')}</h2>
          {revDone ? (
            <p className="text-sm font-medium text-cosmic-text bg-teal/15 border border-teal/40 rounded-xl p-4">
              {t('report.reviewThanks')}
            </p>
          ) : (
            <form onSubmit={handleReviewSubmit} className="space-y-4">
              <div className="space-y-1">
                <span className="block text-sm font-medium text-night">{t('report.ratingLabel')}</span>
                <div className="flex gap-1.5">
                  {[1, 2, 3, 4, 5].map((n) => (
                    <button
                      key={n}
                      type="button"
                      onClick={() => setRating(n)}
                      aria-label={`${n} stars`}
                      className="min-w-[48px] min-h-[48px] inline-flex items-center justify-center rounded-xl border border-night/10 cursor-pointer"
                    >
                      <Star
                        className={`w-6 h-6 ${n <= rating ? 'fill-gold text-gold' : 'text-muted/40'}`}
                      />
                    </button>
                  ))}
                </div>
              </div>

              <textarea
                rows={3}
                maxLength={600}
                value={revText}
                onChange={(e) => setRevText(e.target.value)}
                placeholder={t('report.reviewText')}
                className="w-full p-3 rounded-xl bg-space-900/65 border border-cosmic-text/20 text-base text-cosmic-text placeholder:text-muted/70"
              />

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <input
                  type="text"
                  maxLength={40}
                  value={revName}
                  onChange={(e) => setRevName(e.target.value)}
                  placeholder={t('report.reviewName')}
                  className="min-h-[48px] px-3.5 rounded-xl bg-space-900/65 border border-cosmic-text/20 text-base text-cosmic-text placeholder:text-muted/70"
                />
                <input
                  type="text"
                  maxLength={40}
                  value={revCity}
                  onChange={(e) => setRevCity(e.target.value)}
                  placeholder={t('report.reviewCity')}
                  className="min-h-[48px] px-3.5 rounded-xl bg-space-900/65 border border-cosmic-text/20 text-base text-cosmic-text placeholder:text-muted/70"
                />
              </div>

              <label className="flex items-start gap-2.5 min-h-[48px] cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={revConsent}
                  onChange={(e) => setRevConsent(e.target.checked)}
                  className="w-5 h-5 mt-0.5 rounded accent-violet shrink-0"
                />
                <span className="text-sm text-ink">{t('report.reviewConsent')}</span>
              </label>

              {revErr && <p className="text-sm text-red-300 font-medium">{revErr}</p>}

              <button
                type="submit"
                disabled={revBusy}
                className="min-h-[48px] px-5 rounded-xl bg-violet text-cosmic-text font-semibold text-sm hover:bg-violet/90 cursor-pointer disabled:opacity-60"
              >
                {revBusy ? '...' : t('report.reviewSubmit')}
              </button>
            </form>
          )}
        </section>
      </div>

      {/* Hidden A4 PDF container */}
      <div
        id="pdf-root"
        ref={pdfRef}
        aria-hidden="true"
        style={{ position: 'fixed', left: '-10000px', top: 0, width: '794px' }}
      >
        <ReportView order={resp.order} report={resp.report} config={config} isPdf />
      </div>

      {/* In-app browser PDF sheet */}
      {inAppSheet && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 bg-space-900/90 flex items-end sm:items-center justify-center p-0 sm:p-4"
          onClick={() => setInAppSheet(false)}
        >
          <div
            className="vp-modal-panel bg-space-800 border border-cosmic-text/15 w-full sm:max-w-md rounded-t-2xl sm:rounded-2xl shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-5 py-3.5 border-b border-cosmic-text/15 flex items-center justify-between gap-2 shrink-0">
              <h3 className="font-display text-2xl font-semibold text-cosmic-text min-w-0">
                {t('report.inAppPdfTitle')}
              </h3>
              <button
                type="button"
                aria-label={t('report.close')}
                onClick={() => setInAppSheet(false)}
                className="min-w-[48px] min-h-[48px] inline-flex items-center justify-center rounded-xl hover:bg-space-900/60 cursor-pointer shrink-0"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div
              className="p-5 flex-1 min-h-0 overflow-y-auto space-y-4"
              style={{ paddingBottom: 'max(20px, env(safe-area-inset-bottom))' }}
            >
              <p className="text-sm text-ink">
                {isAndroid() ? t('report.inAppPdfAndroid') : t('report.inAppPdfIos')}
              </p>
              <div className="flex flex-col gap-2.5">
                {isAndroid() && (
                  <button
                    type="button"
                    onClick={() => openInExternalBrowser()}
                    className="w-full min-h-[48px] px-4 py-2 rounded-xl bg-gold text-space-900 font-semibold inline-flex items-center justify-center gap-2 hover:bg-gold-light cursor-pointer text-center leading-tight"
                  >
                    <ExternalLink className="w-4 h-4 shrink-0" />
                    <span>{t('report.openChromeBtn')}</span>
                  </button>
                )}
                <a
                  href={whatsappShare}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-full min-h-[48px] px-4 py-2 rounded-xl bg-emerald-700 text-white font-semibold inline-flex items-center justify-center gap-2 text-center leading-tight"
                >
                  <MessageCircle className="w-4 h-4 shrink-0" />
                  <span>{t('report.saveWhatsapp')}</span>
                </a>
                <button
                  type="button"
                  onClick={handleCopy}
                  className="w-full min-h-[48px] px-4 py-2 rounded-xl border border-night/20 text-night font-semibold inline-flex items-center justify-center gap-2 cursor-pointer text-center leading-tight"
                >
                  <Copy className="w-4 h-4 shrink-0" />
                  <span>{copied ? t('report.copied') : t('report.copyLink')}</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
