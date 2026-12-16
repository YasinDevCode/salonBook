import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { CheckCircle2, Clock } from 'lucide-react';
import {
  formatCurrency,
  formatDate,
  shortenSessionId,
  type CheckoutSessionInfo,
} from '../shared/types';
import { apiRequest } from '../lib/api';
import { PageLoader } from '../components/LoadingSkeleton';
import { StatusTag } from '../components/StatusTag';

export function PaymentSuccessPage() {
  const [searchParams] = useSearchParams();
  const sessionId = searchParams.get('session_id') || '';

  const [session, setSession] = useState<CheckoutSessionInfo | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!sessionId) {
      setError('No Stripe checkout session reference was provided.');
      setLoading(false);
      return;
    }

    let active = true;
    let attempts = 0;

    const poll = async () => {
      try {
        const data = await apiRequest<CheckoutSessionInfo>(
          `/api/payments/session/${encodeURIComponent(sessionId)}`
        );
        if (!active) return;
        setSession(data);
        setLoading(false);
        // When using live Stripe, webhook may arrive a moment after redirect
        if (data.status === 'open' && attempts < 4) {
          attempts += 1;
          window.setTimeout(poll, 1500);
        }
      } catch (err) {
        if (!active) return;
        setError((err as Error).message || 'Unable to verify payment receipt.');
        setLoading(false);
      }
    };

    void poll();
    return () => {
      active = false;
    };
  }, [sessionId]);

  if (loading) return <PageLoader label="Verifying your payment receipt…" />;

  if (error || !session) {
    return (
      <div className="mx-auto max-w-md px-4 py-20 text-center">
        <h1 className="font-display text-3xl font-semibold text-[#161A18]">
          Unable to verify payment
        </h1>
        <p className="mt-3 text-sm text-[#4B5650]">{error || 'Session not found.'}</p>
        <Link
          to="/dashboard/customer/appointments"
          className="mt-6 inline-block rounded bg-[#1C3D31] px-5 py-2.5 text-sm font-medium text-white hover:bg-[#142D24]"
        >
          View My Appointments
        </Link>
      </div>
    );
  }

  const isPaid = session.status === 'paid';

  return (
    <div className="mx-auto max-w-lg px-4 py-16 sm:px-6">
      <div className="rounded-md border border-[#DFE4E1] bg-white p-8">
        <div className="flex items-center gap-3">
          {isPaid ? (
            <CheckCircle2 className="h-7 w-7 shrink-0 text-[#14532D]" aria-hidden="true" />
          ) : (
            <Clock className="h-7 w-7 shrink-0 text-[#854D0E]" aria-hidden="true" />
          )}
          <div>
            <h1 className="font-display text-3xl font-semibold text-[#161A18]">
              {isPaid ? 'Payment confirmed' : 'Awaiting webhook confirmation'}
            </h1>
            <p className="mt-1 text-sm text-[#4B5650]">
              {isPaid
                ? 'Your appointment payment has been verified and recorded.'
                : 'Stripe returned successfully. Your appointment will switch to Paid once the signed webhook arrives.'}
            </p>
          </div>
        </div>

        <dl className="mt-8 space-y-3 border-y border-[#ECEFED] py-5 text-sm">
          <div className="flex items-center justify-between gap-4">
            <dt className="text-[#69746E]">Service</dt>
            <dd className="text-right font-medium text-[#161A18]">
              {session.appointment?.service?.serviceName || 'Salon Appointment'}
            </dd>
          </div>
          {session.appointment && (
            <div className="flex items-center justify-between gap-4">
              <dt className="text-[#69746E]">Appointment</dt>
              <dd className="font-mono-num text-right text-[#161A18]">
                {formatDate(session.appointment.appointmentDate)} · {session.appointment.timeSlot}
              </dd>
            </div>
          )}
          <div className="flex items-center justify-between gap-4">
            <dt className="text-[#69746E]">Amount</dt>
            <dd className="font-mono-num font-semibold text-[#161A18]">
              {formatCurrency(session.amount, session.currency)} {session.currency}
            </dd>
          </div>
          <div className="flex items-center justify-between gap-4">
            <dt className="text-[#69746E]">Payment Status</dt>
            <dd>
              <StatusTag status={isPaid ? 'paid' : 'pending'} />
            </dd>
          </div>
          <div className="flex items-center justify-between gap-4">
            <dt className="text-[#69746E]">Session Reference</dt>
            <dd className="font-mono-num text-xs text-[#4B5650]" title={session.sessionId}>
              {shortenSessionId(session.sessionId)}
            </dd>
          </div>
        </dl>

        <div className="mt-7 flex flex-col gap-3 sm:flex-row">
          <Link
            to="/dashboard/customer/appointments"
            className="flex h-11 flex-1 items-center justify-center rounded bg-[#1C3D31] px-4 text-sm font-medium text-white hover:bg-[#142D24]"
          >
            Go to My Appointments
          </Link>
          <Link
            to="/services"
            className="flex h-11 flex-1 items-center justify-center rounded border border-[#DFE4E1] bg-white px-4 text-sm font-medium text-[#161A18] hover:bg-[#F1F3F2]"
          >
            Browse Services
          </Link>
        </div>
      </div>
    </div>
  );
}
