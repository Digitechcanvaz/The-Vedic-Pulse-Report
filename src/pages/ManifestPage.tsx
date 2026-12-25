import { useEffect, useRef, useState } from 'react';
import { Link, useLocation, useSearchParams } from 'react-router-dom';
import { ChevronRight, Download, Loader2, Lock, ShieldCheck } from 'lucide-react';
import { api, ApiError, type ManifestBlock, type ManifestGoal, type ManifestPlan } from '../lib/api';
import { clearEarlyTap, store, tappedEarly, trackingForOrder } from '../lib/browser';
import { track, trackLeadOnce } from '../lib/pixel';
import { openCheckout } from '../lib/razorpay';
import { formatWallDate, useI18n } from '../i18n';
import { fill, manifestCopy } from '../i18n/manifestCopy';
import { phrase } from '../i18n/astroTerms';
import { TAROT_EXTRA } from '../i18n/tarotExtra';
import { useConfig } from '../context/ConfigContext';
import { Field, useFlag } from '../components/Field';
import { DailyRoutine, DaySteps, JourneyPath } from '../components/PlanGraphics';
import { PetalRing } from '../components/PetalRing';
import { PolicyModal, type PolicyType } from '../components/PolicyModal';
import { Reviews } from '../components/Reviews';
import { Sheet } from './MindPage';
import { copyFor } from './TarotPage';

type Stage = 'hero' | 'wish' | 'fit' | 'making' | 'plan' | 'care';
interface Saved { stage: Stage; goal: ManifestGoal | null; wish: string; block: ManifestBlock; minutes: 5 | 10 | 20; moment: 'morning' | 'night'; start: 'today' | 'tomorrow'; name: string; plan: ManifestPlan | null; email: string; phone: string }
const KEY = 'vp_manifest';
const blank: Saved = { stage: 'hero', goal: null, wish: '', block: 'doubt', minutes: 10, moment: 'morning', start: 'today', name: '', plan: null, email: '', phone: '' };
const GOALS: ManifestGoal[] = ['love', 'someone', 'marriage', 'career', 'money', 'confidence', 'peace'];
const BLOCKS: ManifestBlock[] = ['doubt', 'fear', 'past', 'time'];
const BOOT_KEY: string = (window.history.state as { key?: string } | null)?.key ?? 'default';

export default function ManifestPage() {
  const { lang } = useI18n();
  const { config } = useConfig();
  const { key: navKey } = useLocation();
  const [params] = useSearchParams();
  const m = manifestCopy(lang), c = copyFor(lang), x = TAROT_EXTRA[lang];
  const price = config.products?.manifest?.price || 33;

  const [s, setS] = useState<Saved>(() => {
    const v = store.get<(Saved & { at?: number }) | null>(KEY, null), early = tappedEarly();
    if (!v?.at || Date.now() - v.at > 24 * 3600 * 1000) return early ? { ...blank, stage: 'wish' } : blank;
    if (early) return { ...blank, ...v, stage: 'wish' };
    if (navKey !== BOOT_KEY && params.get('failed') !== '1') return { ...blank, ...v, stage: 'hero' };
    return { ...blank, ...v, stage: v.plan && (v.stage === 'plan' || params.get('failed') === '1') ? 'plan' : v.stage === 'hero' || v.stage === 'plan' ? 'hero' : v.stage === 'fit' ? 'fit' : 'wish' };
  });
  const { flagged, flag, clearFlag } = useFlag();
  const patch = (p: Partial<Saved>): void => { clearFlag(); setS((o) => ({ ...o, ...p })); };
  useEffect(clearEarlyTap, []);
  useEffect(() => { store.set(KEY, { ...s, at: Date.now() }); }, [s]);
  useEffect(() => { track('ViewContent', { content_ids: ['manifest'], content_type: 'product', value: price, currency: 'INR' }); }, [price]);

  const [err, setErr] = useState<string | null>(null);
  const [payOpen, setPayOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [agreed, setAgreed] = useState(false);
  const [remind, setRemind] = useState(false);
  const [policy, setPolicy] = useState<PolicyType | null>(null);
  const [line, setLine] = useState(0);
  const go = (stage: Stage): void => { setErr(null); patch({ stage }); window.scrollTo({ top: 0 }); };

  useEffect(() => {
    if (s.stage !== 'making') return;
    setLine(0);
    const t = window.setInterval(() => setLine((i) => Math.min(i + 1, 2)), 2200);
    return () => window.clearInterval(t);
  }, [s.stage]);

  const toFit = (): void => {
    if (!s.goal) return flag('goal', m.errGoal);
    if (s.wish.trim().length < 8) return flag('wish', m.errWish);
    go('fit');
  };
  const make = async (): Promise<void> => {
    if (!s.goal) return go('wish');
    if (s.name.trim().length < 2) return flag('name', c.errName);
    go('making');
    const t0 = Date.now();
    try {
      const r = await api.manifestPlan({ name: s.name.trim(), goal: s.goal, wish: s.wish.trim(), block: s.block, minutes: s.minutes, moment: s.moment, start: s.start, language: lang });
      await new Promise((ok) => setTimeout(ok, Math.max(0, 4500 - (Date.now() - t0))));
      if ('care' in r) { setS((o) => ({ ...o, wish: '', plan: null, stage: 'care' })); window.scrollTo({ top: 0 }); return; }
      setS((o) => ({ ...o, plan: r, stage: 'plan' }));
      window.scrollTo({ top: 0 });
      trackLeadOnce('manifest');
    } catch (e) {
      setS((o) => ({ ...o, stage: 'fit' }));
      setErr(e instanceof ApiError ? e.message : c.err);
    }
  };

  const email = s.email.trim().toLowerCase(), phone = s.phone.replace(/\D/g, '').slice(-10);
  const emailOk = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email), phoneOk = /^[6-9]\d{9}$/.test(phone);
  const leadKey = useRef('');
  useEffect(() => {
    if (!payOpen || !emailOk || !phoneOk || leadKey.current === `${email}|${phone}`) return;
    const t = window.setTimeout(() => { leadKey.current = `${email}|${phone}`; api.lead({ product: 'manifest', name: s.name.trim(), email, phone, language: lang }).catch(() => { leadKey.current = ''; }); }, 1500);
    return () => window.clearTimeout(t);
  }, [payOpen, emailOk, phoneOk, email, phone, s.name, lang]);

  const pay = async (): Promise<void> => {
    if (!emailOk) return flag('email', c.errEmail);
    if (!phoneOk) return flag('phone', c.errPhone);
    if (!agreed) return flag('terms', c.errConsent);
    if (!s.plan) return setErr(c.err);
    setErr(null); setBusy(true);
    try {
      const order = await api.createOrder({ input: { product: 'manifest', person: { name: s.name.trim() }, seal: s.plan.seal, remind }, customer: { name: s.name.trim(), email, phone }, language: s.plan.language, consent: { terms: true, age18: true }, shownPrice: price, addonOf: null, tracking: trackingForOrder() });
      store.set('vp_pending', { orderId: order.orderId, accessKey: order.accessKey, product: 'manifest' });
      track('InitiateCheckout', { value: order.amount, currency: 'INR', content_ids: ['manifest'] });
      if (order.mode === 'demo') { location.assign((await api.demoComplete(order.orderId, order.accessKey)).redirect); return; }
      await openCheckout(order, () => setBusy(false), (e) => { setBusy(false); setErr(e); });
    } catch (e) { setBusy(false); setErr(e instanceof ApiError ? e.message : c.err); }
  };

  const cta = 'mnf-cta w-full min-h-[56px] rounded-full px-6 text-lg font-bold inline-flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60';
  const input = 'mnf-input w-full min-h-[52px] px-4 rounded-2xl text-base focus:outline-none';
  const chip = (on: boolean): string => `mnf-chip min-h-[50px] px-4 rounded-full text-base font-semibold cursor-pointer ${on ? 'is-on' : ''}`;
  const alert = err && <p role="alert" className="rounded-2xl bg-red-500/20 border border-red-300/40 p-3.5 text-sm text-red-50 font-medium">{err}</p>;
  const failed = params.get('failed') === '1' && <p role="alert" className="rounded-2xl mnf-panel p-4 text-sm">{m.failed}</p>;

  if (s.stage === 'hero') return (
    <div className="mnf-stage overflow-hidden">
      <section className="mnf-dawn px-5 pt-6 pb-12 text-center">
        <div className="max-w-[560px] mx-auto">
          <PetalRing lit={21} rise label={lang === 'bn' ? '২১' : '21'} className="mx-auto w-[min(62vw,250px)] h-auto" />
          <h1 className="font-display font-semibold text-[2.3rem] leading-[1.08] sm:text-5xl mt-6 text-balance">{m.h1}</h1>
          <p className="mt-4 text-base sm:text-lg mnf-soft">{m.sub}</p>
          <button type="button" onClick={() => go('wish')} className={`${cta} mt-6 max-w-sm`}>{m.cta}<ChevronRight className="w-5 h-5" /></button>
          <p className="mt-3 text-sm font-semibold">{m.note}</p>
          {s.plan && <button type="button" onClick={() => go('plan')} className="mt-3 min-h-[48px] px-5 rounded-full border border-current text-sm font-semibold cursor-pointer">{m.resume}</button>}
        </div>
      </section>
      <div className="max-w-[560px] mx-auto"><Reviews product="manifest" /></div>
      <div className="max-w-[560px] mx-auto px-5 py-10 space-y-12">
        <section>
          <h2 className="font-display text-3xl font-semibold">{m.weeksT}</h2>
          <ol className="mt-5 space-y-6">
            {([[1, 6, m.w1t, m.w1d], [7, 14, m.w2t, m.w2d], [15, 21, m.w3t, m.w3d]] as const).map(([a, b, t, d]) => (
              <li key={a} className="flex gap-4 items-start">
                <PetalRing lit={Array.from({ length: b - a + 1 }, (_, i) => a + i)} className="w-16 h-16 shrink-0" />
                <div><p className="text-sm font-semibold mnf-accent">{fill(m.dayN, { n: `${a}–${b}` })}</p><h3 className="text-lg font-bold">{t}</h3><p className="text-sm mnf-soft mt-0.5">{d}</p></div>
              </li>
            ))}
          </ol>
        </section>
        <section className="mnf-panel rounded-3xl p-5"><DailyRoutine m={m} /></section>
        <section>
          <h2 className="font-display text-3xl font-semibold">{m.howT}</h2>
          <ol className="mt-3 mnf-lines">
            {([[m.how1t, m.how1d], [m.how2t, m.how2d], [m.how3t, m.how3d]] as const).map(([t, d], i) => <li key={t} className="flex gap-4 py-4"><span className="font-display text-3xl mnf-accent leading-none w-6 shrink-0">{i + 1}</span><div><h3 className="font-bold">{t}</h3><p className="text-sm mnf-soft mt-0.5">{d}</p></div></li>)}
          </ol>
          <button type="button" onClick={() => go('wish')} className={`${cta} mt-5`}>{m.cta}<ChevronRight className="w-5 h-5" /></button>
        </section>
        <section>
          <h2 className="font-display text-3xl font-semibold">{m.faqT}</h2>
          <div className="mt-2 mnf-lines">
            {([[m.q1, m.a1], [m.q2, m.a2], [m.q3, m.a3], [m.q4, m.a4]] as const).map(([q, a]) => <details key={q} className="group py-3"><summary className="min-h-[44px] flex items-center justify-between gap-3 font-semibold cursor-pointer list-none">{q}<ChevronRight className="w-5 h-5 shrink-0 mnf-accent transition-transform group-open:rotate-90" /></summary><p className="text-sm mnf-soft pb-2">{a}</p></details>)}
          </div>
        </section>
        <p className="text-xs mnf-soft">{m.disc}</p>
      </div>
    </div>
  );

  if (s.stage === 'wish') return (
    <div className="mnf-stage"><div className="max-w-[520px] mx-auto px-5 py-7 space-y-6 min-h-[80vh]">
      <h1 className="font-display text-3xl font-semibold">{m.wishT}</h1>
      <Field name="goal" flagged={flagged}><div className="flex flex-wrap gap-2.5">
        {GOALS.map((g) => <button key={g} type="button" aria-pressed={s.goal === g} onClick={() => patch({ goal: g })} className={chip(s.goal === g)}>{m[`g_${g}`]}</button>)}
      </div></Field>
      <Field name="wish" flagged={flagged}><label className="block space-y-1.5 font-semibold">{m.wishL}<textarea value={s.wish} rows={3} maxLength={200} onChange={(e) => patch({ wish: e.target.value })} placeholder={m.wishPh} className={`${input} py-3 resize-none font-normal`} /></label></Field>
      <button type="button" onClick={toFit} className={cta}>{m.next}</button>
    </div></div>
  );

  if (s.stage === 'fit') return (
    <div className="mnf-stage"><div className="max-w-[520px] mx-auto px-5 py-7 space-y-6 min-h-[80vh]">
      <h1 className="font-display text-3xl font-semibold">{m.fitT}</h1>
      <Field name="name" flagged={flagged}><label className="block space-y-1.5 font-semibold">{c.name}<input value={s.name} maxLength={60} autoComplete="given-name" onChange={(e) => patch({ name: e.target.value })} className={`${input} font-normal`} /></label></Field>
      <fieldset className="border-0 p-0"><legend className="font-semibold mb-2 p-0">{m.blockL}</legend><div className="flex flex-wrap gap-2.5">{BLOCKS.map((b) => <button key={b} type="button" aria-pressed={s.block === b} onClick={() => patch({ block: b })} className={chip(s.block === b)}>{m[`b_${b}`]}</button>)}</div></fieldset>
      <fieldset className="border-0 p-0"><legend className="font-semibold mb-2 p-0">{m.minL}</legend><div className="flex flex-wrap gap-2.5">{([5, 10, 20] as const).map((n) => <button key={n} type="button" aria-pressed={s.minutes === n} onClick={() => patch({ minutes: n })} className={chip(s.minutes === n)}>{fill(m.min, { n })}</button>)}</div></fieldset>
      <fieldset className="border-0 p-0"><legend className="font-semibold mb-2 p-0">{m.momentL}</legend><div className="flex flex-wrap gap-2.5">{(['morning', 'night'] as const).map((n) => <button key={n} type="button" aria-pressed={s.moment === n} onClick={() => patch({ moment: n })} className={chip(s.moment === n)}>{m[`m_${n}`]}</button>)}</div></fieldset>
      <fieldset className="border-0 p-0"><legend className="font-semibold mb-2 p-0">{m.startL}</legend><div className="flex flex-wrap gap-2.5">{(['today', 'tomorrow'] as const).map((n) => <button key={n} type="button" aria-pressed={s.start === n} onClick={() => patch({ start: n })} className={chip(s.start === n)}>{m[n]}</button>)}</div></fieldset>
      {alert}
      <button type="button" onClick={() => void make()} className={cta}>{m.make}</button>
      <button type="button" onClick={() => go('wish')} className="min-h-[44px] text-sm underline underline-offset-4 cursor-pointer">{m.back}</button>
    </div></div>
  );

  if (s.stage === 'care') return (
    <div className="mnf-stage"><div className="max-w-[520px] mx-auto px-5 py-10 space-y-5 min-h-[80vh]">
      <h1 className="font-display text-3xl font-semibold">{c.careT}</h1>
      <p className="text-lg leading-relaxed">{c.careP}</p>
      <div className="space-y-3">{c.careLines.map(([num, label]) => <a key={num} href={`tel:${num}`} className="mnf-panel flex items-center justify-between gap-4 min-h-[60px] rounded-2xl px-4 py-3"><span>{label}</span><span className="text-2xl font-bold shrink-0">{num}</span></a>)}</div>
      <p className="text-sm mnf-soft">{c.careEnd}</p>
      <button type="button" onClick={() => go('wish')} className="min-h-[48px] text-sm underline underline-offset-4 cursor-pointer">{m.back}</button>
    </div></div>
  );

  if (s.stage === 'making' || !s.plan) return (
    <div className="mnf-stage"><div className="min-h-[76vh] flex flex-col items-center justify-center gap-8 px-5 text-center" role="status" aria-live="polite">
      <PetalRing lit={21} rise className="w-52 h-auto mnf-breathe" />
      <p className="text-lg font-semibold">{[m.load1, m.load2, m.load3][line]}</p>
    </div></div>
  );

  /* ---------- the plan ---------- */
  const p = s.plan, pl = p.language, first = s.name.trim().split(/\s+/)[0];
  const when = (d: ManifestPlan['days'][number]): string => `${formatWallDate(d.date, pl, false)} · ${phrase(d.tithi, pl)} · ${fill(m.moon, { s: phrase(d.moonSign, pl) })}`;
  const openPay = (): void => { setErr(null); setPayOpen(true); };
  return (
    <div className="mnf-stage">
      <header className="mnf-dawn px-5 pt-7 pb-8 text-center">
        <PetalRing lit={3} label="3/21" className="mx-auto w-40 h-auto" />
        <h1 className="font-display text-3xl font-semibold mt-3">{fill(m.planT, { n: first })}</h1>
        <p className="mt-2 mnf-soft [overflow-wrap:anywhere] max-w-[460px] mx-auto">“{p.wish}”</p>
      </header>
      <div className="max-w-[520px] mx-auto px-5 pt-6 pb-32 space-y-6">
        {failed}
        <section className="mnf-panel rounded-3xl p-5">
          <h2 className="font-display text-2xl font-semibold">{m.pathT}</h2>
          <p className="text-sm mnf-soft mb-2">{m.pathS}</p>
          <JourneyPath m={m} state={(n) => (n <= 3 ? 'open' : n <= 9 ? 'half' : 'locked')} onDay={(n) => (n <= 9 ? document.getElementById(`day${n}`)?.scrollIntoView({ behavior: 'smooth' }) : openPay())} />
          <button type="button" onClick={openPay} className="mnf-ghost mt-5 w-full min-h-[54px] px-4 py-2 rounded-full font-bold inline-flex items-center justify-center gap-2 cursor-pointer"><Download className="w-5 h-5 shrink-0" />{fill(m.pdfBtn, { p: price })}</button>
          <p className="mt-2 text-xs mnf-soft text-center">{m.pdfS}</p>
        </section>
        <section className="mnf-panel rounded-3xl p-5"><DailyRoutine m={m} /></section>
        {p.days.slice(0, 3).map((d) => (
          <article key={d.n} id={`day${d.n}`} className="mnf-panel rounded-3xl p-5 scroll-mt-20">
            <p className="text-sm mnf-accent font-semibold">{fill(m.dayN, { n: d.n })} · {m.openBadge}</p>
            <h2 className="font-display text-2xl font-semibold mt-0.5">{d.title}</h2>
            <p className="text-xs mnf-soft mt-1">{when(d)}</p>
            <div className="mt-4"><DaySteps d={{ affirmation: d.affirmation ?? '', practice: d.practice ?? '', steps: d.steps, step: d.step ?? '', write: d.write ?? '' }} m={m} /></div>
          </article>
        ))}

        <section className="mnf-offer rounded-3xl p-5 text-center">
          <h2 className="font-display text-3xl font-semibold">{m.lockT}</h2>
          <p className="mt-1.5 text-sm">{m.lockS}</p>
          <h3 className="mt-5 font-bold text-left">{fill(m.getT, { p: price })}</h3>
          <ul className="mt-2 space-y-1.5 text-left text-sm">{[m.get1, m.get2, m.get3, m.get4, m.get5].map((g) => <li key={g} className="flex gap-2"><span aria-hidden className="mnf-accent">✦</span>{g}</li>)}</ul>
          <button type="button" onClick={openPay} className={`${cta} mt-5`}>{fill(m.unlock, { p: price })}</button>
          <button type="button" onClick={openPay} className="mnf-ghost mt-3 w-full min-h-[54px] px-4 py-2 rounded-full font-bold inline-flex items-center justify-center gap-2 cursor-pointer"><Download className="w-5 h-5 shrink-0" />{fill(m.pdfBtn, { p: price })}</button>
          <p className="mt-2 text-xs mnf-soft">{c.once}</p>
          <p className="mt-1 text-xs mnf-soft flex items-center justify-center gap-1.5"><ShieldCheck className="w-4 h-4 shrink-0" />{m.safe}</p>
        </section>

        {p.days.slice(3, 9).map((d) => (
          <article key={d.n} id={`day${d.n}`} className="mnf-panel rounded-3xl p-5 scroll-mt-20">
            <p className="text-sm mnf-accent font-semibold">{fill(m.dayN, { n: d.n })} · {m.halfBadge}</p>
            <h2 className="font-display text-2xl font-semibold mt-0.5">{d.title}</h2>
            <p className="text-xs mnf-soft mt-1">{when(d)}</p>
            <p className="mnf-aff mt-4">{d.affirmation}</p>
            <button type="button" onClick={openPay} className="mt-4 w-full text-left flex gap-2.5 items-start text-sm font-semibold cursor-pointer min-h-[44px]"><Lock className="w-4 h-4 mt-0.5 shrink-0 mnf-accent" /><span>{m.halfLine}</span></button>
          </article>
        ))}

        <ol className="mnf-lines">
          {p.days.slice(9).map((d) => (
            <li key={d.n}><button type="button" onClick={openPay} className="w-full py-3.5 flex items-center gap-3 text-left cursor-pointer"><span className="font-display text-2xl mnf-accent w-9 shrink-0">{d.n}</span><span className="flex-1 min-w-0"><span className="block font-semibold">{d.title}</span><span className="block text-xs mnf-soft">{when(d)}</span></span><Lock className="w-4 h-4 shrink-0 mnf-soft" aria-label={m.lockBadge} /></button></li>
          ))}
        </ol>
        <Reviews product="manifest" />
        <button type="button" onClick={() => { patch({ plan: null, wish: '', goal: null }); go('wish'); }} className="w-full min-h-[48px] rounded-full border border-current text-sm font-semibold cursor-pointer">{m.again}</button>
        <p className="text-sm text-center"><Link to="/tarot" className="underline underline-offset-4 min-h-[44px] inline-flex items-center">{m.nextTarot}</Link></p>
        <p className="text-xs mnf-soft text-center">{m.disc}</p>
      </div>

      {!payOpen && <div className="mnf-bar fixed bottom-0 inset-x-0 z-40 px-4 pt-3" style={{ paddingBottom: 'max(12px, env(safe-area-inset-bottom))' }}><button type="button" onClick={openPay} className={`${cta} max-w-[520px] mx-auto flex`}><Lock className="w-5 h-5 shrink-0" />{fill(m.unlock, { p: price })}</button></div>}

      {payOpen && (
        <Sheet title={m.payT} sub={m.get5} onClose={() => { if (!busy) setPayOpen(false); }}>
          <Field name="email" flagged={flagged}><input aria-label={c.email} type="email" inputMode="email" autoComplete="email" value={s.email} onChange={(e) => patch({ email: e.target.value })} placeholder={c.email} className={input} /></Field>
          <Field name="phone" flagged={flagged}><input aria-label={c.phone} type="tel" inputMode="numeric" autoComplete="tel-national" value={s.phone} onChange={(e) => patch({ phone: e.target.value })} placeholder={c.phone} className={input} /></Field>
          <div>
            <label className="flex items-start gap-3 text-sm min-h-[44px] cursor-pointer"><input type="checkbox" checked={remind} onChange={(e) => setRemind(e.target.checked)} className="mt-0.5 w-5 h-5 shrink-0 accent-[#f3b27a]" />{m.remind}</label>
            <Field name="terms" flagged={flagged}><div className="flex items-start gap-3 text-sm min-h-[44px]"><input id="mnf-terms" type="checkbox" checked={agreed} onChange={(e) => { clearFlag(); setAgreed(e.target.checked); }} className="mt-0.5 w-5 h-5 shrink-0 accent-[#f3b27a]" /><span><label htmlFor="mnf-terms" className="cursor-pointer">{x.agree}</label>{' '}{(['terms', 'privacy', 'refund'] as const).map((k, i) => <span key={k}>{i > 0 && ', '}<button type="button" className="underline cursor-pointer" onClick={() => setPolicy(k)}>{c[k]}</button></span>)}</span></div></Field>
          </div>
          {alert}
          <button type="button" disabled={busy} onClick={() => void pay()} className={cta}>{busy ? <><Loader2 className="w-5 h-5 animate-spin" />{c.paying}</> : fill(m.payBtn, { p: price })}</button>
          <p className="text-xs text-muted text-center">{c.secure}</p>
          <p className="text-xs text-muted text-center">{m.safe}</p>
        </Sheet>
      )}
      <PolicyModal policy={policy} onClose={() => setPolicy(null)} />
    </div>
  );
}
