# BUILD "THE VEDIC PULSE" — complete, mobile-first KP astrology website (one pass, production-ready)

You are building a real, paid, production website for the Indian market in ONE pass. Read everything before writing code. Follow every section exactly.

## 0. RULES FOR YOU (THE BUILDER) — READ FIRST

1. **Part A files are tested and final.** Section 3 contains complete files (backend, astrology engine, config and browser helpers). Create each one at the exact path with exactly the content given, byte for byte. Do not rewrite, reformat, "improve", rename, translate, split or merge them. If a file already exists with the same content (for example imported from GitHub), leave it as it is. The astrology maths in `server/astro/` is verified against the Swiss Ephemeris C library: never change it.
2. **Part B is yours to build** (Section 5): the React frontend in `src/` (pages, components, styles, translations) using ONLY the API in Section 4 and the helpers in `src/lib/`.
3. **Stack is fixed**: React 19 + Vite 8 + TypeScript + Tailwind CSS v4 (as a Vite plugin, `@import "tailwindcss";` in `src/index.css`; never the Tailwind CDN script) + react-router-dom 7 + lucide-react icons. Backend: Express 5 in `server/`, deployed on Vercel through `api/index.ts`. No other UI kits, state libraries, analytics SDKs, CSS frameworks, Firebase client SDK, or payment libraries.
4. **Never call Gemini, Firebase or Razorpay APIs from the browser.** The browser only calls our `/api/*` routes, plus Razorpay's `checkout.js` (loaded by `src/lib/razorpay.ts`) and the Meta Pixel (loaded by `src/lib/pixel.ts`).
5. **Use `package.json` from Part A as the dependency list.** If the AI Studio environment needs its own scripts to run the preview, keep ours (`dev`, `build`, `start`, `selftest`) working too. The preview must run with `npm run dev` (tsx server.ts → Express + Vite middleware on port 3000).
6. **It must work in the AI Studio preview with NO secrets**: payments run in demo mode, data uses the in-memory store and report text is placeholder (the backend does this automatically). It must work in production on Vercel once the environment variables are set.
7. **When you finish**: run `npm install`, then `npm run selftest` (must print `ALL ASTRO TESTS PASSED`), then `npm run build` (must succeed with no TypeScript errors). If something fails, fix only Part B files. The only exception: if a package version cannot install, change that version in `package.json`, nothing else.
8. **Honesty rules (legal requirement in India, and Meta ad policy)**: do NOT invent numbers of users, downloads, ratings, reviews, testimonials, "as seen on" media logos, expert names or years of experience. No countdown timers, "only X left", "N people viewing", fake crossed-out prices or pre-ticked checkboxes. Social proof shows only real data from `GET /api/reviews` (see 5.7). Breaking this exposes the owner to penalties under India's Consumer Protection Act and the CCPA Dark Patterns Guidelines, 2023.

## 1. WHAT WE ARE BUILDING

**Brand:** The Vedic Pulse (Kolkata, India). Website language English by default; full UI in English, हिन्दी (Hindi) and বাংলা (Bengali) with a language switch. Reports can be written in any of the three.

**Audience:** Indians aged 22–45 arriving from Meta (Instagram/Facebook) ads on mobile, usually inside the Instagram/Facebook in-app browser, on mid-range Android phones and 4G. ~99% mobile. They know their Rashi and often their Lagna, so accuracy builds trust.

**Promise:** "Precise KP calculations, explained kindly." Calculations use the Swiss Ephemeris with the KP (Krishnamurti) ayanamsa and Placidus houses. A free chart preview is shown BEFORE payment so the customer can check that the Lagna/Rashi/Nakshatra are right.

**Three products (the 3 big buttons on the home page):**

| Product | Route | Price | What the customer gives | What they get |
|---|---|---|---|---|
| Varshphal {year} — Your KP Year Ahead | `/varshphal` | ₹99 | Name, gender, date, time (or "I don't know"), birth place | 12-month forecast: dasha periods with exact dates, Jupiter/Saturn/Rahu–Ketu transits, month-by-month guidance, Varsha Pravesh (birthday chart), career/money/love/wellbeing, free supportive practices. PDF. |
| Love Compatibility (KP + Guna Milan) | `/love` | ₹99 | Their full details + partner's name, gender, date of birth; partner's time is optional (exact / approximate part of day / don't know); partner's place optional | 36-guna Ashtakoot table, emotional match, KP view of 5th/7th/11th cusps, Manglik check (calm), supportive periods with dates, tips. Works honestly when only the partner's date of birth is known. PDF. |
| Personal Shubh Muhurat | `/muhurat` | ₹149 | Event (Griha Pravesh, Vehicle purchase, Business/Shop opening, Engagement, Marriage), city of the event, date range (up to 120 days), their birth details (time optional) | Up to 6 best date+time windows personalised with Tara Bala and Chandra Bala, periods to avoid (Kharmas, Chaturmas, Guru/Shukra Asta), preparation tips. PDF. |

`{year}` comes from `config.forecastYear` (2027 right now). Prices come from `GET /api/public-config` (never hard-code them in components except as a fallback while loading). A second, different report bought within 7 days costs `config.addonPrice` (₹49); this offer is shown openly on the report page.

## 2. PROJECT STRUCTURE (create exactly this)

```
/package.json            (Part A)
/vercel.json             (Part A)
/vite.config.ts          (Part A)
/tsconfig.server.json    (Part A)
/server.ts               (Part A)  dev/preview + local production server
/api/index.ts            (Part A)  Vercel serverless entry
/server/**               (Part A)  backend + astrology engine
/src/lib/*.ts            (Part A)  api client + helpers
/src/i18n/astroTerms.ts  (Part A)
/index.html              (Part B)  see 5.10 for required <head>
/tsconfig.json           (Part B)  frontend config: "moduleResolution": "bundler", "jsx": "react-jsx", strict; include ["src"]
/public/favicon.svg, /public/og-image.svg, /public/robots.txt   (Part B)
/src/main.tsx, /src/App.tsx, /src/index.css                     (Part B)
/src/i18n/en.json, hi.json, bn.json, /src/i18n/index.tsx         (Part B)
/src/components/**, /src/pages/**                               (Part B)
```

Do not create any other server, `api/*.ts` file, database code or `.env` file with real values. Create `.env.example` listing the variable names from Section 6 with empty values.

## 3. PART A — TESTED FILES (create each one exactly; do not modify)

There are 26 files. Each starts with a line `FILE: path` followed by its full content in a fenced block. Copy the content between the fences exactly. After creating them, Part A is complete.

FILE: `package.json`

````json
{
  "name": "the-vedic-pulse",
  "private": true,
  "version": "1.0.0",
  "type": "module",
  "license": "AGPL-3.0-or-later",
  "engines": { "node": ">=20.0.0" },
  "scripts": {
    "dev": "tsx server.ts",
    "build": "vite build",
    "start": "NODE_ENV=production tsx server.ts",
    "selftest": "tsx server/astro/selftest.ts",
    "typecheck:server": "tsc -p tsconfig.server.json"
  },
  "dependencies": {
    "@google/genai": "^3.12.0",
    "all-the-cities": "3.1.0",
    "express": "^5.3.0",
    "firebase-admin": "^14.7.0",
    "html2pdf.js": "^0.14.0",
    "lucide-react": "^1.94.0",
    "luxon": "^3.7.2",
    "react": "^19.3.1",
    "react-dom": "^19.3.1",
    "react-router-dom": "^7.18.8",
    "swisseph-wasm": "1.1.0",
    "tsx": "^4.23.16",
    "tz-lookup": "^6.1.25",
    "zod": "^4.6.7"
  },
  "devDependencies": {
    "@tailwindcss/vite": "^4.3.5",
    "@types/express": "^5.0.6",
    "@types/luxon": "^3.7.6",
    "@types/node": "^26.6.12",
    "@types/react": "^19.3.4",
    "@types/react-dom": "^19.3.0",
    "@vitejs/plugin-react": "^6.3.1",
    "tailwindcss": "^4.3.5",
    "typescript": "^7.1.2",
    "vite": "^8.4.4"
  }
}
````

FILE: `vercel.json`

````json
{
  "$schema": "https://openapi.vercel.sh/vercel.json",
  "framework": "vite",
  "buildCommand": "npm run build",
  "outputDirectory": "dist",
  "functions": {
    "api/index.ts": { "maxDuration": 300, "includeFiles": "node_modules/swisseph-wasm/wasm/**" }
  },
  "rewrites": [
    { "source": "/api/(.*)", "destination": "/api" },
    { "source": "/((?!api/).*)", "destination": "/index.html" }
  ],
  "headers": [
    { "source": "/assets/(.*)", "headers": [{ "key": "Cache-Control", "value": "public, max-age=31536000, immutable" }] },
    { "source": "/(.*)", "headers": [
      { "key": "X-Content-Type-Options", "value": "nosniff" },
      { "key": "Referrer-Policy", "value": "strict-origin-when-cross-origin" },
      { "key": "X-Frame-Options", "value": "SAMEORIGIN" }
    ] }
  ]
}
````

FILE: `vite.config.ts`

````ts
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

export default defineConfig({
  plugins: [react(), tailwindcss()],
  build: { target: 'es2019', cssCodeSplit: true, sourcemap: false, chunkSizeWarningLimit: 1000 },
});
````

FILE: `tsconfig.server.json`

````json
{
  "compilerOptions": {
    "target": "ES2022", "module": "NodeNext", "moduleResolution": "NodeNext", "strict": true, "noEmit": true,
    "skipLibCheck": true, "esModuleInterop": true, "types": ["node"]
  },
  "include": ["server/**/*.ts", "api/**/*.ts"]
}
````

FILE: `server.ts`

````ts
// server.ts — entry for Google AI Studio preview and local `npm run dev` / `npm start`.
import express from 'express';
import path from 'node:path';
import { createApp } from './server/app.js';

const app = createApp();
const PORT = Number(process.env.PORT ?? 3000);
if (process.env.NODE_ENV !== 'production') {
  const { createServer } = await import('vite');
  const vite = await createServer({ server: { middlewareMode: true }, appType: 'spa' });
  app.use(vite.middlewares);
} else {
  const dist = path.resolve('dist');
  app.use(express.static(dist, { index: false, maxAge: '1y', immutable: true }));
  app.get(/^\/(?!api\/).*/, (_req, res) => { res.setHeader('Cache-Control', 'no-cache'); res.sendFile(path.join(dist, 'index.html')); });
}
app.listen(PORT, () => console.log(`The Vedic Pulse running on http://localhost:${PORT}`));
````

FILE: `api/index.ts`

````ts
// api/index.ts — Vercel serverless entry. vercel.json rewrites every /api/* request here.
import { createApp } from '../server/app.js';

export default createApp();
````

FILE: `server/types/modules.d.ts`

````ts
declare module 'all-the-cities';
declare module 'tz-lookup';
````

FILE: `server/config.ts`

````ts
// server/config.ts — single source of truth for products, prices and environment.
export type ProductId = 'varshphal' | 'love' | 'muhurat';
export type Lang = 'en' | 'hi' | 'bn';

/** Year sold as "Varshphal": from October onward we sell next year. */
export function forecastYear(now = new Date()): number {
  const ist = new Date(now.getTime() + 330 * 60000);
  return ist.getUTCMonth() >= 9 ? ist.getUTCFullYear() + 1 : ist.getUTCFullYear();
}

export const PRODUCTS: Record<ProductId, { id: ProductId; name: string; pricePaise: number }> = {
  varshphal: { id: 'varshphal', name: `Varshphal ${forecastYear()} — Your KP Year Ahead`, pricePaise: 9900 },
  love: { id: 'love', name: 'Love Compatibility Report (KP + Guna Milan)', pricePaise: 9900 },
  muhurat: { id: 'muhurat', name: 'Personal Shubh Muhurat Finder', pricePaise: 14900 },
};
/** Price for a second, different report bought within 7 days of a paid order (shown openly on the thank-you page). */
export const ADDON_PRICE_PAISE = 4900;

export const env = (k: string, fallback = ''): string => (process.env[k] ?? fallback).trim();
export const IS_PROD = env('VERCEL_ENV') === 'production' || env('NODE_ENV') === 'production';
export const SITE_URL = env('SITE_URL', 'http://localhost:3000').replace(/\/$/, '');

/** 'live' | 'test' use Razorpay keys. 'demo' fakes payments and is refused on a production deployment. */
export function paymentMode(): 'live' | 'test' | 'demo' {
  const keyId = env('RAZORPAY_KEY_ID');
  if (keyId.startsWith('rzp_live_') && env('RAZORPAY_KEY_SECRET')) return 'live';
  if (keyId.startsWith('rzp_test_') && env('RAZORPAY_KEY_SECRET')) return 'test';
  if (env('VERCEL_ENV') === 'production') throw new Error('Razorpay keys missing on production deployment');
  return 'demo';
}

export const BUSINESS = {
  brand: 'The Vedic Pulse',
  legalName: env('BUSINESS_LEGAL_NAME', 'The Vedic Pulse'),
  address: env('BUSINESS_ADDRESS', 'Kolkata, West Bengal, India'),
  email: env('SUPPORT_EMAIL', ''),
  phone: env('SUPPORT_PHONE', ''),
  whatsapp: env('WHATSAPP_NUMBER', ''), // digits with country code, e.g. 919800000000
  grievanceOfficer: env('GRIEVANCE_OFFICER_NAME', ''),
  gstin: env('GSTIN', ''),
  city: 'Kolkata',
};
````

FILE: `server/db.ts`

````ts
// server/db.ts — Firestore (firebase-admin) with an in-memory fallback for AI Studio preview / local dev.
import { IS_PROD, env } from './config.js';

export type OrderStatus = 'created' | 'paid' | 'generating' | 'ready' | 'failed' | 'refunded';
export interface OrderDoc {
  id: string; product: 'varshphal' | 'love' | 'muhurat'; amountPaise: number; status: OrderStatus;
  razorpayOrderId: string; razorpayPaymentId?: string; accessKeyHash: string; extraKeyHashes?: string[];
  customer: { name: string; email: string; phone: string };
  language: 'en' | 'hi' | 'bn';
  input: Record<string, unknown>;
  report?: Record<string, unknown>;
  error?: string; attempts?: number;
  createdAt: string; paidAt?: string; readyAt?: string; generatingSince?: string;
  addonOf?: string; tracking?: { fbp?: string; fbc?: string; ip?: string; ua?: string; utm?: Record<string, string> };
  consent: { terms: boolean; age18: boolean; at: string };
  emailSent?: boolean; capiSent?: boolean;
}
export interface ReviewDoc { id: string; orderId: string; product: string; rating: number; text: string; displayName: string; city: string; approved: boolean; createdAt: string }

export interface Store {
  kind: 'firestore' | 'memory';
  getOrder(id: string): Promise<OrderDoc | null>;
  createOrder(o: OrderDoc): Promise<void>;
  updateOrder(id: string, patch: Partial<OrderDoc>): Promise<void>;
  findByRazorpayOrderId(rid: string): Promise<OrderDoc | null>;
  findByPaymentId(pid: string): Promise<OrderDoc | null>;
  /** Atomically move paid/failed (or stale generating) -> generating. Returns true if this caller owns generation. */
  claimGeneration(id: string): Promise<boolean>;
  listOrders(limit: number): Promise<OrderDoc[]>;
  addReview(r: ReviewDoc): Promise<void>;
  listReviews(approvedOnly: boolean, limit: number): Promise<ReviewDoc[]>;
  approveReview(id: string, approved: boolean): Promise<void>;
  incrementDelivered(): Promise<void>;
  deliveredCount(): Promise<number>;
}

const STALE_MS = 4 * 60 * 1000;
const canClaim = (o: OrderDoc): boolean =>
  o.status === 'paid' || (o.status === 'failed' && (o.attempts ?? 0) < 4) ||
  (o.status === 'generating' && (!o.generatingSince || Date.now() - Date.parse(o.generatingSince) > STALE_MS));

class MemoryStore implements Store {
  kind = 'memory' as const;
  orders = new Map<string, OrderDoc>();
  reviews = new Map<string, ReviewDoc>();
  delivered = 0;
  async getOrder(id: string) { return structuredClone(this.orders.get(id) ?? null); }
  async createOrder(o: OrderDoc) { this.orders.set(o.id, structuredClone(o)); }
  async updateOrder(id: string, patch: Partial<OrderDoc>) { const o = this.orders.get(id); if (o) this.orders.set(id, { ...o, ...structuredClone(patch) }); }
  async findByRazorpayOrderId(rid: string) { return [...this.orders.values()].find((o) => o.razorpayOrderId === rid) ?? null; }
  async findByPaymentId(pid: string) { return [...this.orders.values()].find((o) => o.razorpayPaymentId === pid) ?? null; }
  async claimGeneration(id: string) { const o = this.orders.get(id); if (!o || !canClaim(o)) return false; o.status = 'generating'; o.generatingSince = new Date().toISOString(); return true; }
  async listOrders(limit: number) { return [...this.orders.values()].sort((a, b) => b.createdAt.localeCompare(a.createdAt)).slice(0, limit); }
  async addReview(r: ReviewDoc) { this.reviews.set(r.id, r); }
  async listReviews(approvedOnly: boolean, limit: number) { return [...this.reviews.values()].filter((r) => !approvedOnly || r.approved).sort((a, b) => b.createdAt.localeCompare(a.createdAt)).slice(0, limit); }
  async approveReview(id: string, approved: boolean) { const r = this.reviews.get(id); if (r) r.approved = approved; }
  async incrementDelivered() { this.delivered++; }
  async deliveredCount() { return this.delivered; }
}

class FirestoreStore implements Store {
  kind = 'firestore' as const;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  private db: any;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  private FieldValue: any;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  constructor(db: any, fieldValue: any) { this.db = db; this.FieldValue = fieldValue; }
  private orders() { return this.db.collection('orders'); }
  async getOrder(id: string) { const s = await this.orders().doc(id).get(); return s.exists ? (s.data() as OrderDoc) : null; }
  async createOrder(o: OrderDoc) { await this.orders().doc(o.id).create(o); }
  async updateOrder(id: string, patch: Partial<OrderDoc>) { await this.orders().doc(id).set(patch, { merge: true }); }
  async findByRazorpayOrderId(rid: string) { const q = await this.orders().where('razorpayOrderId', '==', rid).limit(1).get(); return q.empty ? null : (q.docs[0].data() as OrderDoc); }
  async findByPaymentId(pid: string) { const q = await this.orders().where('razorpayPaymentId', '==', pid).limit(1).get(); return q.empty ? null : (q.docs[0].data() as OrderDoc); }
  async claimGeneration(id: string) {
    const ref = this.orders().doc(id);
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    return this.db.runTransaction(async (tx: any) => {
      const s = await tx.get(ref);
      if (!s.exists) return false;
      const o = s.data() as OrderDoc;
      if (!canClaim(o)) return false;
      tx.update(ref, { status: 'generating', generatingSince: new Date().toISOString() });
      return true;
    });
  }
  async listOrders(limit: number) { const q = await this.orders().orderBy('createdAt', 'desc').limit(limit).get(); return q.docs.map((d: { data: () => OrderDoc }) => d.data()); }
  async addReview(r: ReviewDoc) { await this.db.collection('reviews').doc(r.id).set(r); }
  async listReviews(approvedOnly: boolean, limit: number) {
    // Single-field query + in-memory filter: avoids needing a composite index.
    const q = await this.db.collection('reviews').orderBy('createdAt', 'desc').limit(approvedOnly ? 200 : limit).get();
    const all = q.docs.map((d: { data: () => ReviewDoc }) => d.data()) as ReviewDoc[];
    return (approvedOnly ? all.filter((r) => r.approved) : all).slice(0, limit);
  }
  async approveReview(id: string, approved: boolean) { await this.db.collection('reviews').doc(id).set({ approved }, { merge: true }); }
  async incrementDelivered() { await this.db.collection('stats').doc('public').set({ delivered: this.FieldValue.increment(1) }, { merge: true }); }
  async deliveredCount() { const s = await this.db.collection('stats').doc('public').get(); return s.exists ? Number(s.data().delivered ?? 0) : 0; }
}

let store: Promise<Store> | null = null;
export function getStore(): Promise<Store> {
  if (store) return store;
  store = (async () => {
    const projectId = env('FIREBASE_PROJECT_ID'), clientEmail = env('FIREBASE_CLIENT_EMAIL');
    const privateKey = env('FIREBASE_PRIVATE_KEY').replace(/\\n/g, '\n').replace(/^"|"$/g, '');
    if (projectId && clientEmail && privateKey) {
      const { initializeApp, getApps, cert } = await import('firebase-admin/app');
      const { getFirestore, FieldValue } = await import('firebase-admin/firestore');
      const app = getApps()[0] ?? initializeApp({ credential: cert({ projectId, clientEmail, privateKey }) });
      const db = getFirestore(app);
      try { db.settings({ ignoreUndefinedProperties: true }); } catch { /* settings already applied */ }
      return new FirestoreStore(db, FieldValue);
    }
    if (env('VERCEL_ENV') === 'production') throw new Error('Firebase credentials missing on production deployment');
    console.warn('[db] FIREBASE_* not set — using in-memory store (data is lost on restart). OK for preview only.');
    void IS_PROD;
    return new MemoryStore();
  })().catch((e) => { store = null; throw e; });
  return store;
}
````

FILE: `server/payments.ts`

````ts
// server/payments.ts — Razorpay Orders API + signature checks (no SDK needed).
import { createHmac, timingSafeEqual, randomBytes, createHash } from 'node:crypto';
import { env, paymentMode } from './config.js';

const API = 'https://api.razorpay.com/v1';
const auth = (): string => 'Basic ' + Buffer.from(`${env('RAZORPAY_KEY_ID')}:${env('RAZORPAY_KEY_SECRET')}`).toString('base64');

export function safeEqualHex(a: string, b: string): boolean {
  const x = Buffer.from(a || '', 'utf8'), y = Buffer.from(b || '', 'utf8');
  return x.length === y.length && timingSafeEqual(x, y);
}
export const sha256 = (s: string): string => createHash('sha256').update(s).digest('hex');
export const newAccessKey = (): string => randomBytes(24).toString('base64url');
export const newOrderId = (): string => 'VP' + Date.now().toString(36).toUpperCase() + randomBytes(3).toString('hex').toUpperCase();

export async function createRazorpayOrder(amountPaise: number, receipt: string, notes: Record<string, string>): Promise<{ id: string; amount: number; currency: string }> {
  if (paymentMode() === 'demo') return { id: `order_demo_${receipt}`, amount: amountPaise, currency: 'INR' };
  const res = await fetch(`${API}/orders`, {
    method: 'POST', headers: { Authorization: auth(), 'Content-Type': 'application/json' },
    body: JSON.stringify({ amount: amountPaise, currency: 'INR', receipt: receipt.slice(0, 40), notes }),
  });
  const body = (await res.json().catch(() => ({}))) as { id?: string; amount?: number; currency?: string; error?: { description?: string } };
  if (!res.ok || !body.id) throw new Error(`Razorpay order failed: ${res.status} ${body.error?.description ?? ''}`);
  return { id: body.id, amount: body.amount ?? amountPaise, currency: body.currency ?? 'INR' };
}

/** Checkout success signature = HMAC_SHA256(order_id + "|" + payment_id, key_secret) */
export function verifyCheckoutSignature(razorpayOrderId: string, paymentId: string, signature: string): boolean {
  const expected = createHmac('sha256', env('RAZORPAY_KEY_SECRET')).update(`${razorpayOrderId}|${paymentId}`).digest('hex');
  return safeEqualHex(expected, signature);
}
/** Webhook signature = HMAC_SHA256(raw request body, webhook_secret) */
export function verifyWebhookSignature(rawBody: Buffer, signature: string): boolean {
  const secret = env('RAZORPAY_WEBHOOK_SECRET');
  if (!secret) return false;
  const expected = createHmac('sha256', secret).update(rawBody).digest('hex');
  return safeEqualHex(expected, signature);
}

export async function fetchPayment(paymentId: string): Promise<{ id: string; order_id: string; status: string; amount: number; email?: string; contact?: string } | null> {
  if (paymentMode() === 'demo') return null;
  const res = await fetch(`${API}/payments/${encodeURIComponent(paymentId)}`, { headers: { Authorization: auth() } });
  if (!res.ok) return null;
  return (await res.json()) as { id: string; order_id: string; status: string; amount: number; email?: string; contact?: string };
}
export async function fetchOrderPayments(razorpayOrderId: string): Promise<{ id: string; status: string; amount: number }[]> {
  if (paymentMode() === 'demo') return [];
  const res = await fetch(`${API}/orders/${encodeURIComponent(razorpayOrderId)}/payments`, { headers: { Authorization: auth() } });
  if (!res.ok) return [];
  const body = (await res.json()) as { items?: { id: string; status: string; amount: number }[] };
  return body.items ?? [];
}
export async function refundPayment(paymentId: string): Promise<{ ok: boolean; message: string }> {
  if (paymentMode() === 'demo') return { ok: true, message: 'demo refund' };
  const res = await fetch(`${API}/payments/${encodeURIComponent(paymentId)}/refund`, { method: 'POST', headers: { Authorization: auth(), 'Content-Type': 'application/json' }, body: JSON.stringify({ speed: 'normal' }) });
  const body = (await res.json().catch(() => ({}))) as { id?: string; error?: { description?: string } };
  return { ok: res.ok, message: body.id ?? body.error?.description ?? String(res.status) };
}
````

FILE: `server/integrations.ts`

````ts
// server/integrations.ts — optional Meta Conversions API (Purchase) and Resend email. Both are skipped if their env vars are missing.
import { createHash } from 'node:crypto';
import { BUSINESS, SITE_URL, env } from './config.js';
import type { OrderDoc } from './db.js';

const h = (s: string): string => createHash('sha256').update(s.trim().toLowerCase()).digest('hex');

export async function sendMetaPurchase(o: OrderDoc): Promise<boolean> {
  const pixel = env('META_PIXEL_ID'), token = env('META_CAPI_TOKEN');
  if (!pixel || !token) return false;
  const phone = o.customer.phone.replace(/\D/g, '');
  const userData: Record<string, unknown> = {
    em: [h(o.customer.email)], ph: [h(phone.length === 10 ? `91${phone}` : phone)], country: [h('in')],
    client_ip_address: o.tracking?.ip, client_user_agent: o.tracking?.ua, fbp: o.tracking?.fbp, fbc: o.tracking?.fbc,
  };
  const payload: Record<string, unknown> = {
    data: [{
      event_name: 'Purchase', event_time: Math.floor(Date.now() / 1000), event_id: o.id, action_source: 'website',
      event_source_url: `${SITE_URL}/report/${o.id}`, user_data: userData,
      custom_data: { currency: 'INR', value: o.amountPaise / 100, content_ids: [o.product], content_type: 'product', order_id: o.id },
    }],
  };
  if (env('META_TEST_EVENT_CODE')) payload.test_event_code = env('META_TEST_EVENT_CODE');
  try {
    const res = await fetch(`https://graph.facebook.com/${env('META_GRAPH_VERSION', 'v26.0')}/${pixel}/events?access_token=${encodeURIComponent(token)}`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload) });
    if (!res.ok) console.warn('[capi] failed', res.status, await res.text().catch(() => ''));
    return res.ok;
  } catch (e) { console.warn('[capi] error', e); return false; }
}

export async function sendEmail(to: string, subject: string, html: string): Promise<boolean> {
  const key = env('RESEND_API_KEY'), from = env('EMAIL_FROM');
  if (!key || !from || !to) return false;
  try {
    const res = await fetch('https://api.resend.com/emails', { method: 'POST', headers: { Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' }, body: JSON.stringify({ from, to: [to], subject, html, reply_to: BUSINESS.email || undefined }) });
    if (!res.ok) console.warn('[email] failed', res.status, await res.text().catch(() => ''));
    return res.ok;
  } catch (e) { console.warn('[email] error', e); return false; }
}

export function reportEmailHtml(name: string, productName: string, link: string): string {
  const esc = (s: string): string => s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c] as string);
  return `<div style="font-family:Arial,sans-serif;max-width:520px;margin:auto;color:#1f1d3a">
  <h2 style="color:#2b2766">${esc(BUSINESS.brand)}</h2>
  <p>Namaste ${esc(name)},</p>
  <p>Thank you for your purchase. Your <b>${esc(productName)}</b> is ready.</p>
  <p><a href="${link}" style="background:#e8a33d;color:#1f1d3a;padding:12px 20px;border-radius:8px;text-decoration:none;font-weight:bold">Open my report</a></p>
  <p style="font-size:13px;color:#555">Keep this email: the button always opens your report and the PDF download. If you open it inside Instagram or Facebook, choose "Open in browser" to download the PDF.</p>
  <p style="font-size:12px;color:#777">${esc(BUSINESS.legalName)}, ${esc(BUSINESS.address)}${BUSINESS.email ? ' · ' + esc(BUSINESS.email) : ''}</p></div>`;
}
````

FILE: `server/report/prompts.ts`

````ts
// server/report/prompts.ts — Gemini instructions. Gemini only WRITES; every number/date comes from the engine data.
import type { Lang, ProductId } from '../config.js';

export const LANG_NAME: Record<Lang, string> = { en: 'English', hi: 'Hindi (Devanagari script)', bn: 'Bengali (Bangla script)' };

export const SECTION_PLAN: Record<ProductId, { id: string; title: string; guide: string }[]> = {
  varshphal: [
    { id: 'year_theme', title: 'Your year at a glance', guide: 'The main theme of the year from the Mahadasha/Antardasha lords and the houses they signify (KP). 2-3 paragraphs.' },
    { id: 'chart_foundation', title: 'Your KP chart foundation', guide: 'Lagna, Rashi, Nakshatra and what they say about the person. Mention the KP method and Placidus houses in one line. If TIME_UNKNOWN or LAGNA_NEAR_CHANGE warnings exist, explain kindly what that means.' },
    { id: 'periods', title: 'Dasha periods running this year', guide: 'Walk through each Antardasha/Pratyantardasha in the year with its exact dates from the data and the houses its lord signifies. keyPoints: one line per period "dates — focus".' },
    { id: 'career_money', title: 'Career, work and money', guide: 'Use houses 2, 6, 10, 11 (support) and 5, 8, 12 (caution) from the period lords\' significations and the 10th/11th cusp sub lords. Practical, specific, hopeful.' },
    { id: 'love_family', title: 'Love, marriage and family', guide: 'Use houses 2, 5, 7, 11 and the 7th cusp sub lord. Respect privacy; no assumptions about gender or marital status beyond the data.' },
    { id: 'health_energy', title: 'Energy and wellbeing', guide: 'General wellbeing and routine advice only. Houses 1, 5, 11 support; 6, 8, 12 ask for rest. Never diagnose, never predict illness, surgery, accidents or death. Suggest seeing a doctor for any health concern.' },
    { id: 'transits', title: 'Jupiter, Saturn and Rahu–Ketu this year', guide: 'Use start positions and ingress dates exactly as given (house from Moon and from Lagna). If Saturn phase is sade sati or ashtama, describe it calmly as a period for patience and discipline; no fear.' },
    { id: 'month_by_month', title: 'Month by month', guide: 'keyPoints: exactly 12 items, one per month, format "Month YYYY — 1-2 sentence guidance", based on the month table (MD/AD/PD and Jupiter/Saturn signs).' },
    { id: 'varsha_pravesh', title: 'Your Varsha Pravesh (birthday chart)', guide: 'Explain the Varsha Pravesh date/time, Varsha Lagna and Muntha house from the data in simple words.' },
    { id: 'supportive_practices', title: 'Simple supportive practices', guide: 'Free, non-commercial practices only: routines, gratitude, charity, prayer or mantra of the person\'s choice, colours/days linked to the period lords. Never recommend buying gemstones, yantras, pujas or paid remedies.' },
  ],
  love: [
    { id: 'overview', title: 'Your connection at a glance', guide: 'Warm overview combining the Guna Milan band and KP indications. 2 paragraphs.' },
    { id: 'guna_milan', title: 'Guna Milan (Ashtakoot) explained', guide: 'Explain each koota using the exact scores given. If the partner\'s Moon is uncertain, explain the score range and the most likely result. Say that different apps use slightly different tables, so totals can differ by 1-2 points. Mention classical cancellations exist for Nadi/Bhakoot dosha, without fear.' },
    { id: 'emotional_match', title: 'Emotional nature and communication', guide: 'Compare both Moon signs and nakshatras (temperament, needs, love languages). Practical, kind.' },
    { id: 'kp_view', title: 'KP view of your relationship houses', guide: 'Use the person\'s 5th and 7th cusp sub lords and their significations (2, 5, 7, 11 support relationships; 1, 6, 10 can mean delays or independence needs). Do the same for the partner only if their chart is available. Never predict divorce, infidelity or tragedy.' },
    { id: 'timing', title: 'Supportive periods ahead', guide: 'Use only the listed favourable periods with their exact dates. Explain what each is good for (talks, commitment, family meetings). If none, encourage patience and clear communication.' },
    { id: 'manglik', title: 'Manglik check (calm and factual)', guide: 'State the result from the data for both people, what it traditionally means, that many astrologers consider cancellations and that it alone never decides a relationship. No fear, no remedies to buy.' },
    { id: 'growing_together', title: 'Growing together', guide: 'keyPoints: 6 practical tips tailored to their Moon signs and koota results.' },
  ],
  muhurat: [
    { id: 'about_event', title: 'About your muhurat', guide: 'Explain how the dates were selected: panchang (tithi, nakshatra, yoga, karana), weekday, Rahu Kaal avoided, and the person\'s Tara Bala and Chandra Bala when available. Lahiri (Chitrapaksha) ayanamsa is used for panchang, as Indian panchangs do.' },
    { id: 'best_dates', title: 'Your best dates', guide: 'For EACH window in the data (and only those), one keyPoint: "Weekday, DD Month YYYY, HH:MM–HH:MM — why it is good" using its nakshatra/tithi/yoga. Use the exact times given. Then 1 paragraph on how to choose between them.' },
    { id: 'avoid', title: 'Periods to avoid', guide: 'Explain each blocked period from the data (e.g. Kharmas, Chaturmas, Guru/Shukra Asta) in simple words with its dates.' },
    { id: 'preparation', title: 'Simple preparation tips', guide: 'Practical, traditional, non-commercial tips for this event (cleanliness, family blessing, starting with a small prayer, etc.).' },
    { id: 'note', title: 'A note on traditions', guide: 'Regional panchangs and family traditions can differ. For marriage and griha pravesh, suggest confirming the final time with the family pandit. Warm tone.' },
  ],
};

export function systemInstruction(lang: Lang): string {
  return `You are the senior astrologer-writer of "The Vedic Pulse", an Indian astrology service using the Krishnamurti Paddhati (KP) system.
You write personal reports from PRE-CALCULATED chart data that you receive as JSON. You never calculate anything yourself.

STRICT DATA RULES
- Use ONLY facts present in the JSON. Copy signs, nakshatras, lords, degrees, dates, times and scores exactly. Never invent a date, degree, score, house or planet position.
- If something is missing or uncertain in the data (warnings, uncertain partner Moon), say so honestly and gently.
- Dates: write them in a friendly form (e.g. 15 January 2027) but keep the same day; times as HH:MM in the person's local time.

KP RULES TO APPLY (interpretation only)
- A planet gives results of the houses it signifies (field "signifies"): houses occupied/owned by its star lord first, then its own.
- A cusp sub lord decides whether that house matter is promised: e.g. 7th cusp sub lord signifying 2, 7, 11 supports marriage/partnership; 5th for love and romance; 10th/11th for career and gains; 6th for service, competition and loans; 8th and 12th ask for caution, rest, savings and inner work.
- Dasha lords (MD/AD/PD) deliver the houses they signify during their periods.
- House meanings: 1 self/health, 2 family/wealth/speech, 3 courage/siblings/short travel, 4 home/mother/property/vehicles/education, 5 love/children/creativity/speculation, 6 work/service/competition/debts, 7 partner/marriage/business partners, 8 sudden changes/research/inheritance, 9 fortune/father/guru/long travel, 10 career/status, 11 gains/friends/fulfilment of wishes, 12 expenses/foreign lands/rest/spirituality.

TONE AND SAFETY
- Warm, hopeful, practical and specific, like a kind family astrologer. Address the person by first name in second person.
- No fear, no doom, no curses. Never predict death, accidents, illness, surgery, pregnancy outcomes, divorce, infidelity or legal cases.
- No medical, legal or financial instructions (no "buy/sell shares", no "stop medicine"). For health or money worries, suggest a qualified professional.
- Never sell or recommend paid remedies, gemstones, yantras or pujas. Only free practices.
- No judgments about caste, religion, gender or community. Do not assume heterosexuality or marital status beyond the data.
- This is guidance for reflection, not a guarantee.

LANGUAGE
- Write the ENTIRE report in ${LANG_NAME[lang]}. Keep astrology terms natural for Indian readers (for Hindi/Bengali you may add the English term in brackets once). Use simple words.
- Total length 1,400–2,200 words. Paragraphs in "body" separated by a blank line. No markdown symbols (#, *, **).
Return JSON matching the response schema exactly, with the sections in the given order and the given ids.`;
}

export function userPrompt(product: ProductId, firstName: string, data: unknown): string {
  const plan = SECTION_PLAN[product].map((s, i) => `${i + 1}. id="${s.id}" — title suggestion "${s.title}" — ${s.guide}`).join('\n');
  return `Write the ${product === 'varshphal' ? 'Varshphal (year-ahead)' : product === 'love' ? 'Love Compatibility' : 'Shubh Muhurat'} report for ${firstName}.
Translate the section titles into the report language.

SECTIONS (in this order):
${plan}

Also write: "headline" (max 12 words), "summary" (3-4 sentences), "closing" (2-3 warm sentences).

PRE-CALCULATED DATA (JSON):
${JSON.stringify(data)}`;
}

export const REPORT_SCHEMA = {
  type: 'object',
  properties: {
    headline: { type: 'string' },
    summary: { type: 'string' },
    sections: {
      type: 'array',
      items: {
        type: 'object',
        properties: { id: { type: 'string' }, title: { type: 'string' }, body: { type: 'string' }, keyPoints: { type: 'array', items: { type: 'string' } } },
        required: ['id', 'title', 'body', 'keyPoints'],
      },
    },
    closing: { type: 'string' },
  },
  required: ['headline', 'summary', 'sections', 'closing'],
} as const;

export interface AiReport { headline: string; summary: string; sections: { id: string; title: string; body: string; keyPoints: string[] }[]; closing: string }
````

FILE: `server/report/generate.ts`

````ts
// server/report/generate.ts — builds deterministic report data with the engine, then asks Gemini to write the text.
import { DateTime } from 'luxon';
import { IS_PROD, env, forecastYear, type Lang, type ProductId } from '../config.js';
import { computeChart, dashaPeriodsBetween, getSwe, jdFromUtc, jdToLocalISO, moonRange, planetLon, localToUtc, TIME_BUCKETS, type Chart, type Place } from '../astro/core.js';
import { ashtakoot, ashtakootNeutral, manglik, type AshtakootResult } from '../astro/matching.js';
import { yearAhead } from '../astro/year.js';
import { findMuhurats, type MuhuratEvent } from '../astro/muhurat.js';
import { placeById } from '../astro/places.js';
import { REPORT_SCHEMA, SECTION_PLAN, systemInstruction, userPrompt, type AiReport } from './prompts.js';

export type Gender = 'male' | 'female' | 'other';
export interface PersonIn { name: string; gender: Gender; date: string; time: string | null; placeId: string }
export interface PartnerIn { name: string; gender: Gender; date: string; timeMode: 'exact' | 'approx' | 'unknown'; time?: string | null; bucket?: string | null; placeId?: string | null }
export type ReportInput =
  | { product: 'varshphal'; person: PersonIn }
  | { product: 'love'; person: PersonIn; partner: PartnerIn; relationship: string }
  | { product: 'muhurat'; person: PersonIn; event: MuhuratEvent; eventPlaceId: string; fromDate: string; toDate: string };

export class InputError extends Error {}
const firstName = (n: string): string => n.trim().split(/\s+/)[0] || n;

export function resolvePlace(id: string | null | undefined): Place & { label: string } {
  const p = id ? placeById(id) : null;
  if (!p) throw new InputError('Please choose the place from the list.');
  return { lat: p.lat, lon: p.lon, tz: p.tz, label: p.label };
}
function chartFor(p: PersonIn, system: 'KP' | 'LAHIRI' = 'KP'): Promise<Chart> {
  return computeChart({ date: p.date, time: p.time, place: resolvePlace(p.placeId) }, { system });
}

/** Compact chart for the AI prompt (keeps tokens low, keeps every fact the writer needs). */
export function compactChart(c: Chart): Record<string, unknown> {
  return {
    timeKnown: c.meta.timeKnown, place: c.meta.place.label, birthLocal: c.meta.localISO, system: 'KP (Krishnamurti ayanamsa), Placidus houses',
    lagna: { sign: c.lagna.signVedic, degree: c.lagna.dms, nakshatra: `${c.lagna.nakshatra} pada ${c.lagna.pada}`, starLord: c.lagna.starLord, subLord: c.lagna.subLord },
    rashi: c.moon.signVedic, moonNakshatra: `${c.moon.nakshatra} pada ${c.moon.pada}`, sunSign: c.sun.signVedic,
    planets: c.planets.map((p) => ({ planet: p.name, sign: p.signVedic, degree: p.dms, nakshatra: p.nakshatra, starLord: p.starLord, subLord: p.subLord, house: c.meta.timeKnown ? p.house : undefined, retro: p.retrograde && p.name !== 'Rahu' && p.name !== 'Ketu', signifies: c.meta.timeKnown ? p.signifies : undefined })),
    cusps: c.meta.timeKnown ? c.cusps.map((x) => ({ house: x.house, sign: x.signVedic, degree: x.dms, starLord: x.starLord, subLord: x.subLord, subLordSignifies: x.subLordSignifies })) : 'not available (birth time unknown)',
    currentDasha: c.dasha.current,
    warnings: c.warnings,
  };
}
export function chartSummary(c: Chart): Record<string, unknown> {
  return {
    timeKnown: c.meta.timeKnown, place: c.meta.place.label, birthLocal: c.meta.localISO, ayanamsaDeg: c.meta.ayanamsaDeg,
    lagna: c.lagna, moon: c.moon, sun: c.sun,
    planets: c.planets.map((p) => ({ name: p.name, sign: p.signVedic, dms: p.dms, nakshatra: p.nakshatra, pada: p.pada, starLord: p.starLord, subLord: p.subLord, house: p.house, retrograde: p.retrograde, signifies: p.signifies })),
    cusps: c.cusps.map((x) => ({ house: x.house, sign: x.signVedic, dms: x.dms, starLord: x.starLord, subLord: x.subLord, subLordSignifies: x.subLordSignifies })),
    dasha: c.dasha, windows: c.windows, warnings: c.warnings,
  };
}

async function loveData(input: Extract<ReportInput, { product: 'love' }>): Promise<{ display: Record<string, unknown>; ai: Record<string, unknown> }> {
  const me = await chartFor(input.person);
  const pt = input.partner;
  let partnerChart: Chart | null = null;
  let segments: { label: string; share: number; moonLon: number; nakshatra: string; pada: number; sign: string; from: string; to: string }[] = [];
  let partnerTz = 'Asia/Kolkata';
  if (pt.placeId) partnerTz = resolvePlace(pt.placeId).tz;
  if (pt.timeMode === 'exact' && pt.time && pt.placeId) {
    partnerChart = await computeChart({ date: pt.date, time: pt.time, place: resolvePlace(pt.placeId) });
    segments = [{ label: 'exact', share: 1, moonLon: partnerChart.moon.lon, nakshatra: partnerChart.moon.nakshatra, pada: partnerChart.moon.pada, sign: partnerChart.moon.signVedic, from: partnerChart.meta.localISO, to: partnerChart.meta.localISO }];
  } else {
    const bucket = (pt.timeMode === 'approx' && pt.bucket && pt.bucket in TIME_BUCKETS ? pt.bucket : 'unknown') as keyof typeof TIME_BUCKETS;
    const mr = await moonRange(pt.date, partnerTz, bucket);
    segments = mr.segments.map((s) => ({ label: `${s.nakshatra} ${s.pada}`, share: s.share, moonLon: s.midLon, nakshatra: s.nakshatra, pada: s.pada, sign: s.signVedic, from: s.fromISO, to: s.toISO }));
  }
  const roles = input.person.gender === 'male' && pt.gender === 'female' ? 'me_boy' : input.person.gender === 'female' && pt.gender === 'male' ? 'partner_boy' : 'neutral';
  const score = (partnerMoon: number): AshtakootResult =>
    roles === 'me_boy' ? ashtakoot(me.moon.lon, partnerMoon) : roles === 'partner_boy' ? ashtakoot(partnerMoon, me.moon.lon) : ashtakootNeutral(me.moon.lon, partnerMoon);
  const options = segments.map((s) => ({ ...s, result: score(s.moonLon) }));
  const best = [...options].sort((a, b) => b.share - a.share)[0];
  const totals = options.map((o) => o.result.total);
  const swe = await getSwe();
  const partnerNoon = jdFromUtc(swe, localToUtc({ date: pt.date, time: pt.time || '12:00', tz: partnerTz }).utc);
  const partnerMars = partnerChart ? partnerChart.planets.find((p) => p.name === 'Mars')!.lon : planetLon(swe, partnerNoon, 'Mars', 'KP').lon;
  const meMars = me.planets.find((p) => p.name === 'Mars')!.lon;
  const manglikMe = manglik(meMars, me.moon.lon, me.meta.timeKnown ? me.lagna.lon : null);
  const manglikPartner = manglik(partnerMars, best.moonLon, partnerChart ? partnerChart.lagna.lon : null);
  // Favourable periods (next 36 months) when the period lord signifies at least two of 2, 5, 7, 11
  const now = jdFromUtc(swe, DateTime.utc());
  const sig = (lord: string): number[] => me.planets.find((p) => p.name === lord)?.signifies ?? [];
  const fav = dashaPeriodsBetween(me.moon.lon, me.meta.jdUt, now, now + 3 * 365.25)
    .filter((p) => p.level === 'PD' && p.endJd > now && sig(p.lord).filter((h) => [2, 5, 7, 11].includes(h)).length >= 2)
    .slice(0, 8)
    .map((p) => ({ period: `${p.parent}/${p.lord}`, from: jdToLocalISO(Math.max(p.startJd, now), me.meta.tz).slice(0, 10), to: jdToLocalISO(p.endJd, me.meta.tz).slice(0, 10), lordSignifies: sig(p.lord) }));
  const kpHouses = (c: Chart): unknown => c.meta.timeKnown ? [5, 7, 11].map((h) => ({ house: h, subLord: c.cusps[h - 1].subLord, subLordSignifies: c.cusps[h - 1].subLordSignifies })) : 'not available (birth time unknown)';
  const matching = {
    roles, partnerMoonCertain: options.length === 1 || new Set(options.map((o) => o.nakshatra)).size === 1,
    scoreMin: Math.min(...totals), scoreMax: Math.max(...totals), mostLikely: { moon: `${best.nakshatra} pada ${best.pada} (${best.sign})`, share: best.share, total: best.result.total, band: best.result.band, kootas: best.result.kootas, nadiDosha: best.result.nadiDosha, bhakootDosha: best.result.bhakootDosha },
    options: options.map((o) => ({ moon: `${o.nakshatra} pada ${o.pada} (${o.sign})`, from: o.from, to: o.to, share: Math.round(o.share * 100), total: o.result.total })),
  };
  const display = { me: chartSummary(me), partner: partnerChart ? chartSummary(partnerChart) : null, partnerInput: { name: pt.name, date: pt.date, timeMode: pt.timeMode, bucket: pt.bucket ?? null }, matching, manglik: { me: manglikMe, partner: manglikPartner }, favourablePeriods: fav, relationship: input.relationship };
  const ai = { person: { name: firstName(input.person.name), gender: input.person.gender, chart: compactChart(me), kpRelationshipCusps: kpHouses(me) }, partner: { name: firstName(pt.name), gender: pt.gender, birthTimeKnown: pt.timeMode === 'exact', chart: partnerChart ? compactChart(partnerChart) : null, kpRelationshipCusps: partnerChart ? kpHouses(partnerChart) : 'not available' }, relationship: input.relationship, matching, manglik: display.manglik, favourablePeriods: fav };
  return { display, ai };
}

async function varshphalData(input: Extract<ReportInput, { product: 'varshphal' }>): Promise<{ display: Record<string, unknown>; ai: Record<string, unknown> }> {
  const c = await chartFor(input.person);
  const year = forecastYear();
  const y = await yearAhead(c, year);
  const periodsAI = y.periods.filter((p) => p.level !== 'MD').map((p) => ({ level: p.level, lord: p.lord, under: p.parent, from: p.startISO.slice(0, 10), to: p.endISO.slice(0, 10), signifies: p.lordSignifies }));
  const display = { chart: chartSummary(c), year: y };
  const ai = { name: firstName(input.person.name), year, chart: compactChart(c), mahadashaThisYear: y.periods.filter((p) => p.level === 'MD').map((p) => ({ lord: p.lord, from: p.startISO.slice(0, 10), to: p.endISO.slice(0, 10), signifies: p.lordSignifies })), periods: periodsAI, transitsStart: y.startPositions, ingresses: y.ingresses.map((i) => ({ planet: i.planet, date: i.dateISO.slice(0, 10), from: i.fromSign, to: i.toSign, houseFromMoon: i.houseFromMoon, houseFromLagna: i.houseFromLagna })), saturnFromMoon: y.saturnFromMoon, months: y.months, varshaPravesh: { date: y.varshaPravesh.dateISO, varshaLagna: y.varshaPravesh.varshaLagna?.signVedic ?? 'not available (birth time unknown)', muntha: y.varshaPravesh.munthaSign, munthaHouse: y.varshaPravesh.munthaHouseFromVarshaLagna, ageCompleted: y.varshaPravesh.ageCompleted } };
  return { display, ai };
}

async function muhuratData(input: Extract<ReportInput, { product: 'muhurat' }>): Promise<{ display: Record<string, unknown>; ai: Record<string, unknown> }> {
  const today = DateTime.now().setZone('Asia/Kolkata').startOf('day');
  const from = DateTime.fromISO(input.fromDate, { zone: 'Asia/Kolkata' }), to = DateTime.fromISO(input.toDate, { zone: 'Asia/Kolkata' });
  if (!from.isValid || !to.isValid || from < today || to < from || to.diff(from, 'days').days > 120 || from.diff(today, 'days').days > 365) throw new InputError('Choose a date range that starts today or later and is at most 120 days long.');
  const place = resolvePlace(input.eventPlaceId);
  const lahiri = await chartFor(input.person, 'LAHIRI');
  const uncertain = lahiri.warnings.some((w) => w.startsWith('MOON_NAKSHATRA_CHANGES_THIS_DAY') || w.startsWith('MOON_SIGN_CHANGES_THIS_DAY'));
  const person = uncertain ? null : { nakshatraIndex: lahiri.moon.nakshatraIndex, moonSignIndex: lahiri.moon.signIndex };
  const res = await findMuhurats({ event: input.event, fromDate: input.fromDate, toDate: input.toDate, lat: place.lat, lon: place.lon, tz: place.tz, person, maxResults: 6 });
  const display = { event: input.event, place: place.label, personMoon: { nakshatra: lahiri.moon.nakshatra, rashi: lahiri.moon.signVedic, usedForFilters: !!person }, result: res };
  const ai = { name: firstName(input.person.name), event: input.event, place: place.label, range: { from: input.fromDate, to: input.toDate }, personalFilters: person ? `Tara Bala and Chandra Bala applied for janma nakshatra ${lahiri.moon.nakshatra}, Moon sign ${lahiri.moon.signVedic}` : 'not applied: birth-time unknown and the Moon changed nakshatra/sign that day', windows: res.windows.map((w) => ({ weekday: w.weekday, date: w.date, from: w.fromISO.slice(11, 16), to: w.toISO.slice(11, 16), endsNextDay: w.toISO.slice(0, 10) !== w.date, nakshatra: w.nakshatra, tithi: w.tithi, yoga: w.yoga })), blockedPeriods: res.blockedPeriods, noDatesFound: res.windows.length === 0 };
  return { display, ai };
}

export async function buildReportData(input: ReportInput): Promise<{ display: Record<string, unknown>; ai: Record<string, unknown> }> {
  try {
    if (input.product === 'varshphal') return await varshphalData(input);
    if (input.product === 'love') return await loveData(input);
    return await muhuratData(input);
  } catch (e) {
    if (e instanceof InputError) throw e;
    const msg = (e as Error)?.message ?? '';
    if (/Invalid date|Invalid DateTime|Sunrise\/sunset not found|Invalid date range/i.test(msg)) throw new InputError('Please check the date, time and place you entered.');
    throw e;
  }
}

const sleep = (ms: number): Promise<void> => new Promise((r) => setTimeout(r, ms));
function normalise(product: ProductId, raw: unknown): AiReport {
  const r = raw as Partial<AiReport>;
  if (!r || typeof r.headline !== 'string' || !Array.isArray(r.sections) || r.sections.length === 0) throw new Error('AI response missing fields');
  const order = SECTION_PLAN[product].map((s) => s.id);
  const sections = r.sections
    .filter((s) => s && typeof s.body === 'string')
    .map((s) => ({ id: String(s.id), title: String(s.title ?? ''), body: String(s.body).replace(/[*#]{1,3}/g, ''), keyPoints: Array.isArray(s.keyPoints) ? s.keyPoints.map(String) : [] }))
    .sort((a, b) => (order.indexOf(a.id) + 100) % 100 - (order.indexOf(b.id) + 100) % 100);
  return { headline: r.headline, summary: String(r.summary ?? ''), sections, closing: String(r.closing ?? '') };
}
function mockReport(product: ProductId, name: string): AiReport {
  return {
    headline: `${name}, your ${product} report (preview text)`, summary: 'This is placeholder text because GEMINI_API_KEY is not set. The charts and tables below are real calculations.',
    sections: SECTION_PLAN[product].map((s) => ({ id: s.id, title: s.title, body: `Preview text for "${s.title}".\n\nSet GEMINI_API_KEY to generate the real personalised text.`, keyPoints: ['Preview point'] })),
    closing: 'With warm wishes from The Vedic Pulse.',
  };
}

export async function writeReport(product: ProductId, lang: Lang, name: string, aiData: Record<string, unknown>): Promise<{ ai: AiReport; model: string }> {
  const key = env('GEMINI_API_KEY');
  if (!key) {
    if (IS_PROD) throw new Error('GEMINI_API_KEY missing');
    return { ai: mockReport(product, firstName(name)), model: 'mock' };
  }
  const { GoogleGenAI } = await import('@google/genai');
  const ai = new GoogleGenAI({ apiKey: key });
  const models = [env('GEMINI_MODEL', 'gemini-3.8-flash'), env('GEMINI_FALLBACK_MODEL', 'gemini-3.5-flash-lite')];
  const sys = systemInstruction(lang), user = userPrompt(product, firstName(name), aiData);
  let last: unknown = null;
  for (const model of models) {
    for (let attempt = 0; attempt < 2; attempt++) {
      try {
        const res = await ai.models.generateContent({ model, contents: user, config: { systemInstruction: sys, responseMimeType: 'application/json', responseJsonSchema: REPORT_SCHEMA, temperature: 0.7, maxOutputTokens: 24000 } });
        return { ai: normalise(product, JSON.parse(res.text ?? '')), model };
      } catch (e) {
        last = e;
        console.warn(`[gemini] ${model} attempt ${attempt + 1} failed:`, (e as Error).message);
        await sleep(1500 * (attempt + 1));
      }
    }
  }
  throw new Error(`Report writing failed: ${(last as Error)?.message ?? 'unknown'}`);
}
````

FILE: `server/app.ts`

````ts
// server/app.ts — all API routes. Used by server.ts (AI Studio preview / local) and api/index.ts (Vercel).
import express, { type NextFunction, type Request, type Response } from 'express';
import { z } from 'zod';
import { ADDON_PRICE_PAISE, BUSINESS, PRODUCTS, SITE_URL, env, forecastYear, paymentMode, type ProductId } from './config.js';
import { getStore, type OrderDoc } from './db.js';
import { createRazorpayOrder, fetchOrderPayments, fetchPayment, newAccessKey, newOrderId, refundPayment, safeEqualHex, sha256, verifyCheckoutSignature, verifyWebhookSignature } from './payments.js';
import { reportEmailHtml, sendEmail, sendMetaPurchase } from './integrations.js';
import { InputError, buildReportData, writeReport, type ReportInput } from './report/generate.js';
import { searchPlaces } from './astro/places.js';
import { TIME_BUCKETS } from './astro/core.js';

// ---------- validation ----------
const date = z.string().regex(/^\d{4}-\d{2}-\d{2}$/).refine((d) => !Number.isNaN(Date.parse(`${d}T00:00:00Z`)), 'Invalid date');
const dob = date.refine((d) => d >= '1900-01-01' && Date.parse(`${d}T00:00:00Z`) <= Date.now(), 'Date of birth must be between 1900 and today');
const time = z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/);
const gender = z.enum(['male', 'female', 'other']);
const person = z.object({ name: z.string().trim().min(2).max(60), gender, date: dob, time: time.nullable(), placeId: z.string().min(1).max(20) });
const partner = z.object({ name: z.string().trim().min(2).max(60), gender, date: dob, timeMode: z.enum(['exact', 'approx', 'unknown']), time: time.nullable().optional(), bucket: z.enum(Object.keys(TIME_BUCKETS) as [string, ...string[]]).nullable().optional(), placeId: z.string().max(20).nullable().optional() });
const inputSchema = z.discriminatedUnion('product', [
  z.object({ product: z.literal('varshphal'), person }),
  z.object({ product: z.literal('love'), person, partner, relationship: z.enum(['dating', 'engaged', 'married', 'interested', 'other']) }),
  z.object({ product: z.literal('muhurat'), person, event: z.enum(['griha_pravesh', 'vehicle', 'business', 'engagement', 'marriage']), eventPlaceId: z.string().min(1).max(20), fromDate: date, toDate: date }),
]);
const orderSchema = z.object({
  input: inputSchema,
  customer: z.object({ name: z.string().trim().min(2).max(60), email: z.string().trim().toLowerCase().email().max(120), phone: z.string().trim().regex(/^(\+?91)?[6-9]\d{9}$/, 'Enter a valid 10-digit Indian mobile number') }),
  language: z.enum(['en', 'hi', 'bn']),
  consent: z.object({ terms: z.literal(true), age18: z.literal(true) }),
  addonOf: z.object({ orderId: z.string().max(40), k: z.string().max(80) }).nullable().optional(),
  tracking: z.object({ fbp: z.string().max(200).optional(), fbc: z.string().max(300).optional(), utm: z.record(z.string(), z.string().max(200)).optional() }).optional(),
});

// ---------- helpers ----------
type Handler = (req: Request, res: Response) => Promise<unknown>;
const wrap = (fn: Handler) => (req: Request, res: Response, next: NextFunction): void => { fn(req, res).catch(next); };
const ipOf = (req: Request): string => String(req.headers['x-forwarded-for'] ?? '').split(',')[0].trim() || req.socket.remoteAddress || 'unknown';
const hits = new Map<string, number[]>();
function limited(req: Request, bucket: string, max: number, perMs: number): boolean {
  const key = `${bucket}:${ipOf(req)}`, now = Date.now();
  const arr = (hits.get(key) ?? []).filter((t) => now - t < perMs);
  arr.push(now); hits.set(key, arr);
  if (hits.size > 5000) hits.clear();
  return arr.length > max;
}
function keyOk(o: OrderDoc, k: unknown): boolean {
  if (typeof k !== 'string' || k.length < 20) return false;
  const h = sha256(k);
  return safeEqualHex(h, o.accessKeyHash) || (o.extraKeyHashes ?? []).some((x) => safeEqualHex(h, x));
}
const baseUrl = (req?: Request): string => (env('SITE_URL') || !req ? SITE_URL : `${req.protocol}://${req.get('host')}`);
const reportLink = (base: string, id: string, k: string): string => `${base}/report/${encodeURIComponent(id)}?k=${encodeURIComponent(k)}`;
const timeout = <T>(p: Promise<T>, ms: number): Promise<T | null> => Promise.race([p, new Promise<null>((r) => setTimeout(() => r(null), ms))]);

async function markPaid(o: OrderDoc, paymentId: string, k?: string, base: string = SITE_URL): Promise<void> {
  const store = await getStore();
  const fresh = await store.getOrder(o.id);
  if (!fresh || fresh.status !== 'created') return; // idempotent
  await store.updateOrder(o.id, { status: 'paid', razorpayPaymentId: paymentId, paidAt: new Date().toISOString() });
  const tasks: Promise<unknown>[] = [];
  if (!fresh.capiSent) tasks.push(sendMetaPurchase(fresh).then(async (ok) => { if (ok) await store.updateOrder(o.id, { capiSent: true }); }));
  if (!fresh.emailSent && k) tasks.push(sendEmail(fresh.customer.email, `Your ${PRODUCTS[fresh.product].name} is ready`, reportEmailHtml(fresh.customer.name, PRODUCTS[fresh.product].name, reportLink(base, o.id, k))).then(async (ok) => { if (ok) await store.updateOrder(o.id, { emailSent: true }); }));
  await timeout(Promise.allSettled(tasks), 3000);
}

async function generate(o: OrderDoc): Promise<void> {
  const store = await getStore();
  try {
    const data = await buildReportData(o.input as unknown as ReportInput);
    const name = (o.input as { person: { name: string } }).person.name;
    const written = await writeReport(o.product, o.language, name, data.ai);
    await store.updateOrder(o.id, { status: 'ready', readyAt: new Date().toISOString(), error: '', report: { version: 1, product: o.product, language: o.language, generatedAt: new Date().toISOString(), model: written.model, data: data.display, ai: written.ai } });
    await store.incrementDelivered();
  } catch (e) {
    console.error('[generate] failed', o.id, e);
    await store.updateOrder(o.id, { status: 'failed', error: String((e as Error).message ?? e).slice(0, 300), attempts: (o.attempts ?? 0) + 1 });
  }
}
function publicOrder(o: OrderDoc): Record<string, unknown> {
  return { id: o.id, product: o.product, productName: PRODUCTS[o.product].name, status: o.status, amount: o.amountPaise / 100, language: o.language, customerName: o.customer.name, email: o.customer.email, createdAt: o.createdAt, paidAt: o.paidAt, paymentId: o.razorpayPaymentId, attempts: o.attempts ?? 0 };
}
function teaser(product: ProductId, d: Record<string, unknown>): Record<string, unknown> {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const x = d as any;
  if (product === 'varshphal') return { year: x.year.year, lagna: x.chart.timeKnown ? { sign: x.chart.lagna.signVedic, nakshatra: x.chart.lagna.nakshatra } : null, rashi: x.chart.moon.signVedic, nakshatra: x.chart.moon.nakshatra, pada: x.chart.moon.pada, dasha: { md: x.chart.dasha.current.md, ad: x.chart.dasha.current.ad }, lagnaWindow: x.chart.windows.lagnaSign, warnings: x.chart.warnings, periodsInYear: x.year.periods.filter((p: { level: string }) => p.level === 'AD').length };
  if (product === 'love') return { me: { rashi: x.me.moon.signVedic, nakshatra: x.me.moon.nakshatra, lagna: x.me.timeKnown ? x.me.lagna.signVedic : null }, partnerMoonCertain: x.matching.partnerMoonCertain, partnerMoonOptions: x.matching.options.map((o: { moon: string; share: number }) => ({ moon: o.moon, share: o.share })), band: x.matching.mostLikely.band, warnings: x.me.warnings };
  return { event: x.event, place: x.place, datesFound: x.result.windows.length, blocked: x.result.blockedPeriods.map((b: { reason: string }) => b.reason), personalFilters: x.personMoon.usedForFilters, rashi: x.personMoon.rashi, nakshatra: x.personMoon.nakshatra };
}

export function createApp(): express.Express {
  const app = express();
  app.set('trust proxy', true);
  app.disable('x-powered-by');

  // Razorpay webhook needs the raw body: register BEFORE the JSON parser.
  app.post('/api/payments/webhook', express.raw({ type: '*/*', limit: '1mb' }), wrap(async (req, res) => {
    const raw = Buffer.isBuffer(req.body) ? req.body : Buffer.from(typeof req.body === 'string' ? req.body : JSON.stringify(req.body ?? {}));
    if (!verifyWebhookSignature(raw, String(req.headers['x-razorpay-signature'] ?? ''))) return res.status(400).json({ ok: false });
    const evt = JSON.parse(raw.toString('utf8')) as { event?: string; payload?: { payment?: { entity?: { id: string; order_id: string; status: string } } } };
    const pay = evt.payload?.payment?.entity;
    if (pay && (evt.event === 'payment.captured' || evt.event === 'order.paid')) {
      const store = await getStore();
      const o = await store.findByRazorpayOrderId(pay.order_id);
      if (o) await markPaid(o, pay.id);
    }
    return res.json({ ok: true });
  }));
  app.use(express.json({ limit: '60kb' }));
  app.use(express.urlencoded({ extended: false, limit: '20kb' }));

  app.get('/api/health', wrap(async (_req, res) => {
    let mode = 'unknown'; try { mode = paymentMode(); } catch (e) { mode = `error: ${(e as Error).message}`; }
    let db = 'unknown'; try { db = (await getStore()).kind; } catch (e) { db = `error: ${(e as Error).message}`; }
    res.json({ ok: !mode.startsWith('error') && !db.startsWith('error'), payments: mode, db, gemini: !!env('GEMINI_API_KEY'), email: !!env('RESEND_API_KEY'), capi: !!env('META_CAPI_TOKEN'), time: new Date().toISOString() });
  }));

  app.get('/api/public-config', wrap(async (_req, res) => {
    let mode: string; try { mode = paymentMode(); } catch { mode = 'misconfigured'; }
    res.set('Cache-Control', 'public, max-age=300');
    res.json({
      brand: BUSINESS.brand, business: BUSINESS, siteUrl: SITE_URL, forecastYear: forecastYear(), paymentMode: mode,
      razorpayKeyId: env('RAZORPAY_KEY_ID'), metaPixelId: env('META_PIXEL_ID'), sourceCodeUrl: env('SOURCE_CODE_URL'),
      products: Object.fromEntries(Object.values(PRODUCTS).map((p) => [p.id, { name: p.name, price: p.pricePaise / 100 }])), addonPrice: ADDON_PRICE_PAISE / 100,
    });
  }));

  app.get('/api/places', (req, res) => {
    if (limited(req, 'places', 120, 60000)) { res.status(429).json({ error: 'Too many requests' }); return; }
    res.set('Cache-Control', 'public, max-age=86400');
    res.json({ results: searchPlaces(String(req.query.q ?? ''), 8) });
  });

  app.post('/api/preview', wrap(async (req, res) => {
    if (limited(req, 'preview', 30, 60000)) return res.status(429).json({ error: 'Too many requests, please wait a minute.' });
    const parsed = inputSchema.safeParse(req.body?.input);
    if (!parsed.success) return res.status(400).json({ error: 'Please check the details you entered.', issues: parsed.error.issues.map((i) => i.path.join('.')) });
    const data = await buildReportData(parsed.data as ReportInput);
    res.json({ teaser: teaser(parsed.data.product, data.display) });
  }));

  app.post('/api/orders', wrap(async (req, res) => {
    if (limited(req, 'orders', 10, 60000)) return res.status(429).json({ error: 'Too many requests, please wait a minute.' });
    const parsed = orderSchema.safeParse(req.body);
    if (!parsed.success) return res.status(400).json({ error: parsed.error.issues[0]?.message ?? 'Please check the details you entered.', issues: parsed.error.issues.map((i) => i.path.join('.')) });
    const b = parsed.data;
    await buildReportData(b.input as ReportInput); // validates the birth data can be calculated before taking money
    const store = await getStore();
    const product = b.input.product as ProductId;
    let amountPaise = PRODUCTS[product].pricePaise;
    let addonOf: string | undefined;
    if (b.addonOf) {
      const prev = await store.getOrder(b.addonOf.orderId);
      if (prev && keyOk(prev, b.addonOf.k) && ['ready', 'paid', 'generating'].includes(prev.status) && prev.product !== product && Date.now() - Date.parse(prev.paidAt ?? prev.createdAt) < 7 * 86400000) { amountPaise = ADDON_PRICE_PAISE; addonOf = prev.id; }
    }
    const id = newOrderId(), k = newAccessKey();
    const rzp = await createRazorpayOrder(amountPaise, id, { orderId: id, product });
    const phone = b.customer.phone.replace(/\D/g, '').slice(-10);
    const doc: OrderDoc = {
      id, product, amountPaise, status: 'created', razorpayOrderId: rzp.id, accessKeyHash: sha256(k),
      customer: { name: b.customer.name, email: b.customer.email, phone }, language: b.language, input: b.input as unknown as Record<string, unknown>,
      createdAt: new Date().toISOString(), addonOf, consent: { terms: true, age18: true, at: new Date().toISOString() },
      tracking: { fbp: b.tracking?.fbp, fbc: b.tracking?.fbc, utm: b.tracking?.utm, ip: ipOf(req), ua: String(req.headers['user-agent'] ?? '').slice(0, 300) },
    };
    await store.createOrder(doc);
    let mode: string; try { mode = paymentMode(); } catch { mode = 'misconfigured'; }
    res.json({
      orderId: id, accessKey: k, amount: amountPaise / 100, mode,
      checkout: { key: env('RAZORPAY_KEY_ID'), order_id: rzp.id, amount: amountPaise, currency: 'INR', name: BUSINESS.brand, description: PRODUCTS[product].name, prefill: { name: b.customer.name, email: b.customer.email, contact: `+91${phone}` }, notes: { orderId: id }, callback_url: `${baseUrl(req)}/api/payments/callback?o=${encodeURIComponent(id)}&k=${encodeURIComponent(k)}`, redirect: true, theme: { color: '#2B2766' } },
    });
  }));

  const callback: Handler = async (req, res) => {
    const o = String(req.query.o ?? ''), k = String(req.query.k ?? '');
    const src = { ...(req.query as Record<string, unknown>), ...((req.body as Record<string, unknown>) ?? {}) };
    const store = await getStore();
    const order = await store.getOrder(o);
    if (!order || !keyOk(order, k)) return res.redirect(303, '/?payment=unknown');
    const pid = String(src.razorpay_payment_id ?? ''), roid = String(src.razorpay_order_id ?? ''), sig = String(src.razorpay_signature ?? '');
    if (pid && roid === order.razorpayOrderId && verifyCheckoutSignature(roid, pid, sig)) {
      await markPaid(order, pid, k, baseUrl(req));
      return res.redirect(303, `/report/${encodeURIComponent(o)}?k=${encodeURIComponent(k)}`);
    }
    return res.redirect(303, `/${order.product}?failed=1&o=${encodeURIComponent(o)}`);
  };
  app.post('/api/payments/callback', wrap(callback));
  app.get('/api/payments/callback', wrap(callback));

  app.post('/api/payments/demo-complete', wrap(async (req, res) => {
    if (paymentMode() !== 'demo') return res.status(403).json({ error: 'Demo payments are disabled' });
    const store = await getStore();
    const order = await store.getOrder(String(req.body?.orderId ?? ''));
    if (!order || !keyOk(order, req.body?.k)) return res.status(404).json({ error: 'Order not found' });
    await markPaid(order, `pay_demo_${order.id}`, String(req.body.k), baseUrl(req));
    res.json({ redirect: `/report/${encodeURIComponent(order.id)}?k=${encodeURIComponent(String(req.body.k))}` });
  }));

  app.get('/api/reports/:id', wrap(async (req, res) => {
    const store = await getStore();
    let order = await store.getOrder(String(req.params.id));
    if (!order || !keyOk(order, req.query.k)) return res.status(404).json({ error: 'Report not found. Please use the link from your email or the "Find my report" page.' });
    if (order.status === 'created' && paymentMode() !== 'demo') {
      const pays = await fetchOrderPayments(order.razorpayOrderId);
      const ok = pays.find((p) => p.status === 'captured' || p.status === 'authorized');
      if (ok) { await markPaid(order, ok.id, String(req.query.k), baseUrl(req)); order = (await store.getOrder(order.id)) as OrderDoc; }
    }
    if (order.status === 'created') return res.json({ status: 'unpaid', order: publicOrder(order) });
    if (order.status === 'refunded') return res.json({ status: 'refunded', order: publicOrder(order) });
    if (order.status !== 'ready' && (await store.claimGeneration(order.id))) {
      await generate(order);
      order = (await store.getOrder(order.id)) as OrderDoc;
    }
    if (order.status === 'ready') return res.json({ status: 'ready', order: publicOrder(order), report: order.report });
    if (order.status === 'failed' && (order.attempts ?? 0) >= 4) return res.json({ status: 'failed', order: publicOrder(order) });
    return res.json({ status: 'generating', order: publicOrder(order) });
  }));

  app.post('/api/reports/recover', wrap(async (req, res) => {
    if (limited(req, 'recover', 6, 10 * 60000)) return res.status(429).json({ error: 'Too many attempts. Please try again in 10 minutes.' });
    const email = String(req.body?.email ?? '').trim().toLowerCase(), pid = String(req.body?.paymentId ?? '').trim();
    if (!email || !/^pay_[A-Za-z0-9]+$/.test(pid)) return res.status(400).json({ error: 'Enter your email and the payment ID (starts with pay_) from your Razorpay receipt.' });
    const store = await getStore();
    let order = await store.findByPaymentId(pid);
    if (!order) {
      const pay = await fetchPayment(pid);
      if (pay && (pay.status === 'captured' || pay.status === 'authorized')) {
        order = await store.findByRazorpayOrderId(pay.order_id);
        if (order) await markPaid(order, pid);
      }
    }
    if (!order || order.customer.email !== email) return res.status(404).json({ error: 'We could not match that payment and email. Please contact support.' });
    const k = newAccessKey();
    const fresh = (await store.getOrder(order.id)) as OrderDoc;
    await store.updateOrder(order.id, { extraKeyHashes: [...(fresh.extraKeyHashes ?? []), sha256(k)].slice(-5) });
    res.json({ link: `/report/${encodeURIComponent(order.id)}?k=${encodeURIComponent(k)}` });
  }));

  app.post('/api/reviews', wrap(async (req, res) => {
    const s = z.object({ orderId: z.string().max(40), k: z.string().max(80), rating: z.number().int().min(1).max(5), text: z.string().trim().min(10).max(600), displayName: z.string().trim().min(2).max(40), city: z.string().trim().max(40), consentToPublish: z.literal(true) }).safeParse(req.body);
    if (!s.success) return res.status(400).json({ error: 'Please complete the review form.' });
    const store = await getStore();
    const o = await store.getOrder(s.data.orderId);
    if (!o || !keyOk(o, s.data.k) || o.status !== 'ready') return res.status(403).json({ error: 'Only customers can review.' });
    await store.addReview({ id: o.id, orderId: o.id, product: o.product, rating: s.data.rating, text: s.data.text, displayName: s.data.displayName, city: s.data.city, approved: false, createdAt: new Date().toISOString() });
    res.json({ ok: true });
  }));
  app.get('/api/reviews', wrap(async (_req, res) => {
    const store = await getStore();
    const [reviews, delivered] = await Promise.all([store.listReviews(true, 12), store.deliveredCount()]);
    res.set('Cache-Control', 'public, max-age=600');
    res.json({ reviews: reviews.map((r) => ({ displayName: r.displayName, city: r.city, rating: r.rating, text: r.text, product: r.product, createdAt: r.createdAt.slice(0, 10) })), delivered });
  }));

  // ---------- admin (header x-admin-password) ----------
  const admin = (req: Request, res: Response, next: NextFunction): void => {
    const pw = env('ADMIN_PASSWORD');
    if (pw.length < 12 || !safeEqualHex(sha256(String(req.headers['x-admin-password'] ?? '')), sha256(pw))) { res.status(404).json({ error: 'Not found' }); return; }
    next();
  };
  app.get('/api/admin/orders', admin, wrap(async (req, res) => {
    const store = await getStore();
    const list = await store.listOrders(Math.min(200, Number(req.query.limit ?? 50)));
    res.json({ orders: list.map((o) => ({ ...publicOrder(o), input: o.input, error: o.error ?? '' })), deliveredCount: await store.deliveredCount() });
  }));
  app.post('/api/admin/orders/:id/regenerate', admin, wrap(async (req, res) => {
    const store = await getStore();
    const o = await store.getOrder(String(req.params.id));
    if (!o || !o.razorpayPaymentId) return res.status(404).json({ error: 'Not found or unpaid' });
    await store.updateOrder(o.id, { status: 'paid', attempts: 0 });
    if (await store.claimGeneration(o.id)) await generate((await store.getOrder(o.id)) as OrderDoc);
    res.json({ order: publicOrder((await store.getOrder(o.id)) as OrderDoc) });
  }));
  app.post('/api/admin/orders/:id/input', admin, wrap(async (req, res) => {
    // Support tool: replace wrong birth details (customer asked within 48 h) and regenerate once.
    const store = await getStore();
    const o = await store.getOrder(String(req.params.id));
    const parsed = inputSchema.safeParse(req.body?.input);
    if (!o || !o.razorpayPaymentId) return res.status(404).json({ error: 'Not found or unpaid' });
    if (!parsed.success || parsed.data.product !== o.product) return res.status(400).json({ error: 'Invalid input for this product' });
    await buildReportData(parsed.data as ReportInput);
    await store.updateOrder(o.id, { input: parsed.data as unknown as Record<string, unknown>, status: 'paid', attempts: 0 });
    if (await store.claimGeneration(o.id)) await generate((await store.getOrder(o.id)) as OrderDoc);
    res.json({ order: publicOrder((await store.getOrder(o.id)) as OrderDoc) });
  }));
  app.post('/api/admin/orders/:id/link', admin, wrap(async (req, res) => {
    const store = await getStore();
    const o = await store.getOrder(String(req.params.id));
    if (!o) return res.status(404).json({ error: 'Not found' });
    const k = newAccessKey();
    await store.updateOrder(o.id, { extraKeyHashes: [...(o.extraKeyHashes ?? []), sha256(k)].slice(-5) });
    res.json({ link: reportLink(baseUrl(req), o.id, k) });
  }));
  app.post('/api/admin/orders/:id/refund', admin, wrap(async (req, res) => {
    const store = await getStore();
    const o = await store.getOrder(String(req.params.id));
    if (!o || !o.razorpayPaymentId) return res.status(404).json({ error: 'Not found or unpaid' });
    const r = await refundPayment(o.razorpayPaymentId);
    if (r.ok) await store.updateOrder(o.id, { status: 'refunded' });
    res.json(r);
  }));
  app.get('/api/admin/reviews', admin, wrap(async (_req, res) => { const store = await getStore(); res.json({ reviews: await store.listReviews(false, 100) }); }));
  app.post('/api/admin/reviews/:id', admin, wrap(async (req, res) => { const store = await getStore(); await store.approveReview(String(req.params.id), !!req.body?.approved); res.json({ ok: true }); }));
  app.get('/api/admin/selftest', admin, wrap(async (_req, res) => {
    const lines: string[] = []; const log = console.log, err = console.error;
    console.log = (...a: unknown[]) => lines.push(a.join(' ')); console.error = (...a: unknown[]) => lines.push(a.join(' '));
    try { const { runSelfTest } = await import('./astro/selftest.js'); const r = await runSelfTest(); res.json({ ...r, lines }); } finally { console.log = log; console.error = err; }
  }));

  app.use('/api', (_req, res) => { res.status(404).json({ error: 'Not found' }); });
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  app.use((err: unknown, _req: Request, res: Response, _next: NextFunction) => {
    if (err instanceof InputError) { res.status(400).json({ error: err.message }); return; }
    if (err instanceof SyntaxError) { res.status(400).json({ error: 'Invalid request' }); return; }
    console.error('[api] error', err);
    res.status(500).json({ error: 'Something went wrong. Please try again in a moment.' });
  });
  return app;
}
````

FILE: `server/astro/core.ts`

````ts
// server/astro/core.ts
// The Vedic Pulse — KP astrology calculation core.
// Swiss Ephemeris (swisseph-wasm, AGPL-3.0) + KP (Krishnamurti) ayanamsa + Placidus houses.
// DO NOT let AI rewrite the maths in this file. It is tested by server/astro/selftest.ts.
import { DateTime } from 'luxon';

export const SIGNS = ['Aries', 'Taurus', 'Gemini', 'Cancer', 'Leo', 'Virgo', 'Libra', 'Scorpio', 'Sagittarius', 'Capricorn', 'Aquarius', 'Pisces'] as const;
export const SIGNS_VEDIC = ['Mesha', 'Vrishabha', 'Mithuna', 'Karka', 'Simha', 'Kanya', 'Tula', 'Vrishchika', 'Dhanu', 'Makara', 'Kumbha', 'Meena'] as const;
export const NAKSHATRAS = ['Ashwini', 'Bharani', 'Krittika', 'Rohini', 'Mrigashira', 'Ardra', 'Punarvasu', 'Pushya', 'Ashlesha', 'Magha', 'Purva Phalguni', 'Uttara Phalguni', 'Hasta', 'Chitra', 'Swati', 'Vishakha', 'Anuradha', 'Jyeshtha', 'Mula', 'Purva Ashadha', 'Uttara Ashadha', 'Shravana', 'Dhanishta', 'Shatabhisha', 'Purva Bhadrapada', 'Uttara Bhadrapada', 'Revati'] as const;

export type Planet = 'Sun' | 'Moon' | 'Mars' | 'Mercury' | 'Jupiter' | 'Venus' | 'Saturn' | 'Rahu' | 'Ketu';
export const PLANETS: Planet[] = ['Sun', 'Moon', 'Mars', 'Mercury', 'Jupiter', 'Venus', 'Saturn', 'Rahu', 'Ketu'];
export const SIGN_LORDS: Planet[] = ['Mars', 'Venus', 'Mercury', 'Moon', 'Sun', 'Mercury', 'Venus', 'Mars', 'Jupiter', 'Saturn', 'Saturn', 'Jupiter'];
// Vimshottari order and years (also the KP star/sub lord order)
export const DASHA_ORDER: Planet[] = ['Ketu', 'Venus', 'Sun', 'Moon', 'Mars', 'Rahu', 'Jupiter', 'Saturn', 'Mercury'];
export const DASHA_YEARS: Record<Planet, number> = { Ketu: 7, Venus: 20, Sun: 6, Moon: 10, Mars: 7, Rahu: 18, Jupiter: 16, Saturn: 19, Mercury: 17 };
export const NAK_SPAN = 360 / 27; // 13°20'
export const YEAR_DAYS = 365.25; // Vimshottari year length used by this engine
const EPS = 1e-9;

export type AyanamsaSystem = 'KP' | 'LAHIRI';

// ---------- Swiss Ephemeris (WASM) singleton ----------
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Swe = any;
let swePromise: Promise<Swe> | null = null;
export function getSwe(): Promise<Swe> {
  if (!swePromise) {
    swePromise = (async () => {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const mod: any = await import('swisseph-wasm');
      const SwissEph = mod.default ?? mod;
      const swe = new SwissEph();
      await swe.initSwissEph();
      return swe;
    })().catch((err) => {
      swePromise = null; // allow retry on next call
      throw err;
    });
  }
  return swePromise;
}

const SE_PLANET_ID: Record<Exclude<Planet, 'Ketu'>, number> = { Sun: 0, Moon: 1, Mercury: 2, Venus: 3, Mars: 4, Jupiter: 5, Saturn: 6, Rahu: 10 /* mean node */ };

function sidMode(swe: Swe, system: AyanamsaSystem): void {
  swe.set_sid_mode(system === 'KP' ? swe.SE_SIDM_KRISHNAMURTI : swe.SE_SIDM_LAHIRI, 0, 0);
}
function flags(swe: Swe): number {
  return swe.SEFLG_SWIEPH | swe.SEFLG_SPEED | swe.SEFLG_SIDEREAL;
}
export const norm360 = (x: number): number => ((x % 360) + 360) % 360;
/** signed smallest difference a-b in (-180,180] */
export const angDiff = (a: number, b: number): number => {
  let d = norm360(a - b);
  if (d > 180) d -= 360;
  return d;
};

/** Sidereal longitude + speed of a planet. Synchronous after getSwe(). */
export function planetLon(swe: Swe, jdUt: number, planet: Planet, system: AyanamsaSystem): { lon: number; speed: number } {
  sidMode(swe, system);
  if (planet === 'Ketu') {
    const r = swe.calc_ut(jdUt, SE_PLANET_ID.Rahu, flags(swe));
    return { lon: norm360(r[0] + 180), speed: r[3] };
  }
  const r = swe.calc_ut(jdUt, SE_PLANET_ID[planet], flags(swe));
  return { lon: norm360(r[0]), speed: r[3] };
}

/** Sidereal Placidus cusps (index 1..12) and ascendant. */
export function siderealHouses(swe: Swe, jdUt: number, lat: number, lon: number, system: AyanamsaSystem): { cusps: number[]; asc: number; mc: number } {
  sidMode(swe, system);
  const h = swe.houses_ex(jdUt, swe.SEFLG_SIDEREAL, lat, lon, 'P');
  const cusps: number[] = [0];
  for (let i = 1; i <= 12; i++) cusps.push(norm360(h.cusps[i]));
  return { cusps, asc: norm360(h.ascmc[0]), mc: norm360(h.ascmc[1]) };
}

export function ayanamsaValue(swe: Swe, jdUt: number, system: AyanamsaSystem): number {
  sidMode(swe, system);
  return swe.get_ayanamsa_ut(jdUt);
}

// ---------- Time ----------
export interface TimeInput { date: string; time: string; tz: string } // date YYYY-MM-DD, time HH:mm or HH:mm:ss (local wall clock), IANA tz
export function localToUtc(t: TimeInput): { utc: DateTime; local: DateTime; offsetMinutes: number } {
  const time = /^\d{2}:\d{2}$/.test(t.time) ? `${t.time}:00` : t.time;
  const local = DateTime.fromISO(`${t.date}T${time}`, { zone: t.tz });
  if (!local.isValid) throw new Error(`Invalid date/time/timezone: ${t.date} ${t.time} ${t.tz} (${local.invalidExplanation ?? ''})`);
  return { utc: local.toUTC(), local, offsetMinutes: local.offset };
}
export function jdFromUtc(swe: Swe, utc: DateTime): number {
  const u = utc.toUTC();
  const hour = u.hour + u.minute / 60 + (u.second + u.millisecond / 1000) / 3600;
  return swe.julday(u.year, u.month, u.day, hour);
}
export function utcFromJd(jd: number): DateTime {
  // JD 2440587.5 = 1970-01-01T00:00:00Z
  return DateTime.fromMillis(Math.round((jd - 2440587.5) * 86400000), { zone: 'utc' });
}
export function jdToLocalISO(jd: number, tz: string): string {
  return utcFromJd(jd).setZone(tz).startOf('second').toISO({ suppressMilliseconds: true }) ?? '';
}

// ---------- KP lords ----------
export interface PointInfo {
  lon: number; // sidereal longitude 0..360
  signIndex: number; sign: string; signVedic: string; signLord: Planet;
  degInSign: number; dms: string; // e.g. 23°14'35"
  nakshatraIndex: number; nakshatra: string; pada: number;
  starLord: Planet; subLord: Planet; subSubLord: Planet;
}
export function formatDms(deg: number): string {
  let d = Math.floor(deg + EPS);
  let m = Math.floor((deg - d) * 60 + EPS);
  let s = Math.round(((deg - d) * 60 - m) * 60);
  if (s >= 60) { s -= 60; m += 1; }
  if (m >= 60) { m -= 60; d += 1; }
  return `${d}°${String(m).padStart(2, '0')}'${String(s).padStart(2, '0')}"`;
}
function lordAt(spanStartLord: Planet, span: number, within: number): { lord: Planet; start: number; size: number } {
  const startIdx = DASHA_ORDER.indexOf(spanStartLord);
  let acc = 0;
  for (let k = 0; k < 9; k++) {
    const lord = DASHA_ORDER[(startIdx + k) % 9];
    const size = (span * DASHA_YEARS[lord]) / 120;
    if (within < acc + size - EPS || k === 8) return { lord, start: acc, size };
    acc += size;
  }
  throw new Error('unreachable');
}
export function describeLongitude(lonIn: number): PointInfo {
  const lon = norm360(lonIn);
  const signIndex = Math.min(11, Math.floor(lon / 30 + EPS));
  const degInSign = Math.max(0, lon - signIndex * 30);
  const nakshatraIndex = Math.min(26, Math.floor(lon / NAK_SPAN + EPS));
  const within = Math.max(0, lon - nakshatraIndex * NAK_SPAN);
  const pada = Math.min(4, Math.floor(within / (NAK_SPAN / 4) + EPS) + 1);
  const starLord = DASHA_ORDER[nakshatraIndex % 9];
  const sub = lordAt(starLord, NAK_SPAN, within);
  const subSub = lordAt(sub.lord, sub.size, within - sub.start);
  return {
    lon, signIndex, sign: SIGNS[signIndex], signVedic: SIGNS_VEDIC[signIndex], signLord: SIGN_LORDS[signIndex],
    degInSign, dms: formatDms(degInSign), nakshatraIndex, nakshatra: NAKSHATRAS[nakshatraIndex], pada,
    starLord, subLord: sub.lord, subSubLord: subSub.lord,
  };
}

// ---------- Vimshottari dasha ----------
export interface DashaPeriod { lord: Planet; level: 'MD' | 'AD' | 'PD'; startJd: number; endJd: number; parent?: string }
export function dashaStart(moonLon: number, birthJd: number): { firstLord: Planet; mdStartJd: number; balanceYears: number } {
  const lon = norm360(moonLon);
  const nak = Math.min(26, Math.floor(lon / NAK_SPAN + EPS));
  const frac = (lon - nak * NAK_SPAN) / NAK_SPAN;
  const firstLord = DASHA_ORDER[nak % 9];
  const elapsedYears = DASHA_YEARS[firstLord] * frac;
  return { firstLord, mdStartJd: birthJd - elapsedYears * YEAR_DAYS, balanceYears: DASHA_YEARS[firstLord] - elapsedYears };
}
function subPeriods(lord: Planet, startJd: number, endJd: number, level: 'AD' | 'PD', parent: string): DashaPeriod[] {
  const total = endJd - startJd;
  const out: DashaPeriod[] = [];
  let s = startJd;
  const i0 = DASHA_ORDER.indexOf(lord);
  for (let k = 0; k < 9; k++) {
    const l = DASHA_ORDER[(i0 + k) % 9];
    const len = (total * DASHA_YEARS[l]) / 120;
    out.push({ lord: l, level, startJd: s, endJd: s + len, parent });
    s += len;
  }
  return out;
}
export function mahadashas(moonLon: number, birthJd: number, count = 12): DashaPeriod[] {
  const { firstLord, mdStartJd } = dashaStart(moonLon, birthJd);
  const out: DashaPeriod[] = [];
  let s = mdStartJd;
  const i0 = DASHA_ORDER.indexOf(firstLord);
  for (let k = 0; k < count; k++) {
    const l = DASHA_ORDER[(i0 + k) % 9];
    const len = DASHA_YEARS[l] * YEAR_DAYS;
    out.push({ lord: l, level: 'MD', startJd: s, endJd: s + len });
    s += len;
  }
  return out;
}
/** All MD/AD/PD periods overlapping [fromJd, toJd]. */
export function dashaPeriodsBetween(moonLon: number, birthJd: number, fromJd: number, toJd: number): DashaPeriod[] {
  const out: DashaPeriod[] = [];
  for (const md of mahadashas(moonLon, birthJd, 18)) {
    if (md.endJd <= fromJd || md.startJd >= toJd) continue;
    out.push(md);
    for (const ad of subPeriods(md.lord, md.startJd, md.endJd, 'AD', md.lord)) {
      if (ad.endJd <= fromJd || ad.startJd >= toJd) continue;
      out.push(ad);
      for (const pd of subPeriods(ad.lord, ad.startJd, ad.endJd, 'PD', `${md.lord}/${ad.lord}`)) {
        if (pd.endJd <= fromJd || pd.startJd >= toJd) continue;
        out.push(pd);
      }
    }
  }
  return out;
}
export function dashaAt(moonLon: number, birthJd: number, jd: number): { md: Planet; ad: Planet; pd: Planet; mdEndJd: number; adEndJd: number; pdEndJd: number } {
  const ps = dashaPeriodsBetween(moonLon, birthJd, jd, jd + 1e-6);
  const md = ps.find((p) => p.level === 'MD');
  const ad = ps.find((p) => p.level === 'AD');
  const pd = ps.find((p) => p.level === 'PD');
  if (!md || !ad || !pd) throw new Error('dasha lookup failed');
  return { md: md.lord, ad: ad.lord, pd: pd.lord, mdEndJd: md.endJd, adEndJd: ad.endJd, pdEndJd: pd.endJd };
}

// ---------- Chart ----------
export interface Place { lat: number; lon: number; tz: string; label?: string }
export interface ChartPlanet extends PointInfo { name: Planet; speed: number; retrograde: boolean; house: number; ownedHouses: number[]; signifies: number[] }
export interface ChartCusp extends PointInfo { house: number; subLordSignifies: number[] }
export interface Chart {
  meta: { system: AyanamsaSystem; ayanamsaDeg: number; houseSystem: 'Placidus'; jdUt: number; utcISO: string; localISO: string; tz: string; offsetMinutes: number; place: Place; timeKnown: boolean };
  lagna: PointInfo; moon: PointInfo; sun: PointInfo;
  planets: ChartPlanet[]; cusps: ChartCusp[];
  houseSignificators: Record<number, { a: Planet[]; b: Planet[]; c: Planet[]; d: Planet[]; all: Planet[] }>;
  dasha: { birthLord: Planet; balanceYears: number; current: { md: Planet; ad: Planet; pd: Planet; mdEndsISO: string; adEndsISO: string; pdEndsISO: string } };
  windows: { lagnaSign: { fromISO: string; toISO: string } | null; moonSign: { fromISO: string; toISO: string }; moonNakshatra: { fromISO: string; toISO: string } };
  warnings: string[];
}

function houseOf(lon: number, cusps: number[]): number {
  for (let i = 1; i <= 12; i++) {
    const a = cusps[i];
    const b = cusps[i === 12 ? 1 : i + 1];
    const span = norm360(b - a);
    if (norm360(lon - a) < span - EPS) return i;
  }
  return 12;
}

/** Time window (UTC JDs) around jd during which keyFn(jd) stays the same. Searches up to maxHours each way. */
function stableWindow(jd: number, keyFn: (j: number) => number, maxHours: number, stepMinutes: number): { from: number; to: number; fromCapped: boolean; toCapped: boolean } {
  const key = keyFn(jd);
  const step = stepMinutes / 1440;
  const edge = (dir: 1 | -1): { t: number; capped: boolean } => {
    let inside = jd;
    let probe = jd;
    const limit = jd + dir * (maxHours / 24);
    while (dir > 0 ? probe < limit : probe > limit) {
      probe = inside + dir * step;
      if (keyFn(probe) !== key) {
        let lo = inside, hi = probe; // lo inside, hi outside
        for (let k = 0; k < 40; k++) {
          const mid = (lo + hi) / 2;
          if (keyFn(mid) === key) lo = mid; else hi = mid;
        }
        return { t: dir > 0 ? hi : lo, capped: false };
      }
      inside = probe;
    }
    return { t: limit, capped: true };
  };
  const f = edge(-1), t = edge(1);
  return { from: f.t, to: t.t, fromCapped: f.capped, toCapped: t.capped };
}

export interface BirthInput { date: string; time?: string | null; place: Place }

export async function computeChart(input: BirthInput, opts: { system?: AyanamsaSystem; asOfISO?: string } = {}): Promise<Chart> {
  const swe = await getSwe();
  const system: AyanamsaSystem = opts.system ?? 'KP';
  const timeKnown = !!input.time;
  const t = localToUtc({ date: input.date, time: input.time || '12:00', tz: input.place.tz });
  const jd = jdFromUtc(swe, t.utc);
  const { lat, lon } = input.place;
  const h = siderealHouses(swe, jd, lat, lon, system);
  const planetsRaw = PLANETS.map((p) => ({ name: p, ...planetLon(swe, jd, p, system) }));
  const occupants: Record<number, Planet[]> = {};
  for (let i = 1; i <= 12; i++) occupants[i] = [];
  const pl: ChartPlanet[] = planetsRaw.map((p) => {
    const info = describeLongitude(p.lon);
    const house = houseOf(p.lon, h.cusps);
    occupants[house].push(p.name);
    return { ...info, name: p.name, speed: p.speed, retrograde: p.name === 'Rahu' || p.name === 'Ketu' ? true : p.speed < 0, house, ownedHouses: [], signifies: [] };
  });
  const cuspInfo = h.cusps.slice(1).map((c, i) => ({ house: i + 1, ...describeLongitude(c) }));
  const owner = (house: number): Planet => cuspInfo[house - 1].signLord;
  for (const p of pl) p.ownedHouses = cuspInfo.filter((c) => c.signLord === p.name).map((c) => c.house);
  const byName = (n: Planet): ChartPlanet => pl.find((x) => x.name === n) as ChartPlanet;
  // KP planet significations: star lord's occupied+owned houses, own occupied house, own owned houses; nodes also act for sign lord.
  const signifiesOf = (n: Planet): number[] => {
    const p = byName(n);
    const sl = byName(p.starLord);
    const set = new Set<number>([sl.house, ...sl.ownedHouses, p.house, ...p.ownedHouses]);
    if (n === 'Rahu' || n === 'Ketu') {
      const lord = byName(p.signLord);
      set.add(lord.house);
      lord.ownedHouses.forEach((x) => set.add(x));
    }
    return [...set].sort((a, b) => a - b);
  };
  for (const p of pl) p.signifies = signifiesOf(p.name);
  const houseSignificators: Chart['houseSignificators'] = {};
  for (let i = 1; i <= 12; i++) {
    const b = occupants[i];
    const a = pl.filter((p) => b.includes(p.starLord)).map((p) => p.name);
    const d = [owner(i)];
    const c = pl.filter((p) => p.starLord === owner(i)).map((p) => p.name);
    const all = [...new Set([...a, ...b, ...c, ...d])];
    houseSignificators[i] = { a, b, c, d, all };
  }
  const cusps: ChartCusp[] = cuspInfo.map((c) => ({ ...c, subLordSignifies: signifiesOf(c.subLord) }));
  const moon = byName('Moon');
  const asOfJd = opts.asOfISO ? jdFromUtc(swe, DateTime.fromISO(opts.asOfISO, { zone: 'utc' })) : jdFromUtc(swe, DateTime.utc());
  const ds = dashaStart(moon.lon, jd);
  const cur = dashaAt(moon.lon, jd, asOfJd);
  const tz = input.place.tz;
  const iso = (j: number): string => jdToLocalISO(j, tz);
  // Stability windows (how much the birth time could change without changing the sign/nakshatra)
  const lagnaKey = (j: number): number => Math.floor(siderealHouses(swe, j, lat, lon, system).asc / 30 + EPS);
  const moonSignKey = (j: number): number => Math.floor(planetLon(swe, j, 'Moon', system).lon / 30 + EPS);
  const moonNakKey = (j: number): number => Math.floor(planetLon(swe, j, 'Moon', system).lon / NAK_SPAN + EPS);
  const lw = timeKnown ? stableWindow(jd, lagnaKey, 4, 2) : null;
  const mw = stableWindow(jd, moonSignKey, 72, 30);
  const nw = stableWindow(jd, moonNakKey, 36, 15);
  const warnings: string[] = [];
  const lagna = describeLongitude(h.asc);
  if (timeKnown && lw) {
    const minsBefore = (jd - lw.from) * 1440, minsAfter = (lw.to - jd) * 1440;
    if (minsBefore < 10 || minsAfter < 10) warnings.push(`LAGNA_NEAR_CHANGE: Lagna ${lagna.signVedic} holds only from ${iso(lw.from)} to ${iso(lw.to)}. A birth-time error of a few minutes changes the Lagna.`);
  } else {
    warnings.push('TIME_UNKNOWN: Birth time not given; Lagna, houses and cusp sub lords are not reliable. Use Moon-based (Chandra) analysis only.');
  }
  const moonInfo = describeLongitude(moon.lon);
  if (!timeKnown) {
    const day0 = jdFromUtc(swe, localToUtc({ date: input.date, time: '00:00', tz }).utc);
    const day1 = day0 + 1 - 1 / 86400;
    if (moonSignKey(day0) !== moonSignKey(day1)) warnings.push('MOON_SIGN_CHANGES_THIS_DAY: Moon changes sign on this date; Rashi is uncertain without birth time.');
    if (moonNakKey(day0) !== moonNakKey(day1)) warnings.push('MOON_NAKSHATRA_CHANGES_THIS_DAY: Moon changes nakshatra on this date; nakshatra is uncertain without birth time.');
  }
  return {
    meta: { system, ayanamsaDeg: ayanamsaValue(swe, jd, system), houseSystem: 'Placidus', jdUt: jd, utcISO: t.utc.toISO({ suppressMilliseconds: true }) ?? '', localISO: t.local.toISO({ suppressMilliseconds: true }) ?? '', tz, offsetMinutes: t.offsetMinutes, place: input.place, timeKnown },
    lagna, moon: moonInfo, sun: describeLongitude(byName('Sun').lon),
    planets: pl, cusps, houseSignificators,
    dasha: { birthLord: ds.firstLord, balanceYears: ds.balanceYears, current: { md: cur.md, ad: cur.ad, pd: cur.pd, mdEndsISO: iso(cur.mdEndJd), adEndsISO: iso(cur.adEndJd), pdEndsISO: iso(cur.pdEndJd) } },
    windows: { lagnaSign: lw ? { fromISO: iso(lw.from), toISO: iso(lw.to) } : null, moonSign: { fromISO: iso(mw.from), toISO: iso(mw.to) }, moonNakshatra: { fromISO: iso(nw.from), toISO: iso(nw.to) } },
    warnings,
  };
}

// ---------- Partner with date of birth only ----------
export const TIME_BUCKETS: Record<string, [string, string]> = {
  late_night: ['00:00', '04:00'], early_morning: ['04:00', '08:00'], morning: ['08:00', '12:00'],
  afternoon: ['12:00', '16:00'], evening: ['16:00', '20:00'], night: ['20:00', '23:59:59'], unknown: ['00:00', '23:59:59'],
};
export interface MoonSegment { nakshatraIndex: number; nakshatra: string; pada: number; signIndex: number; signVedic: string; fromISO: string; toISO: string; share: number; midLon: number }
/** Moon's possible positions for someone born on `date` in timezone `tz` within an optional local time window. Place does not matter for the Moon (only the time zone). */
export async function moonRange(date: string, tz: string, bucket: keyof typeof TIME_BUCKETS = 'unknown', system: AyanamsaSystem = 'KP'): Promise<{ segments: MoonSegment[]; rashiCertain: boolean; nakshatraCertain: boolean; mostLikely: MoonSegment }> {
  const swe = await getSwe();
  const [from, to] = TIME_BUCKETS[bucket] ?? TIME_BUCKETS.unknown;
  const j0 = jdFromUtc(swe, localToUtc({ date, time: from, tz }).utc);
  const j1 = jdFromUtc(swe, localToUtc({ date, time: to, tz }).utc);
  const keyOf = (j: number): number => { const l = planetLon(swe, j, 'Moon', system).lon; return Math.floor(l / (NAK_SPAN / 4) + EPS); }; // pada index 0..107
  const segs: MoonSegment[] = [];
  let s = j0;
  while (s < j1 - 1e-7) {
    const k = keyOf(s);
    let e = Math.min(j1, s + 1 / 24);
    while (e < j1 && keyOf(e) === k) e = Math.min(j1, e + 1 / 24);
    if (keyOf(e) !== k) { let lo = s, hi = e; for (let i = 0; i < 40; i++) { const m = (lo + hi) / 2; if (keyOf(m) === k) lo = m; else hi = m; } e = hi; }
    const mid = planetLon(swe, (s + e) / 2, 'Moon', system).lon;
    const info = describeLongitude(mid);
    segs.push({ nakshatraIndex: info.nakshatraIndex, nakshatra: info.nakshatra, pada: info.pada, signIndex: info.signIndex, signVedic: info.signVedic, fromISO: jdToLocalISO(s, tz), toISO: jdToLocalISO(e, tz), share: (e - s) / (j1 - j0), midLon: mid });
    s = e;
  }
  const rashiCertain = new Set(segs.map((x) => x.signIndex)).size === 1;
  const nakshatraCertain = new Set(segs.map((x) => x.nakshatraIndex)).size === 1;
  const mostLikely = [...segs].sort((a, b) => b.share - a.share)[0];
  return { segments: segs, rashiCertain, nakshatraCertain, mostLikely };
}
````

FILE: `server/astro/matching.ts`

````ts
// server/astro/matching.ts
// Ashtakoot (36-guna) matching + Manglik check. Moon-based, so it works when a partner's birth time is unknown.
// Tables follow the common North-Indian convention. Different apps use slightly different tables,
// so scores may differ by 1-2 points from other websites: say so in the report.
import { NAK_SPAN, SIGN_LORDS, describeLongitude, norm360, type Planet } from './core.js';

export const KOOTA_MAX = { varna: 1, vashya: 2, tara: 3, yoni: 4, grahaMaitri: 5, gana: 6, bhakoot: 7, nadi: 8 } as const;
export type Koota = keyof typeof KOOTA_MAX;

// Varna by Moon sign: 3 Brahmin (water), 2 Kshatriya (fire), 1 Vaishya (earth), 0 Shudra (air)
const VARNA_BY_SIGN = [2, 1, 0, 3, 2, 1, 0, 3, 2, 1, 0, 3];
const VARNA_NAMES = ['Shudra', 'Vaishya', 'Kshatriya', 'Brahmin'];

// Vashya groups: 0 Chatushpada, 1 Manava, 2 Jalachara, 3 Vanachara, 4 Keeta
const VASHYA_NAMES = ['Chatushpada', 'Manava', 'Jalachara', 'Vanachara', 'Keeta'];
function vashyaGroup(moonLon: number): number {
  const l = norm360(moonLon);
  const s = Math.floor(l / 30);
  switch (s) {
    case 0: case 1: return 0;
    case 2: case 5: case 6: case 10: return 1;
    case 3: case 11: return 2;
    case 4: return 3;
    case 7: return 4;
    case 8: return l < 255 ? 1 : 0; // Dhanu: first half Manava, second half Chatushpada
    case 9: return l < 285 ? 0 : 2; // Makara: first half Chatushpada, second half Jalachara
    default: return 1;
  }
}
// symmetric points table [g1][g2]
const VASHYA_PTS = [
  [2, 1, 1, 0.5, 1],
  [1, 2, 0.5, 0, 1],
  [1, 0.5, 2, 1, 1],
  [0.5, 0, 1, 2, 0],
  [1, 1, 1, 0, 2],
];

// Yoni animal per nakshatra (0..26) and 14x14 points
const YONI_NAMES = ['Horse', 'Elephant', 'Sheep', 'Serpent', 'Dog', 'Cat', 'Rat', 'Cow', 'Buffalo', 'Tiger', 'Deer', 'Monkey', 'Mongoose', 'Lion'];
const YONI_OF_NAK = [0, 1, 2, 3, 3, 4, 5, 2, 5, 6, 6, 7, 8, 9, 8, 9, 10, 10, 4, 11, 12, 11, 13, 0, 13, 7, 1];
const YONI_PTS = [
  [4, 2, 2, 3, 2, 2, 2, 1, 0, 1, 1, 3, 2, 1],
  [2, 4, 3, 3, 2, 2, 2, 2, 3, 1, 2, 3, 2, 0],
  [2, 3, 4, 2, 1, 2, 1, 3, 3, 1, 2, 0, 3, 1],
  [3, 3, 2, 4, 2, 1, 1, 1, 1, 2, 2, 2, 0, 2],
  [2, 2, 1, 2, 4, 2, 1, 2, 2, 1, 0, 2, 1, 1],
  [2, 2, 2, 1, 2, 4, 0, 2, 2, 1, 3, 3, 2, 1],
  [2, 2, 1, 1, 1, 0, 4, 2, 2, 2, 2, 2, 1, 2],
  [1, 2, 3, 1, 2, 2, 2, 4, 3, 0, 3, 2, 2, 1],
  [0, 3, 3, 1, 2, 2, 2, 3, 4, 1, 2, 2, 2, 1],
  [1, 1, 1, 2, 1, 1, 2, 0, 1, 4, 1, 1, 2, 1],
  [1, 2, 2, 2, 0, 3, 2, 3, 2, 1, 4, 2, 2, 1],
  [3, 3, 0, 2, 2, 3, 2, 2, 2, 1, 2, 4, 3, 2],
  [2, 2, 3, 0, 1, 2, 1, 2, 2, 2, 2, 3, 4, 2],
  [1, 0, 1, 2, 1, 1, 2, 1, 1, 1, 1, 2, 2, 4],
];

// Natural friendship (Parashara): 2 friend, 1 neutral, 0 enemy. FRIEND[a][b] = how a regards b
const P7: Planet[] = ['Sun', 'Moon', 'Mars', 'Mercury', 'Jupiter', 'Venus', 'Saturn'];
const REL: Record<string, { f: Planet[]; n: Planet[]; e: Planet[] }> = {
  Sun: { f: ['Moon', 'Mars', 'Jupiter'], n: ['Mercury'], e: ['Venus', 'Saturn'] },
  Moon: { f: ['Sun', 'Mercury'], n: ['Mars', 'Jupiter', 'Venus', 'Saturn'], e: [] },
  Mars: { f: ['Sun', 'Moon', 'Jupiter'], n: ['Venus', 'Saturn'], e: ['Mercury'] },
  Mercury: { f: ['Sun', 'Venus'], n: ['Mars', 'Jupiter', 'Saturn'], e: ['Moon'] },
  Jupiter: { f: ['Sun', 'Moon', 'Mars'], n: ['Saturn'], e: ['Mercury', 'Venus'] },
  Venus: { f: ['Mercury', 'Saturn'], n: ['Mars', 'Jupiter'], e: ['Sun', 'Moon'] },
  Saturn: { f: ['Mercury', 'Venus'], n: ['Jupiter'], e: ['Sun', 'Moon', 'Mars'] },
};
function rel(a: Planet, b: Planet): 'f' | 'n' | 'e' {
  if (a === b) return 'f';
  const r = REL[a];
  if (r.f.includes(b)) return 'f';
  if (r.e.includes(b)) return 'e';
  return 'n';
}
function maitriPoints(a: Planet, b: Planet): number {
  if (a === b) return 5;
  const x = rel(a, b), y = rel(b, a);
  const k = [x, y].sort().join('');
  switch (k) {
    case 'ff': return 5;
    case 'fn': return 4;
    case 'nn': return 3;
    case 'ef': return 1;
    case 'en': return 0.5;
    default: return 0; // 'ee'
  }
}
void P7;

// Gana: 0 Deva, 1 Manushya, 2 Rakshasa
const GANA_NAMES = ['Deva', 'Manushya', 'Rakshasa'];
const GANA_OF_NAK = [0, 1, 2, 1, 0, 1, 0, 0, 2, 2, 1, 1, 0, 2, 0, 2, 0, 2, 2, 1, 1, 0, 2, 2, 1, 1, 0];
// [boyGana][girlGana]
const GANA_PTS = [
  [6, 6, 1],
  [5, 6, 0],
  [1, 0, 6],
];

// Nadi: 0 Adi, 1 Madhya, 2 Antya
const NADI_NAMES = ['Adi (Vata)', 'Madhya (Pitta)', 'Antya (Kapha)'];
const NADI_OF_NAK = [0, 1, 2, 2, 1, 0, 0, 1, 2, 2, 1, 0, 0, 1, 2, 2, 1, 0, 0, 1, 2, 2, 1, 0, 0, 1, 2];

export interface KootaResult { koota: Koota; score: number; max: number; boy: string; girl: string; note?: string }
export interface AshtakootResult { total: number; max: 36; kootas: KootaResult[]; nadiDosha: boolean; bhakootDosha: boolean; band: 'excellent' | 'good' | 'average' | 'low' }

/** boyMoonLon / girlMoonLon: sidereal Moon longitudes (any consistent ayanamsa). For same-gender or undisclosed couples use ashtakootNeutral(). */
export function ashtakoot(boyMoonLon: number, girlMoonLon: number): AshtakootResult {
  const b = describeLongitude(boyMoonLon), g = describeLongitude(girlMoonLon);
  const res: KootaResult[] = [];
  // Varna
  const vb = VARNA_BY_SIGN[b.signIndex], vg = VARNA_BY_SIGN[g.signIndex];
  res.push({ koota: 'varna', score: vb >= vg ? 1 : 0, max: 1, boy: VARNA_NAMES[vb], girl: VARNA_NAMES[vg] });
  // Vashya
  const wb = vashyaGroup(boyMoonLon), wg = vashyaGroup(girlMoonLon);
  res.push({ koota: 'vashya', score: VASHYA_PTS[wb][wg], max: 2, boy: VASHYA_NAMES[wb], girl: VASHYA_NAMES[wg] });
  // Tara: count both ways (inclusive), remainder 3,5,7 malefic
  const count = (from: number, to: number): number => ((to - from + 27) % 27) + 1;
  const good = (c: number): boolean => ![3, 5, 7].includes(((c - 1) % 9) + 1);
  const c1 = count(g.nakshatraIndex, b.nakshatraIndex), c2 = count(b.nakshatraIndex, g.nakshatraIndex);
  res.push({ koota: 'tara', score: (good(c1) ? 1.5 : 0) + (good(c2) ? 1.5 : 0), max: 3, boy: `${b.nakshatra}`, girl: `${g.nakshatra}`, note: `counts ${c1}/${c2}` });
  // Yoni
  const yb = YONI_OF_NAK[b.nakshatraIndex], yg = YONI_OF_NAK[g.nakshatraIndex];
  res.push({ koota: 'yoni', score: YONI_PTS[yb][yg], max: 4, boy: YONI_NAMES[yb], girl: YONI_NAMES[yg] });
  // Graha Maitri
  const lb = SIGN_LORDS[b.signIndex], lg = SIGN_LORDS[g.signIndex];
  res.push({ koota: 'grahaMaitri', score: maitriPoints(lb, lg), max: 5, boy: lb, girl: lg });
  // Gana
  const gb = GANA_OF_NAK[b.nakshatraIndex], gg = GANA_OF_NAK[g.nakshatraIndex];
  res.push({ koota: 'gana', score: GANA_PTS[gb][gg], max: 6, boy: GANA_NAMES[gb], girl: GANA_NAMES[gg] });
  // Bhakoot: sign distance pairs 2/12, 5/9, 6/8 = 0
  const d1 = ((b.signIndex - g.signIndex + 12) % 12) + 1, d2 = ((g.signIndex - b.signIndex + 12) % 12) + 1;
  const pair = [d1, d2].sort((x, y) => x - y).join('/');
  const bhakootDosha = ['2/12', '5/9', '6/8'].includes(pair);
  res.push({ koota: 'bhakoot', score: bhakootDosha ? 0 : 7, max: 7, boy: b.signVedic, girl: g.signVedic, note: pair });
  // Nadi
  const nb = NADI_OF_NAK[b.nakshatraIndex], ng = NADI_OF_NAK[g.nakshatraIndex];
  const nadiDosha = nb === ng;
  res.push({ koota: 'nadi', score: nadiDosha ? 0 : 8, max: 8, boy: NADI_NAMES[nb], girl: NADI_NAMES[ng] });
  const total = res.reduce((s, r) => s + r.score, 0);
  const band = total >= 28 ? 'excellent' : total >= 21 ? 'good' : total >= 18 ? 'average' : 'low';
  return { total, max: 36, kootas: res, nadiDosha, bhakootDosha, band };
}
/** When roles are not man/woman, average both orientations (only Varna, Vashya and Gana are direction-dependent). */
export function ashtakootNeutral(aMoonLon: number, bMoonLon: number): AshtakootResult & { averagedBothWays: true } {
  const x = ashtakoot(aMoonLon, bMoonLon), y = ashtakoot(bMoonLon, aMoonLon);
  const kootas = x.kootas.map((k, i) => ({ ...k, score: (k.score + y.kootas[i].score) / 2 }));
  const total = kootas.reduce((s, r) => s + r.score, 0);
  const band = total >= 28 ? 'excellent' : total >= 21 ? 'good' : total >= 18 ? 'average' : 'low';
  return { ...x, kootas, total, band, averagedBothWays: true };
}

/** Manglik (Kuja) check by whole-sign count from Lagna and from Moon: Mars in 1,2,4,7,8,12. Lagna is optional (needs birth time). */
export function manglik(marsLon: number, moonLon: number, lagnaLon: number | null): { fromLagna: boolean | null; fromMoon: boolean; houseFromLagna: number | null; houseFromMoon: number } {
  const ms = Math.floor(norm360(marsLon) / 30);
  const hFrom = (refLon: number): number => ((ms - Math.floor(norm360(refLon) / 30) + 12) % 12) + 1;
  const bad = [1, 2, 4, 7, 8, 12];
  const hm = hFrom(moonLon);
  const hl = lagnaLon === null ? null : hFrom(lagnaLon);
  return { fromLagna: hl === null ? null : bad.includes(hl), fromMoon: bad.includes(hm), houseFromLagna: hl, houseFromMoon: hm };
}
export const NAKSHATRA_SPAN = NAK_SPAN;
````

FILE: `server/astro/year.ts`

````ts
// server/astro/year.ts
// Varshphal / Year-ahead data: Varsha Pravesh (sidereal solar return), Varsha Lagna, Muntha,
// calendar-year transits of Jupiter/Saturn/Rahu/Ketu and the Vimshottari periods running in the year.
import {
  type AyanamsaSystem, type Chart, type Planet, angDiff, dashaPeriodsBetween, describeLongitude, getSwe, jdFromUtc,
  jdToLocalISO, localToUtc, planetLon, siderealHouses, NAK_SPAN, type PointInfo,
} from './core.js';

export interface Ingress { planet: Planet; jd: number; dateISO: string; fromSign: string; toSign: string; retrograde: boolean; houseFromMoon: number; houseFromLagna: number | null }
export interface YearData {
  year: number;
  varshaPravesh: { dateISO: string; varshaLagna: PointInfo | null; munthaSign: string; munthaHouseFromVarshaLagna: number | null; ageCompleted: number };
  startPositions: { planet: Planet; sign: string; houseFromMoon: number; houseFromLagna: number | null; retrograde: boolean }[];
  ingresses: Ingress[];
  saturnFromMoon: { phase: 'sade_sati_rising' | 'sade_sati_peak' | 'sade_sati_setting' | 'ashtama' | 'kantaka' | 'none'; note: string }[];
  periods: { level: 'MD' | 'AD' | 'PD'; lord: Planet; parent?: string; startISO: string; endISO: string; lordSignifies: number[] }[];
  months: { month: string; md: Planet; ad: Planet; pd: Planet; jupiterSign: string; saturnSign: string }[];
}

const SLOW: Planet[] = ['Jupiter', 'Saturn', 'Rahu', 'Ketu'];

export async function yearAhead(chart: Chart, year: number, place?: { lat: number; lon: number; tz: string }): Promise<YearData> {
  const swe = await getSwe();
  const system: AyanamsaSystem = chart.meta.system;
  const tz = chart.meta.tz;
  const birthJd = chart.meta.jdUt;
  const natalSun = chart.sun.lon;
  const moonSign = chart.moon.signIndex;
  const lagnaSign = chart.meta.timeKnown ? chart.lagna.signIndex : null;
  const hFrom = (signIdx: number, ref: number): number => ((signIdx - ref + 12) % 12) + 1;

  // Varsha Pravesh: Sun returns to natal sidereal longitude near the birthday in `year`
  const birthLocal = chart.meta.localISO.slice(5, 10); // MM-DD
  const approx = jdFromUtc(swe, localToUtc({ date: `${year}-${birthLocal === '02-29' ? '02-28' : birthLocal}`, time: '12:00', tz }).utc);
  const f = (j: number): number => angDiff(planetLon(swe, j, 'Sun', system).lon, natalSun);
  let lo = approx - 4, hi = approx + 4;
  if (f(lo) > 0 || f(hi) < 0) { lo = approx - 8; hi = approx + 8; }
  for (let i = 0; i < 60; i++) { const m = (lo + hi) / 2; if (f(m) < 0) lo = m; else hi = m; }
  const vpJd = (lo + hi) / 2;
  const p = place ?? chart.meta.place;
  const vLagna = chart.meta.timeKnown ? describeLongitude(siderealHouses(swe, vpJd, p.lat, p.lon, system).asc) : null;
  const birthYear = Number(chart.meta.localISO.slice(0, 4));
  const ageCompleted = year - birthYear;
  const natalLagnaSign = chart.lagna.signIndex;
  const munthaSignIdx = (natalLagnaSign + ageCompleted) % 12;
  const munthaSign = describeLongitude(munthaSignIdx * 30 + 1).signVedic;

  // Calendar-year transits
  const jStart = jdFromUtc(swe, localToUtc({ date: `${year}-01-01`, time: '00:00', tz }).utc);
  const jEnd = jdFromUtc(swe, localToUtc({ date: `${year + 1}-01-01`, time: '00:00', tz }).utc);
  const signOf = (pl: Planet, j: number): number => Math.floor(planetLon(swe, j, pl, system).lon / 30);
  const startPositions = SLOW.map((pl) => {
    const pos = planetLon(swe, jStart, pl, system);
    const s = Math.floor(pos.lon / 30);
    return { planet: pl, sign: describeLongitude(pos.lon).signVedic, houseFromMoon: hFrom(s, moonSign), houseFromLagna: lagnaSign === null ? null : hFrom(s, lagnaSign), retrograde: pl === 'Rahu' || pl === 'Ketu' ? true : pos.speed < 0 };
  });
  const ingresses: Ingress[] = [];
  for (const pl of SLOW) {
    let prev = signOf(pl, jStart);
    for (let j = jStart + 1; j <= jEnd; j += 1) {
      const cur = signOf(pl, j);
      if (cur !== prev) {
        let a = j - 1, b = j;
        for (let i = 0; i < 40; i++) { const m = (a + b) / 2; if (signOf(pl, m) === prev) a = m; else b = m; }
        const sp = planetLon(swe, b, pl, system).speed;
        ingresses.push({ planet: pl, jd: b, dateISO: jdToLocalISO(b, tz), fromSign: describeLongitude(prev * 30 + 1).signVedic, toSign: describeLongitude(cur * 30 + 1).signVedic, retrograde: pl === 'Rahu' || pl === 'Ketu' ? true : sp < 0, houseFromMoon: hFrom(cur, moonSign), houseFromLagna: lagnaSign === null ? null : hFrom(cur, lagnaSign) });
        prev = cur;
      }
    }
  }
  ingresses.sort((x, y) => x.jd - y.jd);
  // Saturn relative to natal Moon (stated neutrally in the report)
  const satPhases = new Map<string, { phase: YearData['saturnFromMoon'][number]['phase']; note: string }>();
  for (const j of [jStart, ...ingresses.filter((i) => i.planet === 'Saturn').map((i) => i.jd + 0.01)]) {
    const h = hFrom(signOf('Saturn', j), moonSign);
    const phase = h === 12 ? 'sade_sati_rising' : h === 1 ? 'sade_sati_peak' : h === 2 ? 'sade_sati_setting' : h === 8 ? 'ashtama' : h === 4 ? 'kantaka' : 'none';
    satPhases.set(phase, { phase, note: `Saturn in house ${h} from natal Moon from ${jdToLocalISO(j, tz).slice(0, 10)}` });
  }

  const periods = dashaPeriodsBetween(chart.moon.lon, birthJd, jStart, jEnd).map((pp) => ({
    level: pp.level, lord: pp.lord, parent: pp.parent, startISO: jdToLocalISO(pp.startJd, tz), endISO: jdToLocalISO(pp.endJd, tz),
    lordSignifies: chart.planets.find((x) => x.name === pp.lord)?.signifies ?? [],
  }));
  const months: YearData['months'] = [];
  for (let m = 1; m <= 12; m++) {
    const j = jdFromUtc(swe, localToUtc({ date: `${year}-${String(m).padStart(2, '0')}-15`, time: '12:00', tz }).utc);
    const ps = dashaPeriodsBetween(chart.moon.lon, birthJd, j, j + 1e-6);
    const get = (lvl: 'MD' | 'AD' | 'PD'): Planet => (ps.find((x) => x.level === lvl)?.lord ?? 'Sun');
    months.push({ month: `${year}-${String(m).padStart(2, '0')}`, md: get('MD'), ad: get('AD'), pd: get('PD'), jupiterSign: describeLongitude(planetLon(swe, j, 'Jupiter', system).lon).signVedic, saturnSign: describeLongitude(planetLon(swe, j, 'Saturn', system).lon).signVedic });
  }
  void NAK_SPAN;
  return {
    year,
    varshaPravesh: { dateISO: jdToLocalISO(vpJd, tz), varshaLagna: vLagna, munthaSign, munthaHouseFromVarshaLagna: vLagna ? hFrom(munthaSignIdx, vLagna.signIndex) : null, ageCompleted },
    startPositions, ingresses, saturnFromMoon: [...satPhases.values()], periods, months,
  };
}
````

FILE: `server/astro/muhurat.ts`

````ts
// server/astro/muhurat.ts
// Panchang (Lahiri / Chitrapaksha ayanamsa, as used by Indian panchangs) and rule-based Shubh Muhurat search.
// Rules follow common Muhurta Chintamani-style lists. Regional traditions differ: the report must say so
// and suggest confirming wedding dates with the family pandit.
import { DateTime } from 'luxon';
import { NAKSHATRAS, NAK_SPAN, angDiff, getSwe, jdFromUtc, jdToLocalISO, localToUtc, norm360, planetLon } from './core.js';

export const TITHI_NAMES = ['Pratipada', 'Dwitiya', 'Tritiya', 'Chaturthi', 'Panchami', 'Shashthi', 'Saptami', 'Ashtami', 'Navami', 'Dashami', 'Ekadashi', 'Dwadashi', 'Trayodashi', 'Chaturdashi', 'Purnima/Amavasya'];
export const YOGA_NAMES = ['Vishkambha', 'Priti', 'Ayushman', 'Saubhagya', 'Shobhana', 'Atiganda', 'Sukarma', 'Dhriti', 'Shula', 'Ganda', 'Vriddhi', 'Dhruva', 'Vyaghata', 'Harshana', 'Vajra', 'Siddhi', 'Vyatipata', 'Variyana', 'Parigha', 'Shiva', 'Siddha', 'Sadhya', 'Shubha', 'Shukla', 'Brahma', 'Indra', 'Vaidhriti'];
const BAD_YOGAS = new Set([0, 5, 8, 9, 12, 14, 16, 18, 26]);
const MOVABLE_KARANAS = ['Bava', 'Balava', 'Kaulava', 'Taitila', 'Garaja', 'Vanija', 'Vishti'];
export const WEEKDAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
export const LUNAR_MONTHS = ['Chaitra', 'Vaishakha', 'Jyeshtha', 'Ashadha', 'Shravana', 'Bhadrapada', 'Ashwin', 'Kartika', 'Margashirsha', 'Pausha', 'Magha', 'Phalguna'];
// Rahu Kaal part (1..8 of daytime) by weekday Sun..Sat
const RAHU_PART = [8, 2, 7, 5, 6, 4, 3];

export type MuhuratEvent = 'griha_pravesh' | 'vehicle' | 'business' | 'engagement' | 'marriage';
interface Rule { naks: number[]; tithis: number[]; weekdays: number[]; avoidKharmas: boolean; avoidChaturmas: boolean; avoidAdhik: boolean; avoidCombust: boolean; preferDaytime: boolean }
// nakshatra indices 0..26, tithi = number within paksha 1..15 (15 = Purnima in Shukla only), weekdays 0=Sun
export const RULES: Record<MuhuratEvent, Rule> = {
  griha_pravesh: { naks: [3, 4, 11, 13, 16, 20, 22, 23, 25, 26], tithis: [2, 3, 5, 6, 7, 10, 11, 12, 13], weekdays: [1, 3, 4, 5, 6], avoidKharmas: true, avoidChaturmas: true, avoidAdhik: true, avoidCombust: true, preferDaytime: true },
  vehicle: { naks: [0, 4, 6, 7, 12, 13, 14, 16, 21, 22, 23, 26], tithis: [1, 2, 3, 5, 6, 7, 10, 11, 12, 13, 15], weekdays: [0, 1, 3, 4, 5], avoidKharmas: false, avoidChaturmas: false, avoidAdhik: false, avoidCombust: false, preferDaytime: true },
  business: { naks: [0, 3, 7, 11, 12, 13, 16, 20, 21, 22, 25, 26], tithis: [2, 3, 5, 6, 7, 10, 11, 12, 13], weekdays: [1, 3, 4, 5], avoidKharmas: true, avoidChaturmas: false, avoidAdhik: true, avoidCombust: false, preferDaytime: true },
  // Marriage/engagement follow the panchang-shuddhi approach used by popular panchangs: auspicious nakshatra + clean yoga/karana,
  // outside Kharmas, Chaturmas, Adhik Maas and Guru/Shukra Asta. All weekdays and tithis except Amavasya are allowed.
  engagement: { naks: [3, 4, 9, 11, 12, 14, 16, 18, 20, 25, 26], tithis: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15], weekdays: [0, 1, 2, 3, 4, 5, 6], avoidKharmas: true, avoidChaturmas: true, avoidAdhik: true, avoidCombust: true, preferDaytime: true },
  marriage: { naks: [3, 4, 9, 11, 12, 14, 16, 18, 20, 25, 26], tithis: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15], weekdays: [0, 1, 2, 3, 4, 5, 6], avoidKharmas: true, avoidChaturmas: true, avoidAdhik: true, avoidCombust: true, preferDaytime: false },
};

export interface Panchang { tithi: number; tithiName: string; paksha: 'Shukla' | 'Krishna'; nakshatraIndex: number; nakshatra: string; yogaIndex: number; yoga: string; karana: string; vishti: boolean; sunSignIndex: number; moonSignIndex: number }

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function panchangAtJd(swe: any, jd: number): Panchang {
  const sun = planetLon(swe, jd, 'Sun', 'LAHIRI').lon;
  const moon = planetLon(swe, jd, 'Moon', 'LAHIRI').lon;
  const elong = norm360(moon - sun);
  const tithi = Math.floor(elong / 12) + 1; // 1..30
  const k = Math.floor(elong / 6); // 0..59
  const karana = k === 0 ? 'Kimstughna' : k >= 57 ? ['Shakuni', 'Chatushpada', 'Naga'][k - 57] : MOVABLE_KARANAS[(k - 1) % 7];
  const nak = Math.floor(moon / NAK_SPAN);
  const yoga = Math.floor(norm360(sun + moon) / NAK_SPAN);
  const inPaksha = ((tithi - 1) % 15) + 1;
  return {
    tithi, tithiName: tithi === 30 ? 'Amavasya' : tithi === 15 ? 'Purnima' : TITHI_NAMES[inPaksha - 1], paksha: tithi <= 15 ? 'Shukla' : 'Krishna',
    nakshatraIndex: nak, nakshatra: NAKSHATRAS[nak], yogaIndex: yoga, yoga: YOGA_NAMES[yoga], karana, vishti: karana === 'Vishti',
    sunSignIndex: Math.floor(sun / 30), moonSignIndex: Math.floor(moon / 30),
  };
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function sunEvent(swe: any, jdStart: number, lat: number, lon: number, rise: boolean): number {
  const r = swe.rise_trans(jdStart, swe.SE_SUN, '', swe.SEFLG_SWIEPH, rise ? swe.SE_CALC_RISE : swe.SE_CALC_SET, [lon, lat, 0], 1013.25, 15);
  if (!r) throw new Error('Sunrise/sunset not found for this location');
  return r[0];
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function signedElong(swe: any, j: number): number {
  return angDiff(planetLon(swe, j, 'Moon', 'LAHIRI').lon, planetLon(swe, j, 'Sun', 'LAHIRI').lon);
}
// eslint-disable-next-line @typescript-eslint/no-explicit-any
function refineNewMoon(swe: any, guess: number): number {
  let a = guess - 3, b = guess + 3; // signedElong(a) < 0 < signedElong(b)
  for (let i = 0; i < 60; i++) { const m = (a + b) / 2; if (signedElong(swe, m) < 0) a = m; else b = m; }
  return (a + b) / 2;
}
// eslint-disable-next-line @typescript-eslint/no-explicit-any
function newMoonBefore(swe: any, jd: number): number {
  const el = norm360(planetLon(swe, jd, 'Moon', 'LAHIRI').lon - planetLon(swe, jd, 'Sun', 'LAHIRI').lon);
  let nm = refineNewMoon(swe, jd - el / 12.19);
  if (nm > jd) nm = refineNewMoon(swe, nm - 29.53);
  return nm;
}
// eslint-disable-next-line @typescript-eslint/no-explicit-any
function lunarMonth(swe: any, jd: number): { index: number; name: string; adhik: boolean } {
  const nm1 = newMoonBefore(swe, jd);
  const nm2 = refineNewMoon(swe, nm1 + 29.53);
  const s1 = Math.floor(planetLon(swe, nm1, 'Sun', 'LAHIRI').lon / 30);
  const s2 = Math.floor(planetLon(swe, nm2, 'Sun', 'LAHIRI').lon / 30);
  const index = (s1 + 1) % 12;
  return { index, name: LUNAR_MONTHS[index], adhik: s1 === s2 };
}

export interface DayPanchang { date: string; weekday: string; sunriseISO: string; sunsetISO: string; rahuKaal: { fromISO: string; toISO: string }; atSunrise: Panchang; lunarMonth: string; adhikMaas: boolean }

export async function dailyPanchang(date: string, lat: number, lon: number, tz: string): Promise<DayPanchang> {
  const swe = await getSwe();
  const midnight = jdFromUtc(swe, localToUtc({ date, time: '00:00', tz }).utc);
  const sr = sunEvent(swe, midnight, lat, lon, true);
  const ss = sunEvent(swe, sr, lat, lon, false);
  const wd = DateTime.fromISO(date, { zone: tz }).weekday % 7; // luxon: 1=Mon..7=Sun
  const part = (ss - sr) / 8;
  const rk0 = sr + part * (RAHU_PART[wd] - 1);
  const lm = lunarMonth(swe, sr);
  return { date, weekday: WEEKDAYS[wd], sunriseISO: jdToLocalISO(sr, tz), sunsetISO: jdToLocalISO(ss, tz), rahuKaal: { fromISO: jdToLocalISO(rk0, tz), toISO: jdToLocalISO(rk0 + part, tz) }, atSunrise: panchangAtJd(swe, sr), lunarMonth: lm.name, adhikMaas: lm.adhik };
}

export interface MuhuratWindow { date: string; weekday: string; fromISO: string; toISO: string; minutes: number; nakshatra: string; tithi: string; paksha: string; yoga: string; taraBalaOk: boolean | null; chandraBalaOk: boolean | null; score: number }
export interface MuhuratResult { event: MuhuratEvent; place: { lat: number; lon: number; tz: string }; fromDate: string; toDate: string; windows: MuhuratWindow[]; blockedPeriods: { reason: string; fromDate: string; toDate: string }[]; daysChecked: number }

/**
 * Search [fromDate, toDate] (local dates, inclusive, max 120 days) for auspicious windows.
 * person: optional janma nakshatra index (0..26) and Moon sign index (0..11) by LAHIRI, for Tara Bala and Chandra Bala.
 */
export async function findMuhurats(opts: { event: MuhuratEvent; fromDate: string; toDate: string; lat: number; lon: number; tz: string; person?: { nakshatraIndex: number; moonSignIndex: number } | null; maxResults?: number }): Promise<MuhuratResult> {
  const swe = await getSwe();
  const rule = RULES[opts.event];
  const start = DateTime.fromISO(opts.fromDate, { zone: opts.tz });
  const end = DateTime.fromISO(opts.toDate, { zone: opts.tz });
  if (!start.isValid || !end.isValid || end < start) throw new Error('Invalid date range');
  const days = Math.min(120, Math.floor(end.diff(start, 'days').days) + 1);
  const STEP = 5 / 1440; // 5-minute sampling
  const windows: MuhuratWindow[] = [];
  const blocked: { reason: string; from: string; to: string }[] = [];
  const block = (reason: string, date: string): void => {
    const last = [...blocked].reverse().find((b) => b.reason === reason);
    const nextDay = last ? (DateTime.fromISO(last.to).plus({ days: 1 }).toISODate() as string) : '';
    if (last && (last.to === date || nextDay === date)) last.to = date; else blocked.push({ reason, from: date, to: date });
  };
  for (let d = 0; d < days; d++) {
    const date = start.plus({ days: d }).toISODate() as string;
    const midnight = jdFromUtc(swe, localToUtc({ date, time: '00:00', tz: opts.tz }).utc);
    const sr = sunEvent(swe, midnight, opts.lat, opts.lon, true);
    const ss = sunEvent(swe, sr, opts.lat, opts.lon, false);
    const nextSr = sunEvent(swe, sr + 0.5, opts.lat, opts.lon, true);
    const wd = DateTime.fromISO(date, { zone: opts.tz }).weekday % 7; // Vedic day (from sunrise) weekday
    const part = (ss - sr) / 8;
    const rk0 = sr + part * (RAHU_PART[wd] - 1), rk1 = rk0 + part;
    // Day-level exclusions (checked at sunrise)
    const p0 = panchangAtJd(swe, sr);
    const sunSign = p0.sunSignIndex;
    if (rule.avoidKharmas && (sunSign === 8 || sunSign === 11)) { block('Kharmas (Sun in Dhanu/Meena)', date); continue; }
    if (!rule.weekdays.includes(wd)) continue;
    const lm = lunarMonth(swe, sr);
    if (rule.avoidAdhik && lm.adhik) { block('Adhik Maas', date); continue; }
    if (rule.avoidChaturmas) {
      const inCh = (lm.index === 3 && !lm.adhik && p0.tithi >= 11) || [4, 5, 6].includes(lm.index) || (lm.index === 7 && p0.tithi <= 11);
      if (inCh) { block('Chaturmas', date); continue; }
    }
    if (rule.avoidCombust) {
      const sunL = planetLon(swe, sr, 'Sun', 'LAHIRI').lon;
      const jup = planetLon(swe, sr, 'Jupiter', 'LAHIRI').lon;
      const ven = planetLon(swe, sr, 'Venus', 'LAHIRI');
      if (Math.abs(angDiff(jup, sunL)) < 11) { block('Guru Asta (Jupiter combust)', date); continue; }
      if (Math.abs(angDiff(ven.lon, sunL)) < (ven.speed < 0 ? 8 : 10)) { block('Shukra Asta (Venus combust)', date); continue; }
    }
    // Sample the Vedic day
    const endJ = rule.preferDaytime ? Math.min(nextSr, ss + 3 / 24) : nextSr;
    let cur: { s: number; e: number; p: Panchang; tara: boolean | null; chandra: boolean | null } | null = null;
    const flush = (): void => {
      if (!cur) return;
      const minutes = Math.round((cur.e - cur.s) * 1440);
      if (minutes >= 30) {
        const shukla = cur.p.paksha === 'Shukla';
        const score = Math.min(minutes, 240) / 240 * 60 + (shukla ? 20 : 0) + (cur.tara === true ? 10 : 0) + (cur.chandra === true ? 10 : 0);
        windows.push({ date, weekday: WEEKDAYS[wd], fromISO: jdToLocalISO(cur.s, opts.tz), toISO: jdToLocalISO(cur.e, opts.tz), minutes, nakshatra: cur.p.nakshatra, tithi: `${cur.p.paksha} ${cur.p.tithiName}`, paksha: cur.p.paksha, yoga: cur.p.yoga, taraBalaOk: cur.tara, chandraBalaOk: cur.chandra, score: Math.round(score) });
      }
      cur = null;
    };
    for (let j = sr; j < endJ; j += STEP) {
      const p = panchangAtJd(swe, j);
      const inPaksha = ((p.tithi - 1) % 15) + 1;
      let ok = rule.naks.includes(p.nakshatraIndex) && rule.tithis.includes(inPaksha) && !(inPaksha === 15 && p.paksha === 'Krishna') && p.tithi !== 30;
      if (inPaksha === 15 && p.paksha === 'Shukla' && !rule.tithis.includes(15)) ok = false;
      ok = ok && !p.vishti && !BAD_YOGAS.has(p.yogaIndex) && !(j >= rk0 && j < rk1);
      let tara: boolean | null = null, chandra: boolean | null = null;
      if (ok && opts.person) {
        const count = ((p.nakshatraIndex - opts.person.nakshatraIndex + 27) % 27) + 1;
        const t = ((count - 1) % 9) + 1;
        tara = ![3, 5, 7].includes(t);
        const house = ((p.moonSignIndex - opts.person.moonSignIndex + 12) % 12) + 1;
        chandra = ![4, 8, 12].includes(house);
        ok = tara && chandra;
      }
      if (ok) {
        if (cur) cur.e = j + STEP;
        else cur = { s: j, e: j + STEP, p, tara, chandra };
      } else flush();
    }
    flush();
  }
  // best window per date, then top N by score (returned in date order)
  const bestPerDate = new Map<string, MuhuratWindow>();
  for (const w of windows) { const b = bestPerDate.get(w.date); if (!b || w.score > b.score) bestPerDate.set(w.date, w); }
  const top = [...bestPerDate.values()].sort((a, b) => b.score - a.score).slice(0, opts.maxResults ?? 6).sort((a, b) => a.date.localeCompare(b.date));
  return {
    event: opts.event, place: { lat: opts.lat, lon: opts.lon, tz: opts.tz }, fromDate: opts.fromDate, toDate: opts.toDate, windows: top,
    blockedPeriods: blocked.map((b) => ({ reason: b.reason, fromDate: b.from, toDate: b.to })), daysChecked: days,
  };
}
````

FILE: `server/astro/places.ts`

````ts
// server/astro/places.ts
// Offline city search (GeoNames data via the `all-the-cities` package, CC BY 4.0) + IANA time zone lookup.
// Credit "City data: GeoNames (CC BY 4.0)" in the site footer.
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);

export interface PlaceResult { id: string; name: string; state: string; country: string; countryCode: string; lat: number; lon: number; tz: string; population: number; label: string }

const IN_STATES: Record<string, string> = {
  '01': 'Andaman and Nicobar Islands', '02': 'Andhra Pradesh', '03': 'Assam', '05': 'Chandigarh', '06': 'Dadra and Nagar Haveli', '07': 'Delhi',
  '09': 'Gujarat', '10': 'Haryana', '11': 'Himachal Pradesh', '12': 'Jammu and Kashmir', '13': 'Kerala', '14': 'Lakshadweep', '16': 'Maharashtra',
  '17': 'Manipur', '18': 'Meghalaya', '19': 'Karnataka', '20': 'Nagaland', '21': 'Odisha', '22': 'Puducherry', '23': 'Punjab', '24': 'Rajasthan',
  '25': 'Tamil Nadu', '26': 'Tripura', '28': 'West Bengal', '29': 'Sikkim', '30': 'Arunachal Pradesh', '31': 'Mizoram', '32': 'Daman and Diu',
  '33': 'Goa', '34': 'Bihar', '35': 'Madhya Pradesh', '36': 'Uttar Pradesh', '37': 'Chhattisgarh', '38': 'Jharkhand', '39': 'Uttarakhand',
  '40': 'Telangana', '41': 'Ladakh',
};
// Common old/English names that GeoNames stores differently
const ALIASES: Record<string, string> = {
  howrah: 'haora', bombay: 'mumbai', calcutta: 'kolkata', madras: 'chennai', bangalore: 'bengaluru', poona: 'pune', gurgaon: 'gurugram',
  burdwan: 'barddhaman', bardhaman: 'barddhaman', baroda: 'vadodara', benares: 'varanasi', banaras: 'varanasi', trivandrum: 'thiruvananthapuram',
  cochin: 'cochin', kochi: 'cochin', mysuru: 'mysore', prayagraj: 'allahabad', calicut: 'kozhikode', pondicherry: 'puducherry', orissa: 'odisha',
};
const fold = (s: string): string => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();

interface Row { id: string; name: string; key: string; alt: string; cc: string; admin: string; pop: number; lat: number; lon: number }
let rows: Row[] | null = null;
let regionNames: Intl.DisplayNames | null = null;
function load(): Row[] {
  if (rows) return rows;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const cities: any[] = require('all-the-cities');
  rows = cities
    .filter((c) => c.country === 'IN' || c.population >= 15000)
    .map((c) => ({ id: String(c.cityId), name: String(c.name).normalize('NFD').replace(/[\u0300-\u036f]/g, ''), key: fold(c.name), alt: fold(c.altName || ''), cc: c.country, admin: c.adminCode, pop: c.population, lat: c.loc.coordinates[1], lon: c.loc.coordinates[0] }));
  return rows;
}
function tzFor(cc: string, lat: number, lon: number): string {
  if (cc === 'IN') return 'Asia/Kolkata';
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const tzlookup: any = require('tz-lookup');
  return tzlookup(lat, lon);
}
function countryName(cc: string): string {
  try { regionNames = regionNames ?? new Intl.DisplayNames(['en'], { type: 'region' }); return regionNames.of(cc) ?? cc; } catch { return cc; }
}
/** Prefix search, India first, then by population. q must be >= 2 chars. */
export function searchPlaces(qRaw: string, limit = 8): PlaceResult[] {
  let q = fold(qRaw).replace(/[^a-z0-9 \-]/g, '');
  if (q.length < 2) return [];
  if (ALIASES[q]) q = ALIASES[q];
  const all = load();
  const hits = all.filter((r) => r.key.startsWith(q) || (r.alt && r.alt.split(',').some((a) => a.trim().startsWith(q))));
  hits.sort((a, b) => (a.cc === 'IN' ? 0 : 1) - (b.cc === 'IN' ? 0 : 1) || (a.key === q ? 0 : 1) - (b.key === q ? 0 : 1) || b.pop - a.pop);
  return hits.slice(0, limit).map((r) => {
    const state = r.cc === 'IN' ? IN_STATES[r.admin] ?? '' : '';
    const country = countryName(r.cc);
    return { id: r.id, name: r.name, state, country, countryCode: r.cc, lat: r.lat, lon: r.lon, tz: tzFor(r.cc, r.lat, r.lon), population: r.pop, label: [r.name, state, country].filter(Boolean).join(', ') };
  });
}
export function placeById(id: string): PlaceResult | null {
  const r = load().find((x) => x.id === id);
  if (!r) return null;
  const state = r.cc === 'IN' ? IN_STATES[r.admin] ?? '' : '';
  return { id: r.id, name: r.name, state, country: countryName(r.cc), countryCode: r.cc, lat: r.lat, lon: r.lon, tz: tzFor(r.cc, r.lat, r.lon), population: r.pop, label: [r.name, state, countryName(r.cc)].filter(Boolean).join(', ') };
}
````

FILE: `server/astro/selftest.ts`

````ts
// server/astro/selftest.ts — run with: npm run selftest   (must print "ALL ASTRO TESTS PASSED")
// Expected values were produced independently with the Swiss Ephemeris C library (pyswisseph), KP ayanamsa, Placidus.
import { computeChart, moonRange, describeLongitude } from './core.js';
import { ashtakoot } from './matching.js';
import { dailyPanchang, findMuhurats } from './muhurat.js';
import { yearAhead } from './year.js';
import { searchPlaces } from './places.js';

let failures = 0;
function check(name: string, cond: boolean, got?: unknown): void {
  if (cond) console.log(`  ok   ${name}`);
  else { failures++; console.error(`  FAIL ${name} -> got ${JSON.stringify(got)}`); }
}

export async function runSelfTest(): Promise<{ passed: boolean; failures: number }> {
  failures = 0;
  console.log('KP chart 1: 12 Dec 1995, 13:00, Mumbai');
  const c1 = await computeChart({ date: '1995-12-12', time: '13:00', place: { lat: 19.076, lon: 72.8777, tz: 'Asia/Kolkata' } }, { asOfISO: '2026-12-18T12:00:00Z' });
  check('lagna Meena 1°03\'21"', c1.lagna.signVedic === 'Meena' && c1.lagna.dms === '1°03\'21"', c1.lagna);
  check('lagna Purva Bhadrapada pada 4, star Jupiter, sub Mars', c1.lagna.nakshatra === 'Purva Bhadrapada' && c1.lagna.pada === 4 && c1.lagna.starLord === 'Jupiter' && c1.lagna.subLord === 'Mars', c1.lagna);
  check('moon Karka 23°14\'35" Ashlesha 2, star Mercury, sub Moon', c1.moon.signVedic === 'Karka' && c1.moon.dms === '23°14\'35"' && c1.moon.nakshatra === 'Ashlesha' && c1.moon.pada === 2 && c1.moon.starLord === 'Mercury' && c1.moon.subLord === 'Moon', c1.moon);
  check('sun Vrishchika 26°04\'58"', c1.sun.signVedic === 'Vrishchika' && c1.sun.dms === '26°04\'58"', c1.sun);
  check('KP ayanamsa 23.7036', Math.abs(c1.meta.ayanamsaDeg - 23.7036) < 0.0005, c1.meta.ayanamsaDeg);
  check('lagna window starts 12:56:42', c1.windows.lagnaSign?.fromISO.startsWith('1995-12-12T12:56:4') === true, c1.windows.lagnaSign);
  check('lagna-near-change warning', c1.warnings.some((w) => w.startsWith('LAGNA_NEAR_CHANGE')), c1.warnings);
  check('dasha at birth Mercury, balance 8.61y', c1.dasha.birthLord === 'Mercury' && Math.abs(c1.dasha.balanceYears - 8.615) < 0.01, c1.dasha);
  check('dasha on 2026-12-18 Venus/Saturn/Rahu', c1.dasha.current.md === 'Venus' && c1.dasha.current.ad === 'Saturn' && c1.dasha.current.pd === 'Rahu', c1.dasha.current);
  check('7th cusp Kanya, sub Rahu', c1.cusps[6].signVedic === 'Kanya' && c1.cusps[6].subLord === 'Rahu', c1.cusps[6]);

  console.log('KP chart 2: 4 Jul 1988, 06:45, New York (daylight saving time)');
  const c2 = await computeChart({ date: '1988-07-04', time: '06:45', place: { lat: 40.7128, lon: -74.006, tz: 'America/New_York' } });
  check('UTC 10:45', c2.meta.utcISO.startsWith('1988-07-04T10:45:00'), c2.meta.utcISO);
  check('lagna Karka 3°19\'08" Jupiter/Rahu', c2.lagna.signVedic === 'Karka' && c2.lagna.dms === '3°19\'08"' && c2.lagna.starLord === 'Jupiter' && c2.lagna.subLord === 'Rahu', c2.lagna);
  check('moon Kumbha 22°12\'38" PBh 1 Jupiter/Saturn', c2.moon.signVedic === 'Kumbha' && c2.moon.dms === '22°12\'38"' && c2.moon.pada === 1 && c2.moon.subLord === 'Saturn', c2.moon);

  console.log('KP chart 3: 28 Feb 2001, 23:50, Delhi');
  const c3 = await computeChart({ date: '2001-02-28', time: '23:50', place: { lat: 28.6139, lon: 77.209, tz: 'Asia/Kolkata' } });
  check('lagna Tula 28°58\'42" Jupiter/Sun', c3.lagna.signVedic === 'Tula' && c3.lagna.dms === '28°58\'42"' && c3.lagna.subLord === 'Sun', c3.lagna);
  check('moon Mesha 18°05\'12" Bharani 2 Venus/Mars', c3.moon.signVedic === 'Mesha' && c3.moon.dms === '18°05\'12"' && c3.moon.nakshatra === 'Bharani' && c3.moon.subLord === 'Mars', c3.moon);

  console.log('Partner with date of birth only: 21 Mar 1998, India');
  const mr = await moonRange('1998-03-21', 'Asia/Kolkata');
  check('rashi not certain (Vrishchika -> Dhanu at 00:24)', !mr.rashiCertain && mr.segments[0].signVedic === 'Vrishchika' && mr.segments[1].fromISO.startsWith('1998-03-21T00:24:5'), mr.segments.slice(0, 2));
  check('most likely Mula', mr.mostLikely.nakshatra === 'Mula', mr.mostLikely);
  const mrM = await moonRange('1998-03-21', 'Asia/Kolkata', 'morning');
  check('morning bucket -> Dhanu certain', mrM.rashiCertain && mrM.segments.every((s) => s.signVedic === 'Dhanu'), mrM.segments);

  console.log('Ashtakoot');
  let zeroTara = 0;
  for (let a = 0; a < 27; a++) for (let b = 0; b < 27; b++) { const r = ashtakoot(a * (360 / 27) + 1, b * (360 / 27) + 1); if (r.kootas[2].score === 0) zeroTara++; }
  check('no pair scores 0 in Tara', zeroTara === 0, zeroTara);
  const same = ashtakoot(c1.moon.lon, c1.moon.lon);
  check('same nakshatra -> Nadi dosha, 0 of 8', same.nadiDosha && same.kootas[7].score === 0, same);
  const ex = ashtakoot(c1.moon.lon, c3.moon.lon); // boy Ashlesha/Karka, girl Bharani/Mesha
  check('example total is 24.5 of 36 (hand-checked koota by koota)', ex.total === 24.5 && ex.kootas[5].score === 0, ex);

  console.log('Panchang (Lahiri), Kolkata');
  const p = await dailyPanchang('2027-01-15', 22.5726, 88.3639, 'Asia/Kolkata');
  check('15 Jan 2027: Shukla Saptami, Revati, Friday', p.atSunrise.paksha === 'Shukla' && p.atSunrise.tithiName === 'Saptami' && p.atSunrise.nakshatra === 'Revati' && p.weekday === 'Friday', p);
  const p2 = await dailyPanchang('2027-01-03', 22.5726, 88.3639, 'Asia/Kolkata');
  check('3 Jan 2027: Krishna Ekadashi (Saphala)', p2.atSunrise.paksha === 'Krishna' && p2.atSunrise.tithiName === 'Ekadashi', p2.atSunrise);
  const m = await findMuhurats({ event: 'marriage', fromDate: '2027-01-01', toDate: '2027-01-31', lat: 28.6139, lon: 77.209, tz: 'Asia/Kolkata', maxResults: 10 });
  check('no marriage muhurat before Kharmas ends (14 Jan)', m.windows.every((w) => w.date >= '2027-01-15'), m.windows.map((w) => w.date));
  check('15 Jan 2027 is a marriage date', m.windows.some((w) => w.date === '2027-01-15'), m.windows.map((w) => w.date));

  console.log('Year ahead 2027 (chart 1)');
  const y = await yearAhead(c1, 2027);
  check('varsha pravesh on 12 Dec 2027', y.varshaPravesh.dateISO.startsWith('2027-12-1'), y.varshaPravesh);
  check('periods cover the year', y.periods.some((x) => x.level === 'AD') && y.months.length === 12, y.months[0]);

  console.log('Places');
  check('Howrah found', searchPlaces('howrah', 3).some((x) => x.state === 'West Bengal'), searchPlaces('howrah', 3));
  check('describeLongitude 0° = Ashwini Ketu/Ketu', describeLongitude(0).starLord === 'Ketu' && describeLongitude(0).subLord === 'Ketu', describeLongitude(0));

  console.log(failures === 0 ? 'ALL ASTRO TESTS PASSED' : `${failures} ASTRO TEST(S) FAILED`);
  return { passed: failures === 0, failures };
}

if (process.argv[1] && /selftest\.(ts|js)$/.test(process.argv[1])) {
  runSelfTest().then((r) => process.exit(r.passed ? 0 : 1)).catch((e) => { console.error(e); process.exit(1); });
}
````

FILE: `src/lib/api.ts`

````ts
// src/lib/api.ts — typed client for the backend. Do not call any other API from the browser.
export type Lang = 'en' | 'hi' | 'bn';
export type ProductId = 'varshphal' | 'love' | 'muhurat';
export type Gender = 'male' | 'female' | 'other';
export type TimeBucket = 'late_night' | 'early_morning' | 'morning' | 'afternoon' | 'evening' | 'night' | 'unknown';
export type MuhuratEvent = 'griha_pravesh' | 'vehicle' | 'business' | 'engagement' | 'marriage';
export type Planet = 'Sun' | 'Moon' | 'Mars' | 'Mercury' | 'Jupiter' | 'Venus' | 'Saturn' | 'Rahu' | 'Ketu';

export interface Place { id: string; name: string; state: string; country: string; countryCode: string; lat: number; lon: number; tz: string; population: number; label: string }
export interface PersonIn { name: string; gender: Gender; date: string; time: string | null; placeId: string }
export interface PartnerIn { name: string; gender: Gender; date: string; timeMode: 'exact' | 'approx' | 'unknown'; time?: string | null; bucket?: TimeBucket | null; placeId?: string | null }
export type ReportInput =
  | { product: 'varshphal'; person: PersonIn }
  | { product: 'love'; person: PersonIn; partner: PartnerIn; relationship: 'dating' | 'engaged' | 'married' | 'interested' | 'other' }
  | { product: 'muhurat'; person: PersonIn; event: MuhuratEvent; eventPlaceId: string; fromDate: string; toDate: string };

export interface PublicConfig {
  brand: string; siteUrl: string; forecastYear: number; paymentMode: 'live' | 'test' | 'demo' | 'misconfigured';
  razorpayKeyId: string; metaPixelId: string; sourceCodeUrl: string; addonPrice: number;
  business: { brand: string; legalName: string; address: string; email: string; phone: string; whatsapp: string; grievanceOfficer: string; gstin: string; city: string };
  products: Record<ProductId, { name: string; price: number }>;
}
export interface PointInfo { lon: number; signIndex: number; sign: string; signVedic: string; signLord: Planet; degInSign: number; dms: string; nakshatraIndex: number; nakshatra: string; pada: number; starLord: Planet; subLord: Planet; subSubLord: Planet }
export interface ChartSummary {
  timeKnown: boolean; place: string; birthLocal: string; ayanamsaDeg: number; lagna: PointInfo; moon: PointInfo; sun: PointInfo;
  planets: { name: Planet; sign: string; dms: string; nakshatra: string; pada: number; starLord: Planet; subLord: Planet; house: number; retrograde: boolean; signifies: number[] }[];
  cusps: { house: number; sign: string; dms: string; starLord: Planet; subLord: Planet; subLordSignifies: number[] }[];
  dasha: { birthLord: Planet; balanceYears: number; current: { md: Planet; ad: Planet; pd: Planet; mdEndsISO: string; adEndsISO: string; pdEndsISO: string } };
  windows: { lagnaSign: { fromISO: string; toISO: string } | null; moonSign: { fromISO: string; toISO: string }; moonNakshatra: { fromISO: string; toISO: string } };
  warnings: string[];
}
export interface Koota { koota: 'varna' | 'vashya' | 'tara' | 'yoni' | 'grahaMaitri' | 'gana' | 'bhakoot' | 'nadi'; score: number; max: number; boy: string; girl: string; note?: string }
export interface VarshphalData {
  chart: ChartSummary;
  year: {
    year: number;
    varshaPravesh: { dateISO: string; varshaLagna: PointInfo | null; munthaSign: string; munthaHouseFromVarshaLagna: number | null; ageCompleted: number };
    startPositions: { planet: Planet; sign: string; houseFromMoon: number; houseFromLagna: number | null; retrograde: boolean }[];
    ingresses: { planet: Planet; dateISO: string; fromSign: string; toSign: string; retrograde: boolean; houseFromMoon: number; houseFromLagna: number | null }[];
    saturnFromMoon: { phase: string; note: string }[];
    periods: { level: 'MD' | 'AD' | 'PD'; lord: Planet; parent?: string; startISO: string; endISO: string; lordSignifies: number[] }[];
    months: { month: string; md: Planet; ad: Planet; pd: Planet; jupiterSign: string; saturnSign: string }[];
  };
}
export interface LoveData {
  me: ChartSummary; partner: ChartSummary | null;
  partnerInput: { name: string; date: string; timeMode: 'exact' | 'approx' | 'unknown'; bucket: TimeBucket | null };
  matching: {
    roles: 'me_boy' | 'partner_boy' | 'neutral'; partnerMoonCertain: boolean; scoreMin: number; scoreMax: number;
    mostLikely: { moon: string; share: number; total: number; band: 'excellent' | 'good' | 'average' | 'low'; kootas: Koota[]; nadiDosha: boolean; bhakootDosha: boolean };
    options: { moon: string; from: string; to: string; share: number; total: number }[];
  };
  manglik: Record<'me' | 'partner', { fromLagna: boolean | null; fromMoon: boolean; houseFromLagna: number | null; houseFromMoon: number }>;
  favourablePeriods: { period: string; from: string; to: string; lordSignifies: number[] }[];
  relationship: string;
}
export interface MuhuratData {
  event: MuhuratEvent; place: string; personMoon: { nakshatra: string; rashi: string; usedForFilters: boolean };
  result: { event: MuhuratEvent; fromDate: string; toDate: string; daysChecked: number; blockedPeriods: { reason: string; fromDate: string; toDate: string }[];
    windows: { date: string; weekday: string; fromISO: string; toISO: string; minutes: number; nakshatra: string; tithi: string; paksha: string; yoga: string; taraBalaOk: boolean | null; chandraBalaOk: boolean | null; score: number }[] };
}
export interface AiReport { headline: string; summary: string; sections: { id: string; title: string; body: string; keyPoints: string[] }[]; closing: string }
export interface ReportDoc { version: number; product: ProductId; language: Lang; generatedAt: string; model: string; data: VarshphalData | LoveData | MuhuratData; ai: AiReport }
export interface PublicOrder { id: string; product: ProductId; productName: string; status: string; amount: number; language: Lang; customerName: string; email: string; createdAt: string; paidAt?: string; paymentId?: string; attempts: number }
export interface ReportResponse { status: 'unpaid' | 'generating' | 'ready' | 'failed' | 'refunded'; order: PublicOrder; report?: ReportDoc }
export type Teaser =
  | { year: number; lagna: { sign: string; nakshatra: string } | null; rashi: string; nakshatra: string; pada: number; dasha: { md: Planet; ad: Planet }; lagnaWindow: { fromISO: string; toISO: string } | null; warnings: string[]; periodsInYear: number }
  | { me: { rashi: string; nakshatra: string; lagna: string | null }; partnerMoonCertain: boolean; partnerMoonOptions: { moon: string; share: number }[]; band: 'excellent' | 'good' | 'average' | 'low'; warnings: string[] }
  | { event: MuhuratEvent; place: string; datesFound: number; blocked: string[]; personalFilters: boolean; rashi: string; nakshatra: string };
export interface OrderResponse {
  orderId: string; accessKey: string; amount: number; mode: 'live' | 'test' | 'demo' | 'misconfigured';
  checkout: { key: string; order_id: string; amount: number; currency: 'INR'; name: string; description: string; prefill: { name: string; email: string; contact: string }; notes: Record<string, string>; callback_url: string; redirect: true; theme: { color: string } };
}

export class ApiError extends Error { status: number; constructor(status: number, message: string) { super(message); this.status = status; } }
async function call<T>(path: string, init?: RequestInit): Promise<T> {
  let res: Response;
  try { res = await fetch(path, { ...init, headers: { 'Content-Type': 'application/json', ...(init?.headers ?? {}) } }); }
  catch { throw new ApiError(0, 'Network problem. Please check your internet and try again.'); }
  const body = await res.json().catch(() => ({}));
  if (!res.ok) throw new ApiError(res.status, (body as { error?: string }).error ?? 'Something went wrong. Please try again.');
  return body as T;
}
export const api = {
  config: () => call<PublicConfig>('/api/public-config'),
  places: (q: string) => call<{ results: Place[] }>(`/api/places?q=${encodeURIComponent(q)}`),
  preview: (input: ReportInput) => call<{ teaser: Teaser }>('/api/preview', { method: 'POST', body: JSON.stringify({ input }) }),
  createOrder: (body: { input: ReportInput; customer: { name: string; email: string; phone: string }; language: Lang; consent: { terms: true; age18: true }; addonOf?: { orderId: string; k: string } | null; tracking?: { fbp?: string; fbc?: string; utm?: Record<string, string> } }) =>
    call<OrderResponse>('/api/orders', { method: 'POST', body: JSON.stringify(body) }),
  demoComplete: (orderId: string, k: string) => call<{ redirect: string }>('/api/payments/demo-complete', { method: 'POST', body: JSON.stringify({ orderId, k }) }),
  report: (id: string, k: string) => call<ReportResponse>(`/api/reports/${encodeURIComponent(id)}?k=${encodeURIComponent(k)}`),
  recover: (email: string, paymentId: string) => call<{ link: string }>('/api/reports/recover', { method: 'POST', body: JSON.stringify({ email, paymentId }) }),
  reviews: () => call<{ reviews: { displayName: string; city: string; rating: number; text: string; product: ProductId; createdAt: string }[]; delivered: number }>('/api/reviews'),
  postReview: (b: { orderId: string; k: string; rating: number; text: string; displayName: string; city: string; consentToPublish: true }) => call<{ ok: true }>('/api/reviews', { method: 'POST', body: JSON.stringify(b) }),
  admin: <T>(path: string, password: string, init?: RequestInit) => call<T>(`/api/admin${path}`, { ...init, headers: { 'x-admin-password': password } }),
};
````

FILE: `src/lib/browser.ts`

````ts
// src/lib/browser.ts — in-app browser detection (Instagram/Facebook), escape to Chrome, storage helpers, tracking params.
export const isInAppBrowser = (): boolean => /FBAN|FBAV|FB_IAB|FBIOS|FB4A|Instagram|Messenger|Threads/i.test(navigator.userAgent);
export const isAndroid = (): boolean => /Android/i.test(navigator.userAgent);
export const isIOS = (): boolean => /iPhone|iPad|iPod/i.test(navigator.userAgent);

/** Opens the current (or given) https URL in Chrome on Android. On iOS there is no reliable way: show instructions instead. */
export function openInExternalBrowser(url: string = location.href): boolean {
  if (!isAndroid()) return false;
  const u = new URL(url);
  const intent = `intent://${u.host}${u.pathname}${u.search}#Intent;scheme=https;package=com.android.chrome;S.browser_fallback_url=${encodeURIComponent(u.href)};end`;
  location.href = intent;
  return true;
}

const safe = <T>(fn: () => T, fallback: T): T => { try { return fn(); } catch { return fallback; } };
export const store = {
  get<T>(key: string, fallback: T): T { return safe(() => { const v = localStorage.getItem(key); return v ? (JSON.parse(v) as T) : fallback; }, fallback); },
  set(key: string, value: unknown): void { safe(() => localStorage.setItem(key, JSON.stringify(value)), undefined); },
};
export interface SavedReport { id: string; k: string; product: string; name: string; createdAt: string }
export function rememberReport(r: SavedReport): void {
  const list = store.get<SavedReport[]>('vp_reports', []).filter((x) => x.id !== r.id);
  store.set('vp_reports', [r, ...list].slice(0, 20));
}

function getCookie(name: string): string | undefined {
  return document.cookie.split('; ').find((c) => c.startsWith(`${name}=`))?.split('=')[1];
}
/** Call once on app start: keeps fbclid as _fbc and utm_* params for the order (used by Meta Conversions API). */
export function captureTracking(): void {
  const p = new URLSearchParams(location.search);
  const fbclid = p.get('fbclid');
  if (fbclid && !getCookie('_fbc')) document.cookie = `_fbc=fb.1.${Date.now()}.${fbclid}; max-age=${90 * 86400}; path=/; SameSite=Lax`;
  const utm: Record<string, string> = {};
  for (const k of ['utm_source', 'utm_medium', 'utm_campaign', 'utm_content', 'utm_term']) { const v = p.get(k); if (v) utm[k] = v.slice(0, 200); }
  if (Object.keys(utm).length) safe(() => sessionStorage.setItem('vp_utm', JSON.stringify(utm)), undefined);
}
export function trackingForOrder(): { fbp?: string; fbc?: string; utm?: Record<string, string> } {
  const utm = safe(() => JSON.parse(sessionStorage.getItem('vp_utm') ?? 'null') as Record<string, string> | null, null);
  return { fbp: getCookie('_fbp'), fbc: getCookie('_fbc'), utm: utm ?? undefined };
}
/** Safe file name: letters, digits, spaces, dot, dash, underscore only. */
export const safeFileName = (s: string): string => s.normalize('NFKD').replace(/[^\p{L}\p{N} ._-]/gu, '').replace(/\s+/g, ' ').trim().slice(0, 60) || 'report';
````

FILE: `src/lib/razorpay.ts`

````ts
// src/lib/razorpay.ts — loads Razorpay Standard Checkout only when the user pays.
import type { OrderResponse } from './api';

declare global { interface Window { Razorpay?: new (opts: Record<string, unknown>) => { open: () => void; on: (evt: string, cb: (r: unknown) => void) => void } } }
let loading: Promise<void> | null = null;
export function loadRazorpay(): Promise<void> {
  if (window.Razorpay) return Promise.resolve();
  if (!loading) {
    loading = new Promise((resolve, reject) => {
      const s = document.createElement('script');
      s.src = 'https://checkout.razorpay.com/v1/checkout.js';
      s.async = true;
      s.onload = () => resolve();
      s.onerror = () => { loading = null; reject(new Error('Could not load the payment window. Please check your internet and try again.')); };
      document.head.appendChild(s);
    });
  }
  return loading;
}
/** Opens checkout. With redirect:true Razorpay posts the result to callback_url, and the server redirects to the report. */
export async function openCheckout(o: OrderResponse, onDismiss: () => void, onFailed: (msg: string) => void): Promise<void> {
  await loadRazorpay();
  if (!window.Razorpay) throw new Error('Payment window not available');
  const rzp = new window.Razorpay({ ...o.checkout, modal: { ondismiss: onDismiss, confirm_close: true }, retry: { enabled: true } });
  rzp.on('payment.failed', (r: unknown) => onFailed((r as { error?: { description?: string } })?.error?.description ?? 'Payment failed. Please try again.'));
  rzp.open();
}
````

FILE: `src/lib/pdf.ts`

````ts
// src/lib/pdf.ts — client-side PDF from the hidden A4 report container (#pdf-root). Works for English, Hindi and Bengali
// because the browser renders the text. Lazy-loads html2pdf.js (~265 KB gzip) only when the user taps Download.
export async function downloadReportPdf(el: HTMLElement, fileName: string): Promise<void> {
  if (document.fonts?.ready) await document.fonts.ready;
  const { default: html2pdf } = await import('html2pdf.js');
  const lowMemory = ((navigator as Navigator & { deviceMemory?: number }).deviceMemory ?? 4) <= 2;
  const opt = {
    margin: [10, 10, 14, 10],
    filename: fileName.endsWith('.pdf') ? fileName : `${fileName}.pdf`,
    image: { type: 'jpeg', quality: 0.92 },
    html2canvas: { scale: lowMemory ? 1.5 : 2, useCORS: true, backgroundColor: '#ffffff', windowWidth: 794 },
    jsPDF: { unit: 'mm', format: 'a4', orientation: 'portrait' },
    pagebreak: { mode: ['css', 'legacy'], avoid: ['.avoid-break', 'tr', 'h2', 'h3'] },
  };
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const worker: any = (html2pdf as any)().set(opt).from(el).toPdf();
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  await worker.get('pdf').then((pdf: any) => {
    const n = pdf.internal.getNumberOfPages();
    for (let i = 1; i <= n; i++) {
      pdf.setPage(i);
      pdf.setFontSize(8);
      pdf.setTextColor(120);
      pdf.text(`The Vedic Pulse  |  Page ${i} of ${n}`, pdf.internal.pageSize.getWidth() / 2, pdf.internal.pageSize.getHeight() - 6, { align: 'center' });
    }
  });
  await worker.save();
}
````

FILE: `src/lib/pixel.ts`

````ts
// src/lib/pixel.ts — Meta Pixel, loaded after the page is interactive so it never slows the first paint.
declare global { interface Window { fbq?: ((...args: unknown[]) => void) & { callMethod?: unknown; queue?: unknown[]; loaded?: boolean; version?: string; push?: unknown } ; _fbq?: unknown } }
let started = false;
export function initPixel(pixelId: string): void {
  if (started || !pixelId) return;
  started = true;
  const start = (): void => {
    /* eslint-disable */
    (function (f: any, b: Document, e: string, v: string) {
      if (f.fbq) return;
      const n: any = (f.fbq = function (...args: unknown[]) { n.callMethod ? n.callMethod.apply(n, args) : n.queue.push(args); });
      if (!f._fbq) f._fbq = n;
      n.push = n; n.loaded = true; n.version = '2.0'; n.queue = [];
      const t = b.createElement(e) as HTMLScriptElement; t.async = true; t.src = v;
      const s = b.getElementsByTagName(e)[0]; s.parentNode!.insertBefore(t, s);
    })(window, document, 'script', 'https://connect.facebook.net/en_US/fbevents.js');
    /* eslint-enable */
    window.fbq?.('init', pixelId);
    window.fbq?.('track', 'PageView');
  };
  const idle = (cb: () => void): void => { const w = window as Window & { requestIdleCallback?: (c: () => void, o?: { timeout: number }) => void }; if (w.requestIdleCallback) w.requestIdleCallback(cb, { timeout: 3000 }); else setTimeout(cb, 1500); };
  if (document.readyState === 'complete') idle(start); else window.addEventListener('load', () => idle(start), { once: true });
}
export function track(event: 'PageView' | 'ViewContent' | 'Lead' | 'InitiateCheckout' | 'Purchase', params?: Record<string, unknown>, eventId?: string): void {
  window.fbq?.('track', event, params ?? {}, eventId ? { eventID: eventId } : undefined);
}
````

FILE: `src/i18n/astroTerms.ts`

````ts
// src/i18n/astroTerms.ts — names of signs, nakshatras, planets etc. in English, Hindi and Bengali.
// Keys are the exact strings returned by the API.
import type { Lang } from '../lib/api';
type Dict = Record<string, Record<Lang, string>>;
const SIGNS: Dict = {
  Mesha: { en: 'Mesha (Aries)', hi: 'मेष', bn: 'মেষ' }, Vrishabha: { en: 'Vrishabha (Taurus)', hi: 'वृषभ', bn: 'বৃষ' },
  Mithuna: { en: 'Mithuna (Gemini)', hi: 'मिथुन', bn: 'মিথুন' }, Karka: { en: 'Karka (Cancer)', hi: 'कर्क', bn: 'কর্কট' },
  Simha: { en: 'Simha (Leo)', hi: 'सिंह', bn: 'সিংহ' }, Kanya: { en: 'Kanya (Virgo)', hi: 'कन्या', bn: 'কন্যা' },
  Tula: { en: 'Tula (Libra)', hi: 'तुला', bn: 'তুলা' }, Vrishchika: { en: 'Vrishchika (Scorpio)', hi: 'वृश्चिक', bn: 'বৃশ্চিক' },
  Dhanu: { en: 'Dhanu (Sagittarius)', hi: 'धनु', bn: 'ধনু' }, Makara: { en: 'Makara (Capricorn)', hi: 'मकर', bn: 'মকর' },
  Kumbha: { en: 'Kumbha (Aquarius)', hi: 'कुंभ', bn: 'কুম্ভ' }, Meena: { en: 'Meena (Pisces)', hi: 'मीन', bn: 'মীন' },
};
const NAKSHATRAS: Dict = {
  Ashwini: { en: 'Ashwini', hi: 'अश्विनी', bn: 'অশ্বিনী' }, Bharani: { en: 'Bharani', hi: 'भरणी', bn: 'ভরণী' }, Krittika: { en: 'Krittika', hi: 'कृत्तिका', bn: 'কৃত্তিকা' },
  Rohini: { en: 'Rohini', hi: 'रोहिणी', bn: 'রোহিণী' }, Mrigashira: { en: 'Mrigashira', hi: 'मृगशिरा', bn: 'মৃগশিরা' }, Ardra: { en: 'Ardra', hi: 'आर्द्रा', bn: 'আর্দ্রা' },
  Punarvasu: { en: 'Punarvasu', hi: 'पुनर्वसु', bn: 'পুনর্বসু' }, Pushya: { en: 'Pushya', hi: 'पुष्य', bn: 'পুষ্যা' }, Ashlesha: { en: 'Ashlesha', hi: 'आश्लेषा', bn: 'অশ্লেষা' },
  Magha: { en: 'Magha', hi: 'मघा', bn: 'মঘা' }, 'Purva Phalguni': { en: 'Purva Phalguni', hi: 'पूर्वा फाल्गुनी', bn: 'পূর্বফাল্গুনী' }, 'Uttara Phalguni': { en: 'Uttara Phalguni', hi: 'उत्तरा फाल्गुनी', bn: 'উত্তরফাল্গুনী' },
  Hasta: { en: 'Hasta', hi: 'हस्त', bn: 'হস্তা' }, Chitra: { en: 'Chitra', hi: 'चित्रा', bn: 'চিত্রা' }, Swati: { en: 'Swati', hi: 'स्वाति', bn: 'স্বাতী' },
  Vishakha: { en: 'Vishakha', hi: 'विशाखा', bn: 'বিশাখা' }, Anuradha: { en: 'Anuradha', hi: 'अनुराधा', bn: 'অনুরাধা' }, Jyeshtha: { en: 'Jyeshtha', hi: 'ज्येष्ठा', bn: 'জ্যেষ্ঠা' },
  Mula: { en: 'Mula', hi: 'मूल', bn: 'মূলা' }, 'Purva Ashadha': { en: 'Purva Ashadha', hi: 'पूर्वाषाढ़ा', bn: 'পূর্বাষাঢ়া' }, 'Uttara Ashadha': { en: 'Uttara Ashadha', hi: 'उत्तराषाढ़ा', bn: 'উত্তরাষাঢ়া' },
  Shravana: { en: 'Shravana', hi: 'श्रवण', bn: 'শ্রবণা' }, Dhanishta: { en: 'Dhanishta', hi: 'धनिष्ठा', bn: 'ধনিষ্ঠা' }, Shatabhisha: { en: 'Shatabhisha', hi: 'शतभिषा', bn: 'শতভিষা' },
  'Purva Bhadrapada': { en: 'Purva Bhadrapada', hi: 'पूर्वा भाद्रपद', bn: 'পূর্বভাদ্রপদ' }, 'Uttara Bhadrapada': { en: 'Uttara Bhadrapada', hi: 'उत्तरा भाद्रपद', bn: 'উত্তরভাদ্রপদ' }, Revati: { en: 'Revati', hi: 'रेवती', bn: 'রেবতী' },
};
const PLANETS: Dict = {
  Sun: { en: 'Sun', hi: 'सूर्य', bn: 'সূর্য' }, Moon: { en: 'Moon', hi: 'चंद्र', bn: 'চন্দ্র' }, Mars: { en: 'Mars', hi: 'मंगल', bn: 'মঙ্গল' },
  Mercury: { en: 'Mercury', hi: 'बुध', bn: 'বুধ' }, Jupiter: { en: 'Jupiter', hi: 'गुरु', bn: 'বৃহস্পতি' }, Venus: { en: 'Venus', hi: 'शुक्र', bn: 'শুক্র' },
  Saturn: { en: 'Saturn', hi: 'शनि', bn: 'শনি' }, Rahu: { en: 'Rahu', hi: 'राहु', bn: 'রাহু' }, Ketu: { en: 'Ketu', hi: 'केतु', bn: 'কেতু' },
};
const KOOTAS: Dict = {
  varna: { en: 'Varna', hi: 'वर्ण', bn: 'বর্ণ' }, vashya: { en: 'Vashya', hi: 'वश्य', bn: 'বশ্য' }, tara: { en: 'Tara', hi: 'तारा', bn: 'তারা' },
  yoni: { en: 'Yoni', hi: 'योनि', bn: 'যোনি' }, grahaMaitri: { en: 'Graha Maitri', hi: 'ग्रह मैत्री', bn: 'গ্রহ মৈত্রী' }, gana: { en: 'Gana', hi: 'गण', bn: 'গণ' },
  bhakoot: { en: 'Bhakoot', hi: 'भकूट', bn: 'ভকূট' }, nadi: { en: 'Nadi', hi: 'नाड़ी', bn: 'নাড়ী' },
};
const EVENTS: Dict = {
  griha_pravesh: { en: 'Griha Pravesh (housewarming)', hi: 'गृह प्रवेश', bn: 'গৃহপ্রবেশ' }, vehicle: { en: 'Vehicle purchase', hi: 'वाहन खरीद', bn: 'গাড়ি কেনা' },
  business: { en: 'Business / shop opening', hi: 'व्यापार / दुकान का शुभारंभ', bn: 'ব্যবসা / দোকান শুরু' }, engagement: { en: 'Engagement (Sagai)', hi: 'सगाई', bn: 'বাগদান' },
  marriage: { en: 'Marriage (Vivah)', hi: 'विवाह', bn: 'বিবাহ' },
};
const WEEKDAYS: Dict = {
  Sunday: { en: 'Sunday', hi: 'रविवार', bn: 'রবিবার' }, Monday: { en: 'Monday', hi: 'सोमवार', bn: 'সোমবার' }, Tuesday: { en: 'Tuesday', hi: 'मंगलवार', bn: 'মঙ্গলবার' },
  Wednesday: { en: 'Wednesday', hi: 'बुधवार', bn: 'বুধবার' }, Thursday: { en: 'Thursday', hi: 'गुरुवार', bn: 'বৃহস্পতিবার' }, Friday: { en: 'Friday', hi: 'शुक्रवार', bn: 'শুক্রবার' },
  Saturday: { en: 'Saturday', hi: 'शनिवार', bn: 'শনিবার' },
};
const ALL: Dict = { ...SIGNS, ...NAKSHATRAS, ...PLANETS, ...KOOTAS, ...EVENTS, ...WEEKDAYS };
/** Translate an API term; unknown strings are returned unchanged. */
export const term = (s: string, lang: Lang): string => ALL[s]?.[lang] ?? s;
/** Translate "Shukla Saptami", "Mula pada 2 (Dhanu)" etc. word by word where possible. */
export const phrase = (s: string, lang: Lang): string => (lang === 'en' ? s : s.replace(/Purva Phalguni|Uttara Phalguni|Purva Ashadha|Uttara Ashadha|Purva Bhadrapada|Uttara Bhadrapada|[A-Z][a-z]+/g, (w) => ALL[w]?.[lang] ?? w));
````

## 4. API CONTRACT (the frontend uses only these; types are in `src/lib/api.ts`)

All responses are JSON. Errors are `{ "error": "message for the customer" }` with status 400/403/404/429/500; show `error` to the user in a friendly alert. `api.*` in `src/lib/api.ts` already throws `ApiError(status, message)`.

| Call | Purpose |
|---|---|
| `api.config()` → `PublicConfig` | Brand, business details (for footer and legal pages), prices, `forecastYear`, `paymentMode` (`live`/`test`/`demo`), `metaPixelId`, `sourceCodeUrl`. Fetch once at app start, keep in React context. While loading, use fallbacks: prices 99/99/149, year 2027. |
| `api.places(q)` → `{results: Place[]}` | City autocomplete (q ≥ 2 letters, debounce 250 ms). India first. Show `label` (e.g. "Kolkata, West Bengal, India"). The form stores only `place.id` (as `placeId`). |
| `api.preview(input)` → `{teaser}` | FREE preview before payment (no AI, under 1 s). Also validates the input; show 400 errors next to the form. |
| `api.createOrder({...})` → `OrderResponse` | Creates the order + Razorpay order. Needs `consent: {terms:true, age18:true}`, `customer {name, email, phone}` (10-digit Indian mobile), `language`, `tracking: trackingForOrder()`, and optional `addonOf {orderId,k}`. |
| `api.demoComplete(orderId,k)` → `{redirect}` | Only when `mode === 'demo'` (AI Studio preview / local without keys). |
| `api.report(id,k)` → `ReportResponse` | Report page. `status`: `unpaid` → show "Payment not received yet" + retry link; `generating` → poll every 4 s (max 6 minutes) with a calm progress screen; `ready` → render; `failed` → apology + WhatsApp/email support + "We will fix or refund within 24 hours"; `refunded` → message. NOTE: the first call after payment can take 20–90 s because it writes the report: show the progress screen immediately and keep the request open (fetch timeout 120 s), then poll. |
| `api.recover(email, paymentId)` → `{link}` | "Find my report" page. Navigate to `link`. |
| `api.reviews()` → `{reviews, delivered}` | Real, approved reviews and the real count of delivered reports. |
| `api.postReview({...})` | Review form on the report page (only after `ready`). |
| `api.admin(path, password, init)` | Admin page (Section 5.9). |

**Input shapes** (`ReportInput`): `person = {name, gender:'male'|'female'|'other', date:'YYYY-MM-DD', time:'HH:mm' | null, placeId}`.
- Varshphal: `{product:'varshphal', person}`
- Love: `{product:'love', person, partner:{name, gender, date, timeMode:'exact'|'approx'|'unknown', time:'HH:mm'|null, bucket: TimeBucket|null, placeId: string|null}, relationship:'dating'|'engaged'|'married'|'interested'|'other'}`. For `exact` send time AND placeId; for `approx` send `bucket` (time null); for `unknown` send time null, bucket null. Partner place may be null (India time zone is then assumed; ask for the place only if born outside India).
- Muhurat: `{product:'muhurat', person, event, eventPlaceId, fromDate, toDate}`; fromDate ≥ today (IST), range ≤ 120 days.

**Payment flow** (implement exactly):
1. On "Pay ₹X securely": validate, call `api.createOrder`. Save `{orderId, accessKey, product}` in `localStorage['vp_pending']`. Fire `track('InitiateCheckout', {value: amount, currency:'INR', content_ids:[product]})`.
2. If `mode === 'demo'`: show a modal "Demo mode — no real money is charged (payment keys not set)" with a button "Simulate successful payment" → `api.demoComplete` → `location.assign(redirect)`.
3. Otherwise call `openCheckout(order, onDismiss, onFailed)` from `src/lib/razorpay.ts`. Because `redirect:true` + `callback_url`, Razorpay sends the customer back through `/api/payments/callback`, and the server redirects to `/report/:id?k=`. Never mark anything paid in the browser.
4. Product pages read `?failed=1`: show "Payment was not completed. If money was debited, it is usually auto-reversed by your bank; you can also use Find my report or contact us." and keep the form filled (restore from `sessionStorage` draft).
5. Inside the Instagram/Facebook in-app browser (`isInAppBrowser()`), show under the pay button: "Paying inside Instagram/Facebook? UPI apps (GPay, PhonePe, Paytm) and cards work here. For netbanking, open in Chrome." with an "Open in Chrome" button (`openInExternalBrowser()`, Android only).

## 5. PART B — FRONTEND SPECIFICATION

### 5.1 Look and feel (eye-catching, soothing, trustworthy)
- **Palette** (Tailwind v4 `@theme` tokens in `src/index.css`): night `#1F1D3A` (hero background, dark text), indigo `#2B2766` (primary), gold `#E8A33D` (call-to-action buttons; text on gold = night), saffron `#F2C46D` (highlights), cream `#FFF8EE` (page background), card `#FFFFFF`, ink `#2A2A33` (body text), muted `#6B6880`, rose `#F3D9DC` (love), sage `#DDEBDD` (muhurat), sky `#E4E2F7` (varshphal). Contrast must pass WCAG AA.
- **Type**: headings "Cormorant Garamond" weight 600 (Google Fonts, only that weight, `display=swap`, preconnect) at 28–40 px; body = system font stack (`ui-sans-serif, system-ui, -apple-system, "Segoe UI", Roboto, "Noto Sans", sans-serif`) 16 px, line-height 1.6. When the UI language is Hindi load "Noto Sans Devanagari" (400, 600); for Bengali load "Noto Sans Bengali" (400, 600), injected only when that language is chosen.
- **Hero art**: pure CSS/inline SVG — deep indigo night sky gradient, a few soft twinkling stars (CSS animation, respects `prefers-reduced-motion`), a thin golden "pulse line" crossing a simple mandala/chakra outline. No photos, no stock images, no video.
- **Logo**: inline SVG wordmark "The Vedic Pulse" with a small gold eight-point star and pulse line. Also `public/favicon.svg` and `public/og-image.svg` (1200×630, brand colours, text "The Vedic Pulse — KP astrology reports").
- **Components**: rounded-2xl cards with soft shadow, large tappable buttons (min height 48 px), sticky bottom CTA bar on mobile, accordion FAQ, step indicator, chips/segmented controls, toast alerts, skeleton loaders. Gentle 150–250 ms transitions. Focus rings visible. All tap targets ≥ 44 px.
- **Mobile first**: design at 360–414 px width first; content column max 480 px on phones, 1100 px container on desktop. No horizontal scroll anywhere. Use `min-h-dvh`. Test at 360 px.

### 5.2 Global layout
- **Header** (sticky, white/blurred): logo (links home), language switch `EN | हिं | বাং` (persist in `localStorage['vp_lang']`, set `<html lang>`), "Find my report" link.
- **Footer**: brand line, links (About, Pricing, Contact, Terms, Privacy, Refund & Cancellation, Shipping & Delivery, Disclaimer, Find my report), business legal name + address + support email/phone from config, "Payments secured by Razorpay", "Calculations: Swiss Ephemeris (AGPL-3.0) — Source code" (link to `config.sourceCodeUrl` when present), "City data: GeoNames (CC BY 4.0)", © year.
- **On app start**: `captureTracking()`; fetch config; `initPixel(config.metaPixelId)`; on every route change `track('PageView')`. Scroll to top on navigation.
- **Routes** (lazy-load every page except Home with `React.lazy`): `/`, `/varshphal`, `/love`, `/muhurat`, `/report/:id`, `/find-report`, `/sample/:product`, `/about`, `/pricing`, `/contact`, `/terms`, `/privacy`, `/refund-policy`, `/shipping-policy`, `/disclaimer`, `/admin`, `*` (friendly 404 with the three product buttons).

### 5.3 Home page (`/`) — sections in this order
1. **Hero**: H1 "Your stars, calculated precisely. Explained kindly." Sub-line: "KP astrology reports for {year}, love and auspicious dates — with a free chart preview before you pay." Then the **three big product buttons** as stacked cards (each full-width on mobile, 3 columns on desktop), each with an icon, title, one-line benefit, price, and button "See my free preview":
   - Varshphal {year}: "Your year ahead, month by month — dasha dates, transits, career, love." ₹99 (sky tint)
   - Love Compatibility: "36-guna match + KP relationship reading. Partner's birth time not needed." ₹99 (rose tint)
   - Shubh Muhurat: "Your best dates and times for griha pravesh, vehicle, business, engagement or marriage." ₹149 (sage tint)
2. **Trust strip** (icon + short text, horizontally scrollable on mobile): "Free chart preview before you pay" · "Swiss Ephemeris + KP method" · "Instant PDF, usually under 2 minutes" · "Secure UPI & card payments by Razorpay" · "Made in Kolkata". (All true statements; do not add others.)
3. **How it works**: 1 Enter birth details → 2 See your Lagna, Rashi & Nakshatra free → 3 Pay ₹99 and download your PDF.
4. **"Why our charts are precise"**: KP explained in 3 short paragraphs; highlight the unique feature: "If a few minutes of birth-time error would change your Lagna, we tell you — most apps don't." Small visual showing "Meena Lagna holds from 12:56 PM to 2:31 PM" style chip.
5. **What's inside each report**: 3 accordions with the bullet lists from Section 1.
6. **Sample report**: card linking to `/sample/varshphal`, `/sample/love`, `/sample/muhurat` (clearly labelled "Sample with a fictional person").
7. **Reviews / counter**: see 5.7.
8. **FAQ** (accordion): How accurate is it? · I don't know my birth time · I only know my partner's date of birth · Which language will my report be in? · How do I download the PDF on my phone? (Instagram/Facebook tip) · What if my payment fails? · Refunds · Is my data safe? · Is this a substitute for medical, legal or financial advice? (No.)
9. **Final CTA** + footer. Sticky bottom bar on mobile: "Get my {year} report — ₹99" (scrolls to products).

Add `My reports` mini-list at the top of Home if `localStorage['vp_reports']` has items (links to each report).

### 5.4 Product pages (`/varshphal`, `/love`, `/muhurat`) — one shared multi-step flow
Top: product title, price, 3 bullets of what's inside, "Free preview first" badge. Fire `track('ViewContent', {content_ids:[product], value: price, currency:'INR'})` once.

**Steps** (progress indicator; keep all data in state and in `sessionStorage['vp_draft_'+product]` so a reload or the in-app browser does not lose it):
1. **Your details**: Full name; Gender (Male / Female / Other — segmented); **Date of birth** as three selects Day / Month (names) / Year (descending from current year to 1900) — do NOT use the native date picker; **Time of birth** as Hour (1–12) / Minute (00–59) selects + AM/PM segmented control, plus checkbox "I don't know my exact birth time" (time = null). Below the time, show read-back text: "1:00 PM (afternoon), 12 Dec 1995". **Birth place** autocomplete (5.6). Helper text: "Can't find your town? Choose the nearest bigger town."
2. **Love only — Partner's details**: name, gender, date of birth (same selects), "Do you know their birth time?" segmented: Exact time / Roughly / Don't know. Exact → time selects + birth place (required). Roughly → chips: Late night (12–4 AM), Early morning (4–8 AM), Morning (8 AM–12), Afternoon (12–4 PM), Evening (4–8 PM), Night (8 PM–12). Don't know → note: "No problem — Guna Milan uses the Moon, which we can find from the date. If the Moon changed sign that day we'll show you both possibilities honestly." Optional: "Born outside India?" toggle → place autocomplete. Relationship: Dating / Engaged / Married / Interested / Other.
   **Muhurat only — Event details** (shown as step 1, before personal details): event chips (5 events with translated names from `term()`), city of the event (autocomplete), date range with chips "Next 30 / 60 / 90 days" + custom From/To (selects, max 120 days, from ≥ today). Then personal details (time optional; explain: "Your birth star personalises the dates (Tara Bala & Chandra Bala).").
3. **Free preview** (`api.preview`) — show a celebratory card, then `track('Lead', {content_ids:[product]})`:
   - Varshphal: "Your Lagna: Meena · Purva Bhadrapada", "Your Rashi: Karka · Ashlesha pada 2", "Running now: Venus Mahadasha – Saturn Antardasha", "Your {year} has N dasha sub-periods" + 4 blurred/locked section titles ("Month by month", "Career & money", "Jupiter & Saturn in {year}", "Varsha Pravesh").
   - Love: both Rashi/Nakshatra (partner: if not certain, list the options with their % of the day), the match band as a word ("Good match zone" etc. — NOT the number), locked: "Full 36-guna table", "KP relationship houses", "Best periods for commitment", "Manglik check".
   - Muhurat: "We found N shubh windows for your {event} in {place} between dates", list of blocked reasons (e.g. "Kharmas until 14 Jan"), personal filter status; locked list of N date cards.
   - If `warnings` contains `LAGNA_NEAR_CHANGE`: amber note: "Your Lagna is {sign} only if your birth time is exact: it holds from {from} to {to}. Please double-check your birth time (birth certificate)." with a button to edit the time. If `TIME_UNKNOWN`: note that Lagna-based parts use the Moon chart and are less precise. Translate warning codes into friendly text; never show raw codes.
   - Buttons: "Edit details" and primary "Continue — ₹X".
4. **Contact & pay**: name (prefilled), email, mobile (10-digit, show +91 prefix), report language (English / हिन्दी / বাংলা, default = UI language), two REQUIRED unticked checkboxes: "I am 18 years or older" and "I agree to the Terms, Privacy Policy and Refund Policy" (each link opens the policy in a modal sheet, so it works inside in-app browsers). Order summary card (product, price incl. taxes, "one-time payment, no subscription"). Primary button "Pay ₹X securely" + small lock line "UPI, cards and netbanking via Razorpay". Then the payment flow from Section 4.
- Add-on: if URL has `?addon=ORDERID&k=KEY`, pass `addonOf` and show the add-on price.

### 5.5 Report page (`/report/:id?k=...`)
- On load: `rememberReport({id, k, product, name, createdAt})`; call `api.report`. While `generating`: full-screen calm progress card with 3 animated steps "Calculating your chart ✓" → "Reading your dasha periods" → "Writing your personal report (30–90 seconds)". Keep polling.
- When `ready` and not yet fired for this order (`localStorage['vp_purchase_'+id]`): `track('Purchase', {value: order.amount, currency:'INR', content_ids:[product]}, order.id)` (the server sends the same event with the same event ID via Conversions API, so Meta de-duplicates).
- **Action bar** (sticky top on mobile): "Download PDF", "Save link to WhatsApp" (`https://wa.me/?text=` + encoded message with the report URL), "Copy link". Also a line: "We've also emailed this link to {email}" (show only if it is not a demo).
- **Download PDF**: render the report into a hidden container `<div id="pdf-root" style="position:fixed;left:-10000px;top:0;width:794px">` with print-friendly styles (white background, 12 pt equivalent body, no sticky bars), then `downloadReportPdf(el, safeFileName('The Vedic Pulse ' + productName + ' ' + firstName))`. If `isInAppBrowser()`: do NOT try to download; instead show a sheet: on Android a button "Open in Chrome to download" (`openInExternalBrowser()`); on iPhone instructions "Tap ••• (top right) → Open in external browser, then tap Download PDF"; plus "Save link to WhatsApp" and "Copy link". Show a spinner while the PDF is built; catch errors and suggest trying in Chrome.
- **Report layout** (same order on screen and in PDF; every table uses `term()`/`phrase()` from `src/i18n/astroTerms.ts` for values and i18n labels for headers; wrap each block in `.avoid-break`):
  1. Cover: brand, product name, customer name, "Prepared on {date}", order ID. In the PDF the cover is page 1 (`page-break-after: always`).
  2. `ai.headline` + `ai.summary` in a highlighted card.
  3. **Key facts card** (from data): Lagna (sign, degree, nakshatra pada, star lord, sub lord) or "Not available — birth time unknown"; Rashi; Nakshatra; Sun sign; current Mahadasha–Antardasha–Pratyantardasha with end dates; KP ayanamsa value (3 decimals) and "Placidus houses". If `windows.lagnaSign` exists show "Lagna stays {sign} for births between {from} and {to}".
  4. Product tables:
     - Varshphal: Planet table (Planet, Sign, Degree, Nakshatra-pada, Star lord, Sub lord, House, R for retrograde); Cusp table (12 rows: House, Sign, Degree, Star lord, Sub lord, Sub lord signifies) — only if `timeKnown`; "Periods in {year}" table (AD and PD rows: Lord, Under, From, To); Transits: start positions table + ingress list (date, planet, from → to sign, house from Moon); Month table (Month, MD–AD–PD, Jupiter, Saturn); Varsha Pravesh card (date/time, Varsha Lagna, Muntha sign and house).
     - Love: big score badge "{total} / 36 — {band}" (if `scoreMin !== scoreMax` show "Likely {total} (range {min}–{max})"); Koota table (8 rows: Koota, Max, Points, customer value, partner value — when `roles` is `partner_boy`, the `boy` column belongs to the partner, otherwise to the customer); if partner Moon uncertain: options table (Moon position, time window, % of the day, total); Manglik table (Person, from Lagna, from Moon, Mars house); Supportive periods table (Period, From, To); both people's key facts.
     - Muhurat: one card per window (Weekday, date, time range — if `toISO` date differs show "(ends next day)", nakshatra, tithi, yoga, ✓ Tara Bala / ✓ Chandra Bala when true); blocked periods list; event place; note when personal filters were not applied.
  5. AI sections: for each `ai.sections[i]`: H2 = `title`, body split on blank lines into paragraphs, `keyPoints` as a styled list. (Text is plain; never use `dangerouslySetInnerHTML`.)
  6. `ai.closing`.
  7. **About this report**: method (KP, Swiss Ephemeris, Placidus; panchang uses Lahiri/Chitrapaksha), "Guna scores can differ by 1–2 points between apps because traditional tables vary", disclaimer (guidance only, not medical/legal/financial advice; we never sell remedies).
  8. **Receipt**: business legal name, address, GSTIN if present, order ID, payment ID, amount (₹, inclusive of applicable taxes), date. Heading "Receipt".
- Below the report (screen only): **Add-on card** "Add {other product} for ₹{addonPrice} (customer price for 7 days)" → `/{product}?addon={id}&k={k}` for each of the two other products; **Review form** (1–5 stars, text 10–600 chars, display name, city, required checkbox "You may publish my review with my first name and city") → `api.postReview`, then "Thank you! Your review will appear after a quick check."

### 5.6 Place autocomplete component
Accessible combobox: input, debounced `api.places`, list of up to 8 results showing `name` bold + `state, country` muted, keyboard and touch friendly, "No results — try the nearest bigger town" state. The value is the selected `Place`; typing again clears the selection; the form is invalid until a place is selected.

### 5.7 Reviews and counters (honest social proof only)
- `GET /api/reviews`. Show the Reviews section only if there are 3 or more reviews; show them as cards (stars, text, "— {displayName}, {city}", product). Never add sample or invented reviews.
- Show "{delivered} reports delivered" only when `delivered >= 100`.
- Until then show the trust strip and the "Free preview before you pay" message instead.

### 5.8 Static and legal pages
Render the texts in Section 5.12 (English for all languages, with a note "In case of any difference, the English version applies"), filling `{legalName}`, `{address}`, `{email}`, `{phone}`, `{whatsapp}`, `{grievanceOfficer}`, `{gstin}`, `{brand}`, `{prices}` from `api.config()`. `/pricing` shows a table of the three products, the add-on price and "Prices in INR, inclusive of applicable taxes. One-time payment, no subscription." `/contact` shows email, phone, WhatsApp button (`https://wa.me/{whatsapp}`), address, hours "Mon–Sat, 10 AM–7 PM IST", grievance officer. `/sample/:product`: call `api.preview` with a fixed fictional person ("Ananya", female, 1996-08-14, 06:20, Kolkata — get the placeId by `api.places('Kolkata')`; partner "Arjun", male, 1994-02-03, time unknown; muhurat: griha_pravesh in Kolkata for the next 90 days), show the real preview facts plus 2–3 short sample paragraphs written by you, with a big ribbon "SAMPLE — fictional person".

### 5.9 Admin page (`/admin`, not linked anywhere, `noindex`)
Password field (kept in `sessionStorage` only) → tabs: **Orders** (`GET /orders`: id, product, status, amount, name, email, created; buttons: "Copy customer link" (`POST /orders/:id/link`), "Regenerate" (`POST /orders/:id/regenerate`), "Fix birth details" (a modal with the order's `input` as editable, pretty-printed JSON plus a short help text; on save `POST /orders/:id/input {input}` and show the API error if any), "Refund" with a confirm dialog (`POST /orders/:id/refund`); show `error` for failed orders); **Reviews** (`GET /reviews`, approve/hide via `POST /reviews/:id {approved}`); **Self-test** (`GET /selftest`, show pass/fail and lines). Show a delivered counter.

### 5.10 Performance and the Meta in-app browser (critical for ads)
- Targets on a mid-range Android over 4G: LCP < 2.0 s, CLS < 0.05, Lighthouse mobile performance ≥ 90. Initial JS for Home ≤ 120 KB gzip. Only Home is in the main chunk; everything else lazy.
- `index.html` `<head>`: charset, `width=device-width, initial-scale=1, viewport-fit=cover`, title "The Vedic Pulse — KP Astrology Reports: Varshphal, Love Match, Shubh Muhurat", meta description, `theme-color #1F1D3A`, Open Graph + Twitter tags (`/og-image.svg`), canonical, favicon, `preconnect` to fonts.googleapis.com and fonts.gstatic.com, the heading font stylesheet with `display=swap`. Inline a tiny critical CSS for the background colour so there is no white flash. No render-blocking scripts.
- Do not load Razorpay or html2pdf until needed (helpers already do this). Pixel loads after `load` + idle (helper does this).
- No `window.open` popups for core flows (blocked in in-app browsers). No reliance on third-party cookies. Everything must work inside the Instagram and Facebook in-app browsers on Android and iOS: forms, selects, autocomplete, checkout (UPI intent/cards), report view. Only PDF download needs the external browser (handled in 5.5).
- Images: none above the fold; any later images as SVG or lazy WebP with width/height set.

### 5.11 Internationalisation
- `src/i18n/index.tsx`: a tiny context with `t(key, vars)` and `lang`; JSON files `en.json`, `hi.json`, `bn.json` with the SAME keys covering every UI string (buttons, labels, errors, FAQ, home copy, steps, report headers, warnings, toasts). Write natural, simple Hindi (Devanagari) and Bengali (Bangla) — not word-for-word machine style; keep "The Vedic Pulse", "KP", "PDF", "UPI" in English. Astrology values use `term()` / `phrase()` from `astroTerms.ts`.
- Dates shown with `Intl.DateTimeFormat` in the UI language (`en-IN`, `hi-IN`, `bn-IN`), always in the place's local time as given by the API (the ISO strings already include the offset: show the wall-clock time from the string, do not convert to the viewer's time zone).
- Rupee amounts: `₹99` style.

### 5.12 Page texts (English; render as clean typography with headings)
Use these texts. Replace `{…}` from config. Keep the headings.

**About us** — "{brand} is a Kolkata-based astrology service built on one idea: precise calculations, explained kindly. Every chart is calculated with the Swiss Ephemeris, the high-precision astronomical library used by professional astrology software, using the Krishnamurti Paddhati (KP) system and Placidus houses. Your report is written from those exact calculations in clear, practical language. We never use fear, we never sell remedies, gemstones or pujas, and we always show you a free preview of your chart before you pay, so you can check that your Lagna and Rashi are right. Our calculation engine uses the Swiss Ephemeris under the AGPL-3.0 licence; the source code of this website is available here: {sourceCodeUrl}."

**Terms and Conditions** (sections): 1. About us — "{legalName}, {address} ("we", "us") operates this website and provides personalised astrology reports." 2. Eligibility — "You must be 18 years or older and able to enter a binding contract. Our services are not directed at anyone under 18." 3. Our service — "We prepare digital reports based on the birth details you provide, calculated with the KP system and written with the help of software. Reports are delivered on screen and as a downloadable PDF." 4. Your information — "You are responsible for entering correct details. If you enter a partner's details, you confirm you have their permission. Results depend on the accuracy of the birth time and place." 5. Nature of astrology — "Astrology is a traditional system of guidance and self-reflection. We do not guarantee any outcome. Reports are not medical, psychological, legal or financial advice; please consult a qualified professional for such matters." 6. Prices and payment — "Prices are in Indian Rupees and include applicable taxes. Payments are processed securely by Razorpay; we do not store your card, UPI or bank details." 7. Delivery — see our Shipping & Delivery Policy. 8. Cancellations and refunds — see our Refund & Cancellation Policy. 9. Intellectual property — "Reports are for your personal use. You may not resell or publish them commercially. Website content and design belong to {brand}." 10. Acceptable use — "Do not misuse the website, attempt to access other people's reports, or submit false or harmful content." 11. Limitation of liability — "To the extent permitted by law, our total liability for any claim is limited to the amount you paid for the report concerned." 12. Privacy — see our Privacy Policy. 13. Changes — "We may update these terms; the version on this page applies to new orders." 14. Governing law — "These terms are governed by the laws of India. Courts at Kolkata, West Bengal have jurisdiction." 15. Grievance Officer — "{grievanceOfficer}, {email}, {phone}. We acknowledge complaints within 48 hours and aim to resolve them within one month." 16. Contact — {email}, {phone}, {address}.

**Privacy Policy** (sections): Who we are ({legalName}, {address}, {email}). What we collect: your name, email, mobile number, date/time/place of birth and, for compatibility reports, the details you give about your partner; order and payment references (payment ID, amount, status) — card, UPI and bank details are handled only by Razorpay; technical data such as IP address, device and browser type; cookies and similar technologies including the Meta Pixel for measuring our advertising. Why we use it: to calculate and deliver your report, to verify payments and prevent fraud, to provide support, to send your report link by email, to measure and improve our ads and service, and to meet legal and tax obligations. Our consent basis: we process your personal data with your consent, which you give when you submit the form; you may withdraw consent at any time by writing to {email} (this does not affect processing already done). Who we share it with (only as needed): Razorpay (payments), Google Cloud / Firebase (secure database), Google Gemini API (report writing — we send the calculated chart data, first name and birth city only, never your contact details), Vercel (hosting), Meta Platforms (ad measurement: hashed email/phone and purchase event), Resend (email delivery). We never sell your data. Where it is stored: with these providers, who may store data in India or abroad with appropriate safeguards. How long we keep it: order and invoice records for as long as tax laws require (generally up to 8 years); birth details and report content until you ask us to delete them, or 3 years after your last order, whichever is earlier. Your rights under the Digital Personal Data Protection Act, 2023: access a summary of your data, correction, completion, updating and erasure, grievance redressal, and nominating a person to exercise your rights. Write to our Grievance Officer {grievanceOfficer} at {email}; we aim to respond within 7 days. You may also approach the Data Protection Board of India. Children: our services are only for people aged 18 or over. Security: encrypted connections (HTTPS), access-controlled database and secret keys kept on the server. Changes: we will post any update on this page with a new date.

**Refund & Cancellation Policy**: "Our reports are digital and are created instantly after payment. You are eligible for a full refund if: (a) your payment succeeded but your report was not delivered within 24 hours and we could not fix it; (b) you were charged twice for the same order; or (c) a technical fault on our side made the report unusable. Refunds are not available after a report has been delivered if you simply change your mind. Wrong birth details: if you entered a wrong date, time or place, write to {email} within 48 hours of purchase and we will prepare a corrected report once, free of charge. Cancellation: you may cancel an order that has been paid but not yet delivered by writing to us; we will refund it in full. How refunds work: approved refunds are initiated within 3 working days to the original payment method and usually reach your account within 5–7 working days, depending on your bank. Contact: {email} · {phone}."

**Shipping & Delivery Policy**: "All our products are digital. No physical item is shipped and there are no shipping charges. Your report appears on screen right after payment, usually within 2 minutes, and can be downloaded as a PDF. We also email you a permanent link. If you cannot see your report within 24 hours, use 'Find my report' or contact {email} / {phone} and we will deliver it or refund you."

**Disclaimer**: "Astrology is traditional knowledge offered for guidance and reflection. Calculations on this website are precise, but interpretations are general and outcomes are not guaranteed. Do not use our reports to make medical, legal, financial or safety decisions; consult a qualified professional. We do not sell remedies, gemstones, yantras or pujas. Guna Milan scores can differ slightly between providers because traditional tables vary. Muhurat timings follow common panchang rules; family traditions may differ — for marriage and griha pravesh, please confirm with your family pandit."

**Find my report** page: "Enter the email you used and the payment ID from your Razorpay receipt (it starts with pay_)." Form → `api.recover`. Also list reports saved on this device (`vp_reports`).

## 6. ENVIRONMENT VARIABLES (names used by the backend — set in Vercel, and optionally as AI Studio secrets)

| Name | Required in production | Example / note |
|---|---|---|
| `SITE_URL` | yes | `https://www.thevedicpulse.in` (no trailing slash) |
| `RAZORPAY_KEY_ID` | yes | `rzp_live_…` (or `rzp_test_…` for testing) |
| `RAZORPAY_KEY_SECRET` | yes | from Razorpay Dashboard → API Keys |
| `RAZORPAY_WEBHOOK_SECRET` | yes | the secret you type when creating the webhook |
| `GEMINI_API_KEY` | yes | from aistudio.google.com/apikey |
| `GEMINI_MODEL` | no | default `gemini-3.8-flash` |
| `GEMINI_FALLBACK_MODEL` | no | default `gemini-3.5-flash-lite` |
| `FIREBASE_PROJECT_ID` | yes | from the service-account JSON |
| `FIREBASE_CLIENT_EMAIL` | yes | from the service-account JSON |
| `FIREBASE_PRIVATE_KEY` | yes | the full private key including `-----BEGIN PRIVATE KEY-----` |
| `ADMIN_PASSWORD` | yes | at least 12 characters |
| `BUSINESS_LEGAL_NAME`, `BUSINESS_ADDRESS`, `SUPPORT_EMAIL`, `SUPPORT_PHONE`, `WHATSAPP_NUMBER`, `GRIEVANCE_OFFICER_NAME` | yes | shown on legal pages and receipts |
| `GSTIN` | no | only if GST-registered |
| `SOURCE_CODE_URL` | yes | public GitHub URL of this code (AGPL requirement of the Swiss Ephemeris) |
| `META_PIXEL_ID`, `META_CAPI_TOKEN` | no | Meta Pixel + Conversions API |
| `META_TEST_EVENT_CODE` | no | only while testing in Events Manager |
| `META_GRAPH_VERSION` | no | default `v26.0` |
| `RESEND_API_KEY`, `EMAIL_FROM` | no | e.g. `The Vedic Pulse <reports@thevedicpulse.in>` |

## 7. ACCEPTANCE CHECKLIST (verify before you finish)
- [ ] `npm run selftest` prints `ALL ASTRO TESTS PASSED`; `npm run build` succeeds; `npm run dev` serves the site and `/api/health` returns `ok: true`.
- [ ] Part A files are unchanged.
- [ ] In the preview (demo mode): pick Mumbai, 12 Dec 1995, 1:00 PM, male → free preview shows Lagna Meena (Purva Bhadrapada), Rashi Karka (Ashlesha pada 2), Venus–Saturn dasha and the amber "Lagna holds from 12:56 PM" note. Complete a demo payment → report page shows progress, then the report with all tables; "Download PDF" produces a multi-page A4 PDF with page numbers in English, Hindi and Bengali.
- [ ] Love with partner date of birth only (21 Mar 1998, time unknown) shows the two Moon possibilities in the preview and a score range in the report.
- [ ] Muhurat for Griha Pravesh in Kolkata, next 90 days, lists Kharmas until 14 Jan as blocked.
- [ ] The three product buttons are visible on the first screen of the home page at 360×740 px.
- [ ] No fake numbers, reviews or timers anywhere; checkboxes are unticked by default; prices come from config.
- [ ] Inside an Instagram/Facebook in-app browser (simulate the user agent): forms work, pay button shows the in-app note, PDF button shows the "Open in Chrome / external browser" sheet.
- [ ] All pages in Section 5.2 exist; footer links work; every UI string is translated in hi.json and bn.json.
- [ ] Lighthouse mobile performance ≥ 90 on the home page; no console errors.
