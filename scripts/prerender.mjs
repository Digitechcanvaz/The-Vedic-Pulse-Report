import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const DIST = path.join(ROOT, 'dist');
const PUBLIC = path.join(ROOT, 'public');

const seoData = JSON.parse(fs.readFileSync(path.join(ROOT, 'src/seo/seoData.json'), 'utf8'));
const en = JSON.parse(fs.readFileSync(path.join(ROOT, 'src/i18n/en.json'), 'utf8'));
const heroes = JSON.parse(fs.readFileSync(path.join(ROOT, 'src/seo/heroes.json'), 'utf8'));
const evergreen = JSON.parse(fs.readFileSync(path.join(ROOT, 'src/seo/evergreenContent.json'), 'utf8'));

const DEFAULT_SITE_URL = 'https://www.thevedicpulse.in';
const SITE_URL = (process.env.SITE_URL || seoData.defaultSiteUrl || DEFAULT_SITE_URL).trim().replace(/\/$/, '');
const SUPPORT_EMAIL = 'support@thevedicpulse.in';
const todayIst = new Date(Date.now() + 330 * 60000).toISOString().slice(0, 10);

function esc(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function resolvePageData(page) {
  if (page.type === 'guide' && page.guideSlug) {
    const g = evergreen.guides[page.guideSlug];
    if (g) {
      return {
        ...page,
        h1: g.h1,
        intro: g.intro,
        sections: g.sections,
        faq: g.faq,
        kootaTable: g.kootaTable,
        ctaTo: g.ctaTo,
        ctaLabel: g.ctaLabel,
        updatedOn: g.updatedOn,
      };
    }
  }
  if ((page.type === 'muhurat_calendar' || page.type === 'blocked_calendar') && page.dataFile) {
    const dataPath = path.join(ROOT, 'src/data/seo', page.dataFile);
    if (fs.existsSync(dataPath)) {
      return { ...page, dataset: JSON.parse(fs.readFileSync(dataPath, 'utf8')) };
    }
  }
  return page;
}

function buildSchemas(page, canonical, ogImage) {
  const schemas = [];

  if (page.type === 'home') {
    schemas.push(
      {
        '@context': 'https://schema.org',
        '@type': 'Organization',
        name: seoData.brand,
        url: SITE_URL,
        logo: `${SITE_URL}/icon-512.png`,
        email: SUPPORT_EMAIL,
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
        url: SITE_URL,
        inLanguage: 'en-IN',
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
        { '@type': 'ListItem', position: 1, name: 'Home', item: `${SITE_URL}/` },
        { '@type': 'ListItem', position: 2, name: page.breadcrumbLabel, item: canonical },
      ],
    });
  }

  const faqs = page.useHomeFaq ? en.home.faq : page.faq;
  if (Array.isArray(faqs) && faqs.length > 0) {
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

  return schemas;
}

// First screen for the two ad landing pages: the real design with a working button, visible before the app has loaded.
const HERO = {
  '/manifest': {
    wrap: 'min-height:78vh', stage: 'mnf-stage mnf-dawn', h1: "21 days for what your heart wants",
    sub: "Write one wish. We turn it into a personal 21-day manifestation plan that fits your wish, your time and your mood. Just 5 to 20 minutes a day.",
    cta: "Make my plan", btn: 'mnf-cta w-full min-h-[56px] rounded-full px-6 text-lg font-bold max-w-sm mx-auto flex items-center justify-center', note: "First 3 days free, in full",
  },
  '/': {
    wrap: 'background:radial-gradient(120% 80% at 50% 0%, rgba(236,72,153,.34), rgba(190,24,93,.18) 45%, transparent 75%)',
    h1: 'Secretly find out — <span class="bg-gradient-to-r from-pink-300 via-rose-300 to-gold-light bg-clip-text text-transparent">what is he really thinking about you?</span>',
    sub: 'Waiting for his text? Trying to understand his silence? Your own birth chart shows the hidden signals of love, attraction and connection.',
    cta: 'Reveal it now', btn: 'vp-cta-love w-full min-h-[54px] rounded-2xl font-semibold text-lg max-w-sm mx-auto flex items-center justify-center', note: '2 minutes · completely private · instant result',
  },
  '/tarot': {
    wrap: '', h1: 'Hold one question in your heart. Pick 6 cards.', stage: 'trt-stage',
    sub: 'What does he feel? Will he call? What comes next for you? Choose the cards with your own hand and see what the tarot says.',
    cta: 'Pick your cards', btn: 'trt-cta w-full min-h-[56px] rounded-full px-6 text-lg font-bold max-w-sm mx-auto flex items-center justify-center', note: 'First 3 cards and their readings are free',
  },
};
/** Swaps the first screen into the visitor's language before it is seen, if the link (?lang=mr) or an earlier choice asks for one. */
function heroSwap(pagePath) {
  const data = Object.fromEntries(Object.entries(heroes).map(([l, h]) => [l, h[pagePath]]));
  return `<script>(function(){try{var d=${JSON.stringify(data).replace(/</g, '\\u003c')},l=new URLSearchParams(location.search).get('lang');if(!d[l]&&l!=='en'){l=JSON.parse(localStorage.getItem('vp_lang2')||'null')}var x=d[l];if(!x)return;document.documentElement.lang=l==='hn'?'hi-Latn':l;var r=document.getElementById('vp-hero'),h=r.querySelector('h1'),s=h.querySelector('span'),p=r.querySelectorAll('p');if(s){h.firstChild.nodeValue=x[0]+' ';s.textContent=x[1]}else{h.textContent=x[1]}p[0].textContent=x[2];r.querySelector('button').textContent=x[3];p[1].textContent=x[4]}catch(e){}})()</script>`;
}
function heroHtml(h, pagePath) {
  return `<header style="display:flex;align-items:center;min-height:56px;padding:0 16px;border-bottom:1px solid rgba(244,241,255,.1)"><a href="/" class="font-display" style="color:#F4F1FF;text-decoration:none;font-weight:600;font-size:18px">The Vedic Pulse</a></header>
  <section id="vp-hero" class="${h.stage || ''}" style="${h.wrap}"><div class="max-w-[640px] mx-auto px-5 pt-10 pb-10 text-center space-y-5 text-cosmic-text">
    <h1 class="font-display font-semibold leading-[1.1] text-[2.15rem] sm:text-5xl">${h.h1}</h1>
    <p class="text-base sm:text-lg text-cosmic-text/85">${esc(h.sub)}</p>
    <button type="button" class="${h.btn}" onclick="window.__vpStart=true;this.textContent+=' …'">${esc(h.cta)}</button>
    <p class="text-sm text-muted">${esc(h.note)}</p>
  </div></section>${heroSwap(pagePath)}`;
}

function buildStaticBody(page) {
  const hero = HERO[page.path];
  const faqs = page.useHomeFaq ? en.home.faq : page.faq;
  const navLinks = [
    { href: '/', label: 'Home' },
    { href: '/varshphal', label: 'Varshphal 2027' },
    { href: '/tarot', label: 'Tarot Reading' },
    { href: '/manifest', label: '21-Day Manifestation Plan' },
    { href: '/love', label: 'Love Compatibility' },
    { href: '/muhurat', label: 'Shubh Muhurat' },
    { href: '/griha-pravesh-muhurat-2027', label: 'Griha Pravesh Muhurat 2027' },
    { href: '/gaadi-kharidne-ka-shubh-muhurat-2027', label: 'Vehicle Muhurat 2027' },
    { href: '/business-shuru-karne-ka-muhurat-2027', label: 'Business Muhurat 2027' },
    { href: '/shaadi-muhurat-2027', label: 'Wedding Muhurat 2027' },
    { href: '/sagai-engagement-muhurat-2027', label: 'Engagement Muhurat 2027' },
    { href: '/kharmas-chaturmas-2027-dates', label: 'Kharmas & Chaturmas 2027' },
    { href: '/varshphal-2027', label: 'Varshphal 2027 Guide' },
    { href: '/guna-milan-kya-hai', label: 'What Is Guna Milan?' },
    { href: '/love-compatibility-by-date-of-birth', label: 'Love Compatibility by DOB' },
    { href: '/kp-astrology-kya-hai', label: 'What Is KP Astrology?' },
    { href: '/about', label: 'About Us' },
    { href: '/pricing', label: 'Pricing' },
    { href: '/contact', label: 'Contact Us' },
    { href: '/terms', label: 'Terms' },
    { href: '/privacy', label: 'Privacy Policy' },
    { href: '/refund-policy', label: 'Refund Policy' },
    { href: '/shipping-policy', label: 'Shipping & Delivery' },
    { href: '/disclaimer', label: 'Disclaimer' },
    { href: '/sitemap', label: 'Sitemap' },
  ];

  const sectionsHtml = (page.sections || [])
    .map((sec) => {
      const pHtml = (sec.paragraphs || []).map((p) => `<p>${esc(p)}</p>`).join('\n      ');
      const bHtml = Array.isArray(sec.bullets) && sec.bullets.length
        ? `<ul>\n        ${sec.bullets.map((b) => `<li>${esc(b)}</li>`).join('\n        ')}\n      </ul>`
        : '';
      return `<section>\n      <h2>${esc(sec.h2)}</h2>\n      ${pHtml}\n      ${bHtml}\n    </section>`;
    })
    .join('\n    ');

  const kootaTableHtml = Array.isArray(page.kootaTable)
    ? `<section>
      <h2>8 Kootas &amp; 36 Points Table</h2>
      <table>
        <thead><tr><th>Koota</th><th>Max Points</th><th>Focus</th></tr></thead>
        <tbody>
          ${page.kootaTable.map((k) => `<tr><td>${esc(k.koota)}</td><td>${esc(k.points)}</td><td>${esc(k.focus)}</td></tr>`).join('\n          ')}
          <tr><td>Total</td><td>36</td><td>18+ traditional minimum</td></tr>
        </tbody>
      </table>
    </section>`
    : '';

  const pricingTableHtml = page.type === 'pricing'
    ? `<section>
      <h2>Report Pricing (INR)</h2>
      <table>
        <thead><tr><th>Report</th><th>Price</th></tr></thead>
        <tbody>
          <tr><td>Varshphal 2027 — KP Year Ahead</td><td>₹12</td></tr>
          <tr><td>Love Compatibility Report (KP + 36 Guna Milan)</td><td>₹12</td></tr>
          <tr><td>Personal Shubh Muhurat Finder</td><td>₹21</td></tr>
          <tr><td>Partner Mind Reading</td><td>₹21</td></tr>
          <tr><td>Tarot Reading — 6 Card Spread (first 3 cards free)</td><td>₹99</td></tr>
          <tr><td>21-Day Manifestation Plan (first 3 days free)</td><td>₹33</td></tr>
          <tr><td>Add-on second report (within 7 days)</td><td>₹12</td></tr>
        </tbody>
      </table>
    </section>`
    : '';

  let calendarHtml = '';
  if (page.type === 'muhurat_calendar' && page.dataset) {
    const d = page.dataset;
    const notice = `<p>Timings are for New Delhi; other cities differ by a few minutes. For your own city and your own birth chart, get the Personal Shubh Muhurat report.</p>
    <p>Calculated with Lahiri ayanamsa using Swiss Ephemeris.</p>
    <p>Last updated: ${esc(d.updatedOn)} · Total ${esc(d.totalDates)} shubh dates in ${esc(d.year)}</p>`;
    const months = (d.months || [])
      .map((m) => {
        if (!m.dates || m.dates.length === 0) {
          return `<section><h2>${esc(m.label)}</h2><p>There is no general auspicious muhurat this month.</p></section>`;
        }
        const rows = m.dates
          .map(
            (r) =>
              `<tr><td>${esc(r.dateLabel)}</td><td>${esc(r.weekday)}</td><td>${esc(r.windowLabel)}</td><td>${esc(r.tithi)}</td><td>${esc(r.nakshatra)}</td><td>${esc(r.noteEn)}</td></tr>`,
          )
          .join('\n          ');
        return `<section>
      <h2>${esc(m.label)}</h2>
      <table>
        <thead><tr><th>Date</th><th>Day</th><th>Best Window</th><th>Tithi</th><th>Nakshatra</th><th>Note</th></tr></thead>
        <tbody>
          ${rows}
        </tbody>
      </table>
    </section>`;
      })
      .join('\n    ');
    calendarHtml = `${notice}\n    ${months}`;
  } else if (page.type === 'blocked_calendar' && page.dataset) {
    const d = page.dataset;
    const notice = `<p>Timings are for New Delhi; other cities differ by a few minutes. For your own city and your own birth chart, get the Personal Shubh Muhurat report.</p>
    <p>Calculated with Lahiri ayanamsa using Swiss Ephemeris.</p>
    <p>Last updated: ${esc(d.updatedOn)} · There is no Adhik Maas in 2027.</p>`;
    const rows = (d.periods || [])
      .map(
        (p) =>
          `<tr><td>${esc(p.titleEn)}</td><td>${esc(p.fromLabel)}</td><td>${esc(p.toLabel)}</td><td>${esc(p.days)}</td><td>${esc(p.noteEn)}</td></tr>`,
      )
      .join('\n          ');
    calendarHtml = `${notice}
    <section>
      <h2>2027 Blocked Panchang Periods</h2>
      <table>
        <thead><tr><th>Period</th><th>Start</th><th>End</th><th>Days</th><th>Note</th></tr></thead>
        <tbody>
          ${rows}
        </tbody>
      </table>
    </section>`;
  }

  const faqHtml = Array.isArray(faqs) && faqs.length
    ? `<section>\n      <h2>Frequently asked questions</h2>\n      ${faqs
        .map((f) => `<article>\n        <h3>${esc(f.q)}</h3>\n        <p>${esc(f.a)}</p>\n      </article>`)
        .join('\n      ')}\n    </section>`
    : '';

  const productCtaHtml = page.product
    ? `<p><a href="${esc(page.path)}">Get your ${esc(page.breadcrumbLabel)} report — ₹${esc(page.product.price)}</a></p>`
    : page.ctaTo
      ? `<p><a href="${esc(page.ctaTo)}">${esc(page.ctaLabel)}</a></p>`
      : page.type === 'muhurat_calendar' || page.type === 'blocked_calendar'
        ? `<p><a href="/muhurat">Get your Personal Shubh Muhurat report — ₹21</a></p>`
        : `<nav aria-label="Primary reports">
      <a href="/varshphal">Varshphal 2027 Report</a> ·
      <a href="/love">Love Compatibility &amp; 36 Guna Milan</a> ·
      <a href="/muhurat">Personal Shubh Muhurat Finder</a>
    </nav>`;

  const footerLinksHtml = navLinks
    .map((l) => `<a href="${esc(l.href)}">${esc(l.label)}</a>`)
    .join(' · ');

  return `${hero ? heroHtml(hero, page.path) : ''}<div style="max-width:960px;margin:0 auto;padding:24px 16px;color:#F4F1FF;background:#07061A;font-family:system-ui,-apple-system,sans-serif;line-height:1.6">
  ${hero ? '' : `<header style="margin-bottom:24px"><a href="/" style="color:#FFE3A3;text-decoration:none;font-weight:600;font-size:20px">${esc(seoData.brand)}</a></header>`}
  <main>
    ${hero ? '' : `<h1>${esc(page.h1)}</h1>
    <p>${esc(page.intro)}</p>
    ${productCtaHtml}`}
    ${calendarHtml}
    ${kootaTableHtml}
    ${sectionsHtml}
    ${pricingTableHtml}
    ${faqHtml}
  </main>
  <footer style="margin-top:32px;padding-top:16px;border-top:1px solid rgba(244,241,255,0.16);font-size:14px">
    <p>${footerLinksHtml}</p>
    <p>© ${new Date().getFullYear()} ${esc(seoData.brand)} · Kolkata, West Bengal, India · <a href="mailto:${SUPPORT_EMAIL}">${SUPPORT_EMAIL}</a></p>
  </footer>
</div>`;
}

function replaceTag(html, regex, replacement) {
  if (regex.test(html)) return html.replace(regex, replacement);
  return html.replace('</head>', `  ${replacement}\n  </head>`);
}

function injectPageHtml(baseHtml, rawPage) {
  const page = resolvePageData(rawPage);
  const canonical = `${SITE_URL}${page.path === '/' ? '/' : page.path}`;
  const ogImage = `${SITE_URL}/og-her.png`;
  const schemas = buildSchemas(page, canonical, ogImage);

  let html = baseHtml;
  html = replaceTag(html, /<title>[\s\S]*?<\/title>/i, `<title>${esc(page.title)}</title>`);
  html = replaceTag(
    html,
    /<meta\s+name="description"[^>]*>/i,
    `<meta name="description" content="${esc(page.description)}" />`,
  );
  html = replaceTag(
    html,
    /<meta\s+name="robots"[^>]*>/i,
    `<meta name="robots" content="index,follow" />`,
  );
  html = replaceTag(
    html,
    /<link\s+rel="canonical"[^>]*>/i,
    `<link rel="canonical" href="${esc(canonical)}" />`,
  );
  html = replaceTag(
    html,
    /<meta\s+property="og:title"[^>]*>/i,
    `<meta property="og:title" content="${esc(page.title)}" />`,
  );
  html = replaceTag(
    html,
    /<meta\s+property="og:description"[^>]*>/i,
    `<meta property="og:description" content="${esc(page.description)}" />`,
  );
  html = replaceTag(
    html,
    /<meta\s+property="og:url"[^>]*>/i,
    `<meta property="og:url" content="${esc(canonical)}" />`,
  );
  html = replaceTag(
    html,
    /<meta\s+property="og:image"[^>]*>/i,
    `<meta property="og:image" content="${esc(ogImage)}" />`,
  );
  html = replaceTag(
    html,
    /<meta\s+property="og:locale"[^>]*>/i,
    `<meta property="og:locale" content="${esc(seoData.locale)}" />`,
  );
  html = replaceTag(
    html,
    /<meta\s+property="og:type"[^>]*>/i,
    `<meta property="og:type" content="${page.product ? 'product' : 'website'}" />`,
  );
  html = replaceTag(
    html,
    /<meta\s+name="twitter:title"[^>]*>/i,
    `<meta name="twitter:title" content="${esc(page.title)}" />`,
  );
  html = replaceTag(
    html,
    /<meta\s+name="twitter:description"[^>]*>/i,
    `<meta name="twitter:description" content="${esc(page.description)}" />`,
  );
  html = replaceTag(
    html,
    /<meta\s+name="twitter:image"[^>]*>/i,
    `<meta name="twitter:image" content="${esc(ogImage)}" />`,
  );

  html = html.replace(/\s*<script\s+type="application\/ld\+json"[^>]*>[\s\S]*?<\/script>/gi, '');
  const jsonLdTags = schemas
    .map((s) => `  <script type="application/ld+json" data-vp-seo="1">${JSON.stringify(s)}</script>`)
    .join('\n');
  html = html.replace('</head>', `${jsonLdTags}\n  </head>`);

  if (page.path === '/manifest') {
    const chunks = fs.readdirSync(path.join(DIST, 'assets')).filter((f) => /^(ManifestPage|TarotPage|PlanCover)-.*\.js$/.test(f));
    html = html.replace('</head>', `${chunks.map((f) => `    <link rel="modulepreload" href="/assets/${f}" />`).join('\n')}\n  </head>`);
  }
  if (page.path === '/tarot') {
    // Fetch the page's own code at the same time as the app, not after it.
    const chunks = fs.readdirSync(path.join(DIST, 'assets')).filter((f) => /^Tarot(Page|Card)-.*\.js$/.test(f));
    html = html.replace('</head>', `${chunks.map((f) => `    <link rel="modulepreload" href="/assets/${f}" />`).join('\n')}\n  </head>`);
  }
  const body = buildStaticBody(page);
  html = html.replace('<div id="root"></div>', `<div id="root">${body}</div>`);
  return html;
}

function writeRobotsAndSitemap() {
  const robots = [
    'User-agent: *',
    'Allow: /',
    'Disallow: /report',
    'Disallow: /report/',
    'Disallow: /find-report',
    'Disallow: /admin',
    'Disallow: /sample/',
    'Disallow: /api/',
    'Disallow: /payment',
    'Disallow: /success',
    'Disallow: /thank-you',
    '',
    `Sitemap: ${SITE_URL}/sitemap.xml`,
    '',
  ].join('\n');

  const urls = seoData.pages
    .map((p) => {
      const loc = `${SITE_URL}${p.path === '/' ? '/' : p.path}`;
      return [
        '  <url>',
        `    <loc>${esc(loc)}</loc>`,
        `    <lastmod>${todayIst}</lastmod>`,
        `    <changefreq>${p.changefreq || 'monthly'}</changefreq>`,
        `    <priority>${p.priority || '0.5'}</priority>`,
        '  </url>',
      ].join('\n');
    })
    .join('\n');

  const sitemap = [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
    urls,
    '</urlset>',
    '',
  ].join('\n');

  fs.mkdirSync(PUBLIC, { recursive: true });
  fs.writeFileSync(path.join(PUBLIC, 'robots.txt'), robots, 'utf8');
  fs.writeFileSync(path.join(PUBLIC, 'sitemap.xml'), sitemap, 'utf8');
  fs.writeFileSync(path.join(DIST, 'robots.txt'), robots, 'utf8');
  fs.writeFileSync(path.join(DIST, 'sitemap.xml'), sitemap, 'utf8');
}

function main() {
  const templatePath = path.join(DIST, 'index.html');
  if (!fs.existsSync(templatePath)) {
    throw new Error('dist/index.html not found — run vite build before prerender.mjs');
  }
  const baseHtml = fs.readFileSync(templatePath, 'utf8');

  for (const page of seoData.pages) {
    if (page.title.length > 60) {
      throw new Error(`Title exceeds 60 chars (${page.title.length}): ${page.path} -> ${page.title}`);
    }
    if (page.description.length > 155) {
      throw new Error(`Description exceeds 155 chars (${page.description.length}): ${page.path} -> ${page.description}`);
    }

    const outHtml = injectPageHtml(baseHtml, page);
    if (page.path === '/') {
      fs.writeFileSync(path.join(DIST, 'index.html'), outHtml, 'utf8');
    } else {
      const dir = path.join(DIST, page.path.replace(/^\/+/, ''));
      fs.mkdirSync(dir, { recursive: true });
      fs.writeFileSync(path.join(dir, 'index.html'), outHtml, 'utf8');
    }
  }

  writeRobotsAndSitemap();
  console.log(`[prerender] Wrote ${seoData.pages.length} static routes, robots.txt, and sitemap.xml for ${SITE_URL}`);
}

main();
