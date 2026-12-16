import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  formatCurrency,
  formatDate,
  formatDuration,
  type PopulatedAppointment,
} from '../../shared/types';
import { apiRequest } from '../../lib/api';
import { useToast } from '../../context/ToastContext';
import { StatusTag } from '../../components/StatusTag';
import { ServiceMedia } from '../../components/ServiceMedia';
import { Modal } from '../../components/Modal';
import { ConfirmDialog } from '../../components/ConfirmDialog';
import { TableRowsSkeleton } from '../../components/LoadingSkeleton';

type FilterTab = 'all' | 'pending' | 'confirmed' | 'cancelled';

export function CustomerAppointmentsPage() {
  const toast = useToast();
  const navigate = useNavigate();

  const [filter, setFilter] = useState<FilterTab>('all');
  const [appointments, setAppointments] = useState<PopulatedAppointment[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [selected, setSelected] = useState<PopulatedAppointment | null>(null);
  const [cancelTarget, setCancelTarget] = useState<PopulatedAppointment | null>(null);
  const [cancelling, setCancelling] = useState(false);
  const [payingId, setPayingId] = useState<string | null>(null);

  const loadAppointments = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const qs = filter === 'all' ? '' : `?status=${filter}`;
      const data = await apiRequest<{ appointments: PopulatedAppointment[] }>(
        `/api/appointments/my${qs}`
      );
      setAppointments(data.appointments);
    } catch (err) {
      setError((err as Error).message || 'Unable to load your appointments.');
    } finally {
      setLoading(false);
    }
  }, [filter]);

  useEffect(() => {
    void loadAppointments();
  }, [loadAppointments]);

  const handleConfirmCancel = async () => {
    if (!cancelTarget) return;
    setCancelling(true);
    try {
      const res = await apiRequest<{ appointment: PopulatedAppointment; message: string }>(
        `/api/appointments/${cancelTarget._id}/cancel`,
        { method: 'PATCH' }
      );
      toast.success(res.message || 'Appointment cancelled.');
      setCancelTarget(null);
      if (selected?._id === cancelTarget._id) setSelected(res.appointment);
      await loadAppointments();
    } catch (err) {
      toast.error((err as Error).message || 'Could not cancel appointment.');
    } finally {
      setCancelling(false);
    }
  };

  const handlePayNow = async (appt: PopulatedAppointment) => {
    setPayingId(appt._id);
    try {
      const res = await apiRequest<{
        sessionId: string;
        checkoutUrl: string;
        mode: 'test' | 'stripe';
      }>('/api/payments/create-checkout-session', {
        method: 'POST',
        body: { appointmentId: appt._id },
      });

      if (res.mode === 'stripe' && res.checkoutUrl.startsWith('https://checkout.stripe.com/')) {
        window.location.assign(res.checkoutUrl);
      } else if (res.checkoutUrl.startsWith('/')) {
        navigate(res.checkoutUrl);
      } else {
        throw new Error('Unexpected checkout redirect URL.');
      }
    } catch (err) {
      toast.error((err as Error).message || 'Unable to start payment checkout.');
      setPayingId(null);
    }
  };

  const tabs: { key: FilterTab; label: string }[] = [
    { key: 'all', label: 'All' },
    { key: 'pending', label: 'Pending' },
    { key: 'confirmed', label: 'Confirmed' },
    { key: 'cancelled', label: 'Cancelled' },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-col items-start justify-between gap-4 border-b border-[#DFE4E1] pb-5 sm:flex-row sm:items-end">
        <div>
          <h1 className="font-display text-3xl font-semibold text-[#161A18]">My Appointments</h1>
          <p className="mt-1.5 text-sm text-[#4B5650]">
            Cancel pending requests or pay securely for confirmed salon visits.
          </p>
        </div>
        <div
          className="inline-flex items-center gap-1 rounded border border-[#DFE4E1] bg-[#F1F3F2] p-1"
          role="tablist"
          aria-label="Filter appointments by status"
        >
          {tabs.map((tab) => (
            <button
              key={tab.key}
              type="button"
              role="tab"
              aria-selected={filter === tab.key}
              onClick={() => setFilter(tab.key)}
              className={`whitespace-nowrap rounded px-3 py-1.5 text-xs font-medium transition-colors ${
                filter === tab.key
                  ? 'bg-white text-[#161A18] shadow-xs'
                  : 'text-[#4B5650] hover:text-[#161A18]'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {error && (
        <div className="rounded-md border border-[#F0C7CF] bg-[#FCECEC] p-4 text-sm text-[#881337]">
          {error}{' '}
          <button type="button" onClick={loadAppointments} className="ml-2 underline">
            Retry
          </button>
        </div>
      )}

      <div className="overflow-x-auto rounded-md border border-[#DFE4E1] bg-white">
        <table className="w-full min-w-[880px] border-collapse text-left text-sm">
          <thead>
            <tr className="border-b border-[#DFE4E1] bg-[#F7F9F8] text-xs font-medium text-[#4B5650]">
              <th className="px-4 py-3">Service</th>
              <th className="px-4 py-3">Appointment</th>
              <th className="px-4 py-3 text-right">Price</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3">Payment</th>
              <th className="px-4 py-3">Requested</th>
              <th className="px-4 py-3 text-right">Actions</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <TableRowsSkeleton rows={5} cols={7} />
            ) : appointments.length > 0 ? (
              appointments.map((appt) => {
                const canCancel = appt.status === 'pending';
                const canPay = appt.status === 'confirmed' && appt.paymentStatus === 'unpaid';
                return (
                  <tr
                    key={appt._id}
                    className="border-b border-[#ECEFED] transition-colors last:border-b-0 hover:bg-[#FAFBFB]"
                  >
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-3">
                        <div className="h-11 w-14 shrink-0 overflow-hidden rounded border border-[#ECEFED]">
                          <ServiceMedia
                            src={appt.service?.image || ''}
                            alt={appt.service?.serviceName || 'Service'}
                            category={appt.service?.category}
                          />
                        </div>
                        <div className="min-w-0">
                          <p className="max-w-[200px] truncate font-medium text-[#161A18]">
                            {appt.service?.serviceName || 'Removed Service'}
                          </p>
                          <p className="truncate text-xs text-[#69746E]">
                            {appt.service?.category || '—'}
                          </p>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <p className="font-mono-num text-xs font-medium text-[#161A18]">
                        {formatDate(appt.appointmentDate)}
                      </p>
                      <p className="font-mono-num text-xs text-[#69746E]">{appt.timeSlot}</p>
                    </td>
                    <td className="font-mono-num px-4 py-3 text-right font-medium text-[#161A18]">
                      {formatCurrency(appt.servicePrice)}
                    </td>
                    <td className="px-4 py-3">
                      <StatusTag status={appt.status} />
                    </td>
                    <td className="px-4 py-3">
                      <StatusTag status={appt.paymentStatus} />
                    </td>
                    <td className="font-mono-num px-4 py-3 text-xs text-[#69746E]">
                      {formatDate(appt.createdAt)}
                    </td>
                    <td className="px-4 py-3 text-right">
                      <div className="inline-flex items-center justify-end gap-2">
                        <button
                          type="button"
                          onClick={() => setSelected(appt)}
                          className="whitespace-nowrap rounded border border-[#DFE4E1] bg-white px-2.5 py-1.5 text-xs font-medium text-[#161A18] transition-colors hover:bg-[#F1F3F2]"
                        >
                          Details
                        </button>
                        {canPay && (
                          <button
                            type="button"
                            disabled={payingId === appt._id}
                            onClick={() => handlePayNow(appt)}
                            className="whitespace-nowrap rounded bg-[#1C3D31] px-3 py-1.5 text-xs font-medium text-white transition-colors hover:bg-[#142D24] disabled:opacity-60"
                          >
                            {payingId === appt._id ? 'Opening…' : 'Pay Now'}
                          </button>
                        )}
                        {canCancel && (
                          <button
                            type="button"
                            onClick={() => setCancelTarget(appt)}
                            className="whitespace-nowrap rounded border border-[#F0C7CF] bg-white px-2.5 py-1.5 text-xs font-medium text-[#881337] transition-colors hover:bg-[#FCECEC]"
                          >
                            Cancel
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })
            ) : (
              <tr>
                <td colSpan={7} className="px-4 py-14 text-center">
                  <p className="text-sm text-[#4B5650]">
                    No {filter === 'all' ? '' : `${filter} `}appointments found.
                  </p>
                  <Link
                    to="/services"
                    className="mt-4 inline-block rounded bg-[#1C3D31] px-4 py-2 text-xs font-medium text-white hover:bg-[#142D24]"
                  >
                    Browse Services
                  </Link>
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {/* Details Modal */}
      <Modal
        open={Boolean(selected)}
        onClose={() => setSelected(null)}
        title="Appointment Details"
      >
        {selected && (
          <div className="space-y-5 text-sm">
            <div className="flex items-center gap-4">
              <div className="h-16 w-20 shrink-0 overflow-hidden rounded border border-[#DFE4E1]">
                <ServiceMedia
                  src={selected.service?.image || ''}
                  alt={selected.service?.serviceName || 'Service'}
                  category={selected.service?.category}
                />
              </div>
              <div>
                <p className="text-xs text-[#69746E]">{selected.service?.category || '—'}</p>
                <h3 className="text-base font-semibold text-[#161A18]">
                  {selected.service?.serviceName || 'Removed Service'}
                </h3>
                {selected.service?.duration && (
                  <p className="font-mono-num text-xs text-[#69746E]">
                    {formatDuration(selected.service.duration)}
                  </p>
                )}
              </div>
            </div>

            <dl className="grid grid-cols-2 gap-4 border-y border-[#ECEFED] py-4">
              <div>
                <dt className="text-xs text-[#69746E]">Appointment Date</dt>
                <dd className="font-mono-num mt-1 font-medium text-[#161A18]">
                  {formatDate(selected.appointmentDate)}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-[#69746E]">Time Slot</dt>
                <dd className="font-mono-num mt-1 font-medium text-[#161A18]">
                  {selected.timeSlot}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-[#69746E]">Service Price</dt>
                <dd className="font-mono-num mt-1 font-medium text-[#161A18]">
                  {formatCurrency(selected.servicePrice)}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-[#69746E]">Requested On</dt>
                <dd className="font-mono-num mt-1 font-medium text-[#161A18]">
                  {formatDate(selected.createdAt)}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-[#69746E]">Appointment Status</dt>
                <dd className="mt-1.5">
                  <StatusTag status={selected.status} />
                </dd>
              </div>
              <div>
                <dt className="text-xs text-[#69746E]">Payment Status</dt>
                <dd className="mt-1.5">
                  <StatusTag status={selected.paymentStatus} />
                </dd>
              </div>
            </dl>

            <div>
              <p className="text-xs text-[#69746E]">Your Message</p>
              <p className="mt-1 leading-relaxed text-[#161A18]">
                {selected.message || 'No additional notes provided.'}
              </p>
            </div>

            <div className="flex items-center justify-end gap-3 pt-2">
              {selected.status === 'pending' && (
                <button
                  type="button"
                  onClick={() => setCancelTarget(selected)}
                  className="rounded border border-[#F0C7CF] px-4 py-2 text-xs font-medium text-[#881337] hover:bg-[#FCECEC]"
                >
                  Cancel Request
                </button>
              )}
              {selected.status === 'confirmed' && selected.paymentStatus === 'unpaid' && (
                <button
                  type="button"
                  disabled={payingId === selected._id}
                  onClick={() => handlePayNow(selected)}
                  className="rounded bg-[#1C3D31] px-4 py-2 text-xs font-medium text-white hover:bg-[#142D24] disabled:opacity-60"
                >
                  {payingId === selected._id ? 'Opening checkout…' : 'Pay Now'}
                </button>
              )}
              <button
                type="button"
                onClick={() => setSelected(null)}
                className="rounded border border-[#DFE4E1] px-4 py-2 text-xs font-medium text-[#161A18] hover:bg-[#F1F3F2]"
              >
                Close
              </button>
            </div>
          </div>
        )}
      </Modal>

      {/* Cancel Confirm Dialog */}
      <ConfirmDialog
        open={Boolean(cancelTarget)}
        onClose={() => setCancelTarget(null)}
        onConfirm={handleConfirmCancel}
        busy={cancelling}
        tone="danger"
        title="Cancel appointment request?"
        message={
          cancelTarget
            ? `This will cancel your pending request for ${
                cancelTarget.service?.serviceName || 'this service'
              } on ${formatDate(cancelTarget.appointmentDate)} at ${cancelTarget.timeSlot}.`
            : ''
        }
        confirmLabel="Cancel Request"
        cancelLabel="Keep Request"
      />
    </div>
  );
}
