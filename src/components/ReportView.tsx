import type {
  ChartSummary,
  LoveData,
  MuhuratData,
  PublicConfig,
  PublicOrder,
  ReportDoc,
  MindData,
  TarotData,
  VarshphalData,
  Lang,
} from '../lib/api';
import { KundliCard } from './KundliCard';
import { TarotFace } from './TarotCard';
import { phrase, term } from '../i18n/astroTerms';
import { manifestCopy } from '../i18n/manifestCopy';
import { ManifestReport } from './ManifestReport';
import type { ManifestData } from '../lib/api';
import { formatMonthYear, formatWallDate, formatWallDateTime, formatWallTime, pack, translateIn } from '../i18n';

interface Props {
  order: PublicOrder;
  report: ReportDoc;
  config: PublicConfig;
  isPdf?: boolean;
  /** 21-day plan only: ticked days, and the key that lets her tick more. */
  ticks?: number[];
  k?: string;
  onPdf?: () => void;
  pdfBusy?: boolean;
}

function MobileDataCards({
  rows,
}: {
  rows: { key: string; title?: React.ReactNode; fields: { label: string; value: React.ReactNode }[] }[];
}) {
  return (
    <div className="sm:hidden space-y-2.5">
      {rows.map((row) => (
        <div
          key={row.key}
          className="rounded-xl bg-space-900/55 border border-cosmic-text/12 p-3 space-y-1.5 text-sm min-w-0"
        >
          {row.title && (
            <div className="font-semibold text-gold-light pb-1 border-b border-cosmic-text/10 [overflow-wrap:anywhere]">
              {row.title}
            </div>
          )}
          <dl className="space-y-1">
            {row.fields.map((f, idx) => (
              <div key={idx} className="flex items-start justify-between gap-3 min-w-0">
                <dt className="text-muted text-xs shrink-0 max-w-[44%] [overflow-wrap:anywhere]">{f.label}</dt>
                <dd className="text-cosmic-text text-right text-xs font-medium min-w-0 flex-1 [overflow-wrap:anywhere]">
                  {f.value}
                </dd>
              </div>
            ))}
          </dl>
        </div>
      ))}
    </div>
  );
}

function KeyFactsBlock({
  title,
  chart,
  rLang,
  t,
}: {
  title?: string;
  chart: ChartSummary;
  rLang: Lang;
  t: (k: string, v?: Record<string, string | number>) => string;
}) {
  return (
    <section className="avoid-break rounded-2xl border border-night/10 bg-card p-5 space-y-3">
      <h3 className="font-display text-2xl font-semibold text-night">{title ?? t('report.keyFacts')}</h3>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm">
        <div className="p-3 rounded-xl bg-cream/70">
          <div className="text-xs text-muted">{t('report.lagna')}</div>
          {chart.timeKnown ? (
            <div className="font-semibold text-night mt-0.5">
              {term(chart.lagna.signVedic, rLang)} · {chart.lagna.dms} · {term(chart.lagna.nakshatra, rLang)} ({chart.lagna.pada})
              <div className="text-xs font-normal text-muted mt-0.5">
                {t('report.starLord')}: {term(chart.lagna.starLord, rLang)} · {t('report.subLord')}:{' '}
                {term(chart.lagna.subLord, rLang)}
              </div>
            </div>
          ) : (
            <div className="font-medium text-night mt-0.5">{t('report.lagnaUnknown')}</div>
          )}
        </div>

        <div className="p-3 rounded-xl bg-cream/70">
          <div className="text-xs text-muted">{t('report.rashi')}</div>
          <div className="font-semibold text-night mt-0.5">
            {term(chart.moon.signVedic, rLang)} · {chart.moon.dms}
          </div>
          <div className="text-xs text-muted mt-0.5">
            {t('report.nakshatra')}: {term(chart.moon.nakshatra, rLang)} ({chart.moon.pada})
          </div>
        </div>

        <div className="p-3 rounded-xl bg-cream/70">
          <div className="text-xs text-muted">{t('report.sunSign')}</div>
          <div className="font-semibold text-night mt-0.5">
            {term(chart.sun.signVedic, rLang)} · {chart.sun.dms}
          </div>
          <div className="text-xs text-muted mt-0.5">{chart.place}</div>
        </div>

        <div className="p-3 rounded-xl bg-cream/70">
          <div className="text-xs text-muted">{t('report.currentDasha')}</div>
          <div className="font-semibold text-night mt-0.5">
            {term(chart.dasha.current.md, rLang)} – {term(chart.dasha.current.ad, rLang)} –{' '}
            {term(chart.dasha.current.pd, rLang)}
          </div>
          <div className="text-xs text-muted mt-0.5">
            MD {formatWallDate(chart.dasha.current.mdEndsISO, rLang)} · AD{' '}
            {formatWallDate(chart.dasha.current.adEndsISO, rLang)} · PD{' '}
            {formatWallDate(chart.dasha.current.pdEndsISO, rLang)}
          </div>
        </div>
      </div>

      <div className="text-xs text-muted flex flex-wrap gap-x-4 gap-y-1 pt-1">
        <span>
          {t('report.ayanamsa')}: {chart.ayanamsaDeg.toFixed(3)}°
        </span>
        <span>
          {t('report.houseSystem')}: {t('report.placidus')}
        </span>
      </div>

      {chart.timeKnown && chart.windows.lagnaSign && (
        <p className="text-xs sm:text-sm bg-sky/35 text-indigo rounded-xl px-3.5 py-2 font-medium">
          {t('report.lagnaWindow', {
            sign: term(chart.lagna.signVedic, rLang),
            from: formatWallTime(chart.windows.lagnaSign.fromISO, rLang),
            to: formatWallTime(chart.windows.lagnaSign.toISO, rLang),
          })}
        </p>
      )}
    </section>
  );
}

function PlanetAndCuspTables({
  chart,
  rLang,
  t,
  isPdf,
}: {
  chart: ChartSummary;
  rLang: Lang;
  t: (k: string, v?: Record<string, string | number>) => string;
  isPdf: boolean;
}) {
  const planetTable = (
    <div className={isPdf ? '' : 'hidden sm:block overflow-x-auto'}>
      <table className="w-full text-left text-xs sm:text-sm border-collapse">
        <thead>
          <tr className="border-b border-night/15 text-muted">
            <th className="py-2 pr-2 font-semibold">{t('report.planet')}</th>
            <th className="py-2 pr-2 font-semibold">{t('report.sign')}</th>
            <th className="py-2 pr-2 font-semibold">{t('report.degree')}</th>
            <th className="py-2 pr-2 font-semibold">{t('report.nakPada')}</th>
            <th className="py-2 pr-2 font-semibold">{t('report.starLord')}</th>
            <th className="py-2 pr-2 font-semibold">{t('report.subLord')}</th>
            {chart.timeKnown && <th className="py-2 pr-2 font-semibold">{t('report.house')}</th>}
            <th className="py-2 font-semibold">{t('report.retro')}</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-night/10">
          {chart.planets.map((p) => (
            <tr key={p.name}>
              <td className="py-2 pr-2 font-medium text-night">{term(p.name, rLang)}</td>
              <td className="py-2 pr-2">{term(p.sign, rLang)}</td>
              <td className="py-2 pr-2 whitespace-nowrap font-mono text-xs">{p.dms}</td>
              <td className="py-2 pr-2">
                {term(p.nakshatra, rLang)} ({p.pada})
              </td>
              <td className="py-2 pr-2">{term(p.starLord, rLang)}</td>
              <td className="py-2 pr-2">{term(p.subLord, rLang)}</td>
              {chart.timeKnown && <td className="py-2 pr-2">{p.house}</td>}
              <td className="py-2">{p.retrograde && p.name !== 'Rahu' && p.name !== 'Ketu' ? 'R' : '—'}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );

  const cuspTable = (
    <div className={isPdf ? '' : 'hidden sm:block overflow-x-auto'}>
      <table className="w-full text-left text-xs sm:text-sm border-collapse">
        <thead>
          <tr className="border-b border-night/15 text-muted">
            <th className="py-2 pr-2 font-semibold">{t('report.house')}</th>
            <th className="py-2 pr-2 font-semibold">{t('report.sign')}</th>
            <th className="py-2 pr-2 font-semibold">{t('report.degree')}</th>
            <th className="py-2 pr-2 font-semibold">{t('report.starLord')}</th>
            <th className="py-2 pr-2 font-semibold">{t('report.subLord')}</th>
            <th className="py-2 font-semibold">{t('report.subSignifies')}</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-night/10">
          {chart.cusps.map((c) => (
            <tr key={c.house}>
              <td className="py-2 pr-2 font-medium text-night">{c.house}</td>
              <td className="py-2 pr-2">{term(c.sign, rLang)}</td>
              <td className="py-2 pr-2 whitespace-nowrap font-mono text-xs">{c.dms}</td>
              <td className="py-2 pr-2">{term(c.starLord, rLang)}</td>
              <td className="py-2 pr-2">{term(c.subLord, rLang)}</td>
              <td className="py-2">{c.subLordSignifies.join(', ') || '—'}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );

  return (
    <>
      <section className="avoid-break rounded-2xl border border-night/10 bg-card p-4 sm:p-5 space-y-3 min-w-0">
        <h3 className="font-display text-2xl font-semibold text-night">{t('report.planetsTitle')}</h3>
        {planetTable}
        {!isPdf && (
          <MobileDataCards
            rows={chart.planets.map((p) => ({
              key: p.name,
              title: (
                <>
                  {term(p.name, rLang)}
                  {p.retrograde && p.name !== 'Rahu' && p.name !== 'Ketu' ? ' (R)' : ''}
                </>
              ),
              fields: [
                { label: t('report.sign'), value: term(p.sign, rLang) },
                { label: t('report.degree'), value: <span className="font-mono">{p.dms}</span> },
                { label: t('report.nakPada'), value: `${term(p.nakshatra, rLang)} (${p.pada})` },
                { label: t('report.starLord'), value: term(p.starLord, rLang) },
                { label: t('report.subLord'), value: term(p.subLord, rLang) },
                ...(chart.timeKnown ? [{ label: t('report.house'), value: p.house }] : []),
                { label: t('report.retro'), value: p.retrograde && p.name !== 'Rahu' && p.name !== 'Ketu' ? 'R' : '—' },
              ],
            }))}
          />
        )}
      </section>

      {chart.timeKnown && chart.cusps.length > 0 && (
        <section className="avoid-break rounded-2xl border border-night/10 bg-card p-4 sm:p-5 space-y-3 min-w-0">
          <h3 className="font-display text-2xl font-semibold text-night">{t('report.cuspsTitle')}</h3>
          {cuspTable}
          {!isPdf && (
            <MobileDataCards
              rows={chart.cusps.map((c) => ({
                key: String(c.house),
                title: `${t('report.house')} ${c.house}`,
                fields: [
                  { label: t('report.sign'), value: term(c.sign, rLang) },
                  { label: t('report.degree'), value: <span className="font-mono">{c.dms}</span> },
                  { label: t('report.starLord'), value: term(c.starLord, rLang) },
                  { label: t('report.subLord'), value: term(c.subLord, rLang) },
                  { label: t('report.subSignifies'), value: c.subLordSignifies.join(', ') || '—' },
                ],
              }))}
            />
          )}
        </section>
      )}
    </>
  );
}

export function ReportView({ order, report, config, isPdf = false, ticks, k, onPdf, pdfBusy }: Props) {
  const rLang = report.language || order.language || 'en';
  const t = (k: string, v?: Record<string, string | number>) => translateIn(rLang, k, v);
  const { ai, data } = report;
  const biz = config.business;

  return (
    <div className={isPdf ? 'vp-pdf-sheet space-y-6 text-[12pt] leading-relaxed p-2' : 'vp-report-screen space-y-6'}>
      {order.product !== 'manifest' && (<>
      {/* 1. Cover */}
      <section
        className={`avoid-break rounded-2xl p-6 sm:p-8 space-y-4 ${
          isPdf
            ? 'page-break-after bg-[#110D33] text-[#F4F1FF]'
            : 'vp-glass-card border-gold/40 text-cosmic-text'
        }`}
      >
        <div className="text-xs uppercase tracking-[0.2em] text-gold font-semibold">{config.brand}</div>
        <h1 className={`font-display text-3xl sm:text-4xl font-semibold leading-tight ${isPdf ? 'text-[#F4F1FF]' : 'text-cosmic-text'}`}>
          {order.product === 'mind' && rLang !== 'en' ? pack(rLang)?.mindName ?? 'Partner Reading' : order.productName}
        </h1>
        <div className={`pt-2 border-t grid grid-cols-1 sm:grid-cols-3 gap-3 text-sm ${isPdf ? 'border-white/20' : 'border-cosmic-text/15'}`}>
          <div>
            <div className={`text-xs ${isPdf ? 'text-white/70' : 'text-muted'}`}>{t('report.person')}</div>
            <div className="font-semibold">{order.customerName}</div>
          </div>
          <div>
            <div className={`text-xs ${isPdf ? 'text-white/70' : 'text-muted'}`}>{t('report.preparedOn')}</div>
            <div className="font-semibold">{formatWallDate(new Date(Date.parse(report.generatedAt) + 330 * 60000).toISOString(), rLang)}</div>
          </div>
          <div className="min-w-0">
            <div className={`text-xs ${isPdf ? 'text-white/70' : 'text-muted'}`}>{t('report.orderId')}</div>
            <div className="font-mono text-xs sm:text-sm [overflow-wrap:anywhere]">{order.id}</div>
          </div>
        </div>
      </section>

      {/* 2. Headline + Summary */}
      <section className="avoid-break rounded-2xl bg-sky/35 border border-indigo/15 p-5 sm:p-6 space-y-2">
        <h2 className="font-display text-2xl sm:text-3xl font-semibold text-night">{ai.headline}</h2>
        <p className="text-ink leading-relaxed">{ai.summary}</p>
      </section>

      </>)}
      {/* 3 & 4. Key facts + Product tables */}
      {order.product === 'varshphal' && (() => {
        const d = data as VarshphalData;
        const periods = d.year.periods.filter((p) => p.level !== 'MD');
        return (
          <>
            <KeyFactsBlock chart={d.chart} rLang={rLang} t={t} />
            <PlanetAndCuspTables chart={d.chart} rLang={rLang} t={t} isPdf={isPdf} />

            <section className="avoid-break rounded-2xl border border-night/10 bg-card p-4 sm:p-5 space-y-3 min-w-0">
              <h3 className="font-display text-2xl font-semibold text-night">
                {t('report.periodsTitle', { year: d.year.year })}
              </h3>
              <div className={isPdf ? '' : 'hidden sm:block overflow-x-auto'}>
                <table className="w-full text-left text-xs sm:text-sm border-collapse">
                  <thead>
                    <tr className="border-b border-night/15 text-muted">
                      <th className="py-2 pr-2 font-semibold">{t('report.lord')}</th>
                      <th className="py-2 pr-2 font-semibold">{t('report.under')}</th>
                      <th className="py-2 pr-2 font-semibold">{t('report.from')}</th>
                      <th className="py-2 font-semibold">{t('report.to')}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-night/10">
                    {periods.map((p, idx) => (
                      <tr key={`${p.level}-${p.lord}-${idx}`}>
                        <td className="py-2 pr-2 font-medium text-night">
                          {p.level}: {term(p.lord, rLang)}
                        </td>
                        <td className="py-2 pr-2">{p.parent ? phrase(p.parent, rLang) : '—'}</td>
                        <td className="py-2 pr-2 whitespace-nowrap">{formatWallDate(p.startISO, rLang)}</td>
                        <td className="py-2 whitespace-nowrap">{formatWallDate(p.endISO, rLang)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              {!isPdf && (
                <MobileDataCards
                  rows={periods.map((p, idx) => ({
                    key: `${p.level}-${p.lord}-${idx}`,
                    title: `${p.level}: ${term(p.lord, rLang)}`,
                    fields: [
                      { label: t('report.under'), value: p.parent ? phrase(p.parent, rLang) : '—' },
                      { label: t('report.from'), value: formatWallDate(p.startISO, rLang) },
                      { label: t('report.to'), value: formatWallDate(p.endISO, rLang) },
                    ],
                  }))}
                />
              )}
            </section>

            <section className="avoid-break rounded-2xl border border-night/10 bg-card p-4 sm:p-5 space-y-4 min-w-0">
              <h3 className="font-display text-2xl font-semibold text-night">
                {t('report.transitsTitle', { year: d.year.year })}
              </h3>
              <div className={isPdf ? '' : 'hidden sm:block overflow-x-auto'}>
                <table className="w-full text-left text-xs sm:text-sm border-collapse">
                  <thead>
                    <tr className="border-b border-night/15 text-muted">
                      <th className="py-2 pr-2 font-semibold">{t('report.planet')}</th>
                      <th className="py-2 pr-2 font-semibold">{t('report.sign')}</th>
                      <th className="py-2 pr-2 font-semibold">{t('report.houseFromMoon')}</th>
                      <th className="py-2 font-semibold">{t('report.houseFromLagna')}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-night/10">
                    {d.year.startPositions.map((sp) => (
                      <tr key={sp.planet}>
                        <td className="py-2 pr-2 font-medium text-night">
                          {term(sp.planet, rLang)}
                          {sp.retrograde && sp.planet !== 'Rahu' && sp.planet !== 'Ketu' ? ' (R)' : ''}
                        </td>
                        <td className="py-2 pr-2">{term(sp.sign, rLang)}</td>
                        <td className="py-2 pr-2">{sp.houseFromMoon}</td>
                        <td className="py-2">{sp.houseFromLagna ?? '—'}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              {!isPdf && (
                <MobileDataCards
                  rows={d.year.startPositions.map((sp) => ({
                    key: sp.planet,
                    title: `${term(sp.planet, rLang)}${sp.retrograde && sp.planet !== 'Rahu' && sp.planet !== 'Ketu' ? ' (R)' : ''}`,
                    fields: [
                      { label: t('report.sign'), value: term(sp.sign, rLang) },
                      { label: t('report.houseFromMoon'), value: sp.houseFromMoon },
                      { label: t('report.houseFromLagna'), value: sp.houseFromLagna ?? '—' },
                    ],
                  }))}
                />
              )}

              {d.year.ingresses.length > 0 && (
                <div className="space-y-2 pt-2">
                  <h4 className="font-semibold text-sm text-night">{t('report.ingressesTitle')}</h4>
                  <ul className="space-y-1.5 text-xs sm:text-sm">
                    {d.year.ingresses.map((ing, idx) => (
                      <li key={idx} className="flex flex-wrap gap-x-2 min-w-0 [overflow-wrap:anywhere]">
                        <span className="font-medium text-night">{formatWallDate(ing.dateISO, rLang)}:</span>
                        <span>
                          {term(ing.planet, rLang)} — {term(ing.fromSign, rLang)} → {term(ing.toSign, rLang)} (
                          {t('report.houseFromMoon')}: {ing.houseFromMoon})
                        </span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </section>

            <section className="avoid-break rounded-2xl border border-night/10 bg-card p-4 sm:p-5 space-y-3 min-w-0">
              <h3 className="font-display text-2xl font-semibold text-night">{t('report.monthsTitle')}</h3>
              <div className={isPdf ? '' : 'hidden sm:block overflow-x-auto'}>
                <table className="w-full text-left text-xs sm:text-sm border-collapse">
                  <thead>
                    <tr className="border-b border-night/15 text-muted">
                      <th className="py-2 pr-2 font-semibold">{t('report.month')}</th>
                      <th className="py-2 pr-2 font-semibold">{t('report.dashaCombo')}</th>
                      <th className="py-2 pr-2 font-semibold">{t('report.jupiter')}</th>
                      <th className="py-2 font-semibold">{t('report.saturn')}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-night/10">
                    {d.year.months.map((m) => (
                      <tr key={m.month}>
                        <td className="py-2 pr-2 font-medium text-night whitespace-nowrap">
                          {formatMonthYear(m.month, rLang)}
                        </td>
                        <td className="py-2 pr-2">
                          {term(m.md, rLang)} – {term(m.ad, rLang)} – {term(m.pd, rLang)}
                        </td>
                        <td className="py-2 pr-2">{term(m.jupiterSign, rLang)}</td>
                        <td className="py-2">{term(m.saturnSign, rLang)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              {!isPdf && (
                <MobileDataCards
                  rows={d.year.months.map((m) => ({
                    key: m.month,
                    title: formatMonthYear(m.month, rLang),
                    fields: [
                      {
                        label: t('report.dashaCombo'),
                        value: `${term(m.md, rLang)} – ${term(m.ad, rLang)} – ${term(m.pd, rLang)}`,
                      },
                      { label: t('report.jupiter'), value: term(m.jupiterSign, rLang) },
                      { label: t('report.saturn'), value: term(m.saturnSign, rLang) },
                    ],
                  }))}
                />
              )}
            </section>

            <section className="avoid-break rounded-2xl border border-night/10 bg-card p-5 space-y-2">
              <h3 className="font-display text-2xl font-semibold text-night">{t('report.varshaPraveshTitle')}</h3>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-sm">
                <div className="p-3 rounded-xl bg-cream/70">
                  <div className="text-xs text-muted">{t('report.date')}</div>
                  <div className="font-semibold text-night">
                    {formatWallDateTime(d.year.varshaPravesh.dateISO, rLang)}
                  </div>
                </div>
                <div className="p-3 rounded-xl bg-cream/70">
                  <div className="text-xs text-muted">{t('report.varshaLagna')}</div>
                  <div className="font-semibold text-night">
                    {d.year.varshaPravesh.varshaLagna
                      ? term(d.year.varshaPravesh.varshaLagna.signVedic, rLang)
                      : t('report.lagnaUnknown')}
                  </div>
                </div>
                <div className="p-3 rounded-xl bg-cream/70">
                  <div className="text-xs text-muted">{t('report.muntha')}</div>
                  <div className="font-semibold text-night">
                    {term(d.year.varshaPravesh.munthaSign, rLang)}
                    {d.year.varshaPravesh.munthaHouseFromVarshaLagna
                      ? ` (${t('report.house')} ${d.year.varshaPravesh.munthaHouseFromVarshaLagna})`
                      : ''}
                  </div>
                </div>
              </div>
            </section>
          </>
        );
      })()}

      {order.product === 'love' && (() => {
        const d = data as LoveData;
        const ml = d.matching.mostLikely;
        const partnerIsBoy = d.matching.roles === 'partner_boy';
        return (
          <>
            <section className="avoid-break rounded-2xl bg-rose/45 border border-night/10 p-6 text-center space-y-1.5">
              <div className="text-3xl sm:text-4xl font-display font-semibold text-night">
                {d.matching.scoreMin !== d.matching.scoreMax
                  ? t('report.likely', { total: ml.total })
                  : `${ml.total} / 36`}
              </div>
              <div className="text-sm font-semibold text-indigo">
                {t(`flow.bands.${ml.band}`)}
                {d.matching.scoreMin !== d.matching.scoreMax && (
                  <span className="text-muted font-normal">
                    {' '}
                    ({t('report.range', { min: d.matching.scoreMin, max: d.matching.scoreMax })})
                  </span>
                )}
              </div>
            </section>

            <section className="avoid-break rounded-2xl border border-night/10 bg-card p-4 sm:p-5 space-y-3 min-w-0">
              <h3 className="font-display text-2xl font-semibold text-night">{t('report.kootaTitle')}</h3>
              <div className={isPdf ? '' : 'hidden sm:block overflow-x-auto'}>
                <table className="w-full text-left text-xs sm:text-sm border-collapse">
                  <thead>
                    <tr className="border-b border-night/15 text-muted">
                      <th className="py-2 pr-2 font-semibold">{t('report.koota')}</th>
                      <th className="py-2 pr-2 font-semibold">{t('report.max')}</th>
                      <th className="py-2 pr-2 font-semibold">{t('report.points')}</th>
                      <th className="py-2 pr-2 font-semibold">{order.customerName.split(' ')[0]}</th>
                      <th className="py-2 font-semibold">{d.partnerInput.name.split(' ')[0]}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-night/10">
                    {ml.kootas.map((k) => {
                      const custVal = partnerIsBoy ? k.girl : k.boy;
                      const partVal = partnerIsBoy ? k.boy : k.girl;
                      return (
                        <tr key={k.koota}>
                          <td className="py-2 pr-2 font-medium text-night">{term(k.koota, rLang)}</td>
                          <td className="py-2 pr-2">{k.max}</td>
                          <td className="py-2 pr-2 font-semibold text-night">{k.score}</td>
                          <td className="py-2 pr-2">{phrase(custVal, rLang)}</td>
                          <td className="py-2">{phrase(partVal, rLang)}</td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
              {!isPdf && (
                <MobileDataCards
                  rows={ml.kootas.map((k) => {
                    const custVal = partnerIsBoy ? k.girl : k.boy;
                    const partVal = partnerIsBoy ? k.boy : k.girl;
                    return {
                      key: k.koota,
                      title: `${term(k.koota, rLang)} (${k.score} / ${k.max})`,
                      fields: [
                        { label: t('report.points'), value: `${k.score} / ${k.max}` },
                        { label: order.customerName.split(' ')[0], value: phrase(custVal, rLang) },
                        { label: d.partnerInput.name.split(' ')[0], value: phrase(partVal, rLang) },
                      ],
                    };
                  })}
                />
              )}
            </section>

            {!d.matching.partnerMoonCertain && d.matching.options.length > 0 && (
              <section className="avoid-break rounded-2xl border border-night/10 bg-card p-4 sm:p-5 space-y-3 min-w-0">
                <h3 className="font-display text-2xl font-semibold text-night">{t('report.optionsTitle')}</h3>
                <div className={isPdf ? '' : 'hidden sm:block overflow-x-auto'}>
                  <table className="w-full text-left text-xs sm:text-sm border-collapse">
                    <thead>
                      <tr className="border-b border-night/15 text-muted">
                        <th className="py-2 pr-2 font-semibold">{t('report.rashi')}</th>
                        <th className="py-2 pr-2 font-semibold">{t('report.from')} – {t('report.to')}</th>
                        <th className="py-2 pr-2 font-semibold">{t('report.dayShare')}</th>
                        <th className="py-2 font-semibold">{t('report.points')}</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-night/10">
                      {d.matching.options.map((opt, idx) => (
                        <tr key={idx}>
                          <td className="py-2 pr-2 font-medium text-night">{phrase(opt.moon, rLang)}</td>
                          <td className="py-2 pr-2 whitespace-nowrap">
                            {formatWallTime(opt.from, rLang)} – {formatWallTime(opt.to, rLang)}
                          </td>
                          <td className="py-2 pr-2">{Math.round(opt.share)}%</td>
                          <td className="py-2 font-semibold">{opt.total} / 36</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                {!isPdf && (
                  <MobileDataCards
                    rows={d.matching.options.map((opt, idx) => ({
                      key: String(idx),
                      title: phrase(opt.moon, rLang),
                      fields: [
                        {
                          label: `${t('report.from')} – ${t('report.to')}`,
                          value: `${formatWallTime(opt.from, rLang)} – ${formatWallTime(opt.to, rLang)}`,
                        },
                        { label: t('report.dayShare'), value: `${Math.round(opt.share)}%` },
                        { label: t('report.points'), value: `${opt.total} / 36` },
                      ],
                    }))}
                  />
                )}
              </section>
            )}

            <section className="avoid-break rounded-2xl border border-night/10 bg-card p-4 sm:p-5 space-y-3 min-w-0">
              <h3 className="font-display text-2xl font-semibold text-night">{t('report.manglikTitle')}</h3>
              <div className={isPdf ? '' : 'hidden sm:block overflow-x-auto'}>
                <table className="w-full text-left text-xs sm:text-sm border-collapse">
                  <thead>
                    <tr className="border-b border-night/15 text-muted">
                      <th className="py-2 pr-2 font-semibold">{t('report.person')}</th>
                      <th className="py-2 pr-2 font-semibold">{t('report.fromLagna')}</th>
                      <th className="py-2 pr-2 font-semibold">{t('report.houseFromMoon')}</th>
                      <th className="py-2 font-semibold">{t('report.marsHouse')}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-night/10">
                    <tr>
                      <td className="py-2 pr-2 font-medium text-night">{order.customerName}</td>
                      <td className="py-2 pr-2">
                        {d.manglik.me.fromLagna === null ? '—' : d.manglik.me.fromLagna ? t('report.yes') : t('report.no')}
                      </td>
                      <td className="py-2 pr-2">{d.manglik.me.fromMoon ? t('report.yes') : t('report.no')}</td>
                      <td className="py-2">
                        {d.manglik.me.houseFromLagna ? `L:${d.manglik.me.houseFromLagna} / ` : ''}
                        M:{d.manglik.me.houseFromMoon}
                      </td>
                    </tr>
                    <tr>
                      <td className="py-2 pr-2 font-medium text-night">{d.partnerInput.name}</td>
                      <td className="py-2 pr-2">
                        {d.manglik.partner.fromLagna === null
                          ? '—'
                          : d.manglik.partner.fromLagna
                            ? t('report.yes')
                            : t('report.no')}
                      </td>
                      <td className="py-2 pr-2">{d.manglik.partner.fromMoon ? t('report.yes') : t('report.no')}</td>
                      <td className="py-2">
                        {d.manglik.partner.houseFromLagna ? `L:${d.manglik.partner.houseFromLagna} / ` : ''}
                        M:{d.manglik.partner.houseFromMoon}
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>
              {!isPdf && (
                <MobileDataCards
                  rows={[
                    {
                      key: 'me',
                      title: order.customerName,
                      fields: [
                        {
                          label: t('report.fromLagna'),
                          value:
                            d.manglik.me.fromLagna === null
                              ? '—'
                              : d.manglik.me.fromLagna
                                ? t('report.yes')
                                : t('report.no'),
                        },
                        { label: t('report.houseFromMoon'), value: d.manglik.me.fromMoon ? t('report.yes') : t('report.no') },
                        {
                          label: t('report.marsHouse'),
                          value: `${d.manglik.me.houseFromLagna ? `L:${d.manglik.me.houseFromLagna} / ` : ''}M:${d.manglik.me.houseFromMoon}`,
                        },
                      ],
                    },
                    {
                      key: 'partner',
                      title: d.partnerInput.name,
                      fields: [
                        {
                          label: t('report.fromLagna'),
                          value:
                            d.manglik.partner.fromLagna === null
                              ? '—'
                              : d.manglik.partner.fromLagna
                                ? t('report.yes')
                                : t('report.no'),
                        },
                        {
                          label: t('report.houseFromMoon'),
                          value: d.manglik.partner.fromMoon ? t('report.yes') : t('report.no'),
                        },
                        {
                          label: t('report.marsHouse'),
                          value: `${d.manglik.partner.houseFromLagna ? `L:${d.manglik.partner.houseFromLagna} / ` : ''}M:${d.manglik.partner.houseFromMoon}`,
                        },
                      ],
                    },
                  ]}
                />
              )}
            </section>

            {d.favourablePeriods.length > 0 && (
              <section className="avoid-break rounded-2xl border border-night/10 bg-card p-4 sm:p-5 space-y-3 min-w-0">
                <h3 className="font-display text-2xl font-semibold text-night">{t('report.favPeriodsTitle')}</h3>
                <div className={isPdf ? '' : 'hidden sm:block overflow-x-auto'}>
                  <table className="w-full text-left text-xs sm:text-sm border-collapse">
                    <thead>
                      <tr className="border-b border-night/15 text-muted">
                        <th className="py-2 pr-2 font-semibold">{t('report.period')}</th>
                        <th className="py-2 pr-2 font-semibold">{t('report.from')}</th>
                        <th className="py-2 font-semibold">{t('report.to')}</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-night/10">
                      {d.favourablePeriods.map((fp, idx) => (
                        <tr key={idx}>
                          <td className="py-2 pr-2 font-medium text-night">{phrase(fp.period, rLang)}</td>
                          <td className="py-2 pr-2 whitespace-nowrap">{formatWallDate(fp.from, rLang)}</td>
                          <td className="py-2 whitespace-nowrap">{formatWallDate(fp.to, rLang)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                {!isPdf && (
                  <MobileDataCards
                    rows={d.favourablePeriods.map((fp, idx) => ({
                      key: String(idx),
                      title: phrase(fp.period, rLang),
                      fields: [
                        { label: t('report.from'), value: formatWallDate(fp.from, rLang) },
                        { label: t('report.to'), value: formatWallDate(fp.to, rLang) },
                      ],
                    }))}
                  />
                )}
              </section>
            )}

            <KeyFactsBlock title={t('report.yourChart')} chart={d.me} rLang={rLang} t={t} />
            {d.partner && <KeyFactsBlock title={t('report.partnerChart')} chart={d.partner} rLang={rLang} t={t} />}
          </>
        );
      })()}

      {order.product === 'muhurat' && (() => {
        const d = data as MuhuratData;
        return (
          <>
            <section className="avoid-break rounded-2xl border border-night/10 bg-card p-5 space-y-2">
              <div className="text-xs text-muted">{t('report.eventPlace')}</div>
              <div className="font-semibold text-night">
                {term(d.event, rLang)} — {d.place}
              </div>
              <div className="text-sm text-muted">
                {formatWallDate(d.result.fromDate, rLang)} – {formatWallDate(d.result.toDate, rLang)} ·{' '}
                {term(d.personMoon.rashi, rLang)} ({term(d.personMoon.nakshatra, rLang)})
              </div>
              {!d.personMoon.usedForFilters && (
                <p
                  className={`text-xs rounded-xl px-3 py-2 border ${
                    isPdf
                      ? 'bg-amber-50 border-amber-300 text-amber-950'
                      : 'bg-gold/15 border-gold/40 text-gold-light'
                  }`}
                >
                  {t('report.personalNotApplied')}
                </p>
              )}
            </section>

            <section className="space-y-3">
              <h3 className="font-display text-2xl font-semibold text-night">{t('report.muhuratWindowsTitle')}</h3>
              {d.result.windows.length === 0 ? (
                <div className="rounded-2xl border border-night/10 bg-card p-5 text-sm text-muted">
                  {t('flow.muhuratNone')}
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {d.result.windows.map((w, idx) => {
                    const endsNextDay = w.toISO.slice(0, 10) !== w.date;
                    return (
                      <div key={idx} className="avoid-break rounded-2xl border border-night/10 bg-sage/35 p-4 space-y-1.5">
                        <div className="font-semibold text-night">
                          {term(w.weekday, rLang)}, {formatWallDate(w.date, rLang)}
                        </div>
                        <div className="text-sm font-medium text-indigo">
                          {formatWallTime(w.fromISO, rLang)} – {formatWallTime(w.toISO, rLang)}{' '}
                          {endsNextDay && <span className="text-xs text-muted">{t('report.endsNextDay')}</span>}
                        </div>
                        <div className="text-xs text-ink">
                          {term(w.nakshatra, rLang)} · {phrase(w.tithi, rLang)} · {w.yoga}
                        </div>
                        <div className="flex flex-wrap gap-2 pt-1 text-xs">
                          {w.taraBalaOk === true && (
                            <span className="px-2 py-0.5 rounded-md bg-card text-night font-medium">
                              ✓ {t('report.taraBala')}
                            </span>
                          )}
                          {w.chandraBalaOk === true && (
                            <span className="px-2 py-0.5 rounded-md bg-card text-night font-medium">
                              ✓ {t('report.chandraBala')}
                            </span>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </section>

            {d.result.blockedPeriods.length > 0 && (
              <section className="avoid-break rounded-2xl border border-night/10 bg-card p-5 space-y-2">
                <h3 className="font-display text-2xl font-semibold text-night">{t('report.blockedTitle')}</h3>
                <ul className="space-y-1 text-sm text-ink">
                  {d.result.blockedPeriods.map((b, idx) => (
                    <li key={idx}>
                      <span className="font-medium">{b.reason}:</span> {formatWallDate(b.fromDate, rLang)} –{' '}
                      {formatWallDate(b.toDate, rLang)}
                    </li>
                  ))}
                </ul>
              </section>
            )}
          </>
        );
      })()}

      {order.product === 'mind' && (data as MindData).kundli && <KundliCard facts={(data as MindData).kundli!} name={order.customerName.trim().split(/\s+/)[0]} lang={rLang} isPdf={isPdf} />}

      {order.product === 'tarot' && (
        <section className="avoid-break grid grid-cols-3 gap-2.5 sm:gap-4">
          {(data as TarotData).cards.map((c, i) => (
            <figure key={c.id} className="m-0 text-center">
              <TarotFace card={c} className="w-full h-auto block" />
              <figcaption className="text-xs text-muted mt-1">{i + 1}</figcaption>
            </figure>
          ))}
        </section>
      )}

      {/* 5. AI Sections */}
      {order.product === 'manifest' && <ManifestReport ai={ai} data={data as ManifestData} rLang={rLang} isPdf={isPdf} ticks={ticks} orderId={order.id} k={k} name={order.customerName.trim().split(/\s+/)[0]} onPdf={onPdf} pdfBusy={pdfBusy} />}
      {order.product !== 'manifest' && ai.sections.map((sec) => (
        <section key={sec.id} className="avoid-break rounded-2xl border border-night/10 bg-card p-5 sm:p-6 space-y-3">
          {order.product === 'tarot' && /^card[1-6]$/.test(sec.id) && (
            <TarotFace card={(data as TarotData).cards[Number(sec.id.slice(4)) - 1]} className="w-28 h-auto block" />
          )}
          <h2 className="font-display text-2xl font-semibold text-night">{sec.title}</h2>
          <div className="space-y-3 text-ink leading-relaxed">
            {sec.body
              .split(/\n\s*\n/)
              .map((p) => p.trim())
              .filter(Boolean)
              .map((para, i) => (
                <p key={i} className={para.startsWith('✦') ? 'text-sm text-gold-light' : undefined}>{para.startsWith('✦') ? phrase(para, rLang) : para}</p>
              ))}
          </div>
          {sec.keyPoints && sec.keyPoints.length > 0 && (
            <ul className="pt-2 border-t border-night/10 space-y-1.5 text-sm text-night">
              {sec.keyPoints.map((kp, i) => (
                <li key={i} className="flex gap-2">
                  <span className="text-gold font-bold">•</span>
                  <span>{kp}</span>
                </li>
              ))}
            </ul>
          )}
        </section>
      ))}

      {/* 6. Closing */}
      {ai.closing && (
        <section className="avoid-break rounded-2xl bg-sky/25 border border-night/10 p-5 text-night italic">
          {ai.closing}
        </section>
      )}

      {/* 7. About this report */}
      <section className="avoid-break rounded-2xl border border-night/10 bg-card p-5 space-y-2 text-xs sm:text-sm text-muted">
        <h3 className="font-display text-xl font-semibold text-night">{t('report.aboutReportTitle')}</h3>
        <p>{order.product === 'manifest' ? manifestCopy(rLang).disc : order.product === 'tarot' ? (pack(rLang) ? `${pack(rLang)!.tarot.faq[0][1]} ${pack(rLang)!.tarot.disc}` : rLang === 'en' ? 'Your cards were drawn at random from a full 78-card deck at the moment you picked them. This reading is for guidance and reflection. It does not guarantee any event or another person’s feelings, and is not medical, legal or financial advice.' : 'Aapke cards 78 cards ki poori deck se usi waqt random nikale gaye jab aapne unhe chuna. Yeh reading guidance aur sochne ke liye hai. Yeh kisi ghatna ya kisi aur ki feelings ki guarantee nahi deti, aur medical, legal ya financial salah nahi hai.') : t('report.aboutReportBody')}</p>
      </section>

      {/* 8. Receipt */}
      <section className="avoid-break rounded-2xl border border-night/15 bg-card p-4 sm:p-5 space-y-2 text-xs sm:text-sm min-w-0">
        <h3 className="font-display text-xl font-semibold text-night">{t('report.receiptTitle')}</h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-ink">
          <div className="min-w-0 [overflow-wrap:anywhere]">
            <span className="text-muted">{biz.legalName}</span> · {biz.address}
            {biz.gstin ? ` · GSTIN: ${biz.gstin}` : ''}
          </div>
          <div className="min-w-0 [overflow-wrap:anywhere]">
            <span className="text-muted">{t('report.orderId')}:</span> <span className="font-mono">{order.id}</span>
          </div>
          <div className="min-w-0 [overflow-wrap:anywhere]">
            <span className="text-muted">{t('report.paymentId')}:</span>{' '}
            <span className="font-mono">{order.paymentId || 'demo'}</span>
          </div>
          <div className="min-w-0">
            <span className="text-muted">{t('report.amountPaid')}:</span> ₹{order.amount} ({t('report.inclTaxes')})
          </div>
          <div className="min-w-0">
            <span className="text-muted">{t('report.date')}:</span>{' '}
            {formatWallDate(order.paidAt || order.createdAt, rLang)}
          </div>
        </div>
      </section>
    </div>
  );
}
