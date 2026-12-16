import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Plus, Search } from 'lucide-react';
import {
  formatCurrency,
  formatDuration,
  type SalonService,
} from '../../shared/types';
import { apiRequest } from '../../lib/api';
import { useToast } from '../../context/ToastContext';
import { ServiceMedia } from '../../components/ServiceMedia';
import { StatusTag } from '../../components/StatusTag';
import { ConfirmDialog } from '../../components/ConfirmDialog';
import { TableRowsSkeleton } from '../../components/LoadingSkeleton';

export function AdminServicesPage() {
  const toast = useToast();
  const [services, setServices] = useState<SalonService[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'active' | 'inactive'>('all');

  const [togglingId, setTogglingId] = useState<string | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<SalonService | null>(null);
  const [deleting, setDeleting] = useState(false);

  const loadServices = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const data = await apiRequest<{ services: SalonService[] }>('/api/admin/services');
      setServices(data.services);
    } catch (err) {
      setError((err as Error).message || 'Unable to load services.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadServices();
  }, [loadServices]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return services.filter((s) => {
      if (statusFilter !== 'all' && s.status !== statusFilter) return false;
      if (q && !s.serviceName.toLowerCase().includes(q) && !s.category.toLowerCase().includes(q)) {
        return false;
      }
      return true;
    });
  }, [services, search, statusFilter]);

  const handleToggleStatus = async (service: SalonService) => {
    const nextStatus = service.status === 'active' ? 'inactive' : 'active';
    setTogglingId(service._id);
    try {
      const res = await apiRequest<{ service: SalonService; message: string }>(
        `/api/admin/services/${service._id}`,
        { method: 'PATCH', body: { status: nextStatus } }
      );
      setServices((prev) => prev.map((s) => (s._id === service._id ? res.service : s)));
      toast.success(
        nextStatus === 'active'
          ? `"${service.serviceName}" is now active and visible to customers.`
          : `"${service.serviceName}" has been deactivated.`
      );
    } catch (err) {
      toast.error((err as Error).message || 'Failed to update service status.');
    } finally {
      setTogglingId(null);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      const res = await apiRequest<{ message: string }>(
        `/api/admin/services/${deleteTarget._id}`,
        { method: 'DELETE' }
      );
      setServices((prev) => prev.filter((s) => s._id !== deleteTarget._id));
      toast.success(res.message || 'Service deleted.');
      setDeleteTarget(null);
    } catch (err) {
      toast.error((err as Error).message || 'Failed to delete service.');
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col items-start justify-between gap-4 border-b border-[#DFE4E1] pb-5 sm:flex-row sm:items-end">
        <div>
          <h1 className="font-display text-3xl font-semibold text-[#161A18]">Manage Services</h1>
          <p className="mt-1.5 text-sm text-[#4B5650]">
            Only active services appear on the public catalog and accept booking requests.
          </p>
        </div>
        <Link
          to="/dashboard/admin/services/new"
          className="inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded bg-[#1C3D31] px-4 py-2 text-xs font-medium text-white transition-colors hover:bg-[#142D24]"
        >
          <Plus className="h-4 w-4" aria-hidden="true" />
          Add New Service
        </Link>
      </div>

      {/* Filters */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative w-full sm:max-w-xs">
          <Search
            className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#69746E]"
            aria-hidden="true"
          />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by name or category…"
            aria-label="Search salon services"
            className="h-10 w-full rounded border border-[#DFE4E1] bg-white pl-9 pr-3 text-sm text-[#161A18] focus:border-[#1C3D31]"
          />
        </div>
        <div className="inline-flex items-center gap-1 rounded border border-[#DFE4E1] bg-[#F1F3F2] p-1">
          {(['all', 'active', 'inactive'] as const).map((tab) => (
            <button
              key={tab}
              type="button"
              onClick={() => setStatusFilter(tab)}
              className={`rounded px-3 py-1.5 text-xs font-medium capitalize transition-colors ${
                statusFilter === tab
                  ? 'bg-white text-[#161A18] shadow-xs'
                  : 'text-[#4B5650] hover:text-[#161A18]'
              }`}
            >
              {tab}
            </button>
          ))}
        </div>
      </div>

      {error && (
        <div className="rounded-md border border-[#F0C7CF] bg-[#FCECEC] p-4 text-sm text-[#881337]">
          {error}{' '}
          <button type="button" onClick={loadServices} className="ml-2 underline">
            Retry
          </button>
        </div>
      )}

      <div className="overflow-x-auto rounded-md border border-[#DFE4E1] bg-white">
        <table className="w-full min-w-[820px] border-collapse text-left text-sm">
          <thead>
            <tr className="border-b border-[#DFE4E1] bg-[#F7F9F8] text-xs font-medium text-[#4B5650]">
              <th className="px-4 py-3">Service</th>
              <th className="px-4 py-3">Category</th>
              <th className="px-4 py-3 text-right">Price</th>
              <th className="px-4 py-3 text-right">Duration</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3 text-right">Actions</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <TableRowsSkeleton rows={5} cols={6} />
            ) : filtered.length > 0 ? (
              filtered.map((service) => (
                <tr
                  key={service._id}
                  className="border-b border-[#ECEFED] transition-colors last:border-b-0 hover:bg-[#FAFBFB]"
                >
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-3">
                      <div className="h-11 w-14 shrink-0 overflow-hidden rounded border border-[#ECEFED]">
                        <ServiceMedia
                          src={service.image}
                          alt={service.serviceName}
                          category={service.category}
                        />
                      </div>
                      <Link
                        to={`/services/${service._id}`}
                        className="max-w-[230px] truncate font-medium text-[#161A18] hover:text-[#1C3D31] hover:underline"
                      >
                        {service.serviceName}
                      </Link>
                    </div>
                  </td>
                  <td className="px-4 py-3 text-xs text-[#4B5650]">{service.category}</td>
                  <td className="font-mono-num px-4 py-3 text-right font-medium text-[#161A18]">
                    {formatCurrency(service.price)}
                  </td>
                  <td className="font-mono-num px-4 py-3 text-right text-xs text-[#4B5650]">
                    {formatDuration(service.duration)}
                  </td>
                  <td className="px-4 py-3">
                    <StatusTag status={service.status} />
                  </td>
                  <td className="px-4 py-3 text-right">
                    <div className="inline-flex items-center justify-end gap-2">
                      <button
                        type="button"
                        disabled={togglingId === service._id}
                        onClick={() => handleToggleStatus(service)}
                        className="whitespace-nowrap rounded border border-[#DFE4E1] bg-white px-2.5 py-1.5 text-xs font-medium text-[#161A18] transition-colors hover:bg-[#F1F3F2] disabled:opacity-50"
                      >
                        {service.status === 'active' ? 'Deactivate' : 'Activate'}
                      </button>
                      <Link
                        to={`/dashboard/admin/services/${service._id}/edit`}
                        className="whitespace-nowrap rounded border border-[#DFE4E1] bg-white px-2.5 py-1.5 text-xs font-medium text-[#1C3D31] transition-colors hover:bg-[#F1F3F2]"
                      >
                        Edit
                      </Link>
                      <button
                        type="button"
                        onClick={() => setDeleteTarget(service)}
                        className="whitespace-nowrap rounded border border-[#F0C7CF] bg-white px-2.5 py-1.5 text-xs font-medium text-[#881337] transition-colors hover:bg-[#FCECEC]"
                      >
                        Delete
                      </button>
                    </div>
                  </td>
                </tr>
              ))
            ) : (
              <tr>
                <td colSpan={6} className="px-4 py-12 text-center text-sm text-[#4B5650]">
                  No services match the current filter.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
        busy={deleting}
        tone="danger"
        title="Delete salon service?"
        message={
          deleteTarget
            ? `"${deleteTarget.serviceName}" will be permanently removed from the catalog. Existing appointment history will remain preserved.`
            : ''
        }
        confirmLabel="Delete Service"
      />
    </div>
  );
}
