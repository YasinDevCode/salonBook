import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import {
  formatCurrency,
  formatDate,
  type CustomerDashboardStats,
} from '../../shared/types';
import { apiRequest } from '../../lib/api';
import { useAuth } from '../../context/AuthContext';
import { StatusTag } from '../../components/StatusTag';
import { ServiceMedia } from '../../components/ServiceMedia';
import { TableRowsSkeleton } from '../../components/LoadingSkeleton';

export function CustomerOverviewPage() {
  const { user } = useAuth();
  const [stats, setStats] = useState<CustomerDashboardStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = async () => {
    setLoading(true);
    setError('');
    try {
      const data = await apiRequest<CustomerDashboardStats>('/api/customer/dashboard');
      setStats(data);
    } catch (err) {
      setError((err as Error).message || 'Unable to load dashboard overview.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void load();
  }, []);

  const kpis = [
    { label: 'Total Requests', value: stats?.totalRequests ?? 0 },
    { label: 'Pending', value: stats?.pending ?? 0 },
    { label: 'Confirmed', value: stats?.confirmed ?? 0 },
    { label: 'Cancelled', value: stats?.cancelled ?? 0 },
  ];

  return (
    <div className="space-y-8">
      <div className="border-b border-[#DFE4E1] pb-5">
        <h1 className="font-display text-3xl font-semibold text-[#161A18]">
          Welcome, {user?.name}
        </h1>
        <p className="mt-1.5 text-sm text-[#4B5650]">
          Track your appointment requests, studio confirmations, and upcoming payments.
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

      {/* KPI Grid */}
      <div className="grid grid-cols-2 divide-y divide-[#DFE4E1] overflow-hidden rounded-md border border-[#DFE4E1] bg-white lg:grid-cols-4 lg:divide-x lg:divide-y-0">
        {kpis.map((item) => (
          <div key={item.label} className="p-5 sm:p-6">
            <p className="text-xs font-medium text-[#69746E]">{item.label}</p>
            <p className="font-mono-num mt-2 text-3xl font-medium text-[#161A18]">
              {loading ? '—' : item.value}
            </p>
          </div>
        ))}
      </div>

      {/* Recent Appointments */}
      <section>
        <div className="flex items-center justify-between gap-4">
          <h2 className="text-base font-semibold text-[#161A18]">Recent Appointments</h2>
          <Link
            to="/dashboard/customer/appointments"
            className="inline-flex items-center gap-1 text-sm font-medium text-[#1C3D31] hover:text-[#142D24]"
          >
            View all
            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </Link>
        </div>

        <div className="mt-4 overflow-x-auto rounded-md border border-[#DFE4E1] bg-white">
          <table className="w-full min-w-[680px] border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-[#DFE4E1] bg-[#F7F9F8] text-xs font-medium text-[#4B5650]">
                <th className="px-4 py-3">Service</th>
                <th className="px-4 py-3">Date & Time</th>
                <th className="px-4 py-3 text-right">Price</th>
                <th className="px-4 py-3">Appointment</th>
                <th className="px-4 py-3">Payment</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <TableRowsSkeleton rows={3} cols={5} />
              ) : stats && stats.recentAppointments.length > 0 ? (
                stats.recentAppointments.map((appt) => (
                  <tr key={appt._id} className="border-b border-[#ECEFED] last:border-b-0">
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-3">
                        <div className="h-10 w-12 shrink-0 overflow-hidden rounded border border-[#ECEFED]">
                          <ServiceMedia
                            src={appt.service?.image || ''}
                            alt={appt.service?.serviceName || 'Service'}
                            category={appt.service?.category}
                          />
                        </div>
                        <div className="min-w-0">
                          <p className="truncate font-medium text-[#161A18]">
                            {appt.service?.serviceName || 'Removed Service'}
                          </p>
                          <p className="truncate text-xs text-[#69746E]">
                            {appt.service?.category || '—'}
                          </p>
                        </div>
                      </div>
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
                  <td colSpan={5} className="px-4 py-12 text-center">
                    <p className="text-sm text-[#4B5650]">
                      You have not submitted any appointment requests yet.
                    </p>
                    <Link
                      to="/services"
                      className="mt-4 inline-block rounded bg-[#1C3D31] px-4 py-2 text-xs font-medium text-white hover:bg-[#142D24]"
                    >
                      Explore Salon Services
                    </Link>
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
