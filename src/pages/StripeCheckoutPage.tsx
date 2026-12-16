import { useEffect, useState, type FormEvent } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, Lock } from 'lucide-react';
import {
  formatCurrency,
  formatDate,
  shortenSessionId,
  type CheckoutSessionInfo,
} from '../shared/types';
import { apiRequest } from '../lib/api';
import { useToast } from '../context/ToastContext';
import { PageLoader } from '../components/LoadingSkeleton';

export function StripeCheckoutPage() {
  const { sessionId } = useParams<{ sessionId: string }>();
  const navigate = useNavigate();
  const toast = useToast();

  const [session, setSession] = useState<CheckoutSessionInfo | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [cardholder, setCardholder] = useState('');
  const [processing, setProcessing] = useState<'paid' | 'failed' | 'cancelled' | null>(null);

  useEffect(() => {
    if (!sessionId) {
      setError('Missing checkout session identifier.');
      setLoading(false);
      return;
    }
    let active = true;
    (async () => {
      try {
        const data = await apiRequest<CheckoutSessionInfo>(
          `/api/payments/session/${encodeURIComponent(sessionId)}`
        );
        if (!active) return;
        setSession(data);
        if (data.appointment?.customer?.name) {
          setCardholder(data.appointment.customer.name);
        }
        if (data.status === 'paid') {
          navigate(`/payment/success?session_id=${encodeURIComponent(sessionId)}`, {
            replace: true,
          });
        }
      } catch (err) {
        if (!active) return;
        setError((err as Error).message || 'Checkout session could not be loaded.');
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, [sessionId, navigate]);

  const completeCheckout = async (outcome: 'paid' | 'failed' | 'cancelled') => {
    if (!sessionId) return;
    setProcessing(outcome);
    setError('');
    try {
      const res = await apiRequest<{
        status: string;
        redirectUrl: string;
        message?: string;
      }>(`/api/payments/test-checkout/${encodeURIComponent(sessionId)}/complete`, {
        method: 'POST',
        body: { outcome },
      });
      if (outcome === 'failed') {
        toast.error(res.message || 'Payment declined in test mode.');
      } else if (outcome === 'cancelled') {
        toast.info('Payment was cancelled.');
      }
      navigate(res.redirectUrl, { replace: true });
    } catch (err) {
      const msg = (err as Error).message || 'Payment processing failed.';
      setError(msg);
      toast.error(msg);
      setProcessing(null);
    }
  };

  const handlePaySubmit = (e: FormEvent) => {
    e.preventDefault();
    void completeCheckout('paid');
  };

  if (loading) return <PageLoader label="Preparing Stripe Checkout…" />;

  if (!session) {
    return (
      <div className="mx-auto max-w-md px-4 py-20 text-center">
        <h1 className="font-display text-3xl font-semibold text-[#161A18]">Session unavailable</h1>
        <p className="mt-3 text-sm text-[#4B5650]">{error || 'Checkout session not found.'}</p>
        <Link
          to="/dashboard/customer/appointments"
          className="mt-6 inline-block rounded bg-[#1C3D31] px-5 py-2.5 text-sm font-medium text-white hover:bg-[#142D24]"
        >
          Back to My Appointments
        </Link>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#FAFBFB] px-4 py-10 sm:px-6 lg:py-16">
      <div className="mx-auto max-w-4xl">
        <button
          type="button"
          onClick={() => completeCheckout('cancelled')}
          disabled={Boolean(processing)}
          className="inline-flex items-center gap-1.5 text-sm font-medium text-[#4B5650] hover:text-[#161A18] disabled:opacity-50"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          Cancel and return to SalonBook
        </button>

        <div className="mt-6 grid grid-cols-1 overflow-hidden rounded-md border border-[#DFE4E1] bg-white lg:grid-cols-12">
          {/* Left: Summary */}
          <div className="border-b border-[#DFE4E1] bg-[#F7F9F8] p-6 sm:p-8 lg:col-span-5 lg:border-b-0 lg:border-r">
            <div className="flex items-center gap-2 text-xs font-medium text-[#4B5650]">
              <span className="font-display text-lg font-semibold text-[#161A18]">SalonBook</span>
              <span aria-hidden="true">·</span>
              <span>Stripe Test Mode</span>
            </div>

            <p className="mt-6 text-xs text-[#69746E]">Pay SalonBook</p>
            <p className="font-mono-num mt-1 text-4xl font-medium text-[#161A18]">
              {formatCurrency(session.amount, session.currency)}
            </p>

            <div className="mt-8 space-y-4 border-t border-[#DFE4E1] pt-6 text-sm">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <p className="font-medium text-[#161A18]">
                    {session.appointment?.service?.serviceName || 'Salon Appointment'}
                  </p>
                  {session.appointment && (
                    <p className="font-mono-num mt-0.5 text-xs text-[#69746E]">
                      {formatDate(session.appointment.appointmentDate)} ·{' '}
                      {session.appointment.timeSlot}
                    </p>
                  )}
                </div>
                <span className="font-mono-num shrink-0 font-medium text-[#161A18]">
                  {formatCurrency(session.amount, session.currency)}
                </span>
              </div>
              <div className="flex items-center justify-between border-t border-[#DFE4E1] pt-4 text-sm font-semibold text-[#161A18]">
                <span>Total due</span>
                <span className="font-mono-num">
                  {formatCurrency(session.amount, session.currency)} {session.currency}
                </span>
              </div>
            </div>

            <p className="mt-8 text-xs leading-relaxed text-[#69746E]">
              Session <span className="font-mono-num">{shortenSessionId(session.sessionId)}</span>.
              Payment status is updated exclusively after our server verifies the signed webhook
              event.
            </p>
          </div>

          {/* Right: Test payment panel */}
          <div className="p-6 sm:p-8 lg:col-span-7">
            <div className="flex items-center justify-between gap-3">
              <h1 className="text-lg font-semibold text-[#161A18]">Complete test payment</h1>
              <span className="inline-flex items-center gap-1 text-xs text-[#4B5650]">
                <Lock className="h-3.5 w-3.5" aria-hidden="true" />
                Verified webhook
              </span>
            </div>
            <p className="mt-2 text-xs leading-relaxed text-[#4B5650]">
              No real card is charged in test mode. To switch to live Stripe hosted Checkout, add{' '}
              <span className="font-mono-num">STRIPE_SECRET_KEY</span> and{' '}
              <span className="font-mono-num">STRIPE_WEBHOOK_SECRET</span> in your environment.
            </p>

            {error && (
              <div
                role="alert"
                className="mt-5 rounded border border-[#F0C7CF] bg-[#FCECEC] px-3.5 py-2.5 text-xs font-medium text-[#881337]"
              >
                {error}
              </div>
            )}

            <form onSubmit={handlePaySubmit} className="mt-6 space-y-4">
              <div>
                <label htmlFor="checkout-email" className="block text-xs font-medium text-[#161A18]">
                  Customer Email
                </label>
                <input
                  id="checkout-email"
                  type="email"
                  readOnly
                  value={session.appointment?.customer?.email || ''}
                  className="mt-1.5 h-11 w-full rounded border border-[#DFE4E1] bg-[#F7F9F8] px-3 text-sm text-[#4B5650]"
                />
              </div>

              <div>
                <label htmlFor="checkout-name" className="block text-xs font-medium text-[#161A18]">
                  Name on Test Card
                </label>
                <input
                  id="checkout-name"
                  type="text"
                  required
                  value={cardholder}
                  onChange={(e) => setCardholder(e.target.value)}
                  className="mt-1.5 h-11 w-full rounded border border-[#DFE4E1] bg-white px-3 text-sm text-[#161A18] focus:border-[#1C3D31]"
                />
              </div>

              <div>
                <span className="block text-xs font-medium text-[#161A18]">
                  Test Card Reference (not transmitted)
                </span>
                <div className="font-mono-num mt-1.5 flex h-11 items-center justify-between rounded border border-[#DFE4E1] bg-[#F7F9F8] px-3 text-xs text-[#4B5650]">
                  <span>4242 •••• •••• 4242</span>
                  <span>12 / 30 · 424</span>
                </div>
              </div>

              <button
                type="submit"
                disabled={Boolean(processing)}
                className="mt-2 flex h-12 w-full items-center justify-center rounded bg-[#1C3D31] text-sm font-medium text-white transition-colors hover:bg-[#142D24] disabled:opacity-60"
              >
                {processing === 'paid'
                  ? 'Verifying webhook payment…'
                  : `Pay ${formatCurrency(session.amount, session.currency)}`}
              </button>

              <div className="flex flex-col gap-2 pt-2 sm:flex-row">
                <button
                  type="button"
                  disabled={Boolean(processing)}
                  onClick={() => completeCheckout('failed')}
                  className="flex h-10 flex-1 items-center justify-center rounded border border-[#F0C7CF] bg-white text-xs font-medium text-[#881337] transition-colors hover:bg-[#FCECEC] disabled:opacity-50"
                >
                  {processing === 'failed' ? 'Recording failure…' : 'Simulate Declined Card'}
                </button>
                <button
                  type="button"
                  disabled={Boolean(processing)}
                  onClick={() => completeCheckout('cancelled')}
                  className="flex h-10 flex-1 items-center justify-center rounded border border-[#DFE4E1] bg-white text-xs font-medium text-[#161A18] transition-colors hover:bg-[#F1F3F2] disabled:opacity-50"
                >
                  {processing === 'cancelled' ? 'Cancelling…' : 'Cancel Payment'}
                </button>
              </div>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
}
