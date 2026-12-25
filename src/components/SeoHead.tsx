import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import seoData from '../seo/seoData.json';
import hn from '../i18n/hn.json';
import evergreen from '../seo/evergreenContent.hn.json';
import { useConfig } from '../context/ConfigContext';

const DEFAULT_SITE_URL = 'https://www.thevedicpulse.in';
const SUPPORT_EMAIL = 'support@thevedicpulse.in';

type SeoPage = (typeof seoData.pages)[number] & {
  faq?: { q: string; a: string }[];
  useHomeFaq?: boolean;
  guideSlug?: string;
  product?: {
    id: string;
    name: string;
    price: string;
    currency: string;
    availability: string;
    category: string;
  };
};

function upsertMeta(attr: 'name' | 'property', key: string, content: string) {
  let el = document.head.querySelector<HTMLMetaElement>(`meta[${attr}="${key}"]`);
  if (!el) {
    el = document.createElement('meta');
    el.setAttribute(attr, key);
    document.head.appendChild(el);
  }
  el.setAttribute('content', content);
}

function upsertCanonical(href: string) {
  let el = document.head.querySelector<HTMLLinkElement>('link[rel="canonical"]');
  if (!el) {
    el = document.createElement('link');
    el.setAttribute('rel', 'canonical');
    document.head.appendChild(el);
  }
  el.setAttribute('href', href);
}

function upsertJsonLd(items: Record<string, unknown>[]) {
  document.head.querySelectorAll('script[type="application/ld+json"][data-vp-seo]').forEach((n) => n.remove());
  for (const data of items) {
    const s = document.createElement('script');
    s.type = 'application/ld+json';
    s.setAttribute('data-vp-seo', '1');
    s.textContent = JSON.stringify(data);
    document.head.appendChild(s);
  }
}

export function isNoindexPath(pathname: string): boolean {
  const clean = pathname.replace(/\/+$/, '') || '/';
  return seoData.noindexPrefixes.some((p) => clean === p || clean.startsWith(`${p}/`));
}

export function SeoHead() {
  const { pathname } = useLocation();
  const { config } = useConfig();

  useEffect(() => {
    const cleanPath = pathname.replace(/\/+$/, '') || '/';
    const cfgUrl = config.siteUrl?.trim().replace(/\/$/, '');
    const isLocalCfg = !cfgUrl || /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/i.test(cfgUrl);
    const siteUrl = (
      (!isLocalCfg ? cfgUrl : '') ||
      seoData.defaultSiteUrl ||
      DEFAULT_SITE_URL
    ).replace(/\/$/, '');
    const page = (seoData.pages as SeoPage[]).find((p) => p.path === (cleanPath === '/mind' ? '/' : cleanPath));
    const noindex = isNoindexPath(cleanPath) || !page;

    if (noindex) {
      upsertMeta('name', 'robots', 'noindex,nofollow');
      if (cleanPath === '/reports') {
        document.title = 'All Reports | The Vedic Pulse';
      } else if (cleanPath.startsWith('/report')) {
        document.title = 'Your Report | The Vedic Pulse';
      } else if (cleanPath === '/find-report') {
        document.title = 'Find My Report | The Vedic Pulse';
      } else if (cleanPath.startsWith('/sample')) {
        document.title = 'Sample Report | The Vedic Pulse';
      } else if (cleanPath === '/admin') {
        document.title = 'Admin | The Vedic Pulse';
      } else {
        document.title = 'Page Not Found | The Vedic Pulse';
      }
      upsertJsonLd([]);
      return;
    }

    const canonical = `${siteUrl}${page.path === '/' ? '/' : page.path}`;
    const ogImage = `${siteUrl}/og-him.png`;
    document.title = page.title;
    upsertMeta('name', 'description', page.description);
    upsertMeta('name', 'robots', 'index,follow');
    upsertCanonical(canonical);
    upsertMeta('property', 'og:title', page.title);
    upsertMeta('property', 'og:description', page.description);
    upsertMeta('property', 'og:url', canonical);
    upsertMeta('property', 'og:image', ogImage);
    upsertMeta('property', 'og:locale', seoData.locale);
    upsertMeta('property', 'og:site_name', seoData.brand);
    upsertMeta('property', 'og:type', page.product ? 'product' : 'website');
    upsertMeta('name', 'twitter:title', page.title);
    upsertMeta('name', 'twitter:description', page.description);
    upsertMeta('name', 'twitter:image', ogImage);

    const schemas: Record<string, unknown>[] = [];
    if (page.type === 'home') {
      schemas.push(
        {
          '@context': 'https://schema.org',
          '@type': 'Organization',
          name: seoData.brand,
          url: siteUrl,
          logo: `${siteUrl}/icon-512.png`,
          email: config.business.email || SUPPORT_EMAIL,
          address: {
            '@type': 'PostalAddress',
            addressLocality: 'Kolkata',
            addressRegion: 'West Bengal',
            addressCountry: 'IN',
          },
        },
        {
          '@context': 'https://schema.org',
          '@type': 'WebSite',
          name: seoData.brand,
          url: siteUrl,
          inLanguage: 'hi-Latn',
        },
      );
    }

    if (page.product) {
      schemas.push({
        '@context': 'https://schema.org',
        '@type': 'Product',
        name: page.product.name,
        description: page.description,
        image: ogImage,
        category: page.product.category,
        brand: {
          '@type': 'Brand',
          name: seoData.brand,
        },
        offers: {
          '@type': 'Offer',
          url: canonical,
          priceCurrency: page.product.currency,
          price: page.product.price,
          availability: page.product.availability,
        },
      });
    }

    if (page.path !== '/') {
      schemas.push({
        '@context': 'https://schema.org',
        '@type': 'BreadcrumbList',
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: 'Home', item: `${siteUrl}/` },
          { '@type': 'ListItem', position: 2, name: page.breadcrumbLabel, item: canonical },
        ],
      });
    }

    const guideFaq =
      page.guideSlug
        ? (evergreen.guides as Record<string, { faq?: { q: string; a: string }[] }>)[page.guideSlug]?.faq
        : undefined;
    const faqs = page.useHomeFaq ? hn.home.faq : page.faq ?? guideFaq;
    if (faqs && faqs.length > 0) {
      schemas.push({
        '@context': 'https://schema.org',
        '@type': 'FAQPage',
        mainEntity: faqs.map((item) => ({
          '@type': 'Question',
          name: item.q,
          acceptedAnswer: {
            '@type': 'Answer',
            text: item.a,
          },
        })),
      });
    }

    upsertJsonLd(schemas);
  }, [pathname, config.siteUrl, config.business.email]);

  return null;
}
