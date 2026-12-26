// The personal opening of the plan: her name, her wish, her dates and answers, and the letter written for her. Same on the free page, the paid page and the PDF.
import type { Lang } from '../lib/api';
import { formatWallDate } from '../i18n';
import { fill, type ManifestCopy } from '../i18n/manifestCopy';
import { PetalRing } from './PetalRing';

interface Props { m: ManifestCopy; lang: Lang; name: string; wish: string; note?: string; from: string; to: string; minutes: number; moment: 'morning' | 'night'; lit: number[] | number; label: string; title?: string; onRing?: () => void }
export function PlanCover({ m, lang, name, wish, note, from, to, minutes, moment, lit, label, title, onRing }: Props) {
  return (
    <div className="pl-cover text-center" data-clarity-mask="true">
      <p className="text-sm font-bold pl-ink">{fill(m.forT, { n: name })}</p>
      {onRing ? <button type="button" aria-label={m.pathT} onClick={onRing} className="block mx-auto mt-3 cursor-pointer"><PetalRing lit={lit} label={label} className="w-44 h-auto" /></button> : <PetalRing lit={lit} label={label} className="mx-auto mt-3 w-44 h-auto" />}
      <h1 className="font-display text-[2rem] leading-tight font-semibold mt-4 text-balance">{title ?? fill(m.planT, { n: name })}</h1>
      <p className="mnf-aff mt-4 [overflow-wrap:anywhere]">“{wish}”</p>
      <ul className="mt-5 p-0 list-none flex flex-wrap justify-center gap-2 text-sm font-semibold" aria-label={m.ansT}>
        {[`${formatWallDate(from, lang, false)} – ${formatWallDate(to, lang, false)}`, fill(m.min, { n: minutes }), m[`m_${moment}`]].map((t) => <li key={t} className="pl-tag">{t}</li>)}
      </ul>
      {note && <div className="pl-note text-left mt-6"><p className="font-bold pl-ink">{fill(m.noteT, { n: name })}</p><p className="mt-1.5 leading-relaxed">{note}</p></div>}
    </div>
  );
}
