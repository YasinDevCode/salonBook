import { useCallback, useEffect, useState } from 'react';
import { Copy } from 'lucide-react';
import {
  formatCurrency,
  formatDate,
  shortenSessionId,
  type PopulatedTransaction,
} from '../../shared/types';
import { apiRequest } from '../../lib/api';
import { useToast } from '../../context/ToastContext';
import { StatusTag } from '../../components/StatusTag';
import { TableRowsSkeleton } from '../../components/LoadingSkeleton';

export function AdminTransactionsPage() {
  const toast = useToast();
  const [transactions, setTransactions] = useState<PopulatedTransaction[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadTransactions = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const data = await apiRequest<{ transactions: PopulatedTransaction[] }>(
        '/api/admin/transactions'
      );
      setTransactions(data.transactions);
    } catch (err) {
      setError((err as Error).message || 'Unable to load payment transactions.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadTransactions();
  }, [loadTransactions]);

  const handleCopy = async (sessionId: string) => {
    try {
      await navigator.clipboard.writeText(sessionId);
      toast.success('Stripe session ID copied.');
    } catch {
      toast.error('Could not copy to clipboard.');
    }
  };

  const totalPaid = transactions
    .filter((t) => t.status === 'paid')
    .reduce((sum, t) => sum + t.amount, 0);

  return (
    <div className="space-y-6">
      <div className="flex flex-col items-start justify-between gap-4 border-b border-[#DFE4E1] pb-5 sm:flex-row sm:items-end">
        <div>
          <h1 className="font-display text-3xl font-semibold text-[#161A18]">Transactions</h1>
          <p className="mt-1.5 text-sm text-[#4B5650]">
            Read-only ledger populated exclusively from verified Stripe webhook events. Records
            cannot be edited manually.
          </p>
        </div>
        <div className="text-left sm:text-right">
          <p className="text-xs text-[#69746E]">Verified Paid Volume</p>
          <p className="font-mono-num text-xl font-medium text-[#161A18]">
            {loading ? '—' : formatCurrency(totalPaid)}
          </p>
        </div>
      </div>

      {error && (
        <div className="rounded-md border border-[#F0C7CF] bg-[#FCECEC] p-4 text-sm text-[#881337]">
          {error}{' '}
          <button type="button" onClick={loadTransactions} className="ml-2 underline">
            Retry
          </button>
        </div>
      )}

      <div className="overflow-x-auto rounded-md border border-[#DFE4E1] bg-white">
        <table className="w-full min-w-[920px] border-collapse text-left text-sm">
          <thead>
            <tr className="border-b border-[#DFE4E1] bg-[#F7F9F8] text-xs font-medium text-[#4B5650]">
              <th className="px-4 py-3">Customer</th>
              <th className="px-4 py-3">Related Service</th>
              <th className="px-4 py-3">Appointment Date</th>
              <th className="px-4 py-3 text-right">Amount</th>
              <th className="px-4 py-3">Currency</th>
              <th className="px-4 py-3">Stripe Session</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3">Transaction Date</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <TableRowsSkeleton rows={5} cols={8} />
            ) : transactions.length > 0 ? (
              transactions.map((tx) => (
                <tr
                  key={tx._id}
                  className="border-b border-[#ECEFED] transition-colors last:border-b-0 hover:bg-[#FAFBFB]"
                >
                  <td className="px-4 py-3">
                    <p className="font-medium text-[#161A18]">{tx.customer?.name || 'Unknown'}</p>
                    <p className="text-xs text-[#69746E]">{tx.customer?.email || '—'}</p>
                  </td>
                  <td className="px-4 py-3 text-[#161A18]">
                    {tx.appointment?.serviceName || '—'}
                  </td>
                  <td className="font-mono-num px-4 py-3 text-xs text-[#4B5650]">
                    {tx.appointment ? formatDate(tx.appointment.appointmentDate) : '—'}
                  </td>
                  <td className="font-mono-num px-4 py-3 text-right font-medium text-[#161A18]">
                    {formatCurrency(tx.amount, tx.currency)}
                  </td>
                  <td className="font-mono-num px-4 py-3 text-xs text-[#4B5650]">{tx.currency}</td>
                  <td className="px-4 py-3">
                    <button
                      type="button"
                      onClick={() => handleCopy(tx.stripeSessionId)}
                      title={tx.stripeSessionId}
                      className="inline-flex items-center gap-1.5 rounded px-1.5 py-1 font-mono-num text-xs text-[#4B5650] transition-colors hover:bg-[#F1F3F2] hover:text-[#161A18]"
                    >
                      <span>{shortenSessionId(tx.stripeSessionId)}</span>
                      <Copy className="h-3 w-3" aria-hidden="true" />
                    </button>
                  </td>
                  <td className="px-4 py-3">
                    <StatusTag status={tx.status} />
                  </td>
                  <td className="font-mono-num px-4 py-3 text-xs text-[#69746E]">
                    {formatDate(tx.createdAt)}
                  </td>
                </tr>
              ))
            ) : (
              <tr>
                <td colSpan={8} className="px-4 py-12 text-center text-sm text-[#4B5650]">
                  No payment transactions have been recorded yet.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
