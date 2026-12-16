import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import {
  formatCurrency,
  formatDate,
  type AdminDashboardStats,
} from '../../shared/types';
import { apiRequest } from '../../lib/api';
import { StatusTag } from '../../components/StatusTag';
import { TableRowsSkeleton } from '../../components/LoadingSkeleton';

export function AdminOverviewPage() {
  const [stats, setStats] = useState<AdminDashboardStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = async () => {
    setLoading(true);
    setError('');
    try {
      const data = await apiRequest<AdminDashboardStats>('/api/admin/dashboard');
      setStats(data);
    } catch (err) {
      setError((err as Error).message || 'Unable to load admin overview.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void load();
  }, []);

  const kpis = [
    { label: 'Registered Customers', value: stats?.totalCustomers ?? 0 },
    {
      label: 'Active Services',
      value: stats?.totalActiveServices ?? 0,
      note: stats ? `${stats.totalServices} total` : undefined,
    },
    { label: 'Total Appointments', value: stats?.totalAppointments ?? 0 },
    { label: 'Pending Appointments', value: stats?.pendingAppointments ?? 0 },
    { label: 'Confirmed Appointments', value: stats?.confirmedAppointments ?? 0 },
    {
      label: 'Successful Payments',
      value: stats?.totalSuccessfulPayments ?? 0,
      note: stats ? formatCurrency(stats.totalRevenue) : undefined,
    },
  ];

  return (
    <div className="space-y-8">
      <div className="border-b border-[#DFE4E1] pb-5">
        <h1 className="font-display text-3xl font-semibold text-[#161A18]">Studio Overview</h1>
        <p className="mt-1.5 text-sm text-[#4B5650]">
          Monitor registered customers, active catalog items, appointment queue, and verified
          payments.
        </p>
      </div>

      {error && (
        <div className="rounded-md border border-[#F0C7CF] bg-[#FCECEC] p-4 text-sm text-[#881337]">
          {error}{' '}
          <button type="button" onClick={load} className="ml-2 underline">
            Retry
          </button>
        </div>
      )}

      {/* 6 KPI Grid */}
      <div className="grid grid-cols-2 gap-4 md:grid-cols-3">
        {kpis.map((item) => (
          <div key={item.label} className="rounded-md border border-[#DFE4E1] bg-white p-5 sm:p-6">
            <p className="text-xs font-medium text-[#69746E]">{item.label}</p>
            <div className="mt-2 flex items-baseline justify-between gap-2">
              <p className="font-mono-num text-3xl font-medium text-[#161A18]">
                {loading ? '—' : item.value}
              </p>
              {!loading && item.note && (
                <span className="font-mono-num text-xs text-[#4B5650]">{item.note}</span>
              )}
            </div>
          </div>
        ))}
      </div>

      {/* Recent Appointment Requests */}
      <section>
        <div className="flex items-center justify-between gap-4">
          <h2 className="text-base font-semibold text-[#161A18]">Recent Appointment Requests</h2>
          <Link
            to="/dashboard/admin/appointments"
            className="inline-flex items-center gap-1 text-sm font-medium text-[#1C3D31] hover:text-[#142D24]"
          >
            Manage all
            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </Link>
        </div>

        <div className="mt-4 overflow-x-auto rounded-md border border-[#DFE4E1] bg-white">
          <table className="w-full min-w-[740px] border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-[#DFE4E1] bg-[#F7F9F8] text-xs font-medium text-[#4B5650]">
                <th className="px-4 py-3">Customer</th>
                <th className="px-4 py-3">Service</th>
                <th className="px-4 py-3">Date & Time</th>
                <th className="px-4 py-3 text-right">Amount</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">Payment</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <TableRowsSkeleton rows={4} cols={6} />
              ) : stats && stats.recentAppointments.length > 0 ? (
                stats.recentAppointments.map((appt) => (
                  <tr key={appt._id} className="border-b border-[#ECEFED] last:border-b-0">
                    <td className="px-4 py-3">
                      <p className="font-medium text-[#161A18]">{appt.customer?.name || '—'}</p>
                      <p className="text-xs text-[#69746E]">{appt.customer?.email || ''}</p>
                    </td>
                    <td className="px-4 py-3 text-[#161A18]">
                      {appt.service?.serviceName || 'Removed Service'}
                    </td>
                    <td className="px-4 py-3">
                      <p className="font-mono-num text-xs text-[#161A18]">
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
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={6} className="px-4 py-12 text-center text-sm text-[#4B5650]">
                    No appointment requests have been submitted yet.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
