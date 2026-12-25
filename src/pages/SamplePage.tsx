import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { Loader2, Sparkles } from 'lucide-react';
import { api, type ProductId, type Teaser } from '../lib/api';
import { term, phrase } from '../i18n/astroTerms';
import { useConfig } from '../context/ConfigContext';
import { useOfferState } from '../components/OfferUi';
import { useI18n } from '../i18n';

function istDate(offsetDays = 0): string {
  return new Date(Date.now() + 330 * 60000 + offsetDays * 86400000).toISOString().slice(0, 10);
}

const SAMPLE_COPY: Record<ProductId, string[]> = {
  manifest: [],
  tarot: ['Draw your own cards on the Tarot page: the first three open free, with a full reading for each.'],
  mind: [
    'This fictional sample shows how a partner-mind reading works: your 5th, 7th and 11th house sub lords and Venus describe how attraction and attachment tend to feel, and the running dasha shows the mood of the period.',
    'Rather than claiming to read anyone’s thoughts, the reading explains what your own chart indicates about the connection and where it may head, with exact dates for clearer signals.',
    'The full reading adds what they may think when you are apart, the dream they may carry, what holds you back, your own question answered, and five practical steps.',
  ],
  varshphal: [
    'This fictional sample shows how your 12-month Varshphal turns exact dasha dates and Placidus house significations into calm, practical guidance.',
    'During a supportive Antardasha signifying houses 2, 10 and 11, steady effort at work tends to bring visible recognition and calmer financial planning. Periods linked to the 6th or 12th house encourage rest, routine check-ups and avoiding impulsive loans.',
    'Every full report includes complete planet and cusp tables, month-by-month highlights, Varsha Pravesh details, and free supportive daily routines.',
  ],
  love: [
    'This fictional sample pairs Ananya (14 Aug 1996, 6:20 AM, Kolkata) with Arjun (3 Feb 1994, birth time unknown). Even without Arjun’s exact birth time, the engine checks every Moon position across his birth date.',
    'Alongside the 36-guna Ashtakoot score range, the KP section looks at the 5th, 7th and 11th cusp sub-lords to understand emotional communication, shared goals and supportive dasha windows.',
    'Manglik checks and any Nadi or Bhakoot points are explained calmly and factually, without fear or commercial remedies.',
  ],
  muhurat: [
    'This fictional sample searches the next 90 days in Kolkata for Griha Pravesh windows for Ananya, personalising each candidate window with her Tara Bala and Chandra Bala.',
    'Blocked periods such as Kharmas, Chaturmas, Adhik Maas or Guru/Shukra Asta are clearly listed with exact dates, and Rahu Kaal is always excluded from every recommended window.',
    'Your full report lists up to 6 top date-and-time cards plus simple, traditional household preparation tips.',
  ],
};

export default function SamplePage() {
  const { product: raw = 'varshphal' } = useParams();
  const product: ProductId = raw === 'love' || raw === 'muhurat' ? raw : 'varshphal';
  const { config } = useConfig();
  const { lang, t } = useI18n();
  const [teaser, setTeaser] = useState<Teaser | null>(null);
  const [loading, setLoading] = useState(true);
  const [err, setErr] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setErr(null);

    (async () => {
      const places = await api.places('Kolkata');
      const kolkata = places.results[0];
      if (!kolkata) throw new Error('Could not resolve sample city.');
      const person = {
        name: 'Ananya',
        gender: 'female' as const,
        date: '1996-08-14',
        time: '06:20',
        placeId: kolkata.id,
      };
      const input =
        product === 'varshphal'
          ? { product: 'varshphal' as const, person }
          : product === 'love'
            ? {
                product: 'love' as const,
                person,
                partner: {
                  name: 'Arjun',
                  gender: 'male' as const,
                  date: '1994-02-03',
                  timeMode: 'unknown' as const,
                  time: null,
                  bucket: null,
                  placeId: null,
                },
                relationship: 'dating' as const,
              }
            : {
                product: 'muhurat' as const,
                person,
                event: 'griha_pravesh' as const,
                eventPlaceId: kolkata.id,
                fromDate: istDate(0),
                toDate: istDate(89),
              };
      const res = await api.preview(input);
      if (!cancelled) setTeaser(res.teaser);
    })()
      .catch((e) => {
        if (!cancelled) setErr((e as Error).message || 'Could not load sample.');
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [product]);

  const offer = useOfferState();
  const price = offer.getProductPricing(product).price;

  return (
    <div className="max-w-2xl mx-auto px-4 sm:px-6 py-8 sm:py-12 space-y-6">
      <div className="rounded-xl bg-gold/15 border border-gold/40 px-4 py-2.5 text-center text-sm font-bold tracking-wide text-gold-light uppercase">
        SAMPLE — fictional person (Ananya · 14 Aug 1996, 6:20 AM, Kolkata)
      </div>

      <div className="flex flex-wrap gap-2">
        {(['varshphal', 'love', 'muhurat'] as ProductId[]).map((p) => (
          <Link
            key={p}
            to={`/sample/${p}`}
            className={`min-h-[48px] max-w-full px-4 py-2 rounded-full text-sm font-semibold inline-flex items-center border leading-tight ${
              p === product ? 'bg-violet text-cosmic-text border-violet' : 'bg-card text-night border-night/15'
            }`}
          >
            {config.products[p].name}
          </Link>
        ))}
      </div>

      <div className="vp-glass-card rounded-2xl p-4 sm:p-6 space-y-5 min-w-0">
        <div className="flex items-center gap-2 text-indigo font-semibold text-sm">
          <Sparkles className="w-4 h-4 text-gold shrink-0" />
          <span className="min-w-0 [overflow-wrap:anywhere]">{config.products[product].name}</span>
        </div>

        {loading && (
          <div className="flex items-center gap-2 text-sm text-muted py-4">
            <Loader2 className="w-4 h-4 animate-spin shrink-0" />
            <span>{t('flow.calculating')}</span>
          </div>
        )}

        {err && <p className="text-sm text-red-300 [overflow-wrap:anywhere]">{err}</p>}

        {!loading && teaser && (
          <div className="rounded-xl bg-sky/35 border border-indigo/15 p-4 space-y-2 text-sm [overflow-wrap:anywhere]">
            {product === 'varshphal' && (() => {
              const x = teaser as Extract<Teaser, { periodsInYear: number }>;
              return (
                <>
                  <div>
                    <strong>{t('flow.previewLagna')}:</strong>{' '}
                    {x.lagna ? `${term(x.lagna.sign, lang)} · ${term(x.lagna.nakshatra, lang)}` : '—'}
                  </div>
                  <div>
                    <strong>{t('flow.previewRashi')}:</strong> {term(x.rashi, lang)} · {term(x.nakshatra, lang)} pada{' '}
                    {x.pada}
                  </div>
                  <div>
                    <strong>{t('flow.previewDasha')}:</strong> {term(x.dasha.md, lang)} – {term(x.dasha.ad, lang)}
                  </div>
                </>
              );
            })()}
            {product === 'love' && (() => {
              const x = teaser as Extract<Teaser, { band: string }>;
              return (
                <>
                  <div>
                    <strong>Ananya:</strong> {term(x.me.rashi, lang)} · {term(x.me.nakshatra, lang)}
                  </div>
                  <div>
                    <strong>Arjun:</strong>{' '}
                    {x.partnerMoonOptions.map((o) => `${phrase(o.moon, lang)} (${Math.round(o.share)}%)`).join(', ')}
                  </div>
                  <div>
                    <strong>{t('flow.previewMatchBand')}:</strong> {t(`flow.bands.${x.band}`)}
                  </div>
                </>
              );
            })()}
            {product === 'muhurat' && (() => {
              const x = teaser as Extract<Teaser, { datesFound: number }>;
              return (
                <>
                  <div>
                    <strong>
                      {t('flow.muhuratFound', { count: x.datesFound, event: term(x.event, lang), place: x.place })}
                    </strong>
                  </div>
                  <div>
                    {term(x.rashi, lang)} ({term(x.nakshatra, lang)})
                  </div>
                </>
              );
            })()}
          </div>
        )}

        <div className="space-y-3 text-ink leading-relaxed [overflow-wrap:anywhere]">
          {SAMPLE_COPY[product].map((para, i) => (
            <p key={i}>{para}</p>
          ))}
        </div>

        <Link
          to={`/${product}`}
          className="vp-btn-shimmer w-full px-4 py-2.5 text-sm sm:text-base leading-tight text-center inline-flex items-center justify-center"
        >
          {t('products.' + product + '.cta')} — ₹{price > 0 ? price : '—'}
        </Link>
      </div>
    </div>
  );
}
