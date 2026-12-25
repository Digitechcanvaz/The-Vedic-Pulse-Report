// The visitor's own chart, shown large so they can check it against a kundli they already have.
import type { KundliFacts, Lang } from '../lib/api';
import { term } from '../i18n/astroTerms';
import { formatWallDate, formatWallTime, pack, useI18n } from '../i18n';

const L = {
  hn: { title: (n: string) => (n ? `${n}, yeh hai aapki kundli` : 'Yeh hai aapki kundli'), moon: 'Rashi (Chandra)', nak: 'Janm Nakshatra', lagna: 'Lagna', pada: 'Pada', noTime: 'Birth time ke bina Lagna nahi nikalta', maybeSign: 'Is din Chandra ne rashi badli thi. Birth time daalne par pakka hoga.', maybeNak: 'Is din nakshatra badla tha. Birth time daalne par pakka hoga.', chart: 'Lagna kundli', moonChart: 'Chandra kundli', check: 'Purani kundli hai? Rashi, nakshatra aur lagna mila kar dekh lijiye.', method: 'Graho ki position Swiss Ephemeris se, KP ayanamsa', dasha: 'Abhi ki dasha', timeNA: 'samay nahi pata' },
  en: { title: (n: string) => (n ? `${n}, this is your birth chart` : 'This is your birth chart'), moon: 'Moon sign (Rashi)', nak: 'Birth star (Nakshatra)', lagna: 'Ascendant (Lagna)', pada: 'Pada', noTime: 'Needs your birth time', maybeSign: 'The Moon changed sign on this day. Add your birth time to be sure.', maybeNak: 'The nakshatra changed on this day. Add your birth time to be sure.', chart: 'Lagna chart', moonChart: 'Moon chart', check: 'Have an old kundli? Compare the rashi, nakshatra and lagna.', method: 'Planet positions from Swiss Ephemeris, KP ayanamsa', dasha: 'Current dasha', timeNA: 'time not known' },
  hi: { title: (n: string) => (n ? `${n}, यह है आपकी कुंडली` : 'यह है आपकी कुंडली'), moon: 'राशि (चंद्र)', nak: 'जन्म नक्षत्र', lagna: 'लग्न', pada: 'पद', noTime: 'जन्म समय के बिना लग्न नहीं निकलता', maybeSign: 'इस दिन चंद्र ने राशि बदली थी। जन्म समय डालने पर पक्का होगा।', maybeNak: 'इस दिन नक्षत्र बदला था। जन्म समय डालने पर पक्का होगा।', chart: 'लग्न कुंडली', moonChart: 'चंद्र कुंडली', check: 'पुरानी कुंडली है? राशि, नक्षत्र और लग्न मिलाकर देख लीजिए।', method: 'ग्रहों की स्थिति Swiss Ephemeris से, KP अयनांश', dasha: 'अभी की दशा', timeNA: 'समय नहीं पता' },
  bn: { title: (n: string) => (n ? `${n}, এটি আপনার কুণ্ডলী` : 'এটি আপনার কুণ্ডলী'), moon: 'রাশি (চন্দ্র)', nak: 'জন্ম নক্ষত্র', lagna: 'লগ্ন', pada: 'পদ', noTime: 'জন্ম সময় ছাড়া লগ্ন বের হয় না', maybeSign: 'এই দিনে চন্দ্র রাশি বদলেছিল। জন্ম সময় দিলে নিশ্চিত হবে।', maybeNak: 'এই দিনে নক্ষত্র বদলেছিল। জন্ম সময় দিলে নিশ্চিত হবে।', chart: 'লগ্ন কুণ্ডলী', moonChart: 'চন্দ্র কুণ্ডলী', check: 'পুরনো কুণ্ডলী আছে? রাশি, নক্ষত্র ও লগ্ন মিলিয়ে দেখুন।', method: 'গ্রহের অবস্থান Swiss Ephemeris থেকে, KP অয়নাংশ', dasha: 'বর্তমান দশা', timeNA: 'সময় জানা নেই' },
} as const;
type Labels = Record<Exclude<keyof (typeof L)['en'], 'title'>, string> & { title: (n: string) => string };
function labels(lang: Lang): Labels {
  if (lang in L) return L[lang as keyof typeof L];
  const k = pack(lang)?.kundli;
  return k ? { ...k, title: (n) => (n ? k.titleN.replace('{n}', n) : k.title) } : L.hn;
}
const SHORT: Record<string, Record<'hn' | 'en' | 'hi' | 'bn', string>> = {
  Sun: { hn: 'Su', en: 'Su', hi: 'सू', bn: 'র' }, Moon: { hn: 'Ch', en: 'Mo', hi: 'चं', bn: 'চ' }, Mars: { hn: 'Ma', en: 'Ma', hi: 'मं', bn: 'ম' }, Mercury: { hn: 'Bu', en: 'Me', hi: 'बु', bn: 'বু' }, Jupiter: { hn: 'Gu', en: 'Ju', hi: 'गु', bn: 'বৃ' },
  Venus: { hn: 'Sk', en: 'Ve', hi: 'शु', bn: 'শু' }, Saturn: { hn: 'Sh', en: 'Sa', hi: 'श', bn: 'শ' }, Rahu: { hn: 'Ra', en: 'Ra', hi: 'रा', bn: 'রা' }, Ketu: { hn: 'Ke', en: 'Ke', hi: 'के', bn: 'কে' },
};
/** North Indian layout, house 1 at the top and counting anticlockwise: [planet x, planet y, sign-number x, sign-number y, planets per line]. */
const HOUSES: [number, number, number, number, number][] = [
  [150, 72, 150, 134, 3], [75, 26, 75, 62, 4], [27, 75, 62, 79, 2], [72, 146, 134, 154, 3], [27, 225, 62, 229, 2], [75, 268, 75, 246, 4],
  [150, 222, 150, 176, 3], [225, 268, 225, 246, 4], [273, 225, 238, 229, 2], [228, 146, 166, 154, 3], [273, 75, 238, 79, 2], [225, 26, 225, 62, 4],
];

function KundliDiagram({ facts, lang, isPdf }: { facts: KundliFacts; lang: Lang; isPdf: boolean }) {
  const first = facts.lagna ? facts.lagna.signIndex : facts.moon.signIndex;
  const line = isPdf ? '#B57312' : '#F5B942', ink = isPdf ? '#1F1D3A' : '#F4F1FF', soft = isPdf ? '#7A4B08' : '#FFE3A3';
  return (
    <svg viewBox="-2 -2 304 304" className="w-full h-auto block" role="img" aria-label={facts.lagna ? labels(lang).chart : labels(lang).moonChart}>
      <g fill="none" stroke={line} strokeWidth="1.5"><rect x="0" y="0" width="300" height="300" /><path d="M0 0L300 300M300 0L0 300M150 0L300 150L150 300L0 150Z" /></g>
      {HOUSES.map(([x, y, nx, ny, per], h) => {
        const sign = (first + h) % 12;
        const names = facts.planets.filter((p) => p.signIndex === sign).map((p) => (pack(lang)?.short as Record<string, string> | undefined)?.[p.name] ?? SHORT[p.name]?.[lang as 'hn'] ?? SHORT[p.name]?.hn ?? p.name.slice(0, 2));
        const rows: string[] = [];
        for (let i = 0; i < names.length; i += per) rows.push(names.slice(i, i + per).join(' '));
        return (
          <g key={h} textAnchor="middle" fontFamily="inherit">
            <text x={nx} y={ny} fontSize="11" fill={soft} dominantBaseline="middle">{sign + 1}</text>
            {rows.map((r, i) => <text key={i} x={x} y={y + (i - (rows.length - 1) / 2) * 16} fontSize="14" fontWeight="600" fill={ink} dominantBaseline="middle">{r}</text>)}
          </g>
        );
      })}
    </svg>
  );
}

export function KundliCard({ facts, name = '', lang, isPdf = false }: { facts: KundliFacts; name?: string; lang: Lang; isPdf?: boolean }) {
  useI18n(); // re-draw when the language finishes loading
  const c = labels(lang), noSign = facts.moonUncertain === 'sign', noNak = facts.moonUncertain !== null;
  const rows: { label: string; value: string; detail: string }[] = [
    { label: c.moon, value: term(facts.moon.sign, lang), detail: noSign ? c.maybeSign : facts.timeKnown ? facts.moon.dms : '' },
    { label: c.nak, value: term(facts.moon.nakshatra, lang), detail: noNak ? (noSign ? '' : c.maybeNak) : facts.timeKnown ? `${c.pada} ${facts.moon.pada}` : '' },
    { label: c.lagna, value: facts.lagna ? term(facts.lagna.sign, lang) : '—', detail: facts.lagna ? facts.lagna.dms : c.noTime },
  ];
  return (
    <section className={`avoid-break rounded-3xl border-2 p-5 space-y-4 ${isPdf ? 'border-gold/50 bg-card' : 'border-gold/60 bg-space-800'}`}>
      <header>
        <h2 className="font-display text-2xl font-semibold text-night">{c.title(name)}</h2>
        <p className="text-sm text-muted mt-0.5 [overflow-wrap:anywhere]">{formatWallDate(facts.birthLocal, lang)}, {facts.timeKnown ? formatWallTime(facts.birthLocal, lang) : c.timeNA} · {facts.place}</p>
      </header>
      <dl className="divide-y divide-gold/20 border-y border-gold/20">
        {rows.map((r) => (
          <div key={r.label} className="py-2.5 flex items-baseline justify-between gap-3">
            <dt className="text-sm text-muted shrink-0">{r.label}</dt>
            <dd className="m-0 text-right min-w-0"><span className="block text-xl font-bold text-gold-light leading-tight">{r.value}</span>{r.detail && <span className="block text-xs text-muted mt-0.5">{r.detail}</span>}</dd>
          </div>
        ))}
        {facts.dasha && <div className="py-2.5 flex items-baseline justify-between gap-3"><dt className="text-sm text-muted shrink-0">{c.dasha}</dt><dd className="m-0 text-right font-semibold text-night">{term(facts.dasha.md, lang)} – {term(facts.dasha.ad, lang)}</dd></div>}
      </dl>
      {!noSign && (
        <figure className="m-0 mx-auto max-w-[280px]"><KundliDiagram facts={facts} lang={lang} isPdf={isPdf} /><figcaption className="text-xs text-muted text-center mt-1.5">{facts.lagna ? c.chart : c.moonChart}</figcaption></figure>
      )}
      <div className="text-center"><p className="text-sm font-semibold text-night">{c.check}</p><p className="text-xs text-muted mt-1">{c.method}</p></div>
    </section>
  );
}
