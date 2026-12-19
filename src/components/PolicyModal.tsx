import { X } from 'lucide-react';
import { useConfig } from '../context/ConfigContext';

export type PolicyType = 'terms' | 'privacy' | 'refund';

export function PolicyModal({ policy, onClose }: { policy: PolicyType | null; onClose: () => void }) {
  const { config } = useConfig();
  if (!policy) return null;
  const biz = config.business;
  const legal = biz.legalName || config.brand;
  const addr = biz.address || 'Kolkata, West Bengal, India';
  const email = biz.email || 'our support email';
  const phone = biz.phone || 'our support phone';
  const officer = biz.grievanceOfficer || 'Grievance Officer';

  return (
    <div
      role="dialog"
      aria-modal="true"
      className="fixed inset-0 z-50 bg-space-900/90 flex items-end sm:items-center justify-center p-0 sm:p-4"
      onClick={onClose}
    >
      <div
        className="vp-modal-panel bg-space-800 border border-cosmic-text/15 w-full sm:max-w-lg rounded-t-2xl sm:rounded-2xl shadow-xl text-cosmic-text"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-5 py-3.5 border-b border-cosmic-text/15 flex items-center justify-between gap-2 shrink-0">
          <h3 className="font-display text-2xl font-semibold text-cosmic-text min-w-0">
            {policy === 'terms'
              ? 'Terms and Conditions'
              : policy === 'privacy'
                ? 'Privacy Policy'
                : 'Refund & Cancellation Policy'}
          </h3>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="min-w-[48px] min-h-[48px] inline-flex items-center justify-center rounded-xl text-cosmic-text hover:bg-space-900/60 cursor-pointer shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>
        <div
          className="p-5 flex-1 min-h-0 overflow-y-auto text-sm text-cosmic-text/90 space-y-3 leading-relaxed [overflow-wrap:anywhere]"
          style={{ paddingBottom: 'max(20px, env(safe-area-inset-bottom))' }}
        >
          {policy === 'terms' && (
            <>
              <p>
                <strong>1. About us:</strong> {legal}, {addr} operates {config.brand} and provides personalised
                astrology reports.
              </p>
              <p>
                <strong>2. Eligibility:</strong> You must be 18 years or older and able to enter a binding contract.
              </p>
              <p>
                <strong>3. Our service:</strong> Reports are calculated with the KP system and delivered on screen and
                as a downloadable PDF.
              </p>
              <p>
                <strong>4. Your information:</strong> You are responsible for entering correct details. If you enter a
                partner&apos;s details, you confirm you have their permission.
              </p>
              <p>
                <strong>5. Nature of astrology:</strong> Astrology is traditional guidance and self-reflection. Reports
                are not medical, legal or financial advice.
              </p>
              <p>
                <strong>6. Governing law:</strong> Laws of India; courts at Kolkata, West Bengal have jurisdiction.
              </p>
              <p>
                <strong>7. Grievance Officer:</strong> {officer}, {email}, {phone}.
              </p>
            </>
          )}
          {policy === 'privacy' && (
            <>
              <p>
                <strong>Who we are:</strong> {legal}, {addr} ({email}).
              </p>
              <p>
                <strong>What we collect:</strong> Name, email, mobile number, birth date/time/place (and partner
                details for Love Compatibility), Razorpay payment references, and technical/analytics cookies such as
                Meta Pixel.
              </p>
              <p>
                <strong>How we use it:</strong> To calculate and deliver your report, verify payments, email your link,
                provide support, and measure ads. We never sell your data. Your contact details are never sent to the
                writing AI.
              </p>
              <p>
                <strong>Your rights (DPDP Act, 2023):</strong> Access, correction, erasure, and grievance redressal.
                Write to {officer} at {email}.
              </p>
            </>
          )}
          {policy === 'refund' && (
            <>
              <p>
                Our reports are digital and created instantly after payment. You are eligible for a full refund if your
                payment succeeded but your report was not delivered within 24 hours, you were charged twice, or a
                technical fault made the report unusable.
              </p>
              <p>
                <strong>Wrong birth details:</strong> Write to {email} within 48 hours of purchase and we will prepare a
                corrected report once, free of charge.
              </p>
              <p>
                Approved refunds are initiated within 3 working days to the original payment method. Contact: {email} ·{' '}
                {phone}.
              </p>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
