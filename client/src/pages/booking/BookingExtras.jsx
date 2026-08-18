import { useNavigate, Navigate } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import { Luggage, UtensilsCrossed, Zap, Armchair, ShieldCheck, Crown, Minus, Plus } from 'lucide-react';
import BookingSteps from '../../components/booking/BookingSteps.jsx';
import FlightSummaryCard from '../../components/booking/FlightSummaryCard.jsx';
import { setExtras } from '../../features/booking/bookingSlice.js';
import { useApi } from '../../hooks/useApi.js';
import { useSeo } from '../../hooks/useSeo.js';
import { PageSpinner, ErrorState } from '../../components/ui/index.jsx';
import { formatMoney } from '../../utils/format.js';

const ICONS = {
  extra_baggage: Luggage,
  meal: UtensilsCrossed,
  priority_boarding: Zap,
  lounge_access: Crown,
  travel_insurance: ShieldCheck,
  seat_upgrade: Armchair,
};

const DESCRIPTIONS = {
  extra_baggage: 'Add another 23kg checked bag — cheaper now than at the airport.',
  meal: 'Chef-prepared hot meal with dessert and a drink, served on board.',
  priority_boarding: 'Board first and settle in before everyone else.',
  lounge_access: 'Relax pre-flight with snacks, drinks and Wi-Fi in the lounge.',
  travel_insurance: 'Coverage for cancellations, delays, baggage and medical events.',
  seat_upgrade: 'Upgrade to a premium seat with extra recline and legroom.',
};

export default function BookingExtras() {
  useSeo({ title: 'Add extras' });
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const booking = useSelector((s) => s.booking);
  const { data: catalog, loading, error, refetch } = useApi('/bookings/extras');

  if (!booking.flight) return <Navigate to="/" replace />;
  if (booking.passengers.length === 0) return <Navigate to="/booking/passengers" replace />;

  const qtyOf = (type) => booking.extras.find((x) => x.type === type)?.quantity || 0;

  const setQty = (type, quantity, max) => {
    const clamped = Math.max(0, Math.min(max, quantity));
    const rest = booking.extras.filter((x) => x.type !== type);
    dispatch(setExtras(clamped > 0 ? [...rest, { type, quantity: clamped }] : rest));
  };

  const extrasTotal = booking.extras.reduce((sum, x) => {
    const item = (catalog || []).find((c) => c.type === x.type);
    return sum + (item ? item.unitPrice * x.quantity : 0);
  }, 0);

  return (
    <div className="container-page max-w-6xl py-8">
      <BookingSteps current={2} />
      <div className="grid grid-cols-1 gap-8 lg:grid-cols-[1fr_340px]">
        <div className="space-y-6">
          <section className="card p-6">
            <h1 className="font-display text-xl font-bold text-slate-900">Make your trip more comfortable</h1>
            <p className="mb-6 text-sm text-slate-500">All extras are optional — prices are per item.</p>

            {loading && <PageSpinner label="Loading extras…" />}
            {error && <ErrorState message={error} onRetry={refetch} />}

            <div className="space-y-4">
              {(catalog || []).map((item) => {
                const Icon = ICONS[item.type] || Zap;
                const max = item.maxQuantity * (item.perPassenger ? booking.passengerCount : 1);
                const qty = qtyOf(item.type);
                return (
                  <div key={item.type} className="flex items-center gap-4 rounded-xl border border-slate-200 p-4">
                    <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-brand-50 text-brand-700">
                      <Icon className="h-5 w-5" />
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="font-semibold text-slate-900">{item.label}</p>
                      <p className="text-sm text-slate-500">{DESCRIPTIONS[item.type]}</p>
                    </div>
                    <div className="flex shrink-0 flex-col items-end gap-2">
                      <p className="font-semibold text-brand-700">{formatMoney(item.unitPrice)}</p>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => setQty(item.type, qty - 1, max)}
                          disabled={qty === 0}
                          aria-label={`Remove one ${item.label}`}
                          className="flex h-8 w-8 items-center justify-center rounded-lg border border-slate-300 text-slate-600 hover:bg-slate-100 disabled:opacity-40"
                        >
                          <Minus className="h-4 w-4" />
                        </button>
                        <span className="w-6 text-center text-sm font-semibold" aria-live="polite">{qty}</span>
                        <button
                          type="button"
                          onClick={() => setQty(item.type, qty + 1, max)}
                          disabled={qty >= max}
                          aria-label={`Add one ${item.label}`}
                          className="flex h-8 w-8 items-center justify-center rounded-lg border border-slate-300 text-slate-600 hover:bg-slate-100 disabled:opacity-40"
                        >
                          <Plus className="h-4 w-4" />
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>

            {extrasTotal > 0 && (
              <p className="mt-5 text-right text-sm font-semibold text-slate-700">
                Extras total: <span className="text-brand-700">{formatMoney(extrasTotal)}</span>
              </p>
            )}
          </section>

          <div className="flex justify-between">
            <button type="button" className="btn-secondary" onClick={() => navigate('/booking/seats')}>
              Back
            </button>
            <button type="button" className="btn-primary px-8" onClick={() => navigate('/booking/review')}>
              Review booking
            </button>
          </div>
        </div>

        <FlightSummaryCard />
      </div>
    </div>
  );
}
