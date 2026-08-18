import { useState } from 'react';
import { useSelector } from 'react-redux';
import { Eye } from 'lucide-react';
import { useApi, useMutation } from '../../hooks/useApi.js';
import { useSeo } from '../../hooks/useSeo.js';
import { AdminHeader, SearchBox, DataTable } from '../../components/admin/index.jsx';
import { Badge, Modal, ConfirmDialog, Alert, Field, PageSpinner } from '../../components/ui/index.jsx';
import { formatMoney, formatDateTime, cabinLabel } from '../../utils/format.js';

const STATUSES = ['pending_payment', 'confirmed', 'cancelled', 'completed', 'expired', 'refunded'];

function BookingDetailModal({ bookingId, canManage, onChanged }) {
  const { data, loading, error, refetch } = useApi(`/bookings/admin/${bookingId}`);
  const { mutate, loading: acting, error: actionError, setError } = useMutation();
  const [confirming, setConfirming] = useState(false);
  const [refundOpen, setRefundOpen] = useState(false);
  const [refundAmount, setRefundAmount] = useState('');
  const [refundNote, setRefundNote] = useState('');

  if (loading) return <PageSpinner label="Loading booking…" />;
  if (error) return <Alert variant="error">{error}</Alert>;
  if (!data) return null;

  const booking = data.booking || data;
  const payments = data.payments || [];

  const confirm = async () => {
    setError(null);
    const res = await mutate('post', `/bookings/admin/${booking._id}/confirm`);
    setConfirming(false);
    if (res.ok) {
      refetch();
      onChanged();
    }
  };

  const refund = async (e) => {
    e.preventDefault();
    setError(null);
    const res = await mutate('post', `/bookings/admin/${booking._id}/refund`, {
      amount: Number(refundAmount),
      note: refundNote,
    });
    if (res.ok) {
      setRefundOpen(false);
      refetch();
      onChanged();
    }
  };

  return (
    <div className="space-y-6 text-sm">
      {actionError && <Alert variant="error">{actionError}</Alert>}

      <div className="grid grid-cols-2 gap-3 rounded-xl bg-slate-50 p-4">
        <div><span className="text-slate-500">Reference</span><p className="font-semibold">{booking.reference}</p></div>
        <div><span className="text-slate-500">Status</span><p><Badge status={booking.status} /></p></div>
        <div>
          <span className="text-slate-500">Customer</span>
          <p className="font-medium">{booking.user?.firstName} {booking.user?.lastName}</p>
          <p className="text-xs text-slate-500">{booking.contactEmail}</p>
        </div>
        <div>
          <span className="text-slate-500">Flight</span>
          <p className="font-medium">
            {booking.flight?.flightNumber} · {booking.flight?.origin?.iata} → {booking.flight?.destination?.iata}
          </p>
          <p className="text-xs text-slate-500">{formatDateTime(booking.flight?.departureTime)} · {cabinLabel(booking.cabin)}</p>
        </div>
      </div>

      <section>
        <h3 className="mb-2 font-semibold text-slate-900">Passengers</h3>
        <ul className="divide-y divide-slate-100">
          {(booking.passengers || []).map((p, i) => (
            <li key={i} className="flex items-center justify-between py-2">
              <span className="font-medium">{p.firstName} {p.lastName}</span>
              <span className="text-slate-500">Seat {p.seatNumber || '—'}</span>
            </li>
          ))}
        </ul>
      </section>

      <section>
        <h3 className="mb-2 font-semibold text-slate-900">Price</h3>
        <dl className="space-y-1">
          <div className="flex justify-between"><dt className="text-slate-500">Base fare</dt><dd>{formatMoney(booking.price?.baseFare)}</dd></div>
          <div className="flex justify-between"><dt className="text-slate-500">Taxes</dt><dd>{formatMoney(booking.price?.taxes)}</dd></div>
          <div className="flex justify-between"><dt className="text-slate-500">Seats</dt><dd>{formatMoney(booking.price?.seatFees)}</dd></div>
          <div className="flex justify-between"><dt className="text-slate-500">Extras</dt><dd>{formatMoney(booking.price?.extrasTotal)}</dd></div>
          <div className="flex justify-between"><dt className="text-slate-500">Service fee</dt><dd>{formatMoney(booking.price?.serviceFee)}</dd></div>
          {booking.price?.discount > 0 && (
            <div className="flex justify-between text-emerald-600"><dt>Discount</dt><dd>-{formatMoney(booking.price.discount)}</dd></div>
          )}
          <div className="flex justify-between border-t border-slate-200 pt-1 font-semibold">
            <dt>Total</dt><dd>{formatMoney(booking.price?.grandTotal)}</dd>
          </div>
        </dl>
      </section>

      {booking.refund?.status && booking.refund.status !== 'none' && (
        <section className="rounded-xl bg-amber-50 p-4">
          <h3 className="mb-1 font-semibold text-amber-900">Refund</h3>
          <p className="text-amber-800">
            {formatMoney(booking.refund.amount)} · <span className="capitalize">{booking.refund.status}</span>
            {booking.refund.note ? ` · ${booking.refund.note}` : ''}
          </p>
        </section>
      )}

      <section>
        <h3 className="mb-2 font-semibold text-slate-900">Payments</h3>
        {payments.length === 0 ? (
          <p className="text-slate-500">No payment records.</p>
        ) : (
          <ul className="divide-y divide-slate-100">
            {payments.map((p) => (
              <li key={p._id} className="flex items-center justify-between py-2">
                <span className="text-slate-600">{formatDateTime(p.createdAt)}</span>
                <span className="flex items-center gap-3">
                  <span className="font-medium">{formatMoney(p.amount)}</span>
                  <Badge status={p.status} />
                </span>
              </li>
            ))}
          </ul>
        )}
      </section>

      {canManage && (
        <div className="flex flex-wrap gap-3 border-t border-slate-200 pt-4">
          {booking.status === 'pending_payment' && (
            <button type="button" className="btn-primary" onClick={() => setConfirming(true)}>
              Confirm booking manually
            </button>
          )}
          {['confirmed', 'cancelled'].includes(booking.status) && (
            <button
              type="button"
              className="btn-secondary"
              onClick={() => {
                setRefundAmount(String(booking.price?.grandTotal ?? ''));
                setRefundOpen(true);
              }}
            >
              Process refund
            </button>
          )}
        </div>
      )}

      {refundOpen && (
        <form onSubmit={refund} className="space-y-3 rounded-xl border border-slate-200 p-4">
          <Field label={`Refund amount (max ${formatMoney(booking.price?.grandTotal)})`} htmlFor="refund-amount">
            <input
              id="refund-amount"
              type="number"
              min="0.01"
              step="0.01"
              max={booking.price?.grandTotal}
              className="input"
              required
              value={refundAmount}
              onChange={(e) => setRefundAmount(e.target.value)}
            />
          </Field>
          <Field label="Note (optional)" htmlFor="refund-note">
            <input id="refund-note" className="input" maxLength={500} value={refundNote} onChange={(e) => setRefundNote(e.target.value)} />
          </Field>
          <div className="flex gap-2">
            <button type="submit" className="btn-danger" disabled={acting}>
              {acting ? 'Processing…' : 'Refund'}
            </button>
            <button type="button" className="btn-ghost" onClick={() => setRefundOpen(false)}>Cancel</button>
          </div>
        </form>
      )}

      <ConfirmDialog
        open={confirming}
        onClose={() => setConfirming(false)}
        onConfirm={confirm}
        loading={acting}
        title="Confirm booking?"
        message="This bypasses payment and marks the booking as confirmed. Seats will be allocated permanently."
        confirmLabel="Confirm booking"
      />
    </div>
  );
}

export default function AdminBookings() {
  useSeo({ title: 'Manage bookings' });
  const me = useSelector((s) => s.auth.user);
  const canManage = ['manager', 'admin', 'superadmin'].includes(me?.role);

  const [q, setQ] = useState('');
  const [status, setStatus] = useState('');
  const [page, setPage] = useState(1);
  const [viewing, setViewing] = useState(null);

  const params = { page, limit: 15 };
  if (q) params.q = q;
  if (status) params.status = status;

  const { data: bookings, meta, loading, error, refetch } = useApi('/bookings/admin/all', { params });

  const columns = [
    { key: 'reference', header: 'Reference', render: (b) => <span className="font-semibold text-slate-800">{b.reference}</span> },
    {
      key: 'customer',
      header: 'Customer',
      render: (b) => (
        <div>
          <p className="font-medium text-slate-800">{b.user?.firstName} {b.user?.lastName}</p>
          <p className="text-xs text-slate-500">{b.user?.email}</p>
        </div>
      ),
    },
    {
      key: 'flight',
      header: 'Flight',
      render: (b) => `${b.flight?.flightNumber} · ${b.flight?.origin?.iata} → ${b.flight?.destination?.iata}`,
    },
    { key: 'passengers', header: 'Pax', render: (b) => b.passengers?.length ?? 0 },
    { key: 'total', header: 'Total', render: (b) => <span className="font-medium">{formatMoney(b.price?.grandTotal)}</span> },
    { key: 'status', header: 'Status', render: (b) => <Badge status={b.status} /> },
    { key: 'createdAt', header: 'Created', render: (b) => formatDateTime(b.createdAt) },
    {
      key: 'actions',
      header: '',
      render: (b) => (
        <button
          type="button"
          aria-label={`View booking ${b.reference}`}
          className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100"
          onClick={() => setViewing(b)}
        >
          <Eye className="h-4 w-4" />
        </button>
      ),
    },
  ];

  return (
    <div>
      <AdminHeader
        title="Bookings"
        subtitle={meta ? `${meta.total} bookings` : undefined}
        actions={
          <>
            <SearchBox value={q} onChange={(v) => { setQ(v); setPage(1); }} placeholder="Search reference…" />
            <label htmlFor="booking-status-filter" className="sr-only">Filter by status</label>
            <select id="booking-status-filter" className="input w-auto" value={status} onChange={(e) => { setStatus(e.target.value); setPage(1); }}>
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
        rows={bookings}
        loading={loading}
        error={error}
        onRetry={refetch}
        meta={meta}
        onPage={setPage}
        emptyTitle="No bookings match your filters"
      />

      <Modal
        open={Boolean(viewing)}
        onClose={() => setViewing(null)}
        title={viewing ? `Booking ${viewing.reference}` : ''}
      >
        {viewing && (
          <BookingDetailModal bookingId={viewing._id} canManage={canManage} onChanged={refetch} />
        )}
      </Modal>
    </div>
  );
}
