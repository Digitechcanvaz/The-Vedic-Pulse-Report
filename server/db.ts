// server/db.ts — Firestore (firebase-admin) with an in-memory fallback for AI Studio preview / local dev.
import { IS_PROD, env } from './config.js';

export type OrderStatus = 'created' | 'paid' | 'generating' | 'ready' | 'failed' | 'refunded';
export interface OrderDoc {
  id: string; product: 'varshphal' | 'love' | 'muhurat' | 'mind' | 'tarot' | 'manifest'; amountPaise: number; status: OrderStatus;
  razorpayOrderId: string; razorpayPaymentId?: string; accessKeyHash: string; extraKeyHashes?: string[];
  customer: { name: string; email: string; phone: string };
  language: 'hn' | 'en' | 'hi' | 'bn' | 'mr' | 'gu' | 'ta' | 'te';
  input: Record<string, unknown>;
  report?: Record<string, unknown>;
  error?: string; attempts?: number;
  createdAt: string; paidAt?: string; readyAt?: string; generatingSince?: string;
  addonOf?: string; tracking?: { fbp?: string; fbc?: string; ip?: string; ua?: string; utm?: Record<string, string> };
  consent: { terms: boolean; age18: boolean; at: string };
  emailSent?: boolean; capiSent?: boolean;
  /** 21-day plan: days ticked off, and the daily reminder (only if she asked for it). remindUntil is removed when it stops. */
  ticks?: number[]; remindUntil?: string; lastReminded?: string; linkSeal?: string;
}
export interface ReviewDoc { id: string; orderId: string; product: string; rating: number; text: string; displayName: string; city: string; approved: boolean; createdAt: string }

export interface LeadDoc { id: string; product: string; name: string; email: string; phone: string; language: string; createdAt: string; utm?: Record<string, string>; }

export interface Store {
  addLead(l: LeadDoc): Promise<void>;
  kind: 'firestore' | 'memory';
  getOrder(id: string): Promise<OrderDoc | null>;
  createOrder(o: OrderDoc): Promise<void>;
  updateOrder(id: string, patch: Partial<OrderDoc>): Promise<void>;
  findByRazorpayOrderId(rid: string): Promise<OrderDoc | null>;
  findByPaymentId(pid: string): Promise<OrderDoc | null>;
  /** Atomically move paid/failed (or stale generating) -> generating. Returns true if this caller owns generation. */
  claimGeneration(id: string): Promise<boolean>;
  listOrders(limit: number): Promise<OrderDoc[]>;
  /** Orders whose daily reminder is still running on this date (YYYY-MM-DD). */
  listReminders(today: string): Promise<OrderDoc[]>;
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
  leads = new Map<string, LeadDoc>();
  async addLead(l: LeadDoc) { this.leads.set(l.id, l); }
  delivered = 0;
  async getOrder(id: string) { return structuredClone(this.orders.get(id) ?? null); }
  async createOrder(o: OrderDoc) { this.orders.set(o.id, structuredClone(o)); }
  async updateOrder(id: string, patch: Partial<OrderDoc>) { const o = this.orders.get(id); if (o) this.orders.set(id, { ...o, ...structuredClone(patch) }); }
  async findByRazorpayOrderId(rid: string) { return [...this.orders.values()].find((o) => o.razorpayOrderId === rid) ?? null; }
  async findByPaymentId(pid: string) { return [...this.orders.values()].find((o) => o.razorpayPaymentId === pid) ?? null; }
  async claimGeneration(id: string) { const o = this.orders.get(id); if (!o || !canClaim(o)) return false; o.status = 'generating'; o.generatingSince = new Date().toISOString(); return true; }
  async listOrders(limit: number) { return [...this.orders.values()].sort((a, b) => b.createdAt.localeCompare(a.createdAt)).slice(0, limit); }
  async listReminders(today: string) { return structuredClone([...this.orders.values()].filter((o) => (o.remindUntil ?? '') >= today)); }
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
  async listReminders(today: string) { const q = await this.orders().where('remindUntil', '>=', today).limit(400).get(); return q.docs.map((d: { data: () => OrderDoc }) => d.data()); }
  async addLead(l: LeadDoc) { await this.db.collection('leads').doc(l.id).set(l, { merge: true }); }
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
