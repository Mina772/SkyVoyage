import { useState } from 'react';
import { useApi } from '../../hooks/useApi.js';
import { useSeo } from '../../hooks/useSeo.js';
import { AdminHeader, DataTable } from '../../components/admin/index.jsx';
import { Badge } from '../../components/ui/index.jsx';
import { formatMoney, formatDateTime } from '../../utils/format.js';

const STATUSES = ['pending', 'processing', 'paid', 'failed', 'cancelled', 'refunded', 'partially_refunded'];

export default function AdminPayments() {
  useSeo({ title: 'Payments' });
  const [status, setStatus] = useState('');
  const [page, setPage] = useState(1);

  const params = { page, limit: 20 };
  if (status) params.status = status;

  const { data: payments, meta, loading, error, refetch } = useApi('/payments/admin/all', { params });

  const columns = [
    { key: 'createdAt', header: 'Date', render: (p) => formatDateTime(p.createdAt) },
    {
      key: 'booking',
      header: 'Booking',
      render: (p) => <span className="font-medium text-slate-800">{p.booking?.reference || '—'}</span>,
    },
    {
      key: 'customer',
      header: 'Customer',
      render: (p) => (
        <div>
          <p className="font-medium text-slate-800">{p.user?.firstName} {p.user?.lastName}</p>
          <p className="text-xs text-slate-500">{p.user?.email}</p>
        </div>
      ),
    },
    { key: 'amount', header: 'Amount', render: (p) => <span className="font-medium">{formatMoney(p.amount, p.currency)}</span> },
    {
      key: 'method',
      header: 'Method',
      render: (p) => (p.cardBrand ? `${p.cardBrand} •••• ${p.cardLast4}` : 'Paymob'),
    },
    {
      key: 'transaction',
      header: 'Transaction',
      render: (p) => <span className="font-mono text-xs text-slate-500">{p.paymobTransactionId || '—'}</span>,
    },
    {
      key: 'refunded',
      header: 'Refunded',
      render: (p) => (p.refundedAmount > 0 ? formatMoney(p.refundedAmount, p.currency) : '—'),
    },
    { key: 'status', header: 'Status', render: (p) => <Badge status={p.status} /> },
  ];

  return (
    <div>
      <AdminHeader
        title="Payments"
        subtitle={meta ? `${meta.total} transactions` : undefined}
        actions={
          <>
            <label htmlFor="payment-status-filter" className="sr-only">Filter by status</label>
            <select id="payment-status-filter" className="input w-auto" value={status} onChange={(e) => { setStatus(e.target.value); setPage(1); }}>
              <option value="">All statuses</option>
              {STATUSES.map((s) => (
                <option key={s} value={s}>{s.replaceAll('_', ' ')}</option>
              ))}
            </select>
          </>
        }
      />

      <DataTable
        columns={columns}
        rows={payments}
        loading={loading}
        error={error}
        onRetry={refetch}
        meta={meta}
        onPage={setPage}
        emptyTitle="No payments match your filters"
      />
    </div>
  );
}
