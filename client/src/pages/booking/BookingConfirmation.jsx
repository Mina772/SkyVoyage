import { useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import { useDispatch } from 'react-redux';
import { CheckCircle2, Printer, Plane } from 'lucide-react';
import { resetBooking } from '../../features/booking/bookingSlice.js';
import { useApi } from '../../hooks/useApi.js';
import { useSeo } from '../../hooks/useSeo.js';
import { PageSpinner, ErrorState, Badge } from '../../components/ui/index.jsx';
import {
  formatMoney,
  formatTime,
  formatDate,
  formatDuration,
  cabinLabel,
} from '../../utils/format.js';

export default function BookingConfirmation() {
  useSeo({ title: 'Booking confirmed' });
  const { id } = useParams();
  const dispatch = useDispatch();
  const { data, loading, error, refetch } = useApi(`/bookings/${id}`);

  useEffect(() => {
    dispatch(resetBooking());
  }, [dispatch]);

  if (loading) return <PageSpinner label="Loading your booking…" />;
  if (error) return <div className="container-page py-16"><ErrorState message={error} onRetry={refetch} /></div>;
  if (!data) return null;

  const { booking, payments } = data;
  const flight = booking.flight;
  const paid = payments?.find((p) => p.status === 'paid');
  const price = booking.priceBreakdown || booking.price;

  return (
    <div className="bg-slate-50 py-10 print:bg-white">
      <div className="container-page max-w-3xl">
        <div className="mb-8 text-center print:hidden">
          <CheckCircle2 className="mx-auto mb-3 h-14 w-14 text-emerald-500" />
          <h1 className="font-display text-3xl font-bold text-slate-900">
            {booking.status === 'confirmed' ? 'Booking confirmed!' : 'Booking received'}
          </h1>
          <p className="mt-2 text-slate-500">
            A confirmation has been added to your account notifications.
          </p>
        </div>

        <section className="card overflow-hidden">
          <div className="flex flex-wrap items-center justify-between gap-3 bg-brand-950 px-6 py-5">
            <div>
              <p className="text-xs uppercase tracking-wider text-brand-200">Booking reference</p>
              <p className="font-mono text-2xl font-bold tracking-widest text-gold-400">{booking.reference}</p>
            </div>
            <Badge status={booking.status} className="!bg-white/10 !text-white" />
          </div>

          <div className="space-y-6 p-6">
            {/* Flight */}
            <div>
              <h2 className="mb-3 flex items-center gap-2 text-sm font-semibold uppercase tracking-wide text-slate-500">
                <Plane className="h-4 w-4" /> Flight
              </h2>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-[1fr_auto_1fr]">
                <div>
                  <p className="text-2xl font-bold text-slate-900">{formatTime(flight.departureTime)}</p>
                  <p className="font-medium text-slate-700">
                    {flight.origin?.city} ({flight.origin?.iata})
                  </p>
                  <p className="text-sm text-slate-500">{formatDate(flight.departureTime)}</p>
                </div>
                <div className="flex flex-col items-center justify-center text-center text-sm text-slate-500">
                  <p>{flight.airline?.name}</p>
                  <p className="font-medium">{flight.flightNumber}</p>
                  <p>{formatDuration(flight.durationMinutes)}</p>
                </div>
                <div className="sm:text-right">
                  <p className="text-2xl font-bold text-slate-900">{formatTime(flight.arrivalTime)}</p>
                  <p className="font-medium text-slate-700">
                    {flight.destination?.city} ({flight.destination?.iata})
                  </p>
                  <p className="text-sm text-slate-500">{formatDate(flight.arrivalTime)}</p>
                </div>
              </div>
              <p className="mt-2 text-sm text-slate-500">Cabin: {cabinLabel(booking.cabin)}</p>
            </div>

            {/* Passengers */}
            <div>
              <h2 className="mb-3 text-sm font-semibold uppercase tracking-wide text-slate-500">Passengers</h2>
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-slate-200 text-xs uppercase tracking-wide text-slate-400">
                    <th className="py-2 font-medium">Name</th>
                    <th className="py-2 font-medium">Nationality</th>
                    <th className="py-2 font-medium">Seat</th>
                  </tr>
                </thead>
                <tbody>
                  {booking.passengers.map((p, i) => (
                    <tr key={i} className="border-b border-slate-100">
                      <td className="py-2.5 font-medium text-slate-800">
                        {p.firstName} {p.lastName}
                      </td>
                      <td className="py-2.5 text-slate-600">{p.nationality}</td>
                      <td className="py-2.5 text-slate-600">{p.seatNumber || booking.seatNumbers?.[i] || '—'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Price breakdown */}
            <div>
              <h2 className="mb-3 text-sm font-semibold uppercase tracking-wide text-slate-500">Price breakdown</h2>
              <dl className="space-y-1.5 text-sm">
                {[
                  ['Base fare', price?.baseFare],
                  ['Taxes', price?.taxes],
                  ['Seat fees', price?.seatFees],
                  ['Extras', price?.extrasTotal],
                  ['Service fee', price?.serviceFee],
                ].map(([label, value]) =>
                  value > 0 || label === 'Base fare' || label === 'Taxes' ? (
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
                  <dt className="text-slate-900">Total paid</dt>
                  <dd className="text-brand-700">{formatMoney(price?.grandTotal, price?.currency)}</dd>
                </div>
              </dl>
            </div>

            {/* Payment */}
            {paid && (
              <div>
                <h2 className="mb-3 text-sm font-semibold uppercase tracking-wide text-slate-500">Payment</h2>
                <p className="text-sm text-slate-700">
                  Paid via Paymob{paid.cardBrand ? ` (${paid.cardBrand}${paid.cardLast4 ? ` •••• ${paid.cardLast4}` : ''})` : ''} · Transaction{' '}
                  <span className="font-mono">{paid.paymobTransactionId}</span>
                </p>
              </div>
            )}

            {/* Contact */}
            <div>
              <h2 className="mb-2 text-sm font-semibold uppercase tracking-wide text-slate-500">Contact</h2>
              <p className="text-sm text-slate-700">
                {booking.contactEmail} · {booking.contactPhone}
              </p>
            </div>
          </div>
        </section>

        <div className="mt-6 flex flex-wrap justify-center gap-3 print:hidden">
          <button type="button" className="btn-secondary" onClick={() => window.print()}>
            <Printer className="h-4 w-4" /> Print / download
          </button>
          <Link to={`/account/bookings/${booking._id}`} className="btn-primary">
            View booking
          </Link>
          <Link to="/" className="btn-ghost">Back to home</Link>
        </div>
      </div>
    </div>
  );
}
