import { Link } from 'react-router-dom';
import { ChevronRight } from 'lucide-react';
import { GoldDivider } from '../components/CosmicUi';

const GROUPS = [
  {
    title: 'KP Astrology Reports',
    links: [
      { to: '/', label: 'Home' },
      { to: '/varshphal', label: 'Varshphal 2027 Report — ₹12' },
      { to: '/love', label: 'Love Compatibility & 36 Guna Milan — ₹12' },
      { to: '/tarot', label: 'Tarot Reading — 6 Card Spread' },
      { to: '/manifest', label: '21-Day Manifestation Plan' },
      { to: '/muhurat', label: 'Personal Shubh Muhurat Finder — ₹21' },
    ],
  },
  {
    title: '2027 Shubh Muhurat Calendars',
    links: [
      { to: '/griha-pravesh-muhurat-2027', label: 'Griha Pravesh Muhurat 2027' },
      { to: '/gaadi-kharidne-ka-shubh-muhurat-2027', label: 'Vehicle Purchase Muhurat 2027' },
      { to: '/business-shuru-karne-ka-muhurat-2027', label: 'Business Opening Muhurat 2027' },
      { to: '/shaadi-muhurat-2027', label: 'Wedding Muhurat 2027' },
      { to: '/sagai-engagement-muhurat-2027', label: 'Sagai & Engagement Muhurat 2027' },
      { to: '/kharmas-chaturmas-2027-dates', label: 'Kharmas, Chaturmas, Guru & Shukra Asta 2027 Dates' },
    ],
  },
  {
    title: 'Astrology Guides (Hinglish)',
    links: [
      { to: '/varshphal-2027', label: 'What Is Varshphal 2027?' },
      { to: '/guna-milan-kya-hai', label: 'What Is Guna Milan? (36 Gunas & 8 Kootas)' },
      { to: '/love-compatibility-by-date-of-birth', label: 'Love Compatibility by Date of Birth' },
      { to: '/kp-astrology-kya-hai', label: 'What Is KP Astrology? (Sub-Lord & Placidus)' },
    ],
  },
  {
    title: 'About & Policies',
    links: [
      { to: '/about', label: 'About Us' },
      { to: '/pricing', label: 'Pricing' },
      { to: '/contact', label: 'Contact Us' },
      { to: '/terms', label: 'Terms & Conditions' },
      { to: '/privacy', label: 'Privacy Policy' },
      { to: '/refund-policy', label: 'Refund & Cancellation Policy' },
      { to: '/shipping-policy', label: 'Shipping & Delivery Policy' },
      { to: '/disclaimer', label: 'Disclaimer' },
    ],
  },
];

export default function SitemapPage() {
  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 py-8 sm:py-12 space-y-6 min-w-0">
      <nav aria-label="Breadcrumb" className="text-sm text-muted flex flex-wrap items-center gap-1.5">
        <Link to="/" className="hover:text-gold-light underline-offset-4 hover:underline">Home</Link>
        <span>/</span>
        <span className="text-cosmic-text">Sitemap</span>
      </nav>

      <article className="vp-glass-card rounded-2xl p-5 sm:p-8 space-y-6 min-w-0">
        <header className="space-y-2.5">
          <h1
            className="font-display font-semibold text-cosmic-text leading-tight"
            style={{ fontSize: 'clamp(28px, 6vw, 42px)' }}
          >
            Sitemap — All Pages on The Vedic Pulse
          </h1>
          <p className="text-sm sm:text-base text-muted">
            Find every reading, 2027 muhurat calendar, astrology guide and policy page here in one place.
          </p>
          <GoldDivider />
        </header>

        <div className="space-y-6">
          {GROUPS.map((group) => (
            <section key={group.title} className="space-y-2.5">
              <h2 className="font-display text-2xl font-semibold text-gold-light">{group.title}</h2>
              <ul className="space-y-2 text-sm sm:text-base">
                {group.links.map((link) => (
                  <li key={link.to}>
                    <Link
                      to={link.to}
                      className="inline-flex items-center gap-1.5 text-cosmic-text/95 hover:text-gold-light underline-offset-4 hover:underline"
                    >
                      <ChevronRight className="w-4 h-4 text-gold shrink-0" />
                      <span>{link.label}</span>
                    </Link>
                  </li>
                ))}
              </ul>
            </section>
          ))}
        </div>
      </article>
    </div>
  );
}
