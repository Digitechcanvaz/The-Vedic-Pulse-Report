import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Search } from 'lucide-react';
import { Field, useFlag } from '../components/Field';
import { api, ApiError } from '../lib/api';
import { store, type SavedReport } from '../lib/browser';
import { useI18n, formatWallDate } from '../i18n';

export default function FindReportPage() {
  const { lang, t } = useI18n();
  const navigate = useNavigate();
  const { flagged, flag, clearFlag } = useFlag();
  const [email, setEmail] = useState('');
  const [paymentId, setPaymentId] = useState('');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const saved = store.get<SavedReport[]>('vp_reports', []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErr(null);
    // Checked here (not only by the browser) because in-app browsers often hide the native "fill this field" bubble.
    if (!email.trim() || !email.includes('@') || !paymentId.trim()) {
      flag(!email.trim() || !email.includes('@') ? 'email' : 'pid', t('find.errBoth'));
      setErr(null);
      return;
    }
    setBusy(true);
    try {
      const res = await api.recover(email.trim().toLowerCase(), paymentId.trim());
      navigate(res.link);
    } catch (e2) {
      setErr(e2 instanceof ApiError ? e2.message : 'Could not find that order.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="max-w-lg mx-auto px-4 sm:px-6 py-8 sm:py-12 space-y-8">
      <div className="vp-glass-card rounded-2xl p-6 space-y-5">
        <div className="space-y-1.5">
          <h1 className="font-display text-3xl sm:text-4xl font-semibold text-night">{t('find.title')}</h1>
          <p className="text-sm text-muted">{t('find.subtitle')}</p>
        </div>

        <form onSubmit={handleSubmit} noValidate className="space-y-4">
          <Field name="email" flagged={flagged}><div className="space-y-1.5">
            <label htmlFor="find-email" className="block text-sm font-medium text-night">
              {t('find.email')}
            </label>
            <input
              id="find-email"
              type="email"
              required
              value={email}
              onChange={(e) => { clearFlag(); setEmail(e.target.value); }}
              placeholder="you@example.com"
              className="w-full min-h-[48px] px-3.5 rounded-xl bg-space-900/65 border border-cosmic-text/20 text-base text-cosmic-text placeholder:text-muted/70"
            />
          </div></Field>

          <Field name="pid" flagged={flagged}><div className="space-y-1.5">
            <label htmlFor="find-pid" className="block text-sm font-medium text-night">
              {t('find.paymentId')}
            </label>
            <input
              id="find-pid"
              type="text"
              required
              value={paymentId}
              onChange={(e) => { clearFlag(); setPaymentId(e.target.value); }}
              placeholder={t('find.paymentPlaceholder')}
              className="w-full min-h-[48px] px-3.5 rounded-xl bg-space-900/65 border border-cosmic-text/20 text-base font-mono text-cosmic-text placeholder:text-muted/70"
            />
          </div></Field>

          {err && <p role="alert" className="text-sm text-red-300 font-medium">{err}</p>}

          <button
            type="submit"
            disabled={busy}
            className="vp-btn-shimmer w-full px-4 py-2 text-sm sm:text-base leading-tight text-center inline-flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
          >
            <Search className="w-4 h-4 shrink-0" />
            <span>{busy ? t('find.searching') : t('find.submit')}</span>
          </button>
        </form>
      </div>

      {saved.length > 0 && (
        <div className="vp-glass-card rounded-2xl p-5 sm:p-6 space-y-3 min-w-0">
          <h2 className="font-display text-2xl font-semibold text-night">{t('find.savedOnDevice')}</h2>
          <div className="divide-y divide-night/10">
            {saved.map((r) => (
              <Link
                key={r.id}
                to={`/report/${encodeURIComponent(r.id)}?k=${encodeURIComponent(r.k)}`}
                className="py-3 min-h-[48px] flex items-center justify-between gap-3 hover:text-indigo transition-colors min-w-0"
              >
                <div className="min-w-0">
                  <div className="font-semibold text-night text-sm [overflow-wrap:anywhere]">{r.name}</div>
                  <div className="text-sm text-muted capitalize [overflow-wrap:anywhere]">
                    {r.product} · {formatWallDate(r.createdAt, lang)}
                  </div>
                </div>
                <span className="text-sm font-semibold text-indigo shrink-0">Open →</span>
              </Link>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
