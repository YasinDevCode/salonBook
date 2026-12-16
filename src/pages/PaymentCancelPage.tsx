import { Link, useSearchParams } from 'react-router-dom';
import { XCircle } from 'lucide-react';
import { shortenSessionId } from '../shared/types';

export function PaymentCancelPage() {
  const [searchParams] = useSearchParams();
  const reason = searchParams.get('reason');
  const sessionId = searchParams.get('session_id') || '';
  const isFailed = reason === 'failed';

  return (
    <div className="mx-auto max-w-lg px-4 py-16 sm:px-6">
      <div className="rounded-md border border-[#DFE4E1] bg-white p-8">
        <div className="flex items-start gap-3">
          <XCircle className="mt-1 h-7 w-7 shrink-0 text-[#881337]" aria-hidden="true" />
          <div>
            <h1 className="font-display text-3xl font-semibold text-[#161A18]">
              {isFailed ? 'Payment unsuccessful' : 'Payment cancelled'}
            </h1>
            <p className="mt-2 text-sm leading-relaxed text-[#4B5650]">
              {isFailed
                ? 'Your payment could not be completed and was logged as failed. Your confirmed appointment remains unpaid so you can retry whenever you are ready.'
                : 'No charge was completed. Your confirmed appointment remains saved in your dashboard, and you can return to pay at any time.'}
            </p>
          </div>
        </div>

        {sessionId && (
          <p className="mt-6 border-t border-[#ECEFED] pt-4 text-xs text-[#69746E]">
            Session reference:{' '}
            <span className="font-mono-num text-[#4B5650]">{shortenSessionId(sessionId)}</span>
          </p>
        )}

        <div className="mt-7 flex flex-col gap-3 sm:flex-row">
          <Link
            to="/dashboard/customer/appointments"
            className="flex h-11 flex-1 items-center justify-center rounded bg-[#1C3D31] px-4 text-sm font-medium text-white hover:bg-[#142D24]"
          >
            Return to My Appointments
          </Link>
          <Link
            to="/"
            className="flex h-11 flex-1 items-center justify-center rounded border border-[#DFE4E1] bg-white px-4 text-sm font-medium text-[#161A18] hover:bg-[#F1F3F2]"
          >
            Home
          </Link>
        </div>
      </div>
    </div>
  );
}
