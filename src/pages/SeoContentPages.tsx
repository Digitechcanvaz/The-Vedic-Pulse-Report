import React from 'react';
import { Link } from 'react-router-dom';
import { Calendar, ChevronRight, Clock, ShieldCheck, Sparkles } from 'lucide-react';
import evergreen from '../seo/evergreenContent.json';
import evergreenHn from '../seo/evergreenContent.hn.json';
import seoData from '../seo/seoData.en.json';
import { useI18n } from '../i18n';
import { GoldDivider } from '../components/CosmicUi';

interface MuhuratDateRow {
  date: string;
  dateLabel: string;
  weekday: string;
  fromTime: string;
  toTime: string;
  windowLabel: string;
  minutes: number;
  tithi: string;
  nakshatra: string;
  yoga: string;
  paksha: string;
  note: string;
  noteEn: string;
}

interface MuhuratMonthData {
  month: number;
  monthName: string;
  label: string;
  dates: MuhuratDateRow[];
}

interface MuhuratJson {
  event: string;
  slug: string;
  label: string;
  year: number;
  city: string;
  ayanamsa: string;
  updatedOn: string;
  totalDates: number;
  months: MuhuratMonthData[];
}

/** English copy for a calendar page comes from the same source as its search listing, so the two always match. */
function englishCopy(path: string, whyImportant: string): { h1: string; intro: string; whyImportant: string; faqs: FaqItem[] } {
  const p = (seoData.pages as unknown as { path: string; h1: string; intro: string; faq: FaqItem[] }[]).find((x) => x.path === path)!;
  return { h1: p.h1, intro: p.intro, whyImportant, faqs: p.faq };
}

interface FaqItem {
  q: string;
  a: string;
}

const RELATED_MUHURAT_LINKS = [
  { to: '/griha-pravesh-muhurat-2027', label: 'Griha Pravesh Muhurat 2027' },
  { to: '/gaadi-kharidne-ka-shubh-muhurat-2027', label: 'Gaadi Kharidne ka Muhurat 2027' },
  { to: '/business-shuru-karne-ka-muhurat-2027', label: 'Business Shuru Karne ka Muhurat 2027' },
  { to: '/shaadi-muhurat-2027', label: 'Shaadi Muhurat 2027' },
  { to: '/sagai-engagement-muhurat-2027', label: 'Sagai & Engagement Muhurat 2027' },
  { to: '/kharmas-chaturmas-2027-dates', label: 'Kharmas & Chaturmas 2027 Dates' },
];

const RELATED_GUIDE_LINKS = [
  { to: '/varshphal-2027', label: 'Varshphal 2027 Guide' },
  { to: '/guna-milan-kya-hai', label: 'Guna Milan Kya Hai?' },
  { to: '/love-compatibility-by-date-of-birth', label: 'Love Compatibility by DOB' },
  { to: '/kp-astrology-kya-hai', label: 'KP Astrology Kya Hai?' },
];

const PRODUCT_LINKS = [
  { to: '/varshphal', label: 'Varshphal 2027 Report', price: '₹12', desc: '12-month KP forecast & Dasha' },
  { to: '/love', label: 'Love Compatibility Report', price: '₹12', desc: '36 Guna Milan + KP matching' },
  { to: '/muhurat', label: 'Personal Shubh Muhurat', price: '₹21', desc: 'Your city + birth Nakshatra' },
];

function RelatedSection({ currentPath }: { currentPath: string }) {
  const muhurats = RELATED_MUHURAT_LINKS.filter((l) => l.to !== currentPath);
  const guides = RELATED_GUIDE_LINKS.filter((l) => l.to !== currentPath);

  return (
    <section className="vp-glass-card rounded-2xl p-5 sm:p-7 space-y-5 min-w-0">
      <div className="space-y-2">
        <h2 className="font-display text-2xl sm:text-3xl font-semibold text-cosmic-text">Related Reports &amp; Guides</h2>
        <GoldDivider />
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 min-w-0">
        {PRODUCT_LINKS.map((p) => (
          <Link
            key={p.to}
            to={p.to}
            className="rounded-xl p-4 bg-space-900/75 border border-gold/30 hover:border-gold transition-colors space-y-1 min-w-0"
          >
            <div className="flex items-center justify-between gap-2">
              <span className="font-display text-lg font-semibold text-gold-light leading-tight">{p.label}</span>
              <span className="vp-price-pill px-2 py-0.5 text-xs font-bold shrink-0">{p.price}</span>
            </div>
            <p className="text-sm text-muted">{p.desc}</p>
          </Link>
        ))}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-1 min-w-0">
        <div className="space-y-2 min-w-0">
          <h3 className="font-display text-xl font-semibold text-cosmic-text">2027 Muhurat Calendars</h3>
          <ul className="space-y-1.5 text-sm">
            {muhurats.map((l) => (
              <li key={l.to}>
                <Link to={l.to} className="inline-flex items-center gap-1.5 text-gold-light hover:underline">
                  <ChevronRight className="w-4 h-4 shrink-0 text-gold" />
                  <span>{l.label}</span>
                </Link>
              </li>
            ))}
          </ul>
        </div>

        <div className="space-y-2 min-w-0">
          <h3 className="font-display text-xl font-semibold text-cosmic-text">Astrology Guides</h3>
          <ul className="space-y-1.5 text-sm">
            {guides.map((l) => (
              <li key={l.to}>
                <Link to={l.to} className="inline-flex items-center gap-1.5 text-gold-light hover:underline">
                  <ChevronRight className="w-4 h-4 shrink-0 text-gold" />
                  <span>{l.label}</span>
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}

function FaqSection({ items }: { items: FaqItem[] }) {
  const isHn = useI18n().lang === 'hn';
  if (!items.length) return null;
  return (
    <section className="vp-glass-card rounded-2xl p-5 sm:p-7 space-y-4 min-w-0">
      <div className="space-y-2">
        <h2 className="font-display text-2xl sm:text-3xl font-semibold text-cosmic-text">{isHn ? <>Aam sawal (FAQ)</> : <>Frequently asked questions</>}</h2>
        <GoldDivider />
      </div>
      <div className="space-y-4">
        {items.map((f, i) => (
          <article key={i} className="border-t border-cosmic-text/10 pt-3.5 first:border-t-0 first:pt-0 space-y-1">
            <h3 className="font-display text-xl font-semibold text-gold-light">{f.q}</h3>
            <p className="text-sm sm:text-base text-cosmic-text/90 leading-relaxed">{f.a}</p>
          </article>
        ))}
      </div>
    </section>
  );
}

export function MuhuratCalendarPage({
  data,
  h1,
  intro,
  whyImportant,
  faqs,
}: {
  data: MuhuratJson;
  h1: string;
  intro: string;
  whyImportant: string;
  faqs: FaqItem[];
}) {
  const isHn = useI18n().lang === 'hn';
  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 py-8 sm:py-12 space-y-6 min-w-0">
      <nav aria-label="Breadcrumb" className="text-sm text-muted flex flex-wrap items-center gap-1.5">
        <Link to="/" className="hover:text-gold-light underline-offset-4 hover:underline">Home</Link>
        <span>/</span>
        <span className="text-cosmic-text">{data.label}</span>
      </nav>

      <article className="vp-glass-card rounded-2xl p-5 sm:p-8 space-y-4 min-w-0">
        <h1
          className="font-display font-semibold text-cosmic-text leading-tight"
          style={{ fontSize: 'clamp(28px, 6.2vw, 44px)' }}
        >
          {h1}
        </h1>
        <p className="text-sm sm:text-base text-cosmic-text/90 leading-relaxed">{intro}</p>
        <p className="text-sm text-muted leading-relaxed">{whyImportant}</p>

        <div className="rounded-xl bg-space-900/75 border border-gold/30 p-4 space-y-2 text-sm text-cosmic-text/90">
          <p className="flex items-start gap-2">
            <Clock className="w-4 h-4 text-gold shrink-0 mt-1" />
            <span>
              Timings are for New Delhi; other cities differ by a few minutes. For your own city and your own birth
              chart, get the Personal Shubh Muhurat report.
            </span>
          </p>
          <p className="flex items-start gap-2">
            <Sparkles className="w-4 h-4 text-teal shrink-0 mt-1" />
            <span>Calculated with Lahiri ayanamsa using Swiss Ephemeris.</span>
          </p>
          <p className="flex items-center gap-2 text-muted">
            <Calendar className="w-4 h-4 text-gold-light shrink-0" />
            <span>Last updated: {data.updatedOn} · Total {data.totalDates} shubh dates in {data.year}</span>
          </p>
        </div>

        <div className="pt-2">
          <Link
            to="/muhurat"
            className="vp-btn-shimmer w-full sm:w-auto px-6 py-2.5 text-sm sm:text-base inline-flex items-center justify-center gap-2 text-center"
          >
            <span>{isHn ? <>Personal Shubh Muhurat report paayein — ₹21</> : <>Get your Personal Shubh Muhurat report — ₹21</>}</span>
            <ChevronRight className="w-4 h-4 shrink-0" />
          </Link>
        </div>
      </article>

      {/* Month-wise Sections */}
      <div className="space-y-5 min-w-0">
        {data.months.map((m) => (
          <section key={m.month} className="vp-glass-card rounded-2xl p-4 sm:p-6 space-y-3 min-w-0">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="font-display text-2xl font-semibold text-gold-light">{m.label}</h2>
              <span className="text-sm text-muted">
                {m.dates.length > 0 ? `${m.dates.length} shubh date${m.dates.length > 1 ? 's' : ''}` : 'No general shubh date'}
              </span>
            </div>

            {m.dates.length === 0 ? (
              <p className="text-sm text-muted leading-relaxed">
                {isHn ? 'Is mahine mein Kharmas, Chaturmas, Guru Asta ya Shukra Asta ke kaaran koi general shubh muhurat nahi hai.' : 'There is no general auspicious muhurat this month because of Kharmas, Chaturmas, Guru Asta or Shukra Asta.'}{' '}
                <Link to="/kharmas-chaturmas-2027-dates" className="text-gold-light underline">
                  {isHn ? <>2027 blocked periods dekhein</> : <>See the blocked periods of 2027</>}
                </Link>
                .
              </p>
            ) : (
              <>
                {/* Desktop table */}
                <div className="hidden sm:block overflow-x-auto">
                  <table className="w-full text-left text-sm border-collapse">
                    <thead>
                      <tr className="border-b border-cosmic-text/15 text-muted">
                        <th className="py-2 pr-3 font-semibold">Date</th>
                        <th className="py-2 pr-3 font-semibold">Day</th>
                        <th className="py-2 pr-3 font-semibold">Best Window</th>
                        <th className="py-2 pr-3 font-semibold">Tithi</th>
                        <th className="py-2 pr-3 font-semibold">Nakshatra</th>
                        <th className="py-2 font-semibold">Note</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-cosmic-text/10">
                      {m.dates.map((d) => (
                        <tr key={d.date}>
                          <td className="py-2.5 pr-3 font-semibold text-cosmic-text whitespace-nowrap">{d.dateLabel}</td>
                          <td className="py-2.5 pr-3 text-cosmic-text/90 whitespace-nowrap">{d.weekday}</td>
                          <td className="py-2.5 pr-3 text-gold-light font-medium whitespace-nowrap">{d.windowLabel}</td>
                          <td className="py-2.5 pr-3 text-cosmic-text/90 whitespace-nowrap">{d.tithi}</td>
                          <td className="py-2.5 pr-3 text-cosmic-text/90 whitespace-nowrap">{d.nakshatra}</td>
                          <td className="py-2.5 text-muted">{isHn ? d.note : d.noteEn}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                {/* Mobile stacked cards */}
                <div className="sm:hidden space-y-2.5">
                  {m.dates.map((d) => (
                    <div
                      key={d.date}
                      className="rounded-xl p-3.5 bg-space-900/75 border border-cosmic-text/12 space-y-1.5 text-sm"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-semibold text-cosmic-text">{d.dateLabel} ({d.weekday.slice(0, 3)})</span>
                        <span className="text-gold-light font-semibold whitespace-nowrap">{d.windowLabel}</span>
                      </div>
                      <p className="text-cosmic-text/90">
                        <span className="text-muted">Tithi:</span> {d.tithi} · <span className="text-muted">Nakshatra:</span> {d.nakshatra}
                      </p>
                      <p className="text-muted leading-snug">{isHn ? d.note : d.noteEn}</p>
                    </div>
                  ))}
                </div>
              </>
            )}
          </section>
        ))}
      </div>

      {/* Bottom CTA */}
      <section className="vp-glass-card rounded-2xl border-gold/30 p-5 sm:p-8 text-center space-y-3 min-w-0">
        <h2 className="font-display text-2xl sm:text-3xl font-semibold text-cosmic-text">
          {isHn ? <>Apne City aur Birth Nakshatra ka Exact Muhurat Chahiye?</> : <>Want the exact muhurat for your city and birth nakshatra?</>}
        </h2>
        <p className="text-sm sm:text-base text-muted max-w-xl mx-auto">
          {isHn ? <>Tara Bala, Chandra Bala aur aapki city ke local Rahu Kaal filter ke saath personal PDF paayein.</> : <>Get a personal PDF filtered by Tara Bala, Chandra Bala and the local Rahu Kaal of your city.</>}
        </p>
        <Link
          to="/muhurat"
          className="vp-btn-shimmer w-full sm:w-auto px-6 py-2.5 text-sm sm:text-base inline-flex items-center justify-center gap-2"
        >
          <span>Personal Shubh Muhurat Report — ₹21</span>
          <ChevronRight className="w-4 h-4 shrink-0" />
        </Link>
      </section>

      <FaqSection items={faqs} />
      <RelatedSection currentPath={data.slug} />
    </div>
  );
}

export function GrihaPraveshPage({ data }: { data: MuhuratJson }) {
  if (useI18n().lang !== 'hn') return <MuhuratCalendarPage data={data} {...englishCopy('/griha-pravesh-muhurat-2027', 'For a griha pravesh, the Tara Bala and Chandra Bala of the head of the family should be checked too. It is always good to confirm with your family pandit before a wedding or griha pravesh.')} />;
  return (
    <MuhuratCalendarPage
      data={data}
      h1="Griha Pravesh Muhurat 2027 — Month-wise Shubh Dates & Timings"
      intro="Naye ghar mein pravesh karne ke liye 2027 ke month-wise shubh Griha Pravesh muhurat yahan diye gaye hain. Sabhi dates Rahu Kaal, Vishti (Bhadra), ashubh yog, Kharmas, Chaturmas, Guru Asta aur Shukra Asta hata kar calculate hui hain."
      whyImportant="Shubh Griha Pravesh ke liye family ke mukhiya ka Tara Bala aur Chandra Bala bhi check karna chahiye. Shaadi ya griha pravesh se pehle apni family pandit se confirm karna hamesha achha rehta hai."
      faqs={[
        {
          q: 'Griha Pravesh ke liye 2027 mein kaunse mahine sabse ache hain?',
          a: 'Kharmas aur Chaturmas ke bahar January (15 ke baad), February, early March, late April, May, June, November (Devutthana Ekadashi ke baad) aur early December mein sabse zyada general shubh dates milti hain.',
        },
        {
          q: 'Kya Kharmas ya Chaturmas mein Griha Pravesh kar sakte hain?',
          a: 'Traditional panchang rules mein Kharmas, Chaturmas, Guru Asta aur Shukra Asta ke dauran naye ghar mein Griha Pravesh taala jaata hai.',
        },
        {
          q: 'Meri city alag hai toh timing kaise dekhein?',
          a: 'Yahan diye timings New Delhi ke liye hain. Apni city ke exact sunrise, Rahu Kaal aur personal birth chart ke hisaab se Personal Shubh Muhurat report (₹21) le sakte hain.',
        },
      ]}
    />
  );
}

export function VehicleMuhuratPage({ data }: { data: MuhuratJson }) {
  if (useI18n().lang !== 'hn') return <MuhuratCalendarPage data={data} {...englishCopy('/gaadi-kharidne-ka-shubh-muhurat-2027', 'Chaturmas and Guru/Shukra Asta are not strict blocks for buying a vehicle, so there are plenty of convenient options throughout the year.')} />;
  return (
    <MuhuratCalendarPage
      data={data}
      h1="Gaadi Kharidne ka Shubh Muhurat 2027 — Car & Bike Delivery Dates"
      intro="2027 mein nayi car, bike ya commercial vehicle kharidne aur delivery lene ke liye month-wise shubh muhurat dates. Har window Rahu Kaal aur Vishti (Bhadra) hata kar daytime preference ke saath nikala gaya hai."
      whyImportant="Gaadi kharidne ke muhurat mein Chaturmas ya Guru/Shukra Asta strict block nahi maane jaate, isliye poore saal kaafi convenient options mil jaate hain."
      faqs={[
        {
          q: 'Kya Saturday ko gaadi kharidna sahi hota hai?',
          a: 'Traditional North Indian muhurat rules mein gaadi purchase ke liye Sunday, Monday, Wednesday, Thursday aur Friday ko zyada prefer kiya jaata hai.',
        },
        {
          q: 'Car booking aur delivery mein kis din muhurat dekhna chahiye?',
          a: 'Shubh muhurat delivery (ghar laane aur key lene) ke time ke liye zyada important mana jaata hai.',
        },
        {
          q: 'Kya personal Janma Nakshatra se check karna zaroori hai?',
          a: 'Haan, agar aapke paas birth details hain toh Personal Shubh Muhurat report (₹21) mein aapke Tara Bala aur Chandra Bala ke mutabik best dates filter ho jaati hain.',
        },
      ]}
    />
  );
}

export function BusinessMuhuratPage({ data }: { data: MuhuratJson }) {
  if (useI18n().lang !== 'hn') return <MuhuratCalendarPage data={data} {...englishCopy('/business-shuru-karne-ka-muhurat-2027', 'Monday, Wednesday, Thursday and Friday are considered the most favourable weekdays for business. Chaturmas and Guru/Shukra Asta do not block a business opening, but Kharmas is avoided.')} />;
  return (
    <MuhuratCalendarPage
      data={data}
      h1="Business Shuru Karne ka Muhurat 2027 — Shop, Office & Startup Dates"
      intro="Nayi dukaan, office, startup ya company registration ke liye 2027 ke month-wise shubh muhurat. Kharmas, Adhik Maas, Rahu Kaal aur Vishti ko filter karke daytime shubh windows diye gaye hain."
      whyImportant="Business muhurat ke liye Monday, Wednesday, Thursday aur Friday sabse anukool weekdays maane jaate hain. Chaturmas ya Guru/Shukra Asta business opening ko block nahi karte, par Kharmas avoid kiya jaata hai."
      faqs={[
        {
          q: 'Naya business shuru karne ke liye kaunsa din sabse best hai?',
          a: 'Panchang rules mein Wednesday, Thursday, Friday aur Monday business opening ke liye sabse zyada shubh maane jaate hain.',
        },
        {
          q: 'Kya Kharmas mein dukaan ya office kholna chahiye?',
          a: 'Zyadatar paramparaon mein Kharmas (Dhanu aur Meena Sankranti) ke dauran naya business opening postpone kiya jaata hai.',
        },
        {
          q: 'Apne naam aur city ke hisaab se best opening time kaise milega?',
          a: 'Personal Shubh Muhurat report (₹21) aapki city aur birth Nakshatra ke Tara Bala / Chandra Bala ke hisaab se best dates deti hai.',
        },
      ]}
    />
  );
}

export function MarriageMuhuratPage({ data }: { data: MuhuratJson }) {
  if (useI18n().lang !== 'hn') return <MuhuratCalendarPage data={data} {...englishCopy('/shaadi-muhurat-2027', 'Before fixing the final wedding date, please confirm with your family pandit based on both kundlis, the lagna and your family tradition.')} />;
  return (
    <MuhuratCalendarPage
      data={data}
      h1="Shaadi Muhurat 2027 — Month-wise Vivah Shubh Dates (Panchang)"
      intro="2027 mein shaadi (Vivah) ke liye month-wise panchang-shuddhi dates yahan di gayi hain. Yeh list Kharmas, Chaturmas, Guru Asta, Shukra Asta, Amavasya, Vishti aur ashubh yog hata kar taiyar ki gayi hai."
      whyImportant="Shaadi ki final date tay karte waqt dulha aur dulhan dono ki kundli, Lagna aur family tradition ke hisaab se apni family pandit se confirmation zaroor lein."
      faqs={[
        {
          q: '2027 mein shaadi ke liye kaunse mahine blocked hain?',
          a: '2027 mein 1–14 Jan aur 16 Mar–14 Apr (Kharmas), 7 Jul–17 Sep (Shukra Asta), 14 Jul–10 Nov (Chaturmas), 17 Aug–14 Sep (Guru Asta) aur 17–31 Dec (Kharmas) mein general vivah muhurat nahi hote.',
        },
        {
          q: 'Kya pehle kundli milan karna chahiye?',
          a: 'Haan, date fix karne se pehle Love Compatibility (36 Guna Milan + KP) report se compatibility aur Manglik check dekh lena useful hota hai.',
        },
        {
          q: 'Kya yeh dates sabhi regions ke liye identical hain?',
          a: 'Regional panchang (North Indian, Bengali, Marathi, South Indian) mein kuch variations hote hain; timings New Delhi ke hisaab se hain.',
        },
      ]}
    />
  );
}

export function EngagementMuhuratPage({ data }: { data: MuhuratJson }) {
  if (useI18n().lang !== 'hn') return <MuhuratCalendarPage data={data} {...englishCopy('/sagai-engagement-muhurat-2027', 'Daytime windows are preferred for an engagement. Confirm the final time with your family pandit based on both partners’ Moon signs and family tradition.')} />;
  return (
    <MuhuratCalendarPage
      data={data}
      h1="Sagai & Engagement Muhurat 2027 — Roka & Ring Ceremony Dates"
      intro="2027 mein Sagai, Roka ya Ring Ceremony ke liye month-wise shubh daytime windows. Kharmas, Chaturmas, Guru Asta, Shukra Asta, Rahu Kaal aur Vishti hata kar calculated."
      whyImportant="Sagai ke liye daytime windows prefer kiye jaate hain. Dono partners ki rashi aur family tradition ke anusaar final time family pandit se confirm karein."
      faqs={[
        {
          q: 'Sagai aur shaadi muhurat mein kya farak hota hai?',
          a: 'Dono panchang-shuddhi rules follow karte hain, lekin sagai/roka ke liye daytime windows ko preference di jaati hai.',
        },
        {
          q: 'Kya 2027 mein July se October ke beech sagai muhurat hai?',
          a: 'Nahi, is period mein Shukra Asta, Guru Asta aur Chaturmas ke kaaran traditional sagai aur shaadi muhurat avoid kiye jaate hain.',
        },
        {
          q: 'Personal chart ke hisaab se dates kaise chunein?',
          a: 'Personal Shubh Muhurat report (₹21) mein aapki city aur janam Nakshatra ke hisaab se top windows filter ho kar milte hain.',
        },
      ]}
    />
  );
}

interface BlockedJson {
  updatedOn: string;
  periods: {
    type: string;
    title: string;
    fromDate: string;
    toDate: string;
    fromLabel: string;
    toLabel: string;
    days: number;
    note: string;
    noteEn: string;
    titleEn: string;
  }[];
}

export function BlockedDatesPage({ data }: { data: BlockedJson }) {
  const b = data;
  const isHn = useI18n().lang === 'hn', en = englishCopy('/kharmas-chaturmas-2027-dates', '');
  const faqs: FaqItem[] = !isHn ? en.faqs : [
    {
      q: 'Kya 2027 mein Adhik Maas hai?',
      a: 'Nahi. Swiss Ephemeris Lahiri panchang calculation ke mutabik 2027 mein koi Adhik Maas (Malmaas) nahi hai.',
    },
    {
      q: '2027 mein Kharmas kab-kab hai?',
      a: '1–14 January 2027 (Sun in Dhanu), 16 March–14 April 2027 (Sun in Meena) aur 17–31 December 2027 (Sun in Dhanu).',
    },
    {
      q: '2027 mein Chaturmas kab se kab tak hai?',
      a: '14 July 2027 (Devshayani Ekadashi) se 10 November 2027 (Devutthana Ekadashi) tak — total 120 din.',
    },
  ];

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 py-8 sm:py-12 space-y-6 min-w-0">
      <nav aria-label="Breadcrumb" className="text-sm text-muted flex flex-wrap items-center gap-1.5">
        <Link to="/" className="hover:text-gold-light underline-offset-4 hover:underline">Home</Link>
        <span>/</span>
        <span className="text-cosmic-text">Kharmas &amp; Chaturmas 2027</span>
      </nav>

      <article className="vp-glass-card rounded-2xl p-5 sm:p-8 space-y-4 min-w-0">
        <h1
          className="font-display font-semibold text-cosmic-text leading-tight"
          style={{ fontSize: 'clamp(28px, 6.2vw, 44px)' }}
        >
          Kharmas, Chaturmas, Guru &amp; Shukra Asta 2027 Dates
        </h1>
        <p className="text-sm sm:text-base text-cosmic-text/90 leading-relaxed">
          {isHn ? '2027 ke saare major blocked panchang periods — Kharmas (Malmaas), Chaturmas, Guru Asta (Jupiter combust), Shukra Asta (Venus combust) aur Adhik Maas check — ek jagah exact start aur end dates ke saath.' : en.intro}
        </p>

        <div className="rounded-xl bg-space-900/75 border border-gold/30 p-4 space-y-2 text-sm text-cosmic-text/90">
          <p className="flex items-start gap-2">
            <Clock className="w-4 h-4 text-gold shrink-0 mt-1" />
            <span>
              Timings are for New Delhi; other cities differ by a few minutes. For your own city and your own birth
              chart, get the Personal Shubh Muhurat report.
            </span>
          </p>
          <p className="flex items-start gap-2">
            <Sparkles className="w-4 h-4 text-teal shrink-0 mt-1" />
            <span>Calculated with Lahiri ayanamsa using Swiss Ephemeris.</span>
          </p>
          <p className="flex items-center gap-2 text-muted">
            <Calendar className="w-4 h-4 text-gold-light shrink-0" />
            <span>Last updated: {b.updatedOn} · {isHn ? '2027 mein koi Adhik Maas nahi hai' : 'There is no Adhik Maas in 2027'}</span>
          </p>
        </div>

        {/* Desktop table */}
        <div className="hidden sm:block overflow-x-auto pt-2">
          <table className="w-full text-left text-sm border-collapse">
            <thead>
              <tr className="border-b border-cosmic-text/15 text-muted">
                <th className="py-2 pr-3 font-semibold">Period</th>
                <th className="py-2 pr-3 font-semibold">Start Date</th>
                <th className="py-2 pr-3 font-semibold">End Date</th>
                <th className="py-2 pr-3 font-semibold">Days</th>
                <th className="py-2 font-semibold">Note</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-cosmic-text/10">
              {b.periods.map((p, idx) => (
                <tr key={idx}>
                  <td className="py-3 pr-3 font-semibold text-cosmic-text">{isHn ? p.title : p.titleEn}</td>
                  <td className="py-3 pr-3 text-gold-light whitespace-nowrap">{p.fromLabel}</td>
                  <td className="py-3 pr-3 text-gold-light whitespace-nowrap">{p.toLabel}</td>
                  <td className="py-3 pr-3 text-cosmic-text/90 whitespace-nowrap">{p.days}</td>
                  <td className="py-3 text-muted">{isHn ? p.note : p.noteEn}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Mobile stacked cards */}
        <div className="sm:hidden space-y-2.5 pt-2">
          {b.periods.map((p, idx) => (
            <div key={idx} className="rounded-xl p-3.5 bg-space-900/75 border border-cosmic-text/12 space-y-1.5 text-sm">
              <div className="font-semibold text-cosmic-text">{isHn ? p.title : p.titleEn}</div>
              <p className="text-gold-light font-medium">
                {p.fromLabel} – {p.toLabel} ({p.days} {isHn ? 'din' : 'days'})
              </p>
              <p className="text-muted leading-snug">{isHn ? p.note : p.noteEn}</p>
            </div>
          ))}
        </div>

        <div className="rounded-xl bg-space-900/60 border border-teal/30 p-4 text-sm text-cosmic-text/90 flex items-start gap-2.5">
          <ShieldCheck className="w-4 h-4 text-teal shrink-0 mt-1" />
          <span>
            <strong>Adhik Maas 2027:</strong> {isHn ? '2027 mein koi Adhik Maas (Purushottam Maas) nahi pad raha hai.' : 'There is no Adhik Maas (Purushottam Maas) in 2027.'}
          </span>
        </div>

        <div className="pt-2">
          <Link
            to="/muhurat"
            className="vp-btn-shimmer w-full sm:w-auto px-6 py-2.5 text-sm sm:text-base inline-flex items-center justify-center gap-2 text-center"
          >
            <span>Personal Shubh Muhurat Finder — ₹21</span>
            <ChevronRight className="w-4 h-4 shrink-0" />
          </Link>
        </div>
      </article>

      <FaqSection items={faqs} />
      <RelatedSection currentPath="/kharmas-chaturmas-2027-dates" />
    </div>
  );
}

interface GuideData {
  slug: string;
  breadcrumbLabel: string;
  h1: string;
  intro: string;
  ctaTo: string;
  ctaLabel: string;
  updatedOn: string;
  kootaTable?: { koota: string; points: string; focus: string }[];
  sections: { h2: string; paragraphs: string[]; bullets?: string[] }[];
  faq: FaqItem[];
}

function EvergreenGuidePage({ guide }: { guide: GuideData }) {
  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 py-8 sm:py-12 space-y-6 min-w-0">
      <nav aria-label="Breadcrumb" className="text-sm text-muted flex flex-wrap items-center gap-1.5">
        <Link to="/" className="hover:text-gold-light underline-offset-4 hover:underline">Home</Link>
        <span>/</span>
        <span className="text-cosmic-text">{guide.breadcrumbLabel}</span>
      </nav>

      <article className="vp-glass-card rounded-2xl p-5 sm:p-8 space-y-6 min-w-0">
        <header className="space-y-3">
          <h1
            className="font-display font-semibold text-cosmic-text leading-tight"
            style={{ fontSize: 'clamp(28px, 6.2vw, 44px)' }}
          >
            {guide.h1}
          </h1>
          <p className="text-sm sm:text-base text-cosmic-text/90 leading-relaxed">{guide.intro}</p>
          <p className="text-sm text-muted">Last updated: {guide.updatedOn}</p>
        </header>

        {guide.kootaTable && (
          <section className="space-y-3">
            <h2 className="font-display text-2xl font-semibold text-gold-light">8 Kootas &amp; 36 Points Table</h2>
            <div className="hidden sm:block overflow-x-auto">
              <table className="w-full text-left text-sm border-collapse">
                <thead>
                  <tr className="border-b border-cosmic-text/15 text-muted">
                    <th className="py-2 pr-3 font-semibold">Koota</th>
                    <th className="py-2 pr-3 font-semibold">Max Points</th>
                    <th className="py-2 font-semibold">What it checks</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-cosmic-text/10">
                  {guide.kootaTable.map((k) => (
                    <tr key={k.koota}>
                      <td className="py-2.5 pr-3 font-semibold text-cosmic-text">{k.koota}</td>
                      <td className="py-2.5 pr-3 font-semibold text-gold-light">{k.points}</td>
                      <td className="py-2.5 text-cosmic-text/90">{k.focus}</td>
                    </tr>
                  ))}
                  <tr className="border-t border-gold/30 font-semibold">
                    <td className="py-2.5 pr-3 text-cosmic-text">Total</td>
                    <td className="py-2.5 pr-3 text-gold">36</td>
                    <td className="py-2.5 text-muted">18+ is the traditional minimum</td>
                  </tr>
                </tbody>
              </table>
            </div>
            <div className="sm:hidden space-y-2">
              {guide.kootaTable.map((k) => (
                <div key={k.koota} className="rounded-xl p-3 bg-space-900/75 border border-cosmic-text/12 text-sm flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <div className="font-semibold text-cosmic-text">{k.koota}</div>
                    <p className="text-muted leading-snug">{k.focus}</p>
                  </div>
                  <span className="vp-price-pill px-2.5 py-0.5 font-bold text-xs shrink-0">{k.points} pts</span>
                </div>
              ))}
            </div>
          </section>
        )}

        {guide.sections.map((sec, idx) => (
          <section key={idx} className="space-y-3">
            <h2 className="font-display text-2xl sm:text-3xl font-semibold text-gold-light">{sec.h2}</h2>
            {sec.paragraphs.map((p, i) => (
              <p key={i} className="text-sm sm:text-base text-cosmic-text/90 leading-relaxed">
                {p}
              </p>
            ))}
            {sec.bullets && sec.bullets.length > 0 && (
              <ul className="list-disc pl-5 space-y-1.5 text-sm sm:text-base text-cosmic-text/90">
                {sec.bullets.map((b, i) => (
                  <li key={i}>{b}</li>
                ))}
              </ul>
            )}
          </section>
        ))}

        <div className="pt-2">
          <Link
            to={guide.ctaTo}
            className="vp-btn-shimmer w-full sm:w-auto px-6 py-2.5 text-sm sm:text-base inline-flex items-center justify-center gap-2 text-center"
          >
            <span>{guide.ctaLabel}</span>
            <ChevronRight className="w-4 h-4 shrink-0" />
          </Link>
        </div>
      </article>

      <FaqSection items={guide.faq} />
      <RelatedSection currentPath={guide.slug} />
    </div>
  );
}

export function VarshphalGuidePage() {
  return <EvergreenGuidePage guide={(useI18n().lang === 'hn' ? evergreenHn : evergreen).guides['/varshphal-2027'] as GuideData} />;
}

export function GunaMilanGuidePage() {
  return <EvergreenGuidePage guide={(useI18n().lang === 'hn' ? evergreenHn : evergreen).guides['/guna-milan-kya-hai'] as GuideData} />;
}

export function LoveByDobGuidePage() {
  return <EvergreenGuidePage guide={(useI18n().lang === 'hn' ? evergreenHn : evergreen).guides['/love-compatibility-by-date-of-birth'] as GuideData} />;
}

export function KpAstrologyGuidePage() {
  return <EvergreenGuidePage guide={(useI18n().lang === 'hn' ? evergreenHn : evergreen).guides['/kp-astrology-kya-hai'] as GuideData} />;
}
