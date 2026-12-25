// src/lib/api.ts — typed client for the backend. Do not call any other API from the browser.
export type Lang = 'hn' | 'en' | 'hi' | 'bn' | 'mr' | 'gu' | 'ta' | 'te';
export type ProductId = 'varshphal' | 'love' | 'muhurat' | 'mind' | 'tarot' | 'manifest';
export type MindQuestion = 'thinking_of_me' | 'loves_me' | 'will_marry' | 'will_unite' | 'why_distant' | 'serious' | 'meet_someone';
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
  | { product: 'muhurat'; person: PersonIn; event: MuhuratEvent; eventPlaceId: string; fromDate: string; toDate: string }
  | { product: 'mind'; person: PersonIn; status: 'relationship' | 'single'; duration?: { years: number; months: number; days: number }; crush?: boolean; about?: 'he' | 'she'; question: MindQuestion; teaser?: { title: string; body: string }[] }
  | { product: 'tarot'; person: { name: string }; seal: string }
  | { product: 'manifest'; person: { name: string }; seal: string; remind: boolean };
export type TarotTopic = 'love' | 'crush' | 'ex' | 'marriage' | 'career' | 'life';
export interface TarotCardInfo { id: number; name: string; arcana: 'major' | 'minor'; suit: 'cups' | 'swords' | 'wands' | 'pentacles' | null; number: number }
export interface TarotDraw { open: { title: string; card: TarotCardInfo; reading: string }[]; closed: { title: string; major: boolean; suit: TarotCardInfo['suit'] }[]; bridge: string; seal: string }
export type ManifestGoal = 'love' | 'someone' | 'marriage' | 'career' | 'money' | 'confidence' | 'peace';
export type ManifestBlock = 'doubt' | 'fear' | 'past' | 'time';
export type StepIcon = 'sit' | 'breathe' | 'write' | 'speak' | 'imagine' | 'tear' | 'read' | 'walk' | 'listen' | 'tidy' | 'thank' | 'feel' | 'call';
export interface PlanStep { icon: StepIcon; min: number; text: string }
export interface PlanDayInfo { n: number; date: string; weekday: string; tithi: string; moonSign: string }
export interface ManifestPlan { language: Lang; wish: string; note?: string; seal: string; days: (PlanDayInfo & { title: string; affirmation?: string; practice?: string; steps?: PlanStep[]; step?: string; write?: string })[] }
export interface ManifestData { goal: ManifestGoal; wish: string; startDate: string; minutes: number; moment: 'morning' | 'night'; block?: ManifestBlock; note?: string; days: PlanDayInfo[] }
export interface TarotData { topic: TarotTopic; question: string; cards: TarotCardInfo[] }
export interface KundliFacts {
  timeKnown: boolean; birthLocal: string; place: string;
  lagna: { sign: string; signIndex: number; dms: string } | null; moon: { sign: string; signIndex: number; dms: string; nakshatra: string; pada: number };
  moonUncertain: 'sign' | 'nakshatra' | null; dasha: { md: string; ad: string } | null; planets: { name: string; signIndex: number }[];
}
export interface MindData { kundli?: KundliFacts }
export interface MindTeaser { kundli?: KundliFacts; sections: { title: string; body: string }[]; facts: { moonSign: string; nakshatra: string; lagna: string | null }; locked: { id: string; title: string }[] }

export interface PublicConfig {
  brand: string; siteUrl: string; forecastYear: number; paymentMode: 'live' | 'test' | 'demo' | 'misconfigured';
  razorpayKeyId: string; metaPixelId: string; sourceCodeUrl: string; addonPrice: number;
  business: { brand: string; legalName: string; address: string; email: string; phone: string; whatsapp: string; grievanceOfficer: string; gstin: string; city: string };
  products: Record<ProductId, { name: string; price: number; regularPrice?: number; launchPrice?: number }>;
  offer?: { active: boolean; endsAt: string };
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
export interface AiReport { headline: string; summary: string; sections: { id: string; title: string; body: string; keyPoints: string[]; steps?: PlanStep[] }[]; closing: string }
export interface ReportDoc { version: number; product: ProductId; language: Lang; generatedAt: string; model: string; data: VarshphalData | LoveData | MuhuratData | TarotData | MindData | ManifestData; ai: AiReport }
export interface PublicOrder { id: string; product: ProductId; productName: string; status: string; amount: number; language: Lang; customerName: string; email: string; createdAt: string; paidAt?: string; paymentId?: string; attempts: number }
export interface ReportResponse { status: 'unpaid' | 'generating' | 'ready' | 'failed' | 'refunded'; order: PublicOrder; report?: ReportDoc; ticks?: number[] }
export type Teaser =
  | { year: number; lagna: { sign: string; nakshatra: string } | null; rashi: string; nakshatra: string; pada: number; dasha: { md: Planet; ad: Planet }; lagnaWindow: { fromISO: string; toISO: string } | null; warnings: string[]; periodsInYear: number }
  | { me: { rashi: string; nakshatra: string; lagna: string | null }; partnerMoonCertain: boolean; partnerMoonOptions: { moon: string; share: number }[]; band: 'excellent' | 'good' | 'average' | 'low'; warnings: string[] }
  | { event: MuhuratEvent; place: string; datesFound: number; blocked: string[]; personalFilters: boolean; rashi: string; nakshatra: string };
export interface OrderResponse {
  orderId: string; accessKey: string; amount: number; mode: 'live' | 'test' | 'demo' | 'misconfigured';
  checkout: { key: string; order_id: string; amount: number; currency: 'INR'; name: string; description: string; prefill: { name: string; email: string; contact: string }; notes: Record<string, string>; callback_url: string; redirect: true; theme: { color: string } };
}

export class ApiError extends Error {
  status: number;
  data?: Record<string, unknown>;
  constructor(status: number, message: string, data?: Record<string, unknown>) {
    super(message);
    this.status = status;
    this.data = data;
  }
}
async function call<T>(path: string, init?: RequestInit): Promise<T> {
  let res: Response;
  try { res = await fetch(path, { ...init, headers: { 'Content-Type': 'application/json', ...(init?.headers ?? {}) } }); }
  catch { throw new ApiError(0, 'Network problem. Please check your internet and try again.'); }
  const body = await res.json().catch(() => ({}));
  if (!res.ok) throw new ApiError(res.status, (body as { error?: string }).error ?? 'Something went wrong. Please try again.', body as Record<string, unknown>);
  return body as T;
}
export const api = {
  config: () => call<PublicConfig>('/api/public-config'),
  places: (q: string) => call<{ results: Place[] }>(`/api/places?q=${encodeURIComponent(q)}`),
  preview: (input: ReportInput) => call<{ teaser: Teaser }>('/api/preview', { method: 'POST', body: JSON.stringify({ input }) }),
  mindTeaser: (input: ReportInput, language: Lang) => call<MindTeaser>('/api/mind/teaser', { method: 'POST', body: JSON.stringify({ input, language }) }),
  tarotDraw: (body: { name: string; topic: TarotTopic; question: string; picks: number[]; language: Lang }) => call<TarotDraw | { care: true }>('/api/tarot/draw', { method: 'POST', body: JSON.stringify(body) }),
  manifestPlan: (body: { name: string; goal: ManifestGoal; wish: string; block: ManifestBlock; minutes: 5 | 10 | 20; moment: 'morning' | 'night'; start: 'today' | 'tomorrow'; language: Lang }) => call<ManifestPlan | { care: true }>('/api/manifest/plan', { method: 'POST', body: JSON.stringify(body) }),
  tick: (id: string, k: string, day: number, done: boolean) => call<{ ticks: number[] }>(`/api/reports/${encodeURIComponent(id)}/tick`, { method: 'POST', body: JSON.stringify({ k, day, done }) }),
  lead: (body: { product: ProductId; name: string; email: string; phone: string; language: Lang }) => call<{ ok: boolean }>('/api/lead', { method: 'POST', body: JSON.stringify(body) }),
  createOrder: (body: { input: ReportInput; customer: { name: string; email: string; phone: string }; language: Lang; consent: { terms: true; age18: true }; shownPrice?: number; addonOf?: { orderId: string; k: string } | null; tracking?: { fbp?: string; fbc?: string; utm?: Record<string, string> } }) =>
    call<OrderResponse>('/api/orders', { method: 'POST', body: JSON.stringify(body) }),
  demoComplete: (orderId: string, k: string) => call<{ redirect: string }>('/api/payments/demo-complete', { method: 'POST', body: JSON.stringify({ orderId, k }) }),
  report: (id: string, k: string) => call<ReportResponse>(`/api/reports/${encodeURIComponent(id)}?k=${encodeURIComponent(k)}`),
  recover: (email: string, paymentId: string) => call<{ link: string }>('/api/reports/recover', { method: 'POST', body: JSON.stringify({ email, paymentId }) }),
  reviews: () => call<{ reviews: { displayName: string; city: string; rating: number; text: string; product: ProductId; createdAt: string }[]; delivered: number }>('/api/reviews'),
  postReview: (b: { orderId: string; k: string; rating: number; text: string; displayName: string; city: string; consentToPublish: true }) => call<{ ok: true }>('/api/reviews', { method: 'POST', body: JSON.stringify(b) }),
  admin: <T>(path: string, password: string, init?: RequestInit) => call<T>(`/api/admin${path}`, { ...init, headers: { 'x-admin-password': password } }),
};
