import { useEffect, useState } from 'react';
import { X } from 'lucide-react';
import { api, ApiError } from '../lib/api';

interface AdminOrder {
  id: string;
  product: string;
  productName: string;
  status: string;
  amount: number;
  language: string;
  customerName: string;
  email: string;
  createdAt: string;
  paymentId?: string;
  input: Record<string, unknown>;
  error: string;
}

interface AdminReview {
  id: string;
  orderId: string;
  product: string;
  rating: number;
  text: string;
  displayName: string;
  city: string;
  approved: boolean;
  createdAt: string;
}

export default function AdminPage() {
  const [pw, setPw] = useState(() => {
    try {
      return sessionStorage.getItem('vp_admin_pw') ?? '';
    } catch {
      return '';
    }
  });
  const [authed, setAuthed] = useState(false);
  const [tab, setTab] = useState<'orders' | 'reviews' | 'selftest'>('orders');

  const [orders, setOrders] = useState<AdminOrder[]>([]);
  const [deliveredCount, setDeliveredCount] = useState(0);
  const [reviews, setReviews] = useState<AdminReview[]>([]);
  const [selftest, setSelftest] = useState<{ passed: boolean; failures: number; lines: string[] } | null>(null);

  const [msg, setMsg] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const [editModal, setEditModal] = useState<{ id: string; json: string } | null>(null);
  const [editErr, setEditErr] = useState<string | null>(null);
  const [refundId, setRefundId] = useState<string | null>(null);

  useEffect(() => {
    const meta = document.createElement('meta');
    meta.name = 'robots';
    meta.content = 'noindex, nofollow';
    document.head.appendChild(meta);
    return () => {
      document.head.removeChild(meta);
    };
  }, []);

  const loadOrders = async (password: string) => {
    setBusy(true);
    setErr(null);
    try {
      const res = await api.admin<{ orders: AdminOrder[]; deliveredCount: number }>('/orders?limit=100', password);
      setOrders(res.orders);
      setDeliveredCount(res.deliveredCount);
      setAuthed(true);
      try {
        sessionStorage.setItem('vp_admin_pw', password);
      } catch {
        /* ignore */
      }
    } catch (e) {
      setErr(e instanceof ApiError ? e.message : 'Auth failed');
      setAuthed(false);
    } finally {
      setBusy(false);
    }
  };

  const loadReviews = async () => {
    setBusy(true);
    try {
      const res = await api.admin<{ reviews: AdminReview[] }>('/reviews', pw);
      setReviews(res.reviews);
    } catch (e) {
      setErr(e instanceof ApiError ? e.message : 'Failed to load reviews');
    } finally {
      setBusy(false);
    }
  };

  const runSelfTest = async () => {
    setBusy(true);
    try {
      const res = await api.admin<{ passed: boolean; failures: number; lines: string[] }>('/selftest', pw);
      setSelftest(res);
    } catch (e) {
      setErr(e instanceof ApiError ? e.message : 'Selftest failed');
    } finally {
      setBusy(false);
    }
  };

  useEffect(() => {
    if (pw.length >= 12) {
      loadOrders(pw);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const copyLink = async (id: string) => {
    try {
      const res = await api.admin<{ link: string }>(`/orders/${encodeURIComponent(id)}/link`, pw, { method: 'POST' });
      await navigator.clipboard.writeText(res.link);
      setMsg(`Copied customer link for ${id}`);
    } catch (e) {
      setErr(e instanceof ApiError ? e.message : 'Could not create link');
    }
  };

  const regenerate = async (id: string) => {
    setBusy(true);
    setMsg(null);
    setErr(null);
    try {
      await api.admin(`/orders/${encodeURIComponent(id)}/regenerate`, pw, { method: 'POST' });
      setMsg(`Regenerated ${id}`);
      await loadOrders(pw);
    } catch (e) {
      setErr(e instanceof ApiError ? e.message : 'Regenerate failed');
    } finally {
      setBusy(false);
    }
  };

  const saveInput = async () => {
    if (!editModal) return;
    setEditErr(null);
    let parsed: unknown;
    try {
      parsed = JSON.parse(editModal.json);
    } catch {
      setEditErr('Invalid JSON syntax.');
      return;
    }
    setBusy(true);
    try {
      await api.admin(`/orders/${encodeURIComponent(editModal.id)}/input`, pw, {
        method: 'POST',
        body: JSON.stringify({ input: parsed }),
      });
      setEditModal(null);
      setMsg(`Updated & regenerated ${editModal.id}`);
      await loadOrders(pw);
    } catch (e) {
      setEditErr(e instanceof ApiError ? e.message : 'Failed to update input');
    } finally {
      setBusy(false);
    }
  };

  const confirmRefund = async () => {
    if (!refundId) return;
    setBusy(true);
    try {
      const r = await api.admin<{ ok: boolean; message: string }>(
        `/orders/${encodeURIComponent(refundId)}/refund`,
        pw,
        { method: 'POST' },
      );
      setMsg(`Refund ${refundId}: ${r.ok ? 'OK' : 'Failed'} (${r.message})`);
      setRefundId(null);
      await loadOrders(pw);
    } catch (e) {
      setErr(e instanceof ApiError ? e.message : 'Refund error');
      setRefundId(null);
    } finally {
      setBusy(false);
    }
  };

  const toggleReview = async (id: string, approved: boolean) => {
    try {
      await api.admin(`/reviews/${encodeURIComponent(id)}`, pw, {
        method: 'POST',
        body: JSON.stringify({ approved }),
      });
      await loadReviews();
    } catch (e) {
      setErr(e instanceof ApiError ? e.message : 'Failed to update review');
    }
  };

  if (!authed) {
    return (
      <div className="max-w-md mx-auto px-4 py-14">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            loadOrders(pw);
          }}
          className="rounded-2xl bg-card border border-night/10 p-6 shadow-xs space-y-4"
        >
          <h1 className="font-display text-3xl font-semibold text-night">Admin</h1>
          <input
            type="password"
            value={pw}
            onChange={(e) => setPw(e.target.value)}
            placeholder="Admin password"
            className="w-full min-h-[48px] px-3.5 rounded-xl border border-night/20 bg-card text-base text-ink"
          />
          {err && <p className="text-sm text-red-300">{err}</p>}
          <button
            type="submit"
            disabled={busy}
            className="w-full min-h-[48px] rounded-xl bg-violet text-cosmic-text font-semibold cursor-pointer hover:bg-violet/90"
          >
            {busy ? 'Checking...' : 'Sign in'}
          </button>
        </form>
      </div>
    );
  }

  return (
    <div className="max-w-[1100px] mx-auto px-4 sm:px-6 py-8 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-3xl font-semibold text-night">Admin</h1>
          <p className="text-sm text-muted">Delivered reports counter: {deliveredCount}</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => {
              setTab('orders');
              loadOrders(pw);
            }}
            className={`min-h-[48px] px-4 rounded-xl text-sm font-semibold cursor-pointer ${
              tab === 'orders' ? 'bg-violet text-cosmic-text' : 'bg-card border border-night/15 text-night'
            }`}
          >
            Orders
          </button>
          <button
            type="button"
            onClick={() => {
              setTab('reviews');
              loadReviews();
            }}
            className={`min-h-[48px] px-4 rounded-xl text-sm font-semibold cursor-pointer ${
              tab === 'reviews' ? 'bg-violet text-cosmic-text' : 'bg-card border border-night/15 text-night'
            }`}
          >
            Reviews
          </button>
          <button
            type="button"
            onClick={() => {
              setTab('selftest');
              runSelfTest();
            }}
            className={`min-h-[48px] px-4 rounded-xl text-sm font-semibold cursor-pointer ${
              tab === 'selftest' ? 'bg-violet text-cosmic-text' : 'bg-card border border-night/15 text-night'
            }`}
          >
            Self-test
          </button>
        </div>
      </div>

      {msg && <div className="rounded-xl bg-teal/15 border border-teal/40 p-3 text-sm text-cosmic-text [overflow-wrap:anywhere]">{msg}</div>}
      {err && <div className="rounded-xl bg-red-500/15 border border-red-400/40 p-3 text-sm text-red-200 [overflow-wrap:anywhere]">{err}</div>}

      {tab === 'orders' && (
        <div className="w-full max-w-full overflow-x-auto rounded-2xl bg-card border border-cosmic-text/15">
          {orders.length === 0 ? (
            <p className="p-5 text-sm text-muted">No orders yet.</p>
          ) : (
            <table className="w-full min-w-[780px] text-left text-sm border-collapse">
              <thead>
                <tr className="border-b border-cosmic-text/15 text-muted text-xs uppercase tracking-wide">
                  <th className="py-3 px-4 font-semibold">Order</th>
                  <th className="py-3 px-4 font-semibold">Customer</th>
                  <th className="py-3 px-4 font-semibold">Product</th>
                  <th className="py-3 px-4 font-semibold">Status</th>
                  <th className="py-3 px-4 font-semibold">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-cosmic-text/10">
                {orders.map((o) => (
                  <tr key={o.id} className="align-top">
                    <td className="py-3 px-4 font-mono text-xs text-cosmic-text whitespace-nowrap">
                      <div>{o.id}</div>
                      <div className="text-muted mt-0.5">{o.createdAt}</div>
                    </td>
                    <td className="py-3 px-4 text-xs">
                      <div className="font-semibold text-cosmic-text">{o.customerName}</div>
                      <div className="text-muted break-all">{o.email}</div>
                      {o.error && (
                        <div className="mt-1.5 text-red-200 bg-red-500/15 border border-red-400/30 rounded-lg p-2 font-mono max-w-[260px] [overflow-wrap:anywhere]">
                          {o.error}
                        </div>
                      )}
                    </td>
                    <td className="py-3 px-4 text-xs whitespace-nowrap">
                      <div className="font-medium text-cosmic-text">{o.product}</div>
                      <div className="text-gold-light font-semibold">₹{o.amount}</div>
                    </td>
                    <td className="py-3 px-4 whitespace-nowrap">
                      <span className="px-2.5 py-0.5 rounded-md bg-sky/60 text-indigo font-semibold text-xs">
                        {o.status}
                      </span>
                    </td>
                    <td className="py-3 px-4">
                      <div className="flex flex-wrap gap-1.5 min-w-[220px]">
                        <button
                          type="button"
                          onClick={() => copyLink(o.id)}
                          className="min-h-[38px] px-2.5 rounded-lg border border-night/20 text-xs font-semibold cursor-pointer whitespace-nowrap"
                        >
                          Copy link
                        </button>
                        <button
                          type="button"
                          onClick={() => regenerate(o.id)}
                          className="min-h-[38px] px-2.5 rounded-lg border border-night/20 text-xs font-semibold cursor-pointer whitespace-nowrap"
                        >
                          Regenerate
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setEditErr(null);
                            setEditModal({ id: o.id, json: JSON.stringify(o.input, null, 2) });
                          }}
                          className="min-h-[38px] px-2.5 rounded-lg border border-night/20 text-xs font-semibold cursor-pointer whitespace-nowrap"
                        >
                          Fix details
                        </button>
                        <button
                          type="button"
                          onClick={() => setRefundId(o.id)}
                          className="min-h-[38px] px-2.5 rounded-lg border border-red-400/40 text-red-300 hover:bg-red-500/15 text-xs font-semibold cursor-pointer whitespace-nowrap"
                        >
                          Refund
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      )}

      {tab === 'reviews' && (
        <div className="w-full max-w-full overflow-x-auto rounded-2xl bg-card border border-cosmic-text/15">
          {reviews.length === 0 ? (
            <p className="p-5 text-sm text-muted">No reviews submitted yet.</p>
          ) : (
            <table className="w-full min-w-[620px] text-left text-sm border-collapse">
              <thead>
                <tr className="border-b border-cosmic-text/15 text-muted text-xs uppercase tracking-wide">
                  <th className="py-3 px-4 font-semibold">Reviewer</th>
                  <th className="py-3 px-4 font-semibold">Product</th>
                  <th className="py-3 px-4 font-semibold">Review</th>
                  <th className="py-3 px-4 font-semibold">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-cosmic-text/10">
                {reviews.map((r) => (
                  <tr key={r.id} className="align-top">
                    <td className="py-3 px-4 text-xs whitespace-nowrap">
                      <div className="font-semibold text-cosmic-text">{r.displayName}</div>
                      <div className="text-muted">{r.city} · {r.rating}/5</div>
                    </td>
                    <td className="py-3 px-4 text-xs whitespace-nowrap text-cosmic-text">{r.product}</td>
                    <td className="py-3 px-4 text-xs text-ink max-w-[340px] [overflow-wrap:anywhere]">{r.text}</td>
                    <td className="py-3 px-4 whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => toggleReview(r.id, !r.approved)}
                        className={`min-h-[38px] px-3 rounded-lg text-xs font-semibold cursor-pointer ${
                          r.approved ? 'bg-emerald-700 text-white' : 'bg-cream border border-night/20 text-night'
                        }`}
                      >
                        {r.approved ? 'Approved (hide)' : 'Approve'}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      )}

      {tab === 'selftest' && (
        <div className="rounded-2xl bg-card border border-night/10 p-4 sm:p-5 space-y-3 min-w-0">
          {selftest ? (
            <>
              <div
                className={`text-sm font-bold ${selftest.passed ? 'text-teal' : 'text-red-300'}`}
              >
                {selftest.passed ? 'PASSED' : `FAILED (${selftest.failures})`}
              </div>
              <pre className="w-full max-w-full text-xs font-mono bg-cream p-4 rounded-xl overflow-x-auto whitespace-pre">
                {selftest.lines.join('\n')}
              </pre>
            </>
          ) : (
            <p className="text-sm text-muted">Running self-test...</p>
          )}
        </div>
      )}

      {editModal && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 bg-space-900/90 flex items-end sm:items-center justify-center p-0 sm:p-4"
        >
          <div className="vp-modal-panel bg-space-800 border border-cosmic-text/15 w-full sm:max-w-xl rounded-t-2xl sm:rounded-2xl shadow-xl">
            <div className="px-5 py-3.5 border-b border-cosmic-text/15 flex items-center justify-between gap-2 shrink-0">
              <h2 className="font-display text-2xl font-semibold text-cosmic-text min-w-0 [overflow-wrap:anywhere]">
                Fix birth details ({editModal.id})
              </h2>
              <button
                type="button"
                aria-label="Close"
                onClick={() => setEditModal(null)}
                className="min-w-[48px] min-h-[48px] inline-flex items-center justify-center rounded-xl hover:bg-space-900/60 cursor-pointer shrink-0"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div
              className="p-5 flex-1 min-h-0 overflow-y-auto space-y-4"
              style={{ paddingBottom: 'max(20px, env(safe-area-inset-bottom))' }}
            >
              <p className="text-sm text-muted">
                Edit the order&apos;s JSON input below (e.g. date YYYY-MM-DD, time HH:mm or null, placeId) and save to
                re-calculate and regenerate the report.
              </p>
              <textarea
                rows={10}
                value={editModal.json}
                onChange={(e) => setEditModal({ ...editModal, json: e.target.value })}
                className="w-full p-3 rounded-xl border border-night/20 font-mono text-base sm:text-xs bg-space-900/70 text-cosmic-text"
              />
              {editErr && <p className="text-sm text-red-300 font-medium [overflow-wrap:anywhere]">{editErr}</p>}
              <div className="flex flex-wrap justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setEditModal(null)}
                  className="min-h-[48px] px-4 rounded-xl border border-night/20 text-sm font-semibold cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  disabled={busy}
                  onClick={saveInput}
                  className="min-h-[48px] px-4 rounded-xl bg-violet text-cosmic-text text-sm font-semibold cursor-pointer hover:bg-violet/90"
                >
                  Save &amp; regenerate
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {refundId && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 bg-space-900/90 flex items-end sm:items-center justify-center p-0 sm:p-4"
        >
          <div className="vp-modal-panel bg-space-800 border border-cosmic-text/15 w-full sm:max-w-sm rounded-t-2xl sm:rounded-2xl shadow-xl">
            <div className="px-5 py-3.5 border-b border-cosmic-text/15 flex items-center justify-between gap-2 shrink-0">
              <h2 className="font-display text-2xl font-semibold text-cosmic-text min-w-0">Confirm refund?</h2>
              <button
                type="button"
                aria-label="Close"
                onClick={() => setRefundId(null)}
                className="min-w-[48px] min-h-[48px] inline-flex items-center justify-center rounded-xl hover:bg-space-900/60 cursor-pointer shrink-0"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div
              className="p-5 flex-1 min-h-0 overflow-y-auto space-y-4"
              style={{ paddingBottom: 'max(20px, env(safe-area-inset-bottom))' }}
            >
              <p className="text-sm text-ink [overflow-wrap:anywhere]">
                Issue a full Razorpay refund for order <span className="font-mono">{refundId}</span>?
              </p>
              <div className="flex flex-wrap justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setRefundId(null)}
                  className="min-h-[48px] px-4 rounded-xl border border-night/20 text-sm font-semibold cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  disabled={busy}
                  onClick={confirmRefund}
                  className="min-h-[48px] px-4 rounded-xl bg-red-700 text-white text-sm font-semibold cursor-pointer"
                >
                  Refund
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
