import { useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { Printer, XCircle, Star } from 'lucide-react';
import { useApi, useMutation } from '../../hooks/useApi.js';
import { useSeo } from '../../hooks/useSeo.js';
import {
  PageSpinner,
  ErrorState,
  Badge,
  ConfirmDialog,
  Alert,
  Modal,
} from '../../components/ui/index.jsx';
import {
  formatMoney,
  formatDate,
  formatTime,
  formatDateTime,
  cabinLabel,
} from '../../utils/format.js';

function ReviewForm({ booking, onDone }) {
  const [rating, setRating] = useState(5);
  const [title, setTitle] = useState('');
  const [comment, setComment] = useState('');
  const { mutate, loading, error } = useMutation();

  const submit = async (e) => {
    e.preventDefault();
    const res = await mutate('post', '/reviews', {
      bookingId: booking._id,
      rating,
      title,
      comment,
    });
    if (res.ok) onDone();
  };

  return (
    <form onSubmit={submit} className="space-y-4">
      {error && <Alert variant="error">{error}</Alert>}
      <div>
        <p className="label">Rating</p>
        <div className="flex gap-1" role="radiogroup" aria-label="Rating">
          {[1, 2, 3, 4, 5].map((n) => (
            <button
              key={n}
              type="button"
              role="radio"
              aria-checked={rating === n}
              aria-label={`${n} stars`}
              onClick={() => setRating(n)}
            >
              <Star className={`h-7 w-7 ${n <= rating ? 'fill-gold-400 text-gold-400' : 'text-slate-300'}`} />
            </button>
          ))}
        </div>
      </div>
      <div>
        <label htmlFor="review-title" className="label">Title</label>
        <input id="review-title" className="input" required maxLength={100} value={title} onChange={(e) => setTitle(e.target.value)} />
      </div>
      <div>
        <label htmlFor="review-comment" className="label">Your review</label>
        <textarea id="review-comment" className="input min-h-28" required maxLength={1000} value={comment} onChange={(e) => setComment(e.target.value)} />
      </div>
      <button type="submit" className="btn-primary" disabled={loading}>
        {loading ? 'Submitting…' : 'Submit review'}
      </button>
    </form>
  );
}

export default function BookingDetail() {
  useSeo({ title: 'Booking details' });
  const { id } = useParams();
  const { data, loading, error, refetch } = useApi(`/bookings/${id}`);
  const [confirmCancel, setConfirmCancel] = useState(false);
  const [reviewOpen, setReviewOpen] = useState(false);
  const [reviewDone, setReviewDone] = useState(false);
  const [notice, setNotice] = useState('');
  const { mutate, loading: cancelling, error: cancelError } = useMutation();

  if (loading) return <PageSpinner label="Loading booking…" />;
  if (error) return <ErrorState message={error} onRetry={refetch} />;
  if (!data) return null;

  const { booking, payments } = data;
  const flight = booking.flight;
  const departed = new Date(flight?.departureTime) < new Date();
  const cancellable = ['pending', 'confirmed'].includes(booking.status) && !departed;
  const reviewable = booking.status === 'confirmed' && departed && !reviewDone;
  const price = booking.price;

  const doCancel = async () => {
    const res = await mutate('post', `/bookings/${booking._id}/cancel`, { reason: 'Cancelled by customer' });
    setConfirmCancel(false);
    if (res.ok) {
      setNotice(
        res.data.refund?.status === 'requested'
          ? `Booking cancelled. A refund of ${formatMoney(res.data.refund.amount, price?.currency)} has been requested.`
          : 'Booking cancelled.'
      );
      refetch();
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-bold text-slate-900">
            Booking <span className="font-mono text-brand-700">{booking.reference}</span>
          </h1>
          <p className="text-sm text-slate-500">Created {formatDateTime(booking.createdAt)}</p>
        </div>
        <Badge status={booking.status} />
      </div>

      {notice && <Alert variant="success">{notice}</Alert>}
      {cancelError && <Alert variant="error">{cancelError}</Alert>}

      {/* Flight */}
      <section className="card p-6">
        <h2 className="mb-4 text-sm font-semibold uppercase tracking-wide text-slate-500">Flight</h2>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-[1fr_auto_1fr]">
          <div>
            <p className="text-2xl font-bold text-slate-900">{formatTime(flight?.departureTime)}</p>
            <p className="font-medium text-slate-700">
              {flight?.origin?.city} ({flight?.origin?.iata})
            </p>
            <p className="text-sm text-slate-500">{formatDate(flight?.departureTime)}</p>
          </div>
          <div className="flex flex-col items-center justify-center text-center text-sm text-slate-500">
            <p>{flight?.airline?.name}</p>
            <p className="font-medium">{flight?.flightNumber}</p>
            <p>{cabinLabel(booking.cabin)}</p>
          </div>
          <div className="sm:text-right">
            <p className="text-2xl font-bold text-slate-900">{formatTime(flight?.arrivalTime)}</p>
            <p className="font-medium text-slate-700">
              {flight?.destination?.city} ({flight?.destination?.iata})
            </p>
            <p className="text-sm text-slate-500">{formatDate(flight?.arrivalTime)}</p>
          </div>
        </div>
      </section>

      {/* Passengers */}
      <section className="card p-6">
        <h2 className="mb-4 text-sm font-semibold uppercase tracking-wide text-slate-500">Passengers</h2>
        <ul className="divide-y divide-slate-100">
          {booking.passengers.map((p, i) => (
            <li key={i} className="flex flex-wrap items-center justify-between gap-2 py-2.5 text-sm">
              <span className="font-medium text-slate-800">{p.firstName} {p.lastName}</span>
              <span className="text-slate-500">
                {p.nationality}{p.seatNumber ? ` · Seat ${p.seatNumber}` : ''}
              </span>
            </li>
          ))}
        </ul>
      </section>

      {/* Extras */}
      {booking.extras?.length > 0 && (
        <section className="card p-6">
          <h2 className="mb-4 text-sm font-semibold uppercase tracking-wide text-slate-500">Extras</h2>
          <ul className="space-y-1.5 text-sm text-slate-700">
            {booking.extras.map((x) => (
              <li key={x.type} className="flex justify-between">
                <span>{x.quantity}× {x.label || x.type.replaceAll('_', ' ')}</span>
                <span className="font-medium">{formatMoney(x.total, price?.currency)}</span>
              </li>
            ))}
          </ul>
        </section>
      )}

      {/* Price & refund */}
      <section className="card p-6">
        <h2 className="mb-4 text-sm font-semibold uppercase tracking-wide text-slate-500">Price</h2>
        <dl className="space-y-1.5 text-sm">
          {[
            ['Base fare', price?.baseFare],
            ['Taxes', price?.taxes],
            ['Seat fees', price?.seatFees],
            ['Extras', price?.extrasTotal],
            ['Service fee', price?.serviceFee],
          ].map(([label, value]) =>
            value > 0 || label === 'Base fare' ? (
              <div key={label} className="flex justify-between">
                <dt className="text-slate-600">{label}</dt>
                <dd className="text-slate-800">{formatMoney(value, price?.currency)}</dd>
              </div>
            ) : null
          )}
          {price?.discount > 0 && (
            <div className="flex justify-between text-emerald-600">
              <dt>Discount</dt>
              <dd>−{formatMoney(price.discount, price?.currency)}</dd>
            </div>
          )}
          <div className="flex justify-between border-t border-slate-200 pt-2 text-base font-bold">
            <dt className="text-slate-900">Total</dt>
            <dd className="text-brand-700">{formatMoney(price?.grandTotal, price?.currency)}</dd>
          </div>
        </dl>
        {booking.refund?.status && booking.refund.status !== 'none' && (
          <div className="mt-4 rounded-xl bg-violet-50 p-4 text-sm">
            <p className="font-semibold text-violet-800">Refund status: {booking.refund.status.replaceAll('_', ' ')}</p>
            {booking.refund.amount > 0 && (
              <p className="text-violet-700">Refund amount: {formatMoney(booking.refund.amount, price?.currency)}</p>
            )}
          </div>
        )}
      </section>

      {/* Payments */}
      <section className="card p-6">
        <h2 className="mb-4 text-sm font-semibold uppercase tracking-wide text-slate-500">Payments</h2>
        {payments?.length === 0 && <p className="text-sm text-slate-500">No payment attempts yet.</p>}
        <ul className="divide-y divide-slate-100">
          {(payments || []).map((p) => (
            <li key={p._id} className="flex flex-wrap items-center justify-between gap-2 py-2.5 text-sm">
              <span className="text-slate-700">
                {formatDateTime(p.createdAt)}
                {p.paymobTransactionId ? ` · txn ${p.paymobTransactionId}` : ''}
              </span>
              <span className="flex items-center gap-3">
                <span className="font-medium">{formatMoney(p.amount, p.currency === 'EGP' ? 'EGP' : 'USD')}</span>
                <Badge status={p.status} />
              </span>
            </li>
          ))}
        </ul>
      </section>

      {/* Actions */}
      <div className="flex flex-wrap gap-3">
        <button type="button" className="btn-secondary" onClick={() => window.print()}>
          <Printer className="h-4 w-4" /> Print confirmation
        </button>
        {reviewable && (
          <button type="button" className="btn-secondary" onClick={() => setReviewOpen(true)}>
            <Star className="h-4 w-4" /> Write a review
          </button>
        )}
        {cancellable && (
          <button type="button" className="btn-danger" onClick={() => setConfirmCancel(true)}>
            <XCircle className="h-4 w-4" /> Cancel booking
          </button>
        )}
        <Link to="/account/bookings" className="btn-ghost">Back to bookings</Link>
      </div>

      <ConfirmDialog
        open={confirmCancel}
        onClose={() => setConfirmCancel(false)}
        onConfirm={doCancel}
        loading={cancelling}
        danger
        title="Cancel this booking?"
        message="Refund eligibility depends on your fare rules. Refundable fares are reimbursed minus the cancellation fee. This action cannot be undone."
        confirmLabel="Cancel booking"
      />

      <Modal open={reviewOpen} onClose={() => setReviewOpen(false)} title="Review your flight">
        <ReviewForm
          booking={booking}
          onDone={() => {
            setReviewOpen(false);
            setReviewDone(true);
            setNotice('Thanks! Your review has been submitted and is pending moderation.');
          }}
        />
      </Modal>
    </div>
  );
}
