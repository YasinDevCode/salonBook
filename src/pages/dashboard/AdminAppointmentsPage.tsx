import { useCallback, useEffect, useState } from 'react';
import {
  formatCurrency,
  formatDate,
  formatDuration,
  type PopulatedAppointment,
} from '../../shared/types';
import { apiRequest } from '../../lib/api';
import { useToast } from '../../context/ToastContext';
import { StatusTag } from '../../components/StatusTag';
import { UserAvatar } from '../../components/UserAvatar';
import { Modal } from '../../components/Modal';
import { ConfirmDialog } from '../../components/ConfirmDialog';
import { TableRowsSkeleton } from '../../components/LoadingSkeleton';

type FilterTab = 'all' | 'pending' | 'confirmed' | 'cancelled';

export function AdminAppointmentsPage() {
  const toast = useToast();
  const [filter, setFilter] = useState<FilterTab>('all');
  const [appointments, setAppointments] = useState<PopulatedAppointment[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [selected, setSelected] = useState<PopulatedAppointment | null>(null);
  const [actionTarget, setActionTarget] = useState<{
    appointment: PopulatedAppointment;
    nextStatus: 'confirmed' | 'cancelled';
  } | null>(null);
  const [updating, setUpdating] = useState(false);

  const loadAppointments = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const qs = filter === 'all' ? '' : `?status=${filter}`;
      const data = await apiRequest<{ appointments: PopulatedAppointment[] }>(
        `/api/admin/appointments${qs}`
      );
      setAppointments(data.appointments);
    } catch (err) {
      setError((err as Error).message || 'Unable to load appointments.');
    } finally {
      setLoading(false);
    }
  }, [filter]);

  useEffect(() => {
    void loadAppointments();
  }, [loadAppointments]);

  const handleConfirmAction = async () => {
    if (!actionTarget) return;
    setUpdating(true);
    try {
      const res = await apiRequest<{ appointment: PopulatedAppointment; message: string }>(
        `/api/admin/appointments/${actionTarget.appointment._id}/status`,
        { method: 'PATCH', body: { status: actionTarget.nextStatus } }
      );
      toast.success(res.message);
      if (selected?._id === actionTarget.appointment._id) {
        setSelected(res.appointment);
      }
      setActionTarget(null);
      await loadAppointments();
    } catch (err) {
      toast.error((err as Error).message || 'Failed to update appointment.');
    } finally {
      setUpdating(false);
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
          <h1 className="font-display text-3xl font-semibold text-[#161A18]">
            Manage Appointments
          </h1>
          <p className="mt-1.5 text-sm text-[#4B5650]">
            Confirm pending requests to unlock customer Stripe checkout, or cancel open bookings.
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
        <table className="w-full min-w-[1000px] border-collapse text-left text-sm">
          <thead>
            <tr className="border-b border-[#DFE4E1] bg-[#F7F9F8] text-xs font-medium text-[#4B5650]">
              <th className="px-4 py-3">Customer</th>
              <th className="px-4 py-3">Service</th>
              <th className="px-4 py-3">Date & Time</th>
              <th className="px-4 py-3 text-right">Price</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3">Payment</th>
              <th className="px-4 py-3">Requested</th>
              <th className="px-4 py-3 text-right">Actions</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <TableRowsSkeleton rows={5} cols={8} />
            ) : appointments.length > 0 ? (
              appointments.map((appt) => {
                const canConfirm = appt.status === 'pending';
                const canCancel = appt.status !== 'cancelled' && appt.paymentStatus !== 'paid';
                return (
                  <tr
                    key={appt._id}
                    className="border-b border-[#ECEFED] transition-colors last:border-b-0 hover:bg-[#FAFBFB]"
                  >
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2.5">
                        <UserAvatar
                          name={appt.customer?.name || 'Customer'}
                          image={appt.customer?.image}
                          size="sm"
                        />
                        <div className="min-w-0">
                          <p className="max-w-[150px] truncate font-medium text-[#161A18]">
                            {appt.customer?.name || 'Unknown'}
                          </p>
                          <p className="max-w-[160px] truncate text-xs text-[#69746E]">
                            {appt.customer?.email || '—'}
                          </p>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <p className="max-w-[180px] truncate font-medium text-[#161A18]">
                        {appt.service?.serviceName || 'Removed Service'}
                      </p>
                      <p className="max-w-[180px] truncate text-xs text-[#69746E]">
                        {appt.message ? `Note: ${appt.message}` : appt.service?.category || '—'}
                      </p>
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
                      <div className="inline-flex items-center justify-end gap-1.5">
                        <button
                          type="button"
                          onClick={() => setSelected(appt)}
                          className="whitespace-nowrap rounded border border-[#DFE4E1] bg-white px-2.5 py-1.5 text-xs font-medium text-[#161A18] hover:bg-[#F1F3F2]"
                        >
                          Details
                        </button>
                        {canConfirm && (
                          <button
                            type="button"
                            onClick={() =>
                              setActionTarget({ appointment: appt, nextStatus: 'confirmed' })
                            }
                            className="whitespace-nowrap rounded bg-[#1C3D31] px-2.5 py-1.5 text-xs font-medium text-white hover:bg-[#142D24]"
                          >
                            Confirm
                          </button>
                        )}
                        {canCancel && (
                          <button
                            type="button"
                            onClick={() =>
                              setActionTarget({ appointment: appt, nextStatus: 'cancelled' })
                            }
                            className="whitespace-nowrap rounded border border-[#F0C7CF] bg-white px-2.5 py-1.5 text-xs font-medium text-[#881337] hover:bg-[#FCECEC]"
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
                <td colSpan={8} className="px-4 py-12 text-center text-sm text-[#4B5650]">
                  No {filter === 'all' ? '' : `${filter} `}appointment requests found.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {/* Appointment Detail Modal */}
      <Modal
        open={Boolean(selected)}
        onClose={() => setSelected(null)}
        title="Appointment Record"
      >
        {selected && (
          <div className="space-y-5 text-sm">
            <div className="flex items-center gap-3 border-b border-[#ECEFED] pb-4">
              <UserAvatar
                name={selected.customer?.name || 'Customer'}
                image={selected.customer?.image}
                size="lg"
              />
              <div>
                <p className="font-semibold text-[#161A18]">{selected.customer?.name || 'Unknown'}</p>
                <p className="text-xs text-[#69746E]">{selected.customer?.email || '—'}</p>
                {selected.customer?.phone && (
                  <p className="font-mono-num text-xs text-[#69746E]">{selected.customer.phone}</p>
                )}
              </div>
            </div>

            <dl className="grid grid-cols-2 gap-4 border-b border-[#ECEFED] pb-4">
              <div>
                <dt className="text-xs text-[#69746E]">Service</dt>
                <dd className="mt-1 font-medium text-[#161A18]">
                  {selected.service?.serviceName || 'Removed Service'}
                </dd>
                {selected.service?.duration && (
                  <dd className="font-mono-num text-xs text-[#69746E]">
                    {formatDuration(selected.service.duration)}
                  </dd>
                )}
              </div>
              <div>
                <dt className="text-xs text-[#69746E]">Service Price</dt>
                <dd className="font-mono-num mt-1 font-medium text-[#161A18]">
                  {formatCurrency(selected.servicePrice)}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-[#69746E]">Scheduled Date</dt>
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
              <p className="text-xs text-[#69746E]">Customer Message</p>
              <p className="mt-1 leading-relaxed text-[#161A18]">
                {selected.message || 'No message provided.'}
              </p>
            </div>

            <div className="flex items-center justify-end gap-2 pt-2">
              {selected.status === 'pending' && (
                <button
                  type="button"
                  onClick={() =>
                    setActionTarget({ appointment: selected, nextStatus: 'confirmed' })
                  }
                  className="rounded bg-[#1C3D31] px-4 py-2 text-xs font-medium text-white hover:bg-[#142D24]"
                >
                  Confirm Appointment
                </button>
              )}
              {selected.status !== 'cancelled' && selected.paymentStatus !== 'paid' && (
                <button
                  type="button"
                  onClick={() =>
                    setActionTarget({ appointment: selected, nextStatus: 'cancelled' })
                  }
                  className="rounded border border-[#F0C7CF] px-4 py-2 text-xs font-medium text-[#881337] hover:bg-[#FCECEC]"
                >
                  Cancel Appointment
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

      {/* Confirm Status Change Dialog */}
      <ConfirmDialog
        open={Boolean(actionTarget)}
        onClose={() => setActionTarget(null)}
        onConfirm={handleConfirmAction}
        busy={updating}
        tone={actionTarget?.nextStatus === 'cancelled' ? 'danger' : 'primary'}
        title={
          actionTarget?.nextStatus === 'confirmed'
            ? 'Confirm appointment?'
            : 'Cancel appointment?'
        }
        message={
          actionTarget
            ? actionTarget.nextStatus === 'confirmed'
              ? `Confirm ${actionTarget.appointment.customer?.name || 'this customer'}'s booking for ${
                  actionTarget.appointment.service?.serviceName || 'this service'
                } on ${formatDate(actionTarget.appointment.appointmentDate)} at ${
                  actionTarget.appointment.timeSlot
                }? Payment via Stripe will become available immediately.`
              : `Cancel ${actionTarget.appointment.customer?.name || 'this customer'}'s booking for ${
                  actionTarget.appointment.service?.serviceName || 'this service'
                }? This releases the time slot for other guests.`
            : ''
        }
        confirmLabel={actionTarget?.nextStatus === 'confirmed' ? 'Confirm' : 'Cancel Booking'}
      />
    </div>
  );
}
