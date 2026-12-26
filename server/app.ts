// server/app.ts — all API routes. Used by server.ts (AI Studio preview / local) and api/index.ts (Vercel).
import express, { type NextFunction, type Request, type Response } from 'express';
import { z } from 'zod';
import { ADDON_PRICE_PAISE, ADDON_PRODUCTS, BUSINESS, PRODUCTS, REGULAR_PRICE_PAISE, SITE_URL, env, forecastYear, paymentMode, priceFor, type ProductId, LANGS } from './config.js';
import { getStore, type OrderDoc } from './db.js';
import { createRazorpayOrder, fetchOrderPayments, fetchPayment, newAccessKey, newOrderId, refundPayment, safeEqualHex, sha256, verifyCheckoutSignature, verifyWebhookSignature } from './payments.js';
import { reminderHtml, reportEmailHtml, sendEmail, sendMetaPurchase } from './integrations.js';
import { InputError, buildReportData, finishTarot, writeMindTeaser, writeReport, type ReportInput } from './report/generate.js';
import { SECTION_PLAN, mindTitle } from './report/prompts.js';
import { DECK, TAROT_TOPICS, drawCards, openSeal, positionTitle, publicCard, sealSpread, openJson, sealJson, type TarotTopic } from './tarot/deck.js';
import { readOpenCards } from './tarot/reading.js';
import { BLOCKS, GOALS, calendar, freeDays, writePlan, type Block, type Goal, type ManifestInput, type SealedPlan } from './manifest/plan.js';
import { DAY_TITLES, MAIL } from './manifest/titles.js';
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
  z.object({ product: z.literal('mind'), person, status: z.enum(['relationship', 'single']), duration: z.object({ years: z.number().int().min(0).max(80), months: z.number().int().min(0).max(11), days: z.number().int().min(0).max(31) }).optional(), crush: z.boolean().optional(), about: z.enum(['he', 'she']).optional(), question: z.enum(['thinking_of_me', 'loves_me', 'will_marry', 'will_unite', 'why_distant', 'serious', 'meet_someone']), teaser: z.array(z.object({ title: z.string().max(160), body: z.string().max(1300) })).max(2).optional() }),
  z.object({ product: z.literal('tarot'), person: z.object({ name: z.string().trim().min(2).max(60) }), seal: z.string().min(40).max(12000) }),
  z.object({ product: z.literal('manifest'), person: z.object({ name: z.string().trim().min(2).max(60) }), seal: z.string().min(40).max(24000), remind: z.boolean().default(false) }),
  z.object({ product: z.literal('muhurat'), person, event: z.enum(['griha_pravesh', 'vehicle', 'business', 'engagement', 'marriage']), eventPlaceId: z.string().min(1).max(20), fromDate: date, toDate: date }),
]);
const orderSchema = z.object({
  input: inputSchema,
  customer: z.object({ name: z.string().trim().min(2).max(60), email: z.string().trim().toLowerCase().email().max(120), phone: z.string().trim().regex(/^(\+?91)?[6-9]\d{9}$/, 'Enter a valid 10-digit Indian mobile number') }),
  language: z.enum(LANGS),
  consent: z.object({ terms: z.literal(true), age18: z.literal(true) }),
  shownPrice: z.number().int().min(0).max(100000).optional(),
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
const istNow = (): Date => new Date(Date.now() + 330 * 60000);
const istDate = (d: Date): string => new Date(d.getTime() + 330 * 60000).toISOString().slice(0, 10);
const istToday = (): string => istDate(new Date());
const addDays = (d: string, n: number): string => new Date(Date.parse(`${d}T00:00:00Z`) + n * 86400000).toISOString().slice(0, 10);
const baseUrl = (req?: Request): string => (env('SITE_URL') || !req ? SITE_URL : `${req.protocol}://${req.get('host')}`);
const reportLink = (base: string, id: string, k: string): string => `${base}/report/${encodeURIComponent(id)}?k=${encodeURIComponent(k)}`;
const timeout = <T>(p: Promise<T>, ms: number): Promise<T | null> => Promise.race([p, new Promise<null>((r) => setTimeout(() => r(null), ms))]);

/** A payment only counts when Razorpay says it is captured, in INR, for exactly the amount we asked for. */
const payOk = (o: OrderDoc, p: { status?: string; amount?: number; currency?: string }): boolean =>
  p.status === 'captured' && p.amount === o.amountPaise && (p.currency === undefined || p.currency === 'INR');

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

/** The webhook can mark an order paid before the customer's browser returns, and it never knows the access key
 *  (only its hash is stored). So the "report ready" email is also sent here, the first time the customer opens
 *  their report link with a valid key, if it has not gone out yet. */
async function ensureEmail(o: OrderDoc, k: string, base: string): Promise<void> {
  const store = await getStore();
  const fresh = await store.getOrder(o.id);
  if (!fresh || fresh.emailSent || fresh.status === 'created' || fresh.status === 'refunded') return;
  const name = PRODUCTS[fresh.product].name;
  const ok = await timeout(sendEmail(fresh.customer.email, `Your ${name} is ready`, reportEmailHtml(fresh.customer.name, name, reportLink(base, fresh.id, k))), 4000);
  if (ok) await store.updateOrder(fresh.id, { emailSent: true });
}

async function generate(o: OrderDoc): Promise<void> {
  const store = await getStore();
  try {
    const data = await buildReportData(o.input as unknown as ReportInput);
    const name = (o.input as { person: { name: string } }).person.name;
    const written = o.product === 'manifest' ? await writePlan(o.language, (o.input as unknown as ManifestInput).plan) : await writeReport(o.product, o.language, name, data.ai);
    if (o.product === 'tarot') written.ai = finishTarot(written.ai, o.language, o.input as unknown as Extract<ReportInput, { product: 'tarot' }>);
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
    const evt = JSON.parse(raw.toString('utf8')) as { event?: string; payload?: { payment?: { entity?: { id: string; order_id: string; status: string; amount: number; currency: string } } } };
    const pay = evt.payload?.payment?.entity;
    if (pay && (evt.event === 'payment.captured' || evt.event === 'order.paid')) {
      const store = await getStore();
      const o = await store.findByRazorpayOrderId(pay.order_id);
      if (o && payOk(o, pay)) await markPaid(o, pay.id);
      else if (o) console.warn(`[webhook] payment ${pay.id} ignored for order ${o.id}: status=${pay.status} amount=${pay.amount} currency=${pay.currency} expected=${o.amountPaise}`);
    }
    return res.json({ ok: true });
  }));
  app.use(express.json({ limit: '60kb' }));
  app.use(express.urlencoded({ extended: false, limit: '20kb' }));

  app.get('/api/health', wrap(async (_req, res) => {
    let mode = 'unknown'; try { mode = paymentMode(); } catch (e) { mode = `error: ${(e as Error).message}`; }
    let db = 'unknown'; try { db = (await getStore()).kind; } catch (e) { db = `error: ${(e as Error).message}`; }
    const missing = (['SUPPORT_EMAIL', 'SUPPORT_PHONE', 'WHATSAPP_NUMBER', 'GRIEVANCE_OFFICER_NAME', 'BUSINESS_ADDRESS', 'SOURCE_CODE_URL', 'SITE_URL', 'ADMIN_PASSWORD', 'GEMINI_API_KEY', 'RESEND_API_KEY', 'RAZORPAY_WEBHOOK_SECRET'] as const).filter((k) => !env(k));
    res.json({ ok: !mode.startsWith('error') && !db.startsWith('error'), launchReady: missing.length === 0 && mode === 'live', missingSettings: missing, payments: mode, db, gemini: !!env('GEMINI_API_KEY'), email: !!env('RESEND_API_KEY'), capi: !!env('META_CAPI_TOKEN'), time: new Date().toISOString() });
  }));

  app.get('/api/public-config', wrap(async (_req, res) => {
    let mode: string; try { mode = paymentMode(); } catch { mode = 'misconfigured'; }
    res.set('Cache-Control', 'public, max-age=30');
    res.json({
      brand: BUSINESS.brand, business: BUSINESS, siteUrl: SITE_URL, forecastYear: forecastYear(), paymentMode: mode,
      razorpayKeyId: env('RAZORPAY_KEY_ID'), metaPixelId: env('META_PIXEL_ID'), sourceCodeUrl: env('SOURCE_CODE_URL'),
      products: Object.fromEntries(Object.values(PRODUCTS).map((p) => [p.id, { name: p.name, price: priceFor(p.id) / 100, regularPrice: REGULAR_PRICE_PAISE[p.id] / 100, launchPrice: p.pricePaise / 100 }])), addonPrice: ADDON_PRICE_PAISE / 100,
      offer: { active: false, endsAt: '' },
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
    if (!parsed.success || parsed.data.product === 'mind' || parsed.data.product === 'tarot' || parsed.data.product === 'manifest') return res.status(400).json({ error: 'Please check the details you entered.' });
    const data = await buildReportData(parsed.data as ReportInput);
    res.json({ teaser: teaser(parsed.data.product, data.display) });
  }));

  // Free first ~30% of the Partner Mind Reading. Locked section TEXT never leaves the server; only their titles do.
  app.post('/api/mind/teaser', wrap(async (req, res) => {
    if (limited(req, 'mindteaser', 6, 60000)) return res.status(429).json({ error: 'Too many requests, please wait a minute.' });
    const parsed = z.object({ input: inputSchema, language: z.enum(LANGS).default('hn') }).safeParse(req.body);
    if (!parsed.success || parsed.data.input.product !== 'mind') return res.status(400).json({ error: 'Please check the details you entered.' });
    const input = parsed.data.input as unknown as Extract<ReportInput, { product: 'mind' }>;
    const data = await buildReportData(input);
    const sections = await writeMindTeaser(parsed.data.language, input.person.name, data.ai);
    const c = data.display.chart as { moon: { signVedic: string; nakshatra: string }; lagna: { signVedic: string }; timeKnown: boolean };
    res.json({
      sections,
      facts: { moonSign: c.moon.signVedic, nakshatra: c.moon.nakshatra, lagna: c.timeKnown ? c.lagna.signVedic : null },
      kundli: data.display.kundli,
      locked: SECTION_PLAN.mind.slice(2).map((s) => ({ id: s.id, title: mindTitle(parsed.data.language, s.id, (data.ai as { partnerPronoun?: string }).partnerPronoun) })),
    });
  }));

  // Tarot: shuffles, takes the six cards the visitor touched, and returns three. The other three leave the server only inside the encrypted seal.
  app.post('/api/tarot/draw', wrap(async (req, res) => {
    if (limited(req, 'tarot', 6, 60000)) return res.status(429).json({ error: 'Too many requests, please wait a minute.' });
    const parsed = z.object({
      name: z.string().trim().min(2).max(60), topic: z.enum(Object.keys(TAROT_TOPICS) as [TarotTopic, ...TarotTopic[]]), question: z.string().trim().max(160).default(''),
      picks: z.array(z.number().int().min(0).max(DECK.length - 1)).length(6).refine((p) => new Set(p).size === 6), language: z.enum(LANGS).default('hn'),
    }).safeParse(req.body);
    if (!parsed.success) return res.status(400).json({ error: 'Please check the details you entered.' });
    const { name, topic, question, picks, language } = parsed.data;
    const cards = drawCards(picks);
    const { readings, bridge, care } = await readOpenCards(language, name.split(/\s+/)[0], topic, question, cards.slice(0, 3));
    res.set('Cache-Control', 'no-store');
    if (care) return res.json({ care: true });
    res.json({
      open: cards.slice(0, 3).map((c, i) => ({ title: positionTitle(language, i), card: publicCard(c), reading: readings[i] })),
      closed: cards.slice(3).map((c, i) => ({ title: positionTitle(language, i + 3), major: c.arcana === 'major', suit: c.suit })),
      bridge, seal: sealSpread({ cards: cards.map((c) => c.id), topic, question, readings }),
    });
  }));

  // 21-day plan: days 1–3 in full and the affirmations of days 4–9. The other texts are only written after payment.
  app.post('/api/manifest/plan', wrap(async (req, res) => {
    if (limited(req, 'manifest', 6, 60000)) return res.status(429).json({ error: 'Too many requests, please wait a minute.' });
    const today = istToday();
    const parsed = z.object({
      name: z.string().trim().min(2).max(60), goal: z.enum(Object.keys(GOALS) as [Goal, ...Goal[]]), wish: z.string().trim().min(8).max(200), block: z.enum(Object.keys(BLOCKS) as [Block, ...Block[]]),
      minutes: z.union([z.literal(5), z.literal(10), z.literal(20)]), moment: z.enum(['morning', 'night']), start: z.enum(['today', 'tomorrow']), language: z.enum(LANGS).default('hn'),
    }).safeParse(req.body);
    if (!parsed.success) return res.status(400).json({ error: 'Please check the details you entered.' });
    const { language, start, ...rest } = parsed.data, ask = { ...rest, startDate: start === 'today' ? today : addDays(today, 1) };
    const [r, days] = await Promise.all([freeDays(language, ask), calendar(ask.startDate)]);
    res.set('Cache-Control', 'no-store');
    if ('care' in r) return res.json({ care: true });
    const plan: SealedPlan = { ...ask, language, ...r };
    res.json({ language, wish: ask.wish, note: r.note, startDate: ask.startDate, days: days.map((d) => ({ ...d, title: DAY_TITLES[language][d.n - 1], ...(r.free.find((f) => f.n === d.n) ?? r.half.find((h) => h.n === d.n) ?? {}) })), seal: sealJson(plan) });
  }));

  app.post('/api/orders', wrap(async (req, res) => {
    if (limited(req, 'orders', 10, 60000)) return res.status(429).json({ error: 'Too many requests, please wait a minute.' });
    const parsed = orderSchema.safeParse(req.body);
    if (!parsed.success) return res.status(400).json({ error: parsed.error.issues[0]?.message ?? 'Please check the details you entered.', issues: parsed.error.issues.map((i) => i.path.join('.')) });
    const b = parsed.data;
    let input = b.input as unknown as ReportInput;
    if (b.input.product === 'tarot') {
      const spread = openSeal(b.input.seal);
      if (!spread) return res.status(400).json({ error: 'Your cards could not be read. Please draw them again.' });
      input = { product: 'tarot', person: b.input.person, ...spread };
    }
    let language = b.language, plan: SealedPlan | null = null;
    if (b.input.product === 'manifest') {
      plan = openJson<SealedPlan>(b.input.seal);
      if (!plan?.free || !plan.startDate) return res.status(400).json({ error: 'Your plan could not be read. Please make it again.' });
      if (plan.startDate < istToday()) plan.startDate = istToday(); // paid on a later day: the 21 days begin now
      language = plan.language;
      input = { product: 'manifest', person: b.input.person, plan };
    }
    await buildReportData(input); // validates the birth data can be calculated before taking money
    const store = await getStore();
    const product = b.input.product as ProductId;
    let amountPaise = priceFor(product);
    if (!b.addonOf && b.shownPrice !== undefined && b.shownPrice !== amountPaise / 100) return res.status(409).json({ error: 'PRICE_CHANGED', price: amountPaise / 100 });
    let addonOf: string | undefined;
    if (b.addonOf && ADDON_PRODUCTS.includes(product)) {
      const prev = await store.getOrder(b.addonOf.orderId);
      if (prev && keyOk(prev, b.addonOf.k) && ['ready', 'paid', 'generating'].includes(prev.status) && prev.product !== product && Date.now() - Date.parse(prev.paidAt ?? prev.createdAt) < 7 * 86400000) { amountPaise = Math.min(amountPaise, ADDON_PRICE_PAISE); addonOf = prev.id; }
    }
    const id = newOrderId(), k = newAccessKey();
    const rzp = await createRazorpayOrder(amountPaise, id, { orderId: id, product });
    const phone = b.customer.phone.replace(/\D/g, '').slice(-10);
    const doc: OrderDoc = {
      id, product, amountPaise, status: 'created', razorpayOrderId: rzp.id, accessKeyHash: sha256(k),
      customer: { name: b.customer.name, email: b.customer.email, phone }, language, input: input as unknown as Record<string, unknown>,
      createdAt: new Date().toISOString(), addonOf, consent: { terms: true, age18: true, at: new Date().toISOString() },
      tracking: { fbp: b.tracking?.fbp, fbc: b.tracking?.fbc, utm: b.tracking?.utm, ip: ipOf(req), ua: String(req.headers['user-agent'] ?? '').slice(0, 300) },
    };
    if (plan && b.input.product === 'manifest' && b.input.remind) { doc.remindUntil = addDays(plan.startDate, 20); doc.linkSeal = sealJson({ k }); }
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
      const ok = pays.find((p) => payOk(order as OrderDoc, p));
      if (ok) { await markPaid(order, ok.id, String(req.query.k), baseUrl(req)); order = (await store.getOrder(order.id)) as OrderDoc; }
    }
    if (order.status === 'created') return res.json({ status: 'unpaid', order: publicOrder(order) });
    await ensureEmail(order, String(req.query.k), baseUrl(req)).catch((e) => console.warn('[email] ensure failed', e));
    if (order.status === 'refunded') return res.json({ status: 'refunded', order: publicOrder(order) });
    if (order.status !== 'ready' && (await store.claimGeneration(order.id))) {
      await generate(order);
      order = (await store.getOrder(order.id)) as OrderDoc;
    }
    if (order.status === 'ready') return res.json({ status: 'ready', order: publicOrder(order), report: order.report, ticks: order.ticks ?? [] });
    if (order.status === 'failed' && (order.attempts ?? 0) >= 4) return res.json({ status: 'failed', order: publicOrder(order) });
    return res.json({ status: 'generating', order: publicOrder(order) });
  }));

  app.post('/api/reports/:id/tick', wrap(async (req, res) => {
    if (limited(req, 'tick', 60, 60000)) return res.status(429).json({ error: 'Too many requests' });
    const s = z.object({ k: z.string().max(80), day: z.number().int().min(1).max(21), done: z.boolean() }).safeParse(req.body);
    const store = await getStore(), o = s.success ? await store.getOrder(String(req.params.id)) : null;
    if (!s.success || !o || !keyOk(o, s.data.k) || o.product !== 'manifest' || o.status !== 'ready') return res.status(404).json({ error: 'Not found' });
    const ticks = [...new Set([...(o.ticks ?? []).filter((d) => d !== s.data.day), ...(s.data.done ? [s.data.day] : [])])].sort((a, b) => a - b);
    await store.updateOrder(o.id, { ticks });
    res.json({ ticks });
  }));

  // Daily reminder of the 21-day plan, called once each morning by Vercel Cron. Each order gets at most one mail a day, so calling it again does nothing.
  app.get('/api/cron/reminders', wrap(async (req, res) => {
    const secret = env('CRON_SECRET');
    if (secret && req.headers.authorization !== `Bearer ${secret}`) return res.status(404).json({ error: 'Not found' });
    if (Number(istNow().toISOString().slice(11, 13)) < 5) return res.json({ sent: 0 }); // never at night
    const store = await getStore(), today = istToday();
    let sent = 0;
    for (const o of await store.listReminders(today)) {
      const start = (o.input as unknown as ManifestInput).plan?.startDate;
      if (o.status !== 'ready' || !o.linkSeal || !start || o.lastReminded === today) continue;
      const n = Math.round((Date.parse(today) - Date.parse(start)) / 86400000) + 1;
      if (n < 1 || n > 21 || (o.readyAt && istDate(new Date(o.readyAt)) === today)) continue; // not on the day it was bought
      const k = openJson<{ k: string }>(o.linkSeal)?.k;
      if (!k) continue;
      await store.updateOrder(o.id, { lastReminded: today });
      const section = ((o.report?.ai as { sections?: { id: string; keyPoints: string[] }[] } | undefined)?.sections ?? []).find((x) => x.id === `day${n}`);
      const [subject, button, why, stop] = MAIL[o.language], title = subject.replace('{n}', String(n)).replace('{title}', DAY_TITLES[o.language][n - 1]);
      const q = `o=${encodeURIComponent(o.id)}&k=${encodeURIComponent(k)}`;
      if (await sendEmail(o.customer.email, title, reminderHtml({ title, line: section?.keyPoints[0] ?? '', button, why, stop, link: `${reportLink(SITE_URL, o.id, k)}#day${n}`, stopLink: `${SITE_URL}/api/reminders/stop?${q}` }))) sent++;
      await new Promise((r) => setTimeout(r, 600)); // stay under the mail provider's rate limit
    }
    res.json({ sent });
  }));
  // Opening the link shows a button; only pressing it stops the mails (mail scanners open links by themselves).
  const stopPage = (o: OrderDoc, done: boolean): string => `<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1"><body style="font-family:Arial,sans-serif;background:#14102b;color:#fdf3e7;display:grid;place-items:center;min-height:90vh;text-align:center;padding:20px">${done ? `<p style="font-size:18px">${MAIL[o.language][4]}</p>` : `<form method="post"><button style="font-size:18px;padding:14px 26px;border:0;border-radius:999px;background:#f3b27a;color:#2a1230;font-weight:bold">${MAIL[o.language][3]}</button></form>`}</body>`;
  const stopHandler = (done: boolean): Handler => async (req, res) => {
    const store = await getStore(), o = await store.getOrder(String(req.query.o ?? 'x'));
    if (!o || !keyOk(o, req.query.k)) return res.status(404).send('Not found');
    if (done) await store.updateOrder(o.id, { remindUntil: '', linkSeal: '' });
    res.set('Cache-Control', 'no-store').type('html').send(stopPage(o, done));
  };
  app.get('/api/reminders/stop', wrap(stopHandler(false)));
  app.post('/api/reminders/stop', wrap(stopHandler(true)));

  app.post('/api/reports/recover', wrap(async (req, res) => {
    if (limited(req, 'recover', 6, 10 * 60000)) return res.status(429).json({ error: 'Too many attempts. Please try again in 10 minutes.' });
    const email = String(req.body?.email ?? '').trim().toLowerCase(), pid = String(req.body?.paymentId ?? '').trim();
    if (!email || !/^pay_[A-Za-z0-9]+$/.test(pid)) return res.status(400).json({ error: 'Enter your email and the payment ID (starts with pay_) from your Razorpay receipt.' });
    const store = await getStore();
    let order = await store.findByPaymentId(pid);
    if (!order) {
      const pay = await fetchPayment(pid);
      if (pay) {
        const found = await store.findByRazorpayOrderId(pay.order_id);
        if (found && payOk(found, pay)) { order = found; await markPaid(found, pid); }
      }
    }
    if (!order || order.customer.email !== email) return res.status(404).json({ error: 'We could not match that payment and email. Please contact support.' });
    const k = newAccessKey();
    const fresh = (await store.getOrder(order.id)) as OrderDoc;
    await store.updateOrder(order.id, { extraKeyHashes: [...(fresh.extraKeyHashes ?? []), sha256(k)].slice(-5) });
    res.json({ link: `/report/${encodeURIComponent(order.id)}?k=${encodeURIComponent(k)}` });
  }));

  // Early lead capture: saved when someone has filled their contact details but not (yet) paid.
  app.post('/api/client-error', wrap(async (req, res) => {
    const s = z.object({ msg: z.string().max(200), where: z.string().max(200), path: z.string().max(80) }).safeParse(req.body);
    if (s.success && !limited(req, 'clienterr', 5, 60000)) console.warn('[client-error]', JSON.stringify(s.data));
    res.status(204).end();
  }));

  app.post('/api/lead', wrap(async (req, res) => {
    if (limited(req, 'lead', 20, 60000)) return res.status(429).json({ error: 'Too many requests' });
    const s = z.object({
      product: z.enum(['varshphal', 'love', 'muhurat', 'mind', 'tarot', 'manifest']), name: z.string().trim().min(2).max(80), email: z.string().trim().toLowerCase().email().max(120),
      phone: z.string().regex(/^[6-9]\d{9}$/), language: z.enum(LANGS).default('hn'),
    }).safeParse(req.body);
    if (!s.success) return res.status(400).json({ error: 'Invalid' });
    const id = sha256(`${s.data.email}|${s.data.phone}|${s.data.product}`).slice(0, 32);
    await (await getStore()).addLead({ id, ...s.data, createdAt: new Date().toISOString() });
    res.json({ ok: true });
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
