import { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowLeft,
  CheckCircle2,
  Clock,
  Lock,
  ShieldCheck,
  Sparkles,
  ExternalLink,
  X,
} from 'lucide-react';
import {
  api,
  ApiError,
  type Gender,
  type Lang,
  type MuhuratEvent,
  type Place,
  type ProductId,
  type ReportInput,
  type Teaser,
  type TimeBucket,
} from '../lib/api';
import { isAndroid, isInAppBrowser, openInExternalBrowser, store, trackingForOrder } from '../lib/browser';
import { track } from '../lib/pixel';
import { openCheckout } from '../lib/razorpay';
import { term, phrase } from '../i18n/astroTerms';
import { formatWallDate, formatWallTime, useI18n } from '../i18n';
import { useConfig } from '../context/ConfigContext';
import { GoldDivider, SparkleBurst } from '../components/CosmicUi';
import {
  DateSelects,
  TimeSelects,
  datePartsToISO,
  timePartsTo24,
  type DateParts,
  type TimeParts,
} from '../components/BirthInputs';
import { PlaceAutocomplete } from '../components/PlaceAutocomplete';
import { PolicyModal, type PolicyType } from '../components/PolicyModal';
import {
  OfferPrice,
  formatOfferCountdownLabel,
  formatOfferLine,
  formatPriceChangedMsg,
  useOfferState,
} from '../components/OfferUi';

interface DraftState {
  step: number;
  name: string;
  gender: Gender;
  dob: DateParts;
  tob: TimeParts;
  timeUnknown: boolean;
  place: Place | null;
  // Love partner
  pName: string;
  pGender: Gender;
  pDob: DateParts;
  pTimeMode: 'exact' | 'approx' | 'unknown';
  pTob: TimeParts;
  pBucket: TimeBucket;
  pOutsideIndia: boolean;
  pPlace: Place | null;
  relationship: 'dating' | 'engaged' | 'married' | 'interested' | 'other';
  // Muhurat
  event: MuhuratEvent;
  eventPlace: Place | null;
  rangePreset: '30' | '60' | '90' | 'custom';
  fromDate: DateParts;
  toDate: DateParts;
  // Contact
  email: string;
  phone: string;
  reportLang: Lang;
}

function istTodayISO(offsetDays = 0): string {
  const ist = new Date(Date.now() + 330 * 60000 + offsetDays * 86400000);
  return ist.toISOString().slice(0, 10);
}

function isoToParts(iso: string): DateParts {
  const [year, month, day] = iso.split('-');
  return { year: year ?? '', month: month ?? '', day: day ?? '' };
}

function initialDraft(uiLang: Lang): DraftState {
  return {
    step: 0,
    name: '',
    gender: 'female',
    dob: { day: '', month: '', year: '' },
    tob: { hour: '12', minute: '00', ampm: 'PM' },
    timeUnknown: false,
    place: null,
    pName: '',
    pGender: 'male',
    pDob: { day: '', month: '', year: '' },
    pTimeMode: 'unknown',
    pTob: { hour: '12', minute: '00', ampm: 'PM' },
    pBucket: 'morning',
    pOutsideIndia: false,
    pPlace: null,
    relationship: 'dating',
    event: 'griha_pravesh',
    eventPlace: null,
    rangePreset: '90',
    fromDate: isoToParts(istTodayISO(0)),
    toDate: isoToParts(istTodayISO(89)),
    email: '',
    phone: '',
    reportLang: uiLang || 'hn',
  };
}

const BUCKET_KEYS: Exclude<TimeBucket, 'unknown'>[] = [
  'late_night',
  'early_morning',
  'morning',
  'afternoon',
  'evening',
  'night',
];

const EVENTS: MuhuratEvent[] = ['griha_pravesh', 'vehicle', 'business', 'engagement', 'marriage'];
const RELATIONSHIPS = ['dating', 'engaged', 'married', 'interested', 'other'] as const;

export default function ProductFlow({ product }: { product: ProductId }) {
  const { config, refreshConfig } = useConfig();
  const offer = useOfferState();
  const { lang, t, tList } = useI18n();
  const [searchParams] = useSearchParams();

  const addonOrderId = searchParams.get('addon');
  const addonKey = searchParams.get('k');
  const isAddon = !!(addonOrderId && addonKey);
  const failedFlag = searchParams.get('failed') === '1';

  const productPricing = offer.getProductPricing(product);
  const price = isAddon ? config.addonPrice : productPricing.price;
  const year = config.forecastYear;

  const draftKey = `vp_draft_${product}`;
  const [draft, setDraft] = useState<DraftState>(() => {
    try {
      const raw = sessionStorage.getItem(draftKey);
      if (raw) {
        const parsed = { ...initialDraft(lang), ...JSON.parse(raw) } as DraftState;
        const maxFormStep = product === 'varshphal' ? 0 : 1;
        if (parsed.step > maxFormStep) parsed.step = maxFormStep;
        return parsed;
      }
    } catch {
      /* ignore */
    }
    return initialDraft(lang);
  });

  useEffect(() => {
    try {
      sessionStorage.setItem(draftKey, JSON.stringify(draft));
    } catch {
      /* ignore */
    }
  }, [draft, draftKey]);

  useEffect(() => {
    if (!offer.loaded || price <= 0) return;
    track('ViewContent', { content_ids: [product], value: price, currency: 'INR' });
  }, [product, price, offer.loaded]);

  const steps = useMemo(() => {
    if (product === 'varshphal') return ['you', 'preview', 'pay'] as const;
    if (product === 'love') return ['you', 'partner', 'preview', 'pay'] as const;
    return ['event', 'you', 'preview', 'pay'] as const;
  }, [product]);

  const currentStepKey = steps[Math.min(draft.step, steps.length - 1)];

  const [teaser, setTeaser] = useState<Teaser | null>(null);
  const [previewLoading, setPreviewLoading] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});

  // Keep pay action bar above mobile soft keyboard using visualViewport
  const [kbOffset, setKbOffset] = useState(0);
  useEffect(() => {
    const vv = typeof window !== 'undefined' ? window.visualViewport : null;
    if (!vv) return;
    const update = () => {
      const offset = Math.max(0, window.innerHeight - vv.height - vv.offsetTop);
      setKbOffset(offset > 40 ? Math.round(offset) : 0);
    };
    vv.addEventListener('resize', update);
    vv.addEventListener('scroll', update);
    update();
    return () => {
      vv.removeEventListener('resize', update);
      vv.removeEventListener('scroll', update);
    };
  }, []);

  // Required unticked checkboxes — never stored ticked in draft
  const [ageOk, setAgeOk] = useState(false);
  const [termsOk, setTermsOk] = useState(false);
  const [policyModal, setPolicyModal] = useState<PolicyType | null>(null);

  const [orderBusy, setOrderBusy] = useState(false);
  const [priceChanged, setPriceChanged] = useState<number | null>(null);
  const [demoModal, setDemoModal] = useState<{ orderId: string; k: string } | null>(null);
  const [demoBusy, setDemoBusy] = useState(false);

  const patch = (p: Partial<DraftState>) => {
    setFormError(null);
    setFieldErrors((prev) => {
      if (!Object.keys(prev).length) return prev;
      const next = { ...prev };
      if ('name' in p) delete next.name;
      if ('dob' in p) delete next.dob;
      if ('place' in p) delete next.place;
      if ('pName' in p) delete next.pName;
      if ('pDob' in p) delete next.pDob;
      if ('pPlace' in p || 'pTimeMode' in p || 'pOutsideIndia' in p) delete next.pPlace;
      if ('eventPlace' in p) delete next.eventPlace;
      if ('fromDate' in p || 'toDate' in p || 'rangePreset' in p) delete next.eventRange;
      if ('email' in p) delete next.email;
      if ('phone' in p) delete next.phone;
      return next;
    });
    setDraft((prev) => ({ ...prev, ...p }));
  };

  const buildInput = (): ReportInput | null => {
    const dobISO = datePartsToISO(draft.dob);
    if (!dobISO || !draft.place) return null;
    const person = {
      name: draft.name.trim(),
      gender: draft.gender,
      date: dobISO,
      time: draft.timeUnknown ? null : timePartsTo24(draft.tob),
      placeId: draft.place.id,
    };

    if (product === 'varshphal') {
      return { product: 'varshphal', person };
    }
    if (product === 'love') {
      const pDobISO = datePartsToISO(draft.pDob);
      if (!pDobISO) return null;
      return {
        product: 'love',
        person,
        partner: {
          name: draft.pName.trim(),
          gender: draft.pGender,
          date: pDobISO,
          timeMode: draft.pTimeMode,
          time: draft.pTimeMode === 'exact' ? timePartsTo24(draft.pTob) : null,
          bucket: draft.pTimeMode === 'approx' ? draft.pBucket : null,
          placeId:
            draft.pTimeMode === 'exact' || draft.pOutsideIndia ? (draft.pPlace?.id ?? null) : null,
        },
        relationship: draft.relationship,
      };
    }
    const fISO = datePartsToISO(draft.fromDate);
    const tISO = datePartsToISO(draft.toDate);
    if (!fISO || !tISO || !draft.eventPlace) return null;
    return {
      product: 'muhurat',
      person,
      event: draft.event,
      eventPlaceId: draft.eventPlace.id,
      fromDate: fISO,
      toDate: tISO,
    };
  };

  const validateYou = (): Record<string, string> => {
    const errs: Record<string, string> = {};
    if (draft.name.trim().length < 2) errs.name = t('flow.errName');
    const dobISO = datePartsToISO(draft.dob);
    if (!dobISO || dobISO < '1900-01-01' || dobISO > istTodayISO(0)) errs.dob = t('flow.errDob');
    if (!draft.place) errs.place = t('flow.errPlace');
    return errs;
  };

  const validatePartner = (): Record<string, string> => {
    const errs: Record<string, string> = {};
    if (draft.pName.trim().length < 2) errs.pName = t('flow.errName');
    const pDobISO = datePartsToISO(draft.pDob);
    if (!pDobISO || pDobISO < '1900-01-01' || pDobISO > istTodayISO(0)) errs.pDob = t('flow.errDob');
    if (draft.pTimeMode === 'exact' && !draft.pPlace) errs.pPlace = t('flow.errPartnerPlace');
    if (draft.pOutsideIndia && !draft.pPlace) errs.pPlace = t('flow.errPartnerPlace');
    return errs;
  };

  const validateEvent = (): Record<string, string> => {
    const errs: Record<string, string> = {};
    if (!draft.eventPlace) errs.eventPlace = t('flow.errPlace');
    const fISO = datePartsToISO(draft.fromDate);
    const tISO = datePartsToISO(draft.toDate);
    const today = istTodayISO(0);
    if (!fISO || !tISO || fISO < today || tISO < fISO) {
      errs.eventRange = t('flow.errEventRange');
    } else {
      const diffDays = (Date.parse(`${tISO}T00:00:00Z`) - Date.parse(`${fISO}T00:00:00Z`)) / 86400000;
      if (diffDays > 120) errs.eventRange = t('flow.errEventRange');
    }
    return errs;
  };

  const loadPreview = async () => {
    const input = buildInput();
    if (!input) {
      setFormError(t('flow.errDob'));
      return;
    }
    setPreviewLoading(true);
    setFormError(null);
    try {
      const res = await api.preview(input);
      setTeaser(res.teaser);
      const previewStepIdx = steps.indexOf('preview');
      patch({ step: previewStepIdx });
      track('Lead', { content_ids: [product] });
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch (e) {
      setFormError(e instanceof ApiError ? e.message : 'Something went wrong. Please check your details.');
    } finally {
      setPreviewLoading(false);
    }
  };

  const handleNext = async () => {
    setFormError(null);
    if (currentStepKey === 'event') {
      const errs = validateEvent();
      if (Object.keys(errs).length) {
        setFieldErrors(errs);
        setFormError(Object.values(errs)[0]);
        return;
      }
      setFieldErrors({});
      patch({ step: draft.step + 1 });
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }
    if (currentStepKey === 'you') {
      const errs = validateYou();
      if (Object.keys(errs).length) {
        setFieldErrors(errs);
        setFormError(Object.values(errs)[0]);
        return;
      }
      setFieldErrors({});
      if (product === 'love') {
        patch({ step: draft.step + 1 });
        window.scrollTo({ top: 0, behavior: 'smooth' });
        return;
      }
      await loadPreview();
      return;
    }
    if (currentStepKey === 'partner') {
      const errs = validatePartner();
      if (Object.keys(errs).length) {
        setFieldErrors(errs);
        setFormError(Object.values(errs)[0]);
        return;
      }
      setFieldErrors({});
      await loadPreview();
    }
  };

  const handlePay = async (overrideShownPrice?: number) => {
    setFormError(null);
    const errs: Record<string, string> = {};
    if (draft.name.trim().length < 2) errs.name = t('flow.errName');
    const email = draft.email.trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) errs.email = t('flow.errEmail');
    const phoneDigits = draft.phone.replace(/\D/g, '');
    if (!/^(91)?[6-9]\d{9}$/.test(phoneDigits)) errs.phone = t('flow.errPhone');
    if (!ageOk || !termsOk) errs.consent = t('flow.errConsent');
    if (Object.keys(errs).length) {
      setFieldErrors(errs);
      setFormError(Object.values(errs)[0]);
      return;
    }
    setFieldErrors({});
    const input = buildInput();
    if (!input) {
      setFormError(t('flow.errDob'));
      return;
    }

    const shownPriceToSend = overrideShownPrice ?? price;
    setOrderBusy(true);
    setPriceChanged(null);
    try {
      const order = await api.createOrder({
        input,
        customer: {
          name: draft.name.trim(),
          email,
          phone: phoneDigits.slice(-10),
        },
        language: draft.reportLang,
        consent: { terms: true, age18: true },
        shownPrice: shownPriceToSend > 0 ? shownPriceToSend : undefined,
        addonOf: isAddon && addonOrderId && addonKey ? { orderId: addonOrderId, k: addonKey } : null,
        tracking: trackingForOrder(),
      });

      store.set('vp_pending', {
        orderId: order.orderId,
        accessKey: order.accessKey,
        product,
      });

      track('InitiateCheckout', {
        value: order.amount,
        currency: 'INR',
        content_ids: [product],
      });

      if (order.mode === 'demo') {
        setDemoModal({ orderId: order.orderId, k: order.accessKey });
        setOrderBusy(false);
        return;
      }

      await openCheckout(
        order,
        () => {
          setOrderBusy(false);
        },
        (msg) => {
          setOrderBusy(false);
          setFormError(msg);
        },
      );
    } catch (e) {
      setOrderBusy(false);
      if (e instanceof ApiError && e.status === 409 && e.message === 'PRICE_CHANGED') {
        const refreshed = await refreshConfig();
        const serverNewPrice =
          typeof e.data?.price === 'number'
            ? e.data.price
            : refreshed?.products[product].price ?? price;
        setPriceChanged(serverNewPrice);
        return;
      }
      setFormError(e instanceof ApiError ? e.message : 'Could not start payment. Please try again.');
    }
  };

  const handleDemoComplete = async () => {
    if (!demoModal) return;
    setDemoBusy(true);
    try {
      const res = await api.demoComplete(demoModal.orderId, demoModal.k);
      location.assign(res.redirect);
    } catch (e) {
      setDemoBusy(false);
      setDemoModal(null);
      setFormError(e instanceof ApiError ? e.message : 'Demo payment failed.');
    }
  };

  const stepLabel = (k: (typeof steps)[number]) => {
    if (k === 'event') return t('flow.stepEvent');
    if (k === 'you') return t('flow.stepYou');
    if (k === 'partner') return t('flow.stepPartner');
    if (k === 'preview') return t('flow.stepPreview');
    return t('flow.stepPay');
  };

  const bullets = tList<string>(`products.${product}.bullets`);
  const productTitle =
    product === 'varshphal' ? t('products.varshphal.title', { year }) : t(`products.${product}.title`);

  const renderWarnings = (warnings: string[], lagnaWindow?: { fromISO: string; toISO: string } | null, lagnaSign?: string | null) => {
    if (!warnings || warnings.length === 0) return null;
    const youStepIdx = steps.indexOf('you');
    return (
      <div className="space-y-2.5">
        {warnings.map((w, idx) => {
          if (w.startsWith('LAGNA_NEAR_CHANGE')) {
            let fromStr = lagnaWindow ? formatWallTime(lagnaWindow.fromISO, lang) : '';
            let toStr = lagnaWindow ? formatWallTime(lagnaWindow.toISO, lang) : '';
            let signStr = lagnaSign ? term(lagnaSign, lang) : '';
            if (!fromStr) {
              const m = /Lagna (\S+) holds only from (\S+) to (\S+)/.exec(w);
              if (m) {
                signStr = term(m[1], lang);
                fromStr = formatWallTime(m[2], lang);
                toStr = formatWallTime(m[3], lang);
              }
            }
            return (
              <div
                key={idx}
                className="rounded-xl bg-gold/15 border border-gold/40 p-4 text-sm text-gold-light space-y-2"
              >
                <div className="flex items-start gap-2">
                  <AlertTriangle className="w-5 h-5 text-gold shrink-0 mt-0.5" />
                  <p>{t('flow.lagnaNearChange', { sign: signStr, from: fromStr, to: toStr })}</p>
                </div>
                <button
                  type="button"
                  onClick={() => patch({ step: youStepIdx })}
                  className="min-h-[48px] px-4 rounded-lg bg-gold/25 hover:bg-gold/35 text-cosmic-text font-semibold text-sm cursor-pointer"
                >
                  {t('flow.editBirthTime')}
                </button>
              </div>
            );
          }
          if (w.startsWith('TIME_UNKNOWN')) {
            return (
              <div
                key={idx}
                className="rounded-xl bg-sky/40 border border-indigo/15 p-3.5 text-sm text-night"
              >
                {t('flow.timeUnknownWarn')}
              </div>
            );
          }
          if (w.startsWith('MOON_SIGN_CHANGES') || w.startsWith('MOON_NAKSHATRA_CHANGES')) {
            return (
              <div
                key={idx}
                className="rounded-xl bg-gold/15 border border-gold/40 p-3.5 text-sm text-gold-light"
              >
                {t('flow.moonChangedWarn')}
              </div>
            );
          }
          return null;
        })}
      </div>
    );
  };

  // Visitors tap the badge, the price and the step tabs expecting to start; take them to the form.
  const goToForm = (): void => {
    document.getElementById('vp-flow-form')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  return (
    <div className="max-w-[680px] mx-auto px-4 sm:px-6 py-6 sm:py-10 space-y-6">
      {/* Header summary */}
      <div className="vp-glass-card rounded-2xl p-5 sm:p-6 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <button
            type="button"
            onClick={goToForm}
            className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-violet/20 border border-violet/35 text-gold-light text-sm font-semibold cursor-pointer"
          >
            <Sparkles className="w-3.5 h-3.5 text-gold shrink-0" />
            {t('flow.freeBadge')}
          </button>
          <div role="button" tabIndex={0} onClick={goToForm} onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); goToForm(); } }} className="cursor-pointer">
            <OfferPrice
              price={price}
              regularPrice={isAddon ? undefined : productPricing.regularPrice}
              discountPct={isAddon ? null : productPricing.discountPct}
              showOffer={!isAddon && productPricing.showOffer}
              variant="detail"
              loaded={offer.loaded}
            />
          </div>
        </div>
        <h1 className="font-display text-3xl sm:text-4xl font-semibold text-cosmic-text">{productTitle}</h1>
        {!isAddon && productPricing.showOffer && offer.endsAt && (
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-cosmic-text/90">
            <span>{formatOfferLine(offer.endsAt, lang)}</span>
            <span className="inline-flex items-center gap-1 text-emerald-300 font-semibold whitespace-nowrap">
              <Clock className="w-3.5 h-3.5 shrink-0" />
              <span>{formatOfferCountdownLabel(offer.msLeft, lang)}</span>
            </span>
          </div>
        )}
        <GoldDivider />
        {isAddon && (
          <div className="text-sm font-semibold text-cosmic-text bg-teal/15 border border-teal/40 rounded-xl px-3 py-2">
            {t('flow.addonBadge', { price })}
          </div>
        )}
        <ul className="space-y-1.5 text-sm text-ink">
          {bullets.map((b, i) => (
            <li key={i} className="flex items-start gap-2">
              <CheckCircle2 className="w-4 h-4 text-indigo shrink-0 mt-1" />
              <span>{b}</span>
            </li>
          ))}
        </ul>
      </div>

      {failedFlag && (
        <div role="alert" className="rounded-2xl bg-gold/15 border border-gold/40 p-4 text-sm text-gold-light">
          {t('flow.failedBanner')}
        </div>
      )}

      {/* Step progress indicator */}
      <div id="vp-flow-form" className="flex items-center gap-1.5 overflow-x-auto pb-1 max-w-full scroll-mt-20">
        {steps.map((s, idx) => {
          const active = idx === draft.step;
          const done = idx < draft.step;
          return (
            <button
              key={s}
              type="button"
              aria-disabled={idx > draft.step}
              onClick={() => (idx < draft.step ? patch({ step: idx }) : goToForm())}
              className={`shrink-0 sm:flex-1 min-h-[48px] px-3 py-2 rounded-xl text-sm font-semibold transition-colors text-center whitespace-nowrap ${
                active
                  ? 'bg-violet text-cosmic-text'
                  : done
                    ? 'bg-sky/70 text-indigo cursor-pointer'
                    : 'bg-card border border-night/10 text-muted'
              }`}
            >
              {idx + 1}. {stepLabel(s)}
            </button>
          );
        })}
      </div>

      {formError && (
        <div role="alert" className="rounded-xl bg-red-500/15 border border-red-400/40 p-3.5 text-sm text-red-200 font-medium [overflow-wrap:anywhere]">
          {formError}
        </div>
      )}

      {/* STEP: EVENT (Muhurat) */}
      {currentStepKey === 'event' && (
        <div className="vp-glass-card rounded-2xl p-4 sm:p-6 space-y-5 min-w-0">
          <div className="space-y-2">
            <span className="block text-sm font-medium text-night">{t('flow.eventLabel')}</span>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {EVENTS.map((ev) => {
                const active = draft.event === ev;
                return (
                  <button
                    key={ev}
                    type="button"
                    aria-pressed={active}
                    onClick={() => patch({ event: ev })}
                    className={`min-h-[48px] px-3.5 py-2 rounded-xl text-left text-sm font-medium border transition-colors cursor-pointer ${
                      active
                        ? 'bg-violet text-cosmic-text border-violet'
                        : 'bg-cream/60 text-night border-night/15 hover:border-indigo/50'
                    }`}
                  >
                    {term(ev, lang)}
                  </button>
                );
              })}
            </div>
          </div>

          <PlaceAutocomplete
            label={t('flow.eventPlaceLabel')}
            value={draft.eventPlace}
            error={fieldErrors.eventPlace}
            onChange={(p) => patch({ eventPlace: p })}
          />

          <div className="space-y-3 min-w-0">
            <span className="block text-sm font-medium text-night">{t('flow.dateRangeLabel')}</span>
            <div className="grid grid-cols-3 gap-1.5 sm:gap-2">
              {(['30', '60', '90'] as const).map((days) => {
                const active = draft.rangePreset === days;
                return (
                  <button
                    key={days}
                    type="button"
                    aria-pressed={active}
                    onClick={() =>
                      patch({
                        rangePreset: days,
                        fromDate: isoToParts(istTodayISO(0)),
                        toDate: isoToParts(istTodayISO(Number(days) - 1)),
                      })
                    }
                    className={`min-h-[48px] px-1.5 sm:px-2 py-2 rounded-xl text-sm font-semibold leading-tight text-center border transition-colors cursor-pointer [overflow-wrap:anywhere] ${
                      active ? 'bg-violet text-cosmic-text border-violet' : 'bg-cream/60 text-night border-night/15'
                    }`}
                  >
                    {t(`flow.next${days}`)}
                  </button>
                );
              })}
            </div>

            <div className="grid grid-cols-1 gap-3 pt-1">
              <DateSelects
                label={t('flow.fromDate')}
                value={draft.fromDate}
                minYear={Number(istTodayISO(0).slice(0, 4))}
                maxYear={Number(istTodayISO(0).slice(0, 4)) + 2}
                ascendingYears
                onChange={(v) => patch({ fromDate: v, rangePreset: 'custom' })}
              />
              <DateSelects
                label={t('flow.toDate')}
                value={draft.toDate}
                minYear={Number(istTodayISO(0).slice(0, 4))}
                maxYear={Number(istTodayISO(0).slice(0, 4)) + 2}
                ascendingYears
                error={fieldErrors.eventRange}
                onChange={(v) => patch({ toDate: v, rangePreset: 'custom' })}
              />
            </div>
          </div>

          <button
            type="button"
            onClick={handleNext}
            className="w-full min-h-[48px] rounded-xl bg-gold text-space-900 font-semibold text-base hover:bg-gold-light transition-colors cursor-pointer"
          >
            {t('flow.next')}
          </button>
        </div>
      )}

      {/* STEP: YOUR DETAILS */}
      {currentStepKey === 'you' && (
        <div className="vp-glass-card rounded-2xl p-4 sm:p-6 space-y-5 min-w-0">
          <div className="space-y-1.5">
            <label htmlFor="vp-name" className="block text-sm font-medium text-night">
              {t('flow.fullName')}
            </label>
            <input
              id="vp-name"
              type="text"
              value={draft.name}
              onChange={(e) => patch({ name: e.target.value })}
              placeholder={t('flow.namePlaceholder')}
              className={`w-full min-h-[48px] px-3.5 rounded-xl bg-space-900/65 border text-base text-cosmic-text placeholder:text-muted/70 ${
                fieldErrors.name ? 'border-red-400' : 'border-cosmic-text/20'
              }`}
            />
            {fieldErrors.name && (
              <p className="text-sm text-red-300 font-medium [overflow-wrap:anywhere]">{fieldErrors.name}</p>
            )}
          </div>

          <div className="space-y-1.5">
            <span className="block text-sm font-medium text-night">{t('flow.gender')}</span>
            <div className="grid grid-cols-3 gap-1.5 sm:gap-2">
              {(['female', 'male', 'other'] as const).map((g) => {
                const active = draft.gender === g;
                return (
                  <button
                    key={g}
                    type="button"
                    aria-pressed={active}
                    onClick={() => patch({ gender: g })}
                    className={`min-h-[48px] px-1.5 py-2 rounded-xl text-sm font-semibold leading-tight text-center border transition-colors cursor-pointer [overflow-wrap:anywhere] ${
                      active ? 'bg-violet text-cosmic-text border-violet' : 'bg-cream/60 text-night border-night/15'
                    }`}
                  >
                    {t(`flow.${g}`)}
                  </button>
                );
              })}
            </div>
          </div>

          <DateSelects
            label={t('flow.dob')}
            value={draft.dob}
            error={fieldErrors.dob}
            onChange={(v) => patch({ dob: v })}
          />

          <TimeSelects
            label={t('flow.tob')}
            value={draft.tob}
            onChange={(v) => patch({ tob: v })}
            unknown={draft.timeUnknown}
            onUnknownChange={(u) => patch({ timeUnknown: u })}
            dateValue={draft.dob}
            hint={product === 'muhurat' ? t('flow.muhuratTimeHint') : undefined}
          />

          <PlaceAutocomplete
            label={t('flow.birthPlace')}
            hint={t('flow.placeHint')}
            value={draft.place}
            error={fieldErrors.place}
            onChange={(p) => patch({ place: p })}
          />

          <div className="flex gap-3 pt-1">
            {draft.step > 0 && (
              <button
                type="button"
                onClick={() => patch({ step: draft.step - 1 })}
                className="min-h-[48px] px-4 rounded-xl border border-night/20 text-night font-semibold inline-flex items-center gap-1.5 cursor-pointer"
              >
                <ArrowLeft className="w-4 h-4" />
                {t('flow.back')}
              </button>
            )}
            <button
              type="button"
              disabled={previewLoading}
              onClick={handleNext}
              className="flex-1 min-h-[48px] px-5 rounded-xl bg-gold text-space-900 font-semibold text-base hover:bg-gold-light transition-colors disabled:opacity-60 cursor-pointer"
            >
              {previewLoading
                ? t('flow.calculating')
                : product === 'love'
                  ? t('flow.next')
                  : t('flow.seePreview')}
            </button>
          </div>
        </div>
      )}

      {/* STEP: PARTNER DETAILS (Love) */}
      {currentStepKey === 'partner' && (
        <div className="vp-glass-card rounded-2xl p-4 sm:p-6 space-y-5 min-w-0">
          <div className="space-y-1.5">
            <label htmlFor="vp-pname" className="block text-sm font-medium text-night">
              {t('flow.partnerName')}
            </label>
            <input
              id="vp-pname"
              type="text"
              value={draft.pName}
              onChange={(e) => patch({ pName: e.target.value })}
              placeholder={t('flow.namePlaceholder')}
              className={`w-full min-h-[48px] px-3.5 rounded-xl bg-space-900/65 border text-base text-cosmic-text placeholder:text-muted/70 ${
                fieldErrors.pName ? 'border-red-400' : 'border-cosmic-text/20'
              }`}
            />
            {fieldErrors.pName && (
              <p className="text-sm text-red-300 font-medium [overflow-wrap:anywhere]">{fieldErrors.pName}</p>
            )}
          </div>

          <div className="space-y-1.5">
            <span className="block text-sm font-medium text-night">{t('flow.gender')}</span>
            <div className="grid grid-cols-3 gap-1.5 sm:gap-2">
              {(['male', 'female', 'other'] as const).map((g) => {
                const active = draft.pGender === g;
                return (
                  <button
                    key={g}
                    type="button"
                    aria-pressed={active}
                    onClick={() => patch({ pGender: g })}
                    className={`min-h-[48px] px-1.5 py-2 rounded-xl text-sm font-semibold leading-tight text-center border transition-colors cursor-pointer [overflow-wrap:anywhere] ${
                      active ? 'bg-violet text-cosmic-text border-violet' : 'bg-cream/60 text-night border-night/15'
                    }`}
                  >
                    {t(`flow.${g}`)}
                  </button>
                );
              })}
            </div>
          </div>

          <DateSelects
            label={t('flow.partnerDob')}
            value={draft.pDob}
            error={fieldErrors.pDob}
            onChange={(v) => patch({ pDob: v })}
          />

          <div className="space-y-2">
            <span className="block text-sm font-medium text-night">{t('flow.partnerTimeMode')}</span>
            <div className="grid grid-cols-3 gap-1.5 sm:gap-2">
              {(['exact', 'approx', 'unknown'] as const).map((m) => {
                const active = draft.pTimeMode === m;
                const labelKey =
                  m === 'exact' ? 'flow.modeExact' : m === 'approx' ? 'flow.modeApprox' : 'flow.modeUnknown';
                return (
                  <button
                    key={m}
                    type="button"
                    aria-pressed={active}
                    onClick={() => patch({ pTimeMode: m })}
                    className={`min-h-[48px] px-1.5 sm:px-2 py-2 rounded-xl text-sm font-semibold leading-tight text-center border transition-colors cursor-pointer [overflow-wrap:anywhere] ${
                      active ? 'bg-violet text-cosmic-text border-violet' : 'bg-cream/60 text-night border-night/15'
                    }`}
                  >
                    {t(labelKey)}
                  </button>
                );
              })}
            </div>

            {draft.pTimeMode === 'exact' && (
              <div className="pt-2 space-y-4">
                <TimeSelects
                  label={t('flow.tob')}
                  value={draft.pTob}
                  onChange={(v) => patch({ pTob: v })}
                  unknown={false}
                  showUnknownToggle={false}
                  dateValue={draft.pDob}
                />
                <PlaceAutocomplete
                  label={t('flow.birthPlace')}
                  hint={t('flow.placeHint')}
                  value={draft.pPlace}
                  error={fieldErrors.pPlace}
                  onChange={(p) => patch({ pPlace: p })}
                />
              </div>
            )}

            {draft.pTimeMode === 'approx' && (
              <div className="pt-2 space-y-2">
                <span className="block text-sm font-medium text-muted">{t('flow.bucketLabel')}</span>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {BUCKET_KEYS.map((bk) => {
                    const active = draft.pBucket === bk;
                    return (
                      <button
                        key={bk}
                        type="button"
                        aria-pressed={active}
                        onClick={() => patch({ pBucket: bk })}
                        className={`min-h-[48px] px-3 py-2 rounded-xl text-left text-sm font-medium border cursor-pointer ${
                          active ? 'bg-violet text-cosmic-text border-violet' : 'bg-cream/60 text-night border-night/15'
                        }`}
                      >
                        {t(`flow.buckets.${bk}`)}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {draft.pTimeMode === 'unknown' && (
              <p className="text-sm text-indigo bg-sky/35 rounded-xl p-3.5">{t('flow.unknownNote')}</p>
            )}

            {draft.pTimeMode !== 'exact' && (
              <div className="pt-1 space-y-2">
                <label className="flex items-center gap-2.5 min-h-[48px] cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={draft.pOutsideIndia}
                    onChange={(e) =>
                      patch({ pOutsideIndia: e.target.checked, pPlace: e.target.checked ? draft.pPlace : null })
                    }
                    className="w-5 h-5 rounded accent-violet shrink-0"
                  />
                  <span className="text-sm text-ink">{t('flow.bornOutsideIndia')}</span>
                </label>
                {draft.pOutsideIndia && (
                  <PlaceAutocomplete
                    label={t('flow.partnerPlaceOptional')}
                    value={draft.pPlace}
                    error={fieldErrors.pPlace}
                    onChange={(p) => patch({ pPlace: p })}
                  />
                )}
              </div>
            )}
          </div>

          <div className="space-y-1.5">
            <span className="block text-sm font-medium text-night">{t('flow.relationshipLabel')}</span>
            <div className="flex flex-wrap gap-2">
              {RELATIONSHIPS.map((rel) => {
                const active = draft.relationship === rel;
                return (
                  <button
                    key={rel}
                    type="button"
                    aria-pressed={active}
                    onClick={() => patch({ relationship: rel })}
                    className={`min-h-[48px] px-3.5 py-2 rounded-xl text-sm font-medium border cursor-pointer ${
                      active ? 'bg-violet text-cosmic-text border-violet' : 'bg-cream/60 text-night border-night/15'
                    }`}
                  >
                    {t(`flow.relationships.${rel}`)}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="flex gap-3 pt-1">
            <button
              type="button"
              onClick={() => patch({ step: draft.step - 1 })}
              className="min-h-[48px] px-4 rounded-xl border border-night/20 text-night font-semibold inline-flex items-center gap-1.5 cursor-pointer"
            >
              <ArrowLeft className="w-4 h-4" />
              {t('flow.back')}
            </button>
            <button
              type="button"
              disabled={previewLoading}
              onClick={handleNext}
              className="flex-1 min-h-[48px] px-5 rounded-xl bg-gold text-space-900 font-semibold text-base hover:bg-gold-light transition-colors disabled:opacity-60 cursor-pointer"
            >
              {previewLoading ? t('flow.calculating') : t('flow.seePreview')}
            </button>
          </div>
        </div>
      )}

      {/* STEP: FREE PREVIEW */}
      {currentStepKey === 'preview' && teaser && (
        <div className="space-y-5">
          <div className="vp-glass-card relative overflow-visible rounded-2xl border-gold/55 p-5 sm:p-6 space-y-4">
            <SparkleBurst />
            <div className="flex items-center gap-2 text-gold-light font-semibold text-sm">
              <Sparkles className="w-4 h-4 text-gold" />
              <span>{t('flow.previewReady')}</span>
            </div>

            {product === 'varshphal' && (() => {
              const x = teaser as Extract<Teaser, { periodsInYear: number }>;
              return (
                <>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm">
                    {x.lagna && (
                      <div className="p-3.5 rounded-xl bg-sky/40">
                        <div className="text-sm text-muted">{t('flow.previewLagna')}</div>
                        <div className="font-semibold text-night text-base">
                          {term(x.lagna.sign, lang)} · {term(x.lagna.nakshatra, lang)}
                        </div>
                      </div>
                    )}
                    <div className="p-3.5 rounded-xl bg-sky/40">
                      <div className="text-sm text-muted">{t('flow.previewRashi')}</div>
                      <div className="font-semibold text-night text-base">
                        {term(x.rashi, lang)} · {term(x.nakshatra, lang)} pada {x.pada}
                      </div>
                    </div>
                    <div className="p-3.5 rounded-xl bg-cream sm:col-span-2">
                      <div className="text-sm text-muted">{t('flow.previewDasha')}</div>
                      <div className="font-semibold text-night">
                        {term(x.dasha.md, lang)} Mahadasha – {term(x.dasha.ad, lang)} Antardasha
                      </div>
                    </div>
                  </div>
                  <p className="text-sm font-medium text-indigo">
                    {t('flow.previewPeriods', { year: x.year, count: x.periodsInYear })}
                  </p>
                  {renderWarnings(x.warnings, x.lagnaWindow, x.lagna?.sign)}
                  <div className="pt-2 space-y-2">
                    <div className="text-sm font-semibold text-muted uppercase tracking-wider">
                      {t('flow.lockedInside')}
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      {tList<string>('flow.lockedVarshphal').map((lbl, i) => (
                        <div
                          key={i}
                          className="flex items-center justify-between gap-2 px-3.5 py-2.5 rounded-xl bg-cream/80 border border-night/10 text-sm text-night"
                        >
                          <span>{lbl.replace('{year}', String(x.year))}</span>
                          <Lock className="w-4 h-4 text-muted shrink-0" />
                        </div>
                      ))}
                    </div>
                  </div>
                </>
              );
            })()}

            {product === 'love' && (() => {
              const x = teaser as Extract<Teaser, { band: string }>;
              return (
                <>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm">
                    <div className="p-3.5 rounded-xl bg-rose/40">
                      <div className="text-sm text-muted">{draft.name}</div>
                      <div className="font-semibold text-night">
                        {term(x.me.rashi, lang)} · {term(x.me.nakshatra, lang)}
                      </div>
                      {x.me.lagna && (
                        <div className="text-sm text-muted mt-0.5">
                          {t('report.lagna')}: {term(x.me.lagna, lang)}
                        </div>
                      )}
                    </div>
                    <div className="p-3.5 rounded-xl bg-rose/40">
                      <div className="text-sm text-muted">{draft.pName}</div>
                      {x.partnerMoonCertain && x.partnerMoonOptions.length > 0 ? (
                        <div className="font-semibold text-night">
                          {phrase(x.partnerMoonOptions[0].moon, lang)}
                        </div>
                      ) : (
                        <>
                          <div className="font-semibold text-night">{t('flow.previewPartnerOptions')}</div>
                          <ul className="text-sm text-ink mt-1 space-y-0.5">
                            {x.partnerMoonOptions.map((o, idx) => (
                              <li key={idx}>
                                {phrase(o.moon, lang)} ({Math.round(o.share)}%)
                              </li>
                            ))}
                          </ul>
                        </>
                      )}
                    </div>
                  </div>

                  <div className="p-4 rounded-xl bg-violet/25 border border-gold/40 text-cosmic-text text-center space-y-1">
                    <div className="text-sm text-muted">{t('flow.previewMatchBand')}</div>
                    <div className="font-display text-2xl font-semibold text-gold-light">
                      {t(`flow.bands.${x.band}`)}
                    </div>
                  </div>

                  {renderWarnings(x.warnings)}

                  <div className="pt-2 space-y-2">
                    <div className="text-sm font-semibold text-muted uppercase tracking-wider">
                      {t('flow.lockedInside')}
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      {tList<string>('flow.lockedLove').map((lbl, i) => (
                        <div
                          key={i}
                          className="flex items-center justify-between gap-2 px-3.5 py-2.5 rounded-xl bg-cream/80 border border-night/10 text-sm text-night"
                        >
                          <span>{lbl}</span>
                          <Lock className="w-4 h-4 text-muted shrink-0" />
                        </div>
                      ))}
                    </div>
                  </div>
                </>
              );
            })()}

            {product === 'muhurat' && (() => {
              const x = teaser as Extract<Teaser, { datesFound: number }>;
              const uniqueBlocked = [...new Set(x.blocked)];
              return (
                <>
                  <div className="p-4 rounded-xl bg-sage/50 text-night font-semibold">
                    {x.datesFound > 0
                      ? t('flow.muhuratFound', { count: x.datesFound, event: term(x.event, lang), place: x.place })
                      : t('flow.muhuratNone')}
                  </div>
                  <p className="text-sm text-indigo font-medium">
                    {x.personalFilters
                      ? t('flow.muhuratPersonalOn', { rashi: term(x.rashi, lang), nakshatra: term(x.nakshatra, lang) })
                      : t('flow.muhuratPersonalOff')}
                  </p>
                  {uniqueBlocked.length > 0 && (
                    <div className="space-y-1 text-sm">
                      <div className="font-semibold text-night">{t('flow.muhuratBlocked')}:</div>
                      <ul className="list-disc pl-5 text-muted">
                        {uniqueBlocked.map((b, i) => (
                          <li key={i}>{b}</li>
                        ))}
                      </ul>
                    </div>
                  )}
                  {x.datesFound > 0 && (
                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                      {Array.from({ length: x.datesFound }).map((_, i) => (
                        <div
                          key={i}
                          className="px-3 py-3 rounded-xl bg-cream border border-night/10 flex items-center justify-between text-sm text-muted"
                        >
                          <span>Window #{i + 1}</span>
                          <Lock className="w-3.5 h-3.5" />
                        </div>
                      ))}
                    </div>
                  )}
                </>
              );
            })()}
          </div>

          <div className="flex gap-3">
            <button
              type="button"
              onClick={() => patch({ step: 0 })}
              className="min-h-[48px] px-4 rounded-xl border border-night/20 text-night font-semibold cursor-pointer"
            >
              {t('flow.editDetails')}
            </button>
            <button
              type="button"
              onClick={() => {
                patch({ step: steps.indexOf('pay') });
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
              className="flex-1 min-h-[48px] px-5 rounded-xl bg-gold text-space-900 font-semibold text-base hover:bg-gold-light transition-colors cursor-pointer"
            >
              {t('flow.continuePay', { price: price > 0 ? price : '—' })}
            </button>
          </div>
        </div>
      )}

      {/* STEP: CONTACT & PAY */}
      {currentStepKey === 'pay' && (
        <div className="vp-glass-card rounded-2xl p-4 sm:p-6 space-y-5 min-w-0 pb-24 sm:pb-6">
          <h2 className="font-display text-2xl sm:text-3xl font-semibold text-night">{t('flow.contactHeading')}</h2>

          <div className="space-y-1.5">
            <label htmlFor="vp-cname" className="block text-sm font-medium text-night">
              {t('flow.fullName')}
            </label>
            <input
              id="vp-cname"
              type="text"
              value={draft.name}
              onChange={(e) => patch({ name: e.target.value })}
              className={`w-full min-h-[48px] px-3.5 rounded-xl bg-space-900/65 border text-base text-cosmic-text ${
                fieldErrors.name ? 'border-red-400' : 'border-cosmic-text/20'
              }`}
            />
            {fieldErrors.name && (
              <p className="text-sm text-red-300 font-medium [overflow-wrap:anywhere]">{fieldErrors.name}</p>
            )}
          </div>

          <div className="space-y-1.5">
            <label htmlFor="vp-email" className="block text-sm font-medium text-night">
              {t('flow.emailLabel')}
            </label>
            <input
              id="vp-email"
              type="email"
              autoComplete="email"
              value={draft.email}
              onChange={(e) => patch({ email: e.target.value })}
              placeholder={t('flow.emailPlaceholder')}
              className={`w-full min-h-[48px] px-3.5 rounded-xl bg-space-900/65 border text-base text-cosmic-text placeholder:text-muted/70 ${
                fieldErrors.email ? 'border-red-400' : 'border-cosmic-text/20'
              }`}
            />
            {fieldErrors.email && (
              <p className="text-sm text-red-300 font-medium [overflow-wrap:anywhere]">{fieldErrors.email}</p>
            )}
          </div>

          <div className="space-y-1.5">
            <label htmlFor="vp-phone" className="block text-sm font-medium text-night">
              {t('flow.phoneLabel')}
            </label>
            <div className="flex items-stretch min-w-0">
              <span className="px-3 inline-flex items-center rounded-l-xl bg-cream border border-r-0 border-night/20 text-sm font-semibold text-night shrink-0">
                +91
              </span>
              <input
                id="vp-phone"
                type="tel"
                inputMode="numeric"
                maxLength={10}
                value={draft.phone}
                onChange={(e) => patch({ phone: e.target.value.replace(/\D/g, '').slice(0, 10) })}
                placeholder="9876543210"
                className={`flex-1 min-w-0 min-h-[48px] px-3.5 rounded-r-xl bg-space-900/65 border text-base text-cosmic-text placeholder:text-muted/70 ${
                  fieldErrors.phone ? 'border-red-400' : 'border-cosmic-text/20'
                }`}
              />
            </div>
            {fieldErrors.phone && (
              <p className="text-sm text-red-300 font-medium [overflow-wrap:anywhere]">{fieldErrors.phone}</p>
            )}
            <p className="text-sm text-muted">{t('flow.phoneHint')}</p>
          </div>

          <div className="space-y-1.5">
            <span className="block text-sm font-medium text-night">{t('flow.reportLangLabel')}</span>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {(
                [
                  { id: 'hn', label: 'Hinglish' },
                  { id: 'en', label: 'English' },
                  { id: 'hi', label: 'हिन्दी' },
                  { id: 'bn', label: 'বাংলা' },
                ] as const
              ).map((item) => {
                const active = draft.reportLang === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    aria-pressed={active}
                    onClick={() => patch({ reportLang: item.id })}
                    className={`min-h-[48px] px-2 rounded-xl text-sm font-semibold border cursor-pointer ${
                      active ? 'bg-violet text-cosmic-text border-violet' : 'bg-cream/60 text-night border-night/15'
                    }`}
                  >
                    {item.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Required unticked checkboxes */}
          <div className="space-y-2 pt-1">
            <label className="flex items-start gap-2.5 min-h-[48px] cursor-pointer select-none">
              <input
                type="checkbox"
                checked={ageOk}
                onChange={(e) => setAgeOk(e.target.checked)}
                className="w-5 h-5 mt-0.5 rounded accent-violet shrink-0"
              />
              <span className="text-sm text-ink">{t('flow.ageCheck')}</span>
            </label>

            <label className="flex items-start gap-2.5 min-h-[48px] cursor-pointer select-none">
              <input
                type="checkbox"
                checked={termsOk}
                onChange={(e) => setTermsOk(e.target.checked)}
                className="w-5 h-5 mt-0.5 rounded accent-violet shrink-0"
              />
              <span className="text-sm text-ink">
                {t('flow.termsCheckPrefix')}{' '}
                <button
                  type="button"
                  onClick={(e) => {
                    e.preventDefault();
                    setPolicyModal('terms');
                  }}
                  className="underline text-indigo font-medium cursor-pointer"
                >
                  {t('flow.termsLink')}
                </button>
                ,{' '}
                <button
                  type="button"
                  onClick={(e) => {
                    e.preventDefault();
                    setPolicyModal('privacy');
                  }}
                  className="underline text-indigo font-medium cursor-pointer"
                >
                  {t('flow.privacyLink')}
                </button>{' '}
                &amp;{' '}
                <button
                  type="button"
                  onClick={(e) => {
                    e.preventDefault();
                    setPolicyModal('refund');
                  }}
                  className="underline text-indigo font-medium cursor-pointer"
                >
                  {t('flow.refundLink')}
                </button>
                .
              </span>
            </label>
          </div>

          {fieldErrors.consent && (
            <p className="text-sm text-red-300 font-medium [overflow-wrap:anywhere]">{fieldErrors.consent}</p>
          )}

          {/* Order summary */}
          <div className="rounded-xl bg-cream/80 border border-night/10 p-4 space-y-1">
            <div className="flex flex-wrap items-center justify-between gap-2 text-sm font-semibold text-night">
              <span className="min-w-0 [overflow-wrap:anywhere]">{productTitle}</span>
              <span className="inline-flex items-center gap-2 shrink-0">
                {!isAddon && productPricing.showOffer && productPricing.regularPrice !== undefined && (
                  <span className="text-muted line-through font-normal">
                    ₹{productPricing.regularPrice}
                  </span>
                )}
                <span>₹{price > 0 ? price : '—'}</span>
              </span>
            </div>
            <p className="text-sm text-muted">{t('flow.oneTimeNote')}</p>
          </div>

          {priceChanged !== null && (
            <div
              role="alert"
              className="rounded-xl bg-gold/15 border border-gold/50 p-4 space-y-3 text-sm text-cosmic-text"
            >
              <p className="font-semibold text-gold-light">
                {formatPriceChangedMsg(priceChanged, lang)}
              </p>
              <div className="flex flex-wrap gap-2.5">
                <button
                  type="button"
                  disabled={orderBusy}
                  onClick={() => void handlePay(priceChanged)}
                  className="vp-btn-shimmer px-4 py-2 text-sm inline-flex items-center justify-center cursor-pointer"
                >
                  {t('flow.continuePay', { price: priceChanged })}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setPriceChanged(null);
                    patch({ step: draft.step - 1 });
                  }}
                  className="min-h-[48px] px-4 rounded-xl border border-cosmic-text/25 text-cosmic-text font-semibold cursor-pointer"
                >
                  {t('flow.back')}
                </button>
              </div>
            </div>
          )}

          {/* Pay bar pinned cleanly above mobile soft keyboard */}
          <div
            className="vp-sticky-bar fixed left-0 right-0 z-30 sm:static px-4 pt-2.5 sm:p-0 border-t border-cosmic-text/15 sm:border-0 sm:bg-transparent"
            style={{
              bottom: kbOffset,
              paddingBottom: 'max(10px, env(safe-area-inset-bottom))',
            }}
          >
            <div className="max-w-[680px] mx-auto flex gap-2.5 sm:gap-3">
              <button
                type="button"
                onClick={() => patch({ step: draft.step - 1 })}
                className="min-h-[48px] px-3 sm:px-4 rounded-xl border border-night/20 bg-space-900/70 sm:bg-transparent text-night font-semibold cursor-pointer shrink-0"
              >
                {t('flow.back')}
              </button>
              <button
                type="button"
                disabled={orderBusy || price <= 0}
                onClick={() => void handlePay()}
                className="vp-btn-shimmer flex-1 min-w-0 px-3 sm:px-5 py-2 text-sm sm:text-base leading-tight text-center disabled:opacity-60 cursor-pointer"
              >
                {orderBusy ? t('flow.creatingOrder') : t('flow.payBtn', { price: price > 0 ? price : '—' })}
              </button>
            </div>
          </div>

          <div className="flex items-center justify-center gap-1.5 text-sm text-muted text-center">
            <ShieldCheck className="w-4 h-4 text-indigo shrink-0" />
            <span>{t('flow.razorpayNote')}</span>
          </div>

          {isInAppBrowser() && (
            <div className="rounded-xl bg-sky/40 border border-indigo/15 p-3.5 text-sm text-night space-y-2">
              <p>{t('flow.inAppNote')}</p>
              {isAndroid() && (
                <button
                  type="button"
                  onClick={() => openInExternalBrowser()}
                  className="min-h-[48px] px-4 rounded-lg bg-violet text-cosmic-text text-sm font-semibold inline-flex items-center gap-1.5 cursor-pointer hover:bg-violet/90"
                >
                  <ExternalLink className="w-3.5 h-3.5" />
                  {t('flow.openInChrome')}
                </button>
              )}
            </div>
          )}
        </div>
      )}

      <PolicyModal policy={policyModal} onClose={() => setPolicyModal(null)} />

      {/* Demo mode modal */}
      {demoModal && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 bg-space-900/90 flex items-end sm:items-center justify-center p-0 sm:p-4"
        >
          <div className="vp-modal-panel bg-space-800 border border-cosmic-text/15 w-full sm:max-w-md rounded-t-2xl sm:rounded-2xl shadow-xl">
            <div className="px-5 py-4 border-b border-cosmic-text/15 flex items-center justify-between gap-2 shrink-0">
              <h3 className="font-display text-2xl font-semibold text-cosmic-text min-w-0">
                {t('flow.demoTitle')}
              </h3>
              <button
                type="button"
                disabled={demoBusy}
                aria-label={t('flow.demoCancel')}
                onClick={() => setDemoModal(null)}
                className="min-w-[48px] min-h-[48px] inline-flex items-center justify-center rounded-xl text-cosmic-text hover:bg-space-900/60 cursor-pointer shrink-0"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div
              className="p-5 flex-1 min-h-0 overflow-y-auto space-y-4"
              style={{ paddingBottom: 'max(20px, env(safe-area-inset-bottom))' }}
            >
              <p className="text-sm text-ink leading-relaxed">{t('flow.demoBody')}</p>
              <div className="flex flex-col sm:flex-row gap-2.5 pt-1">
                <button
                  type="button"
                  disabled={demoBusy}
                  onClick={handleDemoComplete}
                  className="flex-1 min-h-[48px] px-4 rounded-xl bg-gold text-space-900 font-semibold hover:bg-gold-light cursor-pointer disabled:opacity-60"
                >
                  {demoBusy ? '...' : t('flow.demoPayBtn')}
                </button>
                <button
                  type="button"
                  disabled={demoBusy}
                  onClick={() => setDemoModal(null)}
                  className="min-h-[48px] px-4 rounded-xl border border-night/20 text-night font-medium cursor-pointer"
                >
                  {t('flow.demoCancel')}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
