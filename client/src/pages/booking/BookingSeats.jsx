import { useDispatch, useSelector } from 'react-redux';
import { useNavigate, Navigate } from 'react-router-dom';
import BookingSteps from '../../components/booking/BookingSteps.jsx';
import FlightSummaryCard from '../../components/booking/FlightSummaryCard.jsx';
import SeatMap from '../../components/booking/SeatMap.jsx';
import { setSeats } from '../../features/booking/bookingSlice.js';
import { useApi } from '../../hooks/useApi.js';
import { useSeo } from '../../hooks/useSeo.js';
import { PageSpinner, ErrorState } from '../../components/ui/index.jsx';
import { formatMoney } from '../../utils/format.js';

export default function BookingSeats() {
  useSeo({ title: 'Choose your seats' });
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const booking = useSelector((s) => s.booking);

  const { data: seats, loading, error, refetch } = useApi(
    booking.flight ? `/flights/${booking.flight._id}/seats` : null
  );

  if (!booking.flight) return <Navigate to="/" replace />;
  if (booking.passengers.length === 0) return <Navigate to="/booking/passengers" replace />;

  const toggle = (seat) => {
    const exists = booking.seats.some((s) => s.seatId === seat._id);
    const next = exists
      ? booking.seats.filter((s) => s.seatId !== seat._id)
      : [...booking.seats, { seatId: seat._id, seatNumber: seat.seatNumber, price: seat.price || 0 }];
    dispatch(setSeats(next));
  };

  const seatFees = booking.seats.reduce((sum, s) => sum + s.price, 0);

  return (
    <div className="container-page max-w-6xl py-8">
      <BookingSteps current={1} />
      <div className="grid grid-cols-1 gap-8 lg:grid-cols-[1fr_340px]">
        <div className="space-y-6">
          <section className="card p-6">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
              <div>
                <h1 className="font-display text-xl font-bold text-slate-900">Choose your seats</h1>
                <p className="text-sm text-slate-500">
                  Select up to {booking.passengerCount} {booking.passengerCount === 1 ? 'seat' : 'seats'} — or skip
                  and we&apos;ll assign free seats at check-in.
                </p>
              </div>
              <p className="text-sm font-medium text-slate-700">
                {booking.seats.length}/{booking.passengerCount} selected
                {seatFees > 0 && ` · +${formatMoney(seatFees)}`}
              </p>
            </div>

            {loading && <PageSpinner label="Loading seat map…" />}
            {error && <ErrorState message={error} onRetry={refetch} />}
            {!loading && !error && seats && (
              <SeatMap
                seats={seats}
                cabin={booking.cabin}
                selectedSeats={booking.seats}
                maxSeats={booking.passengerCount}
                onToggle={toggle}
              />
            )}
          </section>

          <div className="flex flex-wrap justify-between gap-3">
            <button type="button" className="btn-secondary" onClick={() => navigate('/booking/passengers')}>
              Back
            </button>
            <div className="flex gap-3">
              {booking.seats.length === 0 && (
                <button type="button" className="btn-ghost" onClick={() => navigate('/booking/extras')}>
                  Skip seat selection
                </button>
              )}
              <button
                type="button"
                className="btn-primary px-8"
                disabled={booking.seats.length !== 0 && booking.seats.length !== booking.passengerCount}
                onClick={() => navigate('/booking/extras')}
              >
                Continue to extras
              </button>
            </div>
          </div>
          {booking.seats.length !== 0 && booking.seats.length !== booking.passengerCount && (
            <p className="text-sm text-amber-600" role="status">
              Please select exactly {booking.passengerCount} seats (one per passenger) or clear your selection to skip.
            </p>
          )}
        </div>

        <FlightSummaryCard />
      </div>
    </div>
  );
}
