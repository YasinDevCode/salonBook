import { useCallback, useEffect, useState } from 'react';
import { formatDate, type PublicUser } from '../../shared/types';
import { apiRequest } from '../../lib/api';
import { useToast } from '../../context/ToastContext';
import { UserAvatar } from '../../components/UserAvatar';
import { StatusTag } from '../../components/StatusTag';
import { Modal } from '../../components/Modal';
import { ConfirmDialog } from '../../components/ConfirmDialog';
import { TableRowsSkeleton } from '../../components/LoadingSkeleton';

interface CustomerRow extends PublicUser {
  appointmentCount: number;
}

export function AdminUsersPage() {
  const toast = useToast();
  const [users, setUsers] = useState<CustomerRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [selected, setSelected] = useState<CustomerRow | null>(null);
  const [toggleTarget, setToggleTarget] = useState<CustomerRow | null>(null);
  const [updating, setUpdating] = useState(false);

  const loadUsers = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const data = await apiRequest<{ users: CustomerRow[] }>('/api/admin/users');
      setUsers(data.users);
    } catch (err) {
      setError((err as Error).message || 'Unable to load registered customers.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadUsers();
  }, [loadUsers]);

  const handleToggleBlock = async () => {
    if (!toggleTarget) return;
    setUpdating(true);
    const nextBlocked = !toggleTarget.isBlocked;
    try {
      const res = await apiRequest<{ user: PublicUser; message: string }>(
        `/api/admin/users/${toggleTarget._id}/block`,
        { method: 'PATCH', body: { isBlocked: nextBlocked } }
      );
      setUsers((prev) =>
        prev.map((u) => (u._id === toggleTarget._id ? { ...u, isBlocked: res.user.isBlocked } : u))
      );
      if (selected?._id === toggleTarget._id) {
        setSelected({ ...selected, isBlocked: res.user.isBlocked });
      }
      toast.success(res.message);
      setToggleTarget(null);
    } catch (err) {
      toast.error((err as Error).message || 'Unable to update user status.');
    } finally {
      setUpdating(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="border-b border-[#DFE4E1] pb-5">
        <h1 className="font-display text-3xl font-semibold text-[#161A18]">Manage Users</h1>
        <p className="mt-1.5 text-sm text-[#4B5650]">
          Review registered customers. Blocked accounts are immediately denied access to protected
          booking and dashboard features.
        </p>
      </div>

      {error && (
        <div className="rounded-md border border-[#F0C7CF] bg-[#FCECEC] p-4 text-sm text-[#881337]">
          {error}{' '}
          <button type="button" onClick={loadUsers} className="ml-2 underline">
            Retry
          </button>
        </div>
      )}

      <div className="overflow-x-auto rounded-md border border-[#DFE4E1] bg-white">
        <table className="w-full min-w-[760px] border-collapse text-left text-sm">
          <thead>
            <tr className="border-b border-[#DFE4E1] bg-[#F7F9F8] text-xs font-medium text-[#4B5650]">
              <th className="px-4 py-3">Customer</th>
              <th className="px-4 py-3">Phone</th>
              <th className="px-4 py-3 text-right">Appointments</th>
              <th className="px-4 py-3">Joined</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3 text-right">Actions</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <TableRowsSkeleton rows={5} cols={6} />
            ) : users.length > 0 ? (
              users.map((customer) => (
                <tr
                  key={customer._id}
                  className="border-b border-[#ECEFED] transition-colors last:border-b-0 hover:bg-[#FAFBFB]"
                >
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-3">
                      <UserAvatar name={customer.name} image={customer.image} size="sm" />
                      <div className="min-w-0">
                        <p className="truncate font-medium text-[#161A18]">{customer.name}</p>
                        <p className="truncate text-xs text-[#69746E]">{customer.email}</p>
                      </div>
                    </div>
                  </td>
                  <td className="font-mono-num px-4 py-3 text-xs text-[#4B5650]">
                    {customer.phone || '—'}
                  </td>
                  <td className="font-mono-num px-4 py-3 text-right text-[#161A18]">
                    {customer.appointmentCount}
                  </td>
                  <td className="font-mono-num px-4 py-3 text-xs text-[#69746E]">
                    {formatDate(customer.createdAt)}
                  </td>
                  <td className="px-4 py-3">
                    <StatusTag status={customer.isBlocked ? 'blocked' : 'active'} />
                  </td>
                  <td className="px-4 py-3 text-right">
                    <div className="inline-flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => setSelected(customer)}
                        className="rounded border border-[#DFE4E1] bg-white px-2.5 py-1.5 text-xs font-medium text-[#161A18] hover:bg-[#F1F3F2]"
                      >
                        Details
                      </button>
                      <button
                        type="button"
                        onClick={() => setToggleTarget(customer)}
                        className={`rounded border px-2.5 py-1.5 text-xs font-medium transition-colors ${
                          customer.isBlocked
                            ? 'border-[#C6E0CE] bg-[#E9F3EC] text-[#14532D] hover:bg-[#DCECE1]'
                            : 'border-[#F0C7CF] bg-white text-[#881337] hover:bg-[#FCECEC]'
                        }`}
                      >
                        {customer.isBlocked ? 'Unblock' : 'Block'}
                      </button>
                    </div>
                  </td>
                </tr>
              ))
            ) : (
              <tr>
                <td colSpan={6} className="px-4 py-12 text-center text-sm text-[#4B5650]">
                  No registered customers yet.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      <Modal open={Boolean(selected)} onClose={() => setSelected(null)} title="Customer Details">
        {selected && (
          <div className="space-y-5 text-sm">
            <div className="flex items-center gap-4 border-b border-[#ECEFED] pb-4">
              <UserAvatar name={selected.name} image={selected.image} size="xl" />
              <div>
                <h3 className="text-base font-semibold text-[#161A18]">{selected.name}</h3>
                <p className="text-xs text-[#69746E]">{selected.email}</p>
                <div className="mt-2">
                  <StatusTag status={selected.isBlocked ? 'blocked' : 'active'} />
                </div>
              </div>
            </div>
            <dl className="grid grid-cols-2 gap-4">
              <div>
                <dt className="text-xs text-[#69746E]">Phone</dt>
                <dd className="font-mono-num mt-1 text-[#161A18]">{selected.phone || '—'}</dd>
              </div>
              <div>
                <dt className="text-xs text-[#69746E]">Role</dt>
                <dd className="mt-1 capitalize text-[#161A18]">{selected.role}</dd>
              </div>
              <div>
                <dt className="text-xs text-[#69746E]">Total Appointments</dt>
                <dd className="font-mono-num mt-1 text-[#161A18]">{selected.appointmentCount}</dd>
              </div>
              <div>
                <dt className="text-xs text-[#69746E]">Registered</dt>
                <dd className="font-mono-num mt-1 text-[#161A18]">
                  {formatDate(selected.createdAt)}
                </dd>
              </div>
            </dl>
            <div className="flex items-center justify-end gap-2 border-t border-[#ECEFED] pt-4">
              <button
                type="button"
                onClick={() => setToggleTarget(selected)}
                className={`rounded border px-4 py-2 text-xs font-medium ${
                  selected.isBlocked
                    ? 'border-[#C6E0CE] bg-[#E9F3EC] text-[#14532D]'
                    : 'border-[#F0C7CF] text-[#881337] hover:bg-[#FCECEC]'
                }`}
              >
                {selected.isBlocked ? 'Unblock Customer' : 'Block Customer'}
              </button>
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

      <ConfirmDialog
        open={Boolean(toggleTarget)}
        onClose={() => setToggleTarget(null)}
        onConfirm={handleToggleBlock}
        busy={updating}
        tone={toggleTarget?.isBlocked ? 'primary' : 'danger'}
        title={toggleTarget?.isBlocked ? 'Unblock customer?' : 'Block customer?'}
        message={
          toggleTarget
            ? toggleTarget.isBlocked
              ? `Restore ${toggleTarget.name}'s access to sign in, book appointments, and view their dashboard.`
              : `${toggleTarget.name} will be blocked from signing in, requesting appointments, or accessing protected features.`
            : ''
        }
        confirmLabel={toggleTarget?.isBlocked ? 'Unblock' : 'Block User'}
      />
    </div>
  );
}
