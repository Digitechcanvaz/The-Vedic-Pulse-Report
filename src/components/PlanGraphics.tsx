// The pictures of the 21-day plan, shared by the free page, the paid page and the PDF: the path, the daily routine and one day's steps.
import { useState } from 'react';
import { Armchair, BookOpen, Check, Eye, Footprints, HandHeart, Headphones, Heart, Lock, MessageCircle, NotebookPen, PenLine, Phone, Scissors, Sparkles, Wind, type LucideIcon } from 'lucide-react';
import type { PlanStep, StepIcon } from '../lib/api';
import { store } from '../lib/browser';
import { fill, type ManifestCopy } from '../i18n/manifestCopy';

const ICONS: Record<StepIcon, LucideIcon> = { sit: Armchair, breathe: Wind, write: PenLine, speak: MessageCircle, imagine: Eye, tear: Scissors, read: BookOpen, walk: Footprints, listen: Headphones, tidy: Sparkles, thank: HandHeart, feel: Heart, call: Phone };
export type DayState = 'open' | 'half' | 'locked' | 'done';
const phase = (n: number): 1 | 2 | 3 => (n <= 6 ? 1 : n <= 14 ? 2 : 3);

/** Three rows of seven, winding like a path. */
export function JourneyPath({ m, state, today, onDay }: { m: ManifestCopy; state: (n: number) => DayState; today?: number; onDay?: (n: number) => void }) {
  const rows = [[1, 2, 3, 4, 5, 6, 7], [14, 13, 12, 11, 10, 9, 8], [15, 16, 17, 18, 19, 20, 21]];
  return (
    <div>
      <div className="relative">
        <svg viewBox="0 0 350 210" className="absolute inset-0 w-full h-full" preserveAspectRatio="none" aria-hidden><path d="M25 35H325C355 35 355 105 325 105H25C-5 105 -5 175 25 175H325" fill="none" stroke="currentColor" strokeOpacity=".45" strokeWidth="2.5" strokeDasharray="1 7" strokeLinecap="round" vectorEffect="non-scaling-stroke" /></svg>
        <ol className="relative grid grid-cols-7 m-0 p-0 list-none">
          {rows.flat().map((n) => {
            const s = state(n), dot = (
              <span className={`pl-dot pl-${phase(n)} is-${s} ${today === n ? 'is-today' : ''}`}>
                {s === 'done' ? <Check className="w-4 h-4" /> : n}
                {s === 'locked' && <Lock className="pl-lock" />}
              </span>
            );
            return <li key={n} className="flex items-center justify-center" style={{ aspectRatio: '50 / 70', order: rows.flat().indexOf(n) }}>{onDay ? <button type="button" className="pl-btn" aria-label={`${fill(m.dayN, { n })}`} onClick={() => onDay(n)}>{dot}</button> : dot}</li>;
          })}
        </ol>
      </div>
      <ul className="mt-3 p-0 list-none space-y-1.5 text-sm">
        {([[1, '1–6', m.w1t], [2, '7–14', m.w2t], [3, '15–21', m.w3t]] as const).map(([p, r, t]) => <li key={p} className="flex items-center gap-2.5"><span className={`pl-key pl-${p}`} /><b className="w-12 shrink-0">{r}</b><span>{t}</span></li>)}
      </ul>
    </div>
  );
}

/** What to do each day, the same four things every time. */
export function DailyRoutine({ m, onPick }: { m: ManifestCopy; onPick?: () => void }) {
  const items: [LucideIcon, string][] = [[MessageCircle, m.do1], [Sparkles, m.do2], [Footprints, m.do3], [PenLine, m.do4]];
  return (
    <div>
      <h2 className="font-display text-2xl font-semibold">{m.doT}</h2>
      <ol className="mt-4 p-0 list-none grid grid-cols-2 gap-3">
        {items.map(([Icon, t], i) => (
          <li key={t} className={`pl-tile ${onPick ? 'cursor-pointer' : ''}`} onClick={onPick}><span className="flex items-center justify-between"><Icon className="w-7 h-7 pl-ink" /><span className="font-display text-2xl pl-ink leading-none">{i + 1}</span></span><span className="block mt-2.5 text-sm font-semibold leading-snug">{t}</span></li>
        ))}
      </ol>
      <p className="mt-4 flex items-start gap-2.5 text-sm"><NotebookPen className="w-5 h-5 shrink-0 pl-ink" /><span><b>{m.kitT}:</b> {m.kit}</span></p>
    </div>
  );
}

export interface DayContent { affirmation: string; practice: string; steps?: PlanStep[]; step: string; write: string }
/** On screen the steps can be ticked and the answer typed; both stay on this phone under `saveAs`. Without it (PDF) there are ruled lines. */
export function DaySteps({ d, m, saveAs }: { d: DayContent; m: ManifestCopy; saveAs?: string }) {
  const key = `vp_day_${saveAs}`;
  const [mine, setMine] = useState<{ note: string; ticked: number[] }>(() => (saveAs ? store.get(key, { note: '', ticked: [] as number[] }) : { note: '', ticked: [] }));
  const save = (p: Partial<typeof mine>): void => { const v = { ...mine, ...p }; setMine(v); store.set(key, v); };
  const steps = d.steps ?? [], total = steps.reduce((a, s) => a + s.min, 0);
  return (
    <div className="space-y-5">
      <div className="pl-say">
        <p className="flex items-center gap-2 text-sm font-semibold pl-ink"><MessageCircle className="w-4 h-4 shrink-0" />{m.say}</p>
        <p className="mnf-aff mt-1.5">{d.affirmation}</p>
      </div>
      <div>
        <h3 className="font-bold flex items-baseline justify-between gap-3"><span>{m.practice}</span>{total > 0 && <span className="text-sm pl-ink">{fill(m.minS, { n: total })}</span>}</h3>
        {steps.length > 0 ? (
          <>
            <div className="mt-2 flex gap-1" aria-hidden>{steps.map((s, i) => <span key={i} className="pl-bar" style={{ flexGrow: s.min, opacity: 1 - i * 0.17 }} />)}</div>
            <ol className="mt-4 p-0 list-none pl-steps">
              {steps.map((s, i) => {
                const Icon = ICONS[s.icon] ?? Sparkles;
                const on = mine.ticked.includes(i), Row = saveAs ? 'button' : 'div';
                return <li key={i}><Row className={`flex gap-3.5 text-left w-full bg-transparent border-0 p-0 text-inherit font-[inherit] ${saveAs ? 'cursor-pointer' : ''}`} {...(saveAs ? { type: 'button' as const, 'aria-pressed': on, onClick: () => save({ ticked: on ? mine.ticked.filter((x) => x !== i) : [...mine.ticked, i] }) } : {})}><span className={`pl-ico ${on ? 'is-ticked' : ''}`}>{on ? <Check className="w-6 h-6" /> : <Icon className="w-6 h-6" />}</span><span className="min-w-0 pt-0.5"><span className="block text-xs font-bold pl-ink">{i + 1} · {fill(m.minS, { n: s.min })}</span><span className="block leading-relaxed">{s.text}</span></span></Row></li>;
              })}
            </ol>
          </>
        ) : <p className="mt-1 leading-relaxed">{d.practice}</p>}
      </div>
      <div className="flex gap-3.5"><span className="pl-ico is-solid"><Footprints className="w-6 h-6" /></span><div className="min-w-0"><h3 className="font-bold">{m.step}</h3><p className="leading-relaxed">{d.step}</p></div></div>
      <div className="flex gap-3.5"><span className="pl-ico is-solid"><PenLine className="w-6 h-6" /></span><div className="min-w-0 flex-1"><h3 className="font-bold">{m.write}</h3><p className="leading-relaxed">{d.write}</p>{saveAs ? (
        <><textarea data-clarity-mask="true" aria-label={d.write} rows={2} maxLength={1500} value={mine.note} onChange={(e) => save({ note: e.target.value })} placeholder={m.writeHere} className="pl-write mt-2 w-full" />{mine.note.trim() && <p className="text-xs opacity-80">{m.noteSaved}</p>}</>
      ) : Array.from({ length: 9 }, (_, i) => <span key={i} aria-hidden className="block h-7 pl-rule" />)}</div></div>
    </div>
  );
}
