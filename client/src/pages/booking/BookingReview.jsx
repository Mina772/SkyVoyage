import { useEffect, useState, useCallback } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { useNavigate, Navigate } from 'react-router-dom';
import { TicketPercent } from 'lucide-react';
import BookingSteps from '../../components/booking/BookingSteps.jsx';
import FlightSummaryCard from '../../components/booking/FlightSummaryCard.jsx';
import { setQuote, setCoupon, setBookingCreated } from '../../features/booking/bookingSlice.js';
import { api, errorMessage } from '../../services/api.js';
import { useMutation } from '../../hooks/useApi.js';
import { useSeo } from '../../hooks/useSeo.js';
import { Alert } from '../../components/ui/index.jsx';
import { formatDate, cabinLabel } from '../../utils/format.js';

export default function BookingReview() {
  useSeo({ title: 'Review your booking' });
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const booking = useSelector((s) => s.booking);
  const [couponInput, setCouponInput] = useState(booking.couponCode || '');
  const [couponError, setCouponError] = useState('');
  const [quoteLoading, setQuoteLoading] = useState(false);
  const { mutate, loading: creating, error: createError } = useMutation();

  const fetchQuote = useCallback(
    async (couponCode) => {
      setQuoteLoading(true);
      setCouponError('');
      try {
        const { data } = await api.post('/bookings/quote', {
          flightId: booking.flight._id,
          cabin: booking.cabin,
          passengerCount: booking.passengerCount,
          seatIds: booking.seats.map((s) => s.seatId),
          extras: booking.extras,
          couponCode: couponCode || null,
        });
        dispatch(setQuote(data.data.price));
        return true;
      } catch (err) {
        if (couponCode) {
          setCouponError(errorMessage(err));
          return false;
        }
        dispatch(setQuote(null));
        setCouponError(errorMessage(err));
        return false;
      } finally {
        setQuoteLoading(false);
      }
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [booking.flight?._id, booking.cabin, booking.passengerCount, booking.seats, booking.extras]
  );

  useEffect(() => {
    if (booking.flight) fetchQuote(booking.couponCode);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  if (!booking.flight) return <Navigate to="/" replace />;
  if (booking.passengers.length === 0) return <Navigate to="/booking/passengers" replace />;

  const applyCoupon = async () => {
    const code = couponInput.trim().toUpperCase();
    const ok = await fetchQuote(code || null);
    if (ok) dispatch(setCoupon(code));
  };

  const removeCoupon = async () => {
    setCouponInput('');
    dispatch(setCoupon(''));
    await fetchQuote(null);
  };

  const confirmAndPay = async () => {
    const res = await mutate('post', '/bookings', {
      flightId: booking.flight._id,
      cabin: booking.cabin,
      passengers: booking.passengers.map((p) => ({
        ...p,
        passportNumber: p.passportNumber || undefined,
        email: p.email || undefined,
        phone: p.phone || undefined,
      })),
      contactEmail: booking.contactEmail,
      contactPhone: booking.contactPhone,
      seatIds: booking.seats.map((s) => s.seatId),
      extras: booking.extras,
      couponCode: booking.couponCode || null,
    });
    if (res.ok) {
      dispatch(setBookingCreated({ bookingId: res.data._id, reference: res.data.reference }));
      navigate('/booking/payment');
    }
  };

  return (
    <div className="container-page max-w-6xl py-8">
      <BookingSteps current={3} />
      <div className="grid grid-cols-1 gap-8 lg:grid-cols-[1fr_340px]">
        <div className="space-y-6">
          <section className="card p-6">
            <h1 className="mb-4 font-display text-xl font-bold text-slate-900">Review your booking</h1>

            <h2 className="mb-2 text-sm font-semibold uppercase tracking-wide text-slate-500">Flight</h2>
            <p className="text-sm text-slate-700">
              {booking.flight.airline?.name} {booking.flight.flightNumber} ·{' '}
              {booking.flight.origin?.city} ({booking.flight.origin?.iata}) →{' '}
              {booking.flight.destination?.city} ({booking.flight.destination?.iata}) ·{' '}
              {formatDate(booking.flight.departureTime)} · {cabinLabel(booking.cabin)}
            </p>

            <h2 className="mb-2 mt-6 text-sm font-semibold uppercase tracking-wide text-slate-500">
              Passengers
            </h2>
            <ul className="divide-y divide-slate-100">
              {booking.passengers.map((p, i) => (
                <li key={i} className="flex flex-wrap items-center justify-between gap-2 py-2 text-sm">
                  <span className="font-medium text-slate-800">
                    {p.firstName} {p.lastName}
                  </span>
                  <span className="text-slate-500">
                    {p.nationality} · DOB {p.dateOfBirth}
                    {booking.seats[i] ? ` · Seat ${booking.seats[i].seatNumber}` : ''}
                  </span>
                </li>
              ))}
            </ul>

            {booking.extras.length > 0 && (
              <>
                <h2 className="mb-2 mt-6 text-sm font-semibold uppercase tracking-wide text-slate-500">
                  Extras
                </h2>
                <ul className="space-y-1 text-sm text-slate-700">
                  {booking.extras.map((x) => (
                    <li key={x.type}>
                      {x.quantity}× {x.type.replaceAll('_', ' ')}
                    </li>
                  ))}
                </ul>
              </>
            )}

            <h2 className="mb-2 mt-6 text-sm font-semibold uppercase tracking-wide text-slate-500">
              Contact
            </h2>
            <p className="text-sm text-slate-700">
              {booking.contactEmail} · {booking.contactPhone}
            </p>
          </section>

          {/* Coupon */}
          <section className="card p-6">
            <h2 className="mb-3 flex items-center gap-2 font-semibold text-slate-900">
              <TicketPercent className="h-5 w-5 text-brand-600" /> Promo code
            </h2>
            {booking.couponCode && !couponError ? (
              <div className="flex items-center justify-between rounded-xl bg-emerald-50 px-4 py-3">
                <p className="text-sm font-medium text-emerald-700">
                  Coupon <span className="font-bold">{booking.couponCode}</span> applied
                </p>
                <button type="button" onClick={removeCoupon} className="text-sm font-medium text-rose-600 hover:underline">
                  Remove
                </button>
              </div>
            ) : (
              <div className="flex gap-3">
                <label htmlFor="coupon" className="sr-only">Promo code</label>
                <input
                  id="coupon"
                  className="input flex-1 uppercase"
                  placeholder="e.g. WELCOME15"
                  maxLength={20}
                  value={couponInput}
                  onChange={(e) => setCouponInput(e.target.value)}
                />
                <button type="button" className="btn-secondary" onClick={applyCoupon} disabled={quoteLoading || !couponInput.trim()}>
                  Apply
                </button>
              </div>
            )}
            {couponError && <p className="field-error mt-2" role="alert">{couponError}</p>}
          </section>

          {createError && <Alert variant="error">{createError}</Alert>}

          <div className="flex justify-between">
            <button type="button" className="btn-secondary" onClick={() => navigate('/booking/extras')}>
              Back
            </button>
            <button
              type="button"
              className="btn-primary px-8"
              onClick={confirmAndPay}
              disabled={creating || quoteLoading || !booking.quote}
            >
              {creating ? 'Creating booking…' : 'Continue to payment'}
            </button>
          </div>
        </div>

        <FlightSummaryCard showQuote quoteLoading={quoteLoading} />
      </div>
    </div>
  );
}
