import React from 'react';
import { Link } from 'react-router-dom';
import { MessageCircle } from 'lucide-react';
import { useConfig } from '../context/ConfigContext';
import { useI18n } from '../i18n';
import { OfferPrice, formatOfferDates, useOfferState } from '../components/OfferUi';

function PageShell({ title, children }: { title: string; children: React.ReactNode }) {
  const { lang } = useI18n();
  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 py-8 sm:py-12">
      <article className="vp-glass-card rounded-2xl p-5 sm:p-8 space-y-4 text-ink leading-relaxed min-w-0 [overflow-wrap:anywhere]">
        <h1 className="font-display text-3xl sm:text-4xl font-semibold text-night">{title}</h1>
        {lang !== 'en' && (
          <p className="text-sm text-muted bg-cream rounded-lg px-3.5 py-2">
            In case of any difference, the English version applies.
          </p>
        )}
        {children}
      </article>
    </div>
  );
}

function useBiz() {
  const { config } = useConfig();
  const biz = config.business;
  return {
    config,
    brand: config.brand || 'The Vedic Pulse',
    legalName: biz.legalName || config.brand || 'The Vedic Pulse',
    address: biz.address || 'Kolkata, West Bengal, India',
    email: biz.email || 'support@thevedicpulse.in',
    phone: biz.phone || 'phone (not configured)',
    whatsapp: biz.whatsapp,
    grievanceOfficer: biz.grievanceOfficer || 'Grievance Officer',
    gstin: biz.gstin,
    sourceCodeUrl: config.sourceCodeUrl,
  };
}

export function AboutPage() {
  const b = useBiz();
  return (
    <PageShell title="About us">
      <p>
        {b.brand} is a Kolkata-based astrology service built on one idea: precise calculations, explained kindly.
        Every chart is calculated with the Swiss Ephemeris, the high-precision astronomical library used by
        professional astrology software, using the Krishnamurti Paddhati (KP) system and Placidus houses. Your report
        is written from those exact calculations in clear, practical language.
      </p>
      <p>
        We never use fear, we never sell remedies, gemstones or pujas, and we always tell you plainly how each report is
        calculated, so you know what you are paying for.
      </p>
      <p>
        Our calculation engine uses the Swiss Ephemeris under the AGPL-3.0 licence
        {b.sourceCodeUrl ? (
          <>
            ; the source code of this website is available here:{' '}
            <a
              href={b.sourceCodeUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="underline text-indigo font-medium break-all"
            >
              {b.sourceCodeUrl}
            </a>
            .
          </>
        ) : (
          '.'
        )}
      </p>
    </PageShell>
  );
}

export function PricingPage() {
  const { config } = useConfig();
  const offer = useOfferState();
  const dates = config.offer?.endsAt ? formatOfferDates(config.offer.endsAt) : null;
  const rows: { id: 'varshphal' | 'love' | 'muhurat' | 'mind' | 'tarot' | 'manifest'; name: string }[] = [
    { id: 'varshphal', name: config.products.varshphal.name },
    { id: 'love', name: config.products.love.name },
    { id: 'muhurat', name: config.products.muhurat.name },
    { id: 'mind', name: config.products.mind.name },
    { id: 'tarot', name: config.products.tarot.name },
    { id: 'manifest', name: config.products.manifest.name },
  ];

  return (
    <PageShell title="Pricing">
      <div className="overflow-x-auto">
        <table className="w-full text-left text-sm border-collapse">
          <thead>
            <tr className="border-b border-night/15 text-muted">
              <th className="py-2.5 pr-3 font-semibold">Report</th>
              <th className="py-2.5 font-semibold">Price</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-night/10">
            {rows.map((r) => {
              const p = offer.getProductPricing(r.id);
              return (
                <tr key={r.id}>
                  <td className="py-3 pr-3 font-medium text-night">{r.name}</td>
                  <td className="py-3">
                    <OfferPrice
                      price={p.price}
                      regularPrice={p.regularPrice}
                      discountPct={p.discountPct}
                      showOffer={p.showOffer}
                      variant="row"
                      loaded={offer.loaded}
                    />
                  </td>
                </tr>
              );
            })}
            <tr>
              <td className="py-3 pr-3 text-night">
                Add-on second report (different product within 7 days of purchase)
              </td>
              <td className="py-3 font-semibold text-indigo">
                {offer.loaded && config.addonPrice > 0 ? `₹${config.addonPrice}` : '₹—'}
              </td>
            </tr>
          </tbody>
        </table>
      </div>
      {dates && (
        <p className="text-sm font-medium text-gold-light">
          Launch offer prices apply until {dates.fullIstLabel}. After that, regular prices apply.
        </p>
      )}
      <p className="text-sm text-muted">
        Prices in INR, inclusive of applicable taxes. One-time payment, no subscription.
      </p>
    </PageShell>
  );
}

export function ContactPage() {
  const b = useBiz();
  return (
    <PageShell title="Contact us">
      <div className="space-y-2 text-sm sm:text-base">
        <p>
          <strong>Business legal name:</strong> {b.legalName}
        </p>
        <p>
          <strong>Address:</strong> {b.address}
        </p>
        <p>
          <strong>Email:</strong>{' '}
          <a href={`mailto:${b.email}`} className="underline text-indigo break-all">
            {b.email}
          </a>
        </p>
        {b.config.business.phone && (
          <p>
            <strong>Phone:</strong> {b.phone}
          </p>
        )}
        <p>
          <strong>Support hours:</strong> Mon–Sat, 10 AM–7 PM IST
        </p>
        {b.config.business.grievanceOfficer && (
          <p>
            <strong>Grievance Officer:</strong> {b.grievanceOfficer}
          </p>
        )}
      </div>
      {b.whatsapp && (
        <div className="pt-2">
          <a
            href={`https://wa.me/${b.whatsapp}`}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex min-h-[48px] px-5 items-center gap-2 rounded-xl bg-emerald-700 text-white font-semibold text-sm"
          >
            <MessageCircle className="w-4 h-4" />
            Message us on WhatsApp
          </a>
        </div>
      )}
    </PageShell>
  );
}

export function TermsPage() {
  const b = useBiz();
  return (
    <PageShell title="Terms and Conditions">
      <p>
        <strong>1. About us:</strong> {b.legalName}, {b.address} (&quot;we&quot;, &quot;us&quot;) operates this
        website and provides personalised astrology reports.
      </p>
      <p>
        <strong>2. Eligibility:</strong> You must be 18 years or older and able to enter a binding contract. Our
        services are not directed at anyone under 18.
      </p>
      <p>
        <strong>3. Our service:</strong> We prepare digital reports based on the birth details you provide, calculated
        with the KP system and written with the help of software. Reports are delivered on screen and as a downloadable
        PDF.
      </p>
      <p>
        <strong>4. Your information:</strong> You are responsible for entering correct details. If you enter a
        partner&apos;s details, you confirm you have their permission. Results depend on the accuracy of the birth time
        and place.
      </p>
      <p>
        <strong>5. Nature of astrology:</strong> Astrology is a traditional system of guidance and self-reflection. We
        do not guarantee any outcome. Reports are not medical, psychological, legal or financial advice; please consult
        a qualified professional for such matters.
      </p>
      <p>
        <strong>6. Prices and payment:</strong> Prices are in Indian Rupees and include applicable taxes. Payments are
        processed securely by Razorpay; we do not store your card, UPI or bank details.
        {b.config.offer?.endsAt && (() => {
          const d = formatOfferDates(b.config.offer.endsAt);
          return d ? ` Launch offer prices apply until ${d.fullIstLabel}. After that, regular prices apply.` : '';
        })()}
      </p>
      <p>
        <strong>7. Delivery:</strong> see our{' '}
        <Link to="/shipping-policy" className="underline text-indigo">
          Shipping &amp; Delivery Policy
        </Link>
        .
      </p>
      <p>
        <strong>8. Cancellations and refunds:</strong> see our{' '}
        <Link to="/refund-policy" className="underline text-indigo">
          Refund &amp; Cancellation Policy
        </Link>
        .
      </p>
      <p>
        <strong>9. Intellectual property:</strong> Reports are for your personal use. You may not resell or publish
        them commercially. Website content and design belong to {b.brand}.
      </p>
      <p>
        <strong>10. Acceptable use:</strong> Do not misuse the website, attempt to access other people&apos;s reports,
        or submit false or harmful content.
      </p>
      <p>
        <strong>11. Limitation of liability:</strong> To the extent permitted by law, our total liability for any
        claim is limited to the amount you paid for the report concerned.
      </p>
      <p>
        <strong>12. Privacy:</strong> see our{' '}
        <Link to="/privacy" className="underline text-indigo">
          Privacy Policy
        </Link>
        .
      </p>
      <p>
        <strong>13. Changes:</strong> We may update these terms; the version on this page applies to new orders.
      </p>
      <p>
        <strong>14. Governing law:</strong> These terms are governed by the laws of India. Courts at Kolkata, West
        Bengal have jurisdiction.
      </p>
      <p>
        <strong>15. Grievance Officer:</strong> {b.grievanceOfficer}, {b.email}, {b.phone}. We acknowledge complaints
        within 48 hours and aim to resolve them within one month.
      </p>
      <p>
        <strong>16. Contact:</strong> {b.email}, {b.phone}, {b.address}.
      </p>
    </PageShell>
  );
}

export function PrivacyPage() {
  const b = useBiz();
  return (
    <PageShell title="Privacy Policy">
      <p>
        <strong>Who we are:</strong> {b.legalName}, {b.address}, {b.email}.
      </p>
      <p>
        <strong>What we collect:</strong> your name, email, mobile number, date/time/place of birth and, for
        compatibility reports, the details you give about your partner; order and payment references (payment ID,
        amount, status) — card, UPI and bank details are handled only by Razorpay; technical data such as IP address,
        device and browser type; cookies and similar technologies including the Meta Pixel for measuring our
        advertising and Microsoft Clarity, which records anonymised page interactions (clicks, scrolling) on our public
        pages to help us improve them; Clarity masks form fields and is not used on your report page.
      </p>
      <p>
        <strong>Why we use it:</strong> to calculate and deliver your report, to verify payments and prevent fraud, to
        provide support, to send your report link by email, to measure and improve our ads and service, and to meet
        legal and tax obligations.
      </p>
      <p>
        <strong>Our consent basis:</strong> we process your personal data with your consent, which you give when you
        submit the form; you may withdraw consent at any time by writing to {b.email} (this does not affect processing
        already done).
      </p>
      <p>
        <strong>Who we share it with (only as needed):</strong> Razorpay (payments), Google Cloud / Firebase (secure
        database), Google Gemini API (report writing — we send the calculated chart data, first name and birth city
        only, never your contact details), Vercel (hosting), Meta Platforms (ad measurement: hashed email/phone and
        purchase event), Resend (email delivery). We never sell your data.
      </p>
      <p>
        <strong>Where it is stored:</strong> with these providers, who may store data in India or abroad with
        appropriate safeguards.
      </p>
      <p>
        <strong>How long we keep it:</strong> order and invoice records for as long as tax laws require (generally up
        to 8 years); birth details and report content until you ask us to delete them, or 3 years after your last
        order, whichever is earlier.
      </p>
      <p>
        <strong>Your rights under the Digital Personal Data Protection Act, 2023:</strong> access a summary of your
        data, correction, completion, updating and erasure, grievance redressal, and nominating a person to exercise your
        rights. Write to our Grievance Officer {b.grievanceOfficer} at {b.email}; we aim to respond within 7 days. You
        may also approach the Data Protection Board of India.
      </p>
      <p>
        <strong>Children:</strong> our services are only for people aged 18 or over.
      </p>
      <p>
        <strong>Security:</strong> encrypted connections (HTTPS), access-controlled database and secret keys kept on the
        server.
      </p>
      <p>
        <strong>Changes:</strong> we will post any update on this page with a new date.
      </p>
    </PageShell>
  );
}

export function RefundPolicyPage() {
  const b = useBiz();
  return (
    <PageShell title="Refund & Cancellation Policy">
      <p>
        Our reports are digital and are created instantly after payment. You are eligible for a full refund if: (a) your
        payment succeeded but your report was not delivered within 24 hours and we could not fix it; (b) you were
        charged twice for the same order; or (c) a technical fault on our side made the report unusable. Refunds are not
        available after a report has been delivered if you simply change your mind.
      </p>
      <p>
        <strong>Wrong birth details:</strong> if you entered a wrong date, time or place, write to {b.email} within 48
        hours of purchase and we will prepare a corrected report once, free of charge.
      </p>
      <p>
        <strong>Cancellation:</strong> you may cancel an order that has been paid but not yet delivered by writing to
        us; we will refund it in full.
      </p>
      <p>
        <strong>How refunds work:</strong> approved refunds are initiated within 3 working days to the original payment
        method and usually reach your account within 5–7 working days, depending on your bank.
      </p>
      <p>
        Contact: {b.email} · {b.phone}.
      </p>
    </PageShell>
  );
}

export function ShippingPolicyPage() {
  const b = useBiz();
  return (
    <PageShell title="Shipping & Delivery Policy">
      <p>
        All our products are digital. No physical item is shipped and there are no shipping charges. Your report appears
        on screen right after payment, usually within 2 minutes, and can be downloaded as a PDF. We also email you a
        permanent link. If you cannot see your report within 24 hours, use{' '}
        <Link to="/find-report" className="underline text-indigo">
          Find my report
        </Link>{' '}
        or contact {b.email} / {b.phone} and we will deliver it or refund you.
      </p>
    </PageShell>
  );
}

export function DisclaimerPage() {
  return (
    <PageShell title="Disclaimer">
      <p>
        Astrology is traditional knowledge offered for guidance and reflection. Calculations on this website are precise,
        but interpretations are general and outcomes are not guaranteed. Do not use our reports to make medical, legal,
        financial or safety decisions; consult a qualified professional.
      </p>
      <p>
        We do not sell remedies, gemstones, yantras or pujas. Guna Milan scores can differ slightly between providers
        because traditional tables vary. Muhurat timings follow common panchang rules; family traditions may differ —
        for marriage and griha pravesh, please confirm with your family pandit.
      </p>
    </PageShell>
  );
}

export function NotFoundPage() {
  const { config } = useConfig();
  const { t } = useI18n();
  return (
    <div className="max-w-xl mx-auto px-4 py-14 text-center space-y-6">
      <div className="vp-glass-card rounded-2xl p-8 space-y-4">
        <h1 className="font-display text-4xl font-semibold text-night">{t('notFound.title')}</h1>
        <p className="text-sm text-muted">{t('notFound.body')}</p>
        <div className="flex flex-col sm:flex-row gap-3 pt-2 justify-center">
          <Link
            to="/varshphal"
            className="min-h-[48px] px-4 py-2 rounded-xl bg-sky text-night font-semibold text-sm text-center inline-flex items-center justify-center"
          >
            Varshphal {config.forecastYear} — ₹{config.products.varshphal.price}
          </Link>
          <Link
            to="/love"
            className="min-h-[48px] px-4 py-2 rounded-xl bg-rose text-night font-semibold text-sm text-center inline-flex items-center justify-center"
          >
            Love Match — ₹{config.products.love.price}
          </Link>
          <Link
            to="/muhurat"
            className="min-h-[48px] px-4 py-2 rounded-xl bg-sage text-night font-semibold text-sm text-center inline-flex items-center justify-center"
          >
            Shubh Muhurat — ₹{config.products.muhurat.price}
          </Link>
        </div>
        <div className="pt-2 flex items-center justify-center gap-4 text-sm">
          <Link to="/" className="font-semibold text-indigo underline">
            {t('notFound.goHome')}
          </Link>
          <span className="text-muted">·</span>
          <Link to="/sitemap" className="font-semibold text-gold-light underline">
            Sitemap
          </Link>
        </div>
      </div>
    </div>
  );
}
