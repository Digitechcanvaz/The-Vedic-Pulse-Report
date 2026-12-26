// The paid 21-day plan: today's day is open, every day can be ticked off, and the ticks are kept with the order so any phone shows them.
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Check, ChevronRight, Download, Loader2 } from 'lucide-react';
import { api, type AiReport, type Lang, type ManifestData } from '../lib/api';
import { formatWallDate, useI18n } from '../i18n';
import { fill, manifestCopy } from '../i18n/manifestCopy';
import { phrase } from '../i18n/astroTerms';
import { PlanCover } from './PlanCover';
import { DailyRoutine, DaySteps, JourneyPath } from './PlanGraphics';

export function ManifestReport({ ai, data, rLang, isPdf, ticks: saved = [], orderId, k, name, onPdf, pdfBusy = false }: { ai: AiReport; data: ManifestData; rLang: Lang; isPdf: boolean; ticks?: number[]; orderId: string; k?: string; name: string; onPdf?: () => void; pdfBusy?: boolean }) {
  useI18n(); // re-draw when the report language finishes loading
  const m = manifestCopy(rLang);
  const [ticks, setTicks] = useState<number[]>(saved);
  const today = new Date(Date.now() + 330 * 60000).toISOString().slice(0, 10);
  const nowN = data.days.find((d) => d.date === today)?.n ?? (today < data.startDate ? 1 : 0);
  const asked = Number(/^#day(\d+)$/.exec(window.location.hash)?.[1] ?? 0);
  const openN = asked || nowN;
  useEffect(() => { if (!isPdf && asked) window.setTimeout(() => document.getElementById(`day${asked}`)?.scrollIntoView({ block: 'start' }), 300); }, [asked, isPdf]);

  const toggle = async (n: number): Promise<void> => {
    if (!k) return;
    const done = !ticks.includes(n), before = ticks;
    setTicks(done ? [...ticks, n] : ticks.filter((x) => x !== n));
    try { setTicks((await api.tick(orderId, k, n, done)).ticks); } catch { setTicks(before); }
  };
  const box = 'rounded-2xl border border-night/10 bg-card';

  return (
    <>
      <section className={isPdf ? 'avoid-break page-break-after p-6 text-night' : 'mnf-dawn mnf-in rounded-3xl px-5 py-8'}>
        <PlanCover m={m} lang={rLang} name={name} wish={data.wish} note={data.note || ai.summary} from={data.days[0].date} to={data.days[20].date} minutes={data.minutes} moment={data.moment} lit={isPdf || !ticks.length ? 21 : ticks} label={isPdf || !ticks.length ? '21' : `${ticks.length}/21`} title={isPdf ? undefined : ticks.length >= 21 ? m.doneT : fill(m.openT, { n: name })} />
        {!isPdf && onPdf && <button type="button" disabled={pdfBusy} onClick={onPdf} className="mnf-cta mt-6 w-full min-h-[56px] rounded-full px-6 text-lg font-bold inline-flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60">{pdfBusy ? <Loader2 className="w-5 h-5 animate-spin" /> : <Download className="w-5 h-5" />}{pdfBusy ? m.pdfWait : m.pdfGet}</button>}
        {!isPdf && <p className="mt-3 text-center font-semibold" aria-live="polite">{ticks.length >= 21 ? m.doneS : ticks.length ? fill(m.progress, { n: ticks.length }) : nowN ? fill(m.todayN, { n: nowN }) : ''}</p>}
      </section>
      {data.note && ai.summary && <p className={`avoid-break ${box} p-5 leading-relaxed text-ink`}>{ai.summary}</p>}
      <section className={`avoid-break ${box} p-5 text-night`}>
        <h2 className="font-display text-2xl font-semibold">{m.pathT}</h2>
        {!isPdf && <p className="text-sm text-muted mb-2">{m.pathS}</p>}
        <JourneyPath m={m} today={isPdf ? undefined : nowN || undefined} state={(n) => (!isPdf && ticks.includes(n) ? 'done' : 'open')} onDay={isPdf ? undefined : (n) => { const el = document.getElementById(`day${n}`) as HTMLDetailsElement | null; if (el) { el.open = true; el.scrollIntoView({ behavior: 'smooth' }); } }} />
      </section>
      <section className={`avoid-break ${box} p-5 text-night`}><DailyRoutine m={m} /></section>
      {!isPdf && <h2 className="font-display text-3xl font-semibold">{m.allT}</h2>}
      {ai.sections.map((sec) => {
        const n = Number(sec.id.slice(3)), d = data.days[n - 1], done = ticks.includes(n), [aff, step, write] = sec.keyPoints;
        const head = (
          <span className="flex-1 min-w-0 block">
            <span className="block text-sm font-semibold text-gold-light">{fill(m.dayN, { n })}</span>
            <span className="block font-display text-2xl font-semibold text-night leading-tight">{sec.title}</span>
            <span className="block text-xs text-muted mt-0.5">{formatWallDate(d.date, rLang, false)} · {phrase(d.tithi, rLang)} · {fill(m.moon, { s: phrase(d.moonSign, rLang) })}</span>
          </span>
        );
        const body = (
          <div className="text-ink"><DaySteps d={{ affirmation: aff, practice: sec.body, steps: sec.steps, step, write }} m={m} saveAs={isPdf ? undefined : `${orderId}_${n}`} /></div>
        );
        if (isPdf) return <section key={sec.id} className={`avoid-break ${box} p-5 space-y-3`}><div className="flex gap-3 items-start">{head}<span aria-hidden className="w-6 h-6 shrink-0 rounded border-2 border-gold/60" /></div>{body}</section>;
        return (
          <details key={sec.id} id={sec.id} open={n === openN || undefined} className={`${box} scroll-mt-36 group`}>
            <summary className="p-5 flex items-center gap-3 cursor-pointer list-none">
              {head}
              {done && <span className="w-7 h-7 shrink-0 rounded-full bg-gold text-space-900 inline-flex items-center justify-center" role="img" aria-label={m.ticked}><Check className="w-4 h-4" /></span>}
              <ChevronRight className="w-5 h-5 shrink-0 text-muted transition-transform group-open:rotate-90" />
            </summary>
            <div className="px-5 pb-5 space-y-5">
              {body}
              <button type="button" aria-pressed={done} onClick={() => void toggle(n)} className={`w-full min-h-[50px] rounded-full font-semibold inline-flex items-center justify-center gap-2 cursor-pointer ${done ? 'border border-gold/50 text-gold-light' : 'bg-gold text-space-900'}`}><Check className="w-5 h-5" />{done ? m.ticked : m.tick}</button>
            </div>
          </details>
        );
      })}
      {!isPdf && (
        <nav className="flex flex-col gap-2 text-center">
          <Link to="/tarot" className="min-h-[48px] rounded-full border border-gold/40 font-semibold text-gold-light inline-flex items-center justify-center px-4">{m.nextTarot}</Link>
          <Link to="/" className="min-h-[48px] rounded-full border border-gold/40 font-semibold text-gold-light inline-flex items-center justify-center px-4">{m.nextMind}</Link>
        </nav>
      )}
    </>
  );
}
