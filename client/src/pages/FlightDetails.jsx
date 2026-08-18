import { useParams, useSearchParams, useNavigate } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import {
  Plane,
  Clock,
  Luggage,
  RefreshCcw,
  XCircle,
  CheckCircle2,
  Armchair,
  ArrowLeft,
} from 'lucide-react';
import { useApi } from '../hooks/useApi.js';
import { useSeo } from '../hooks/useSeo.js';
import { PageSpinner, ErrorState, Badge } from '../components/ui/index.jsx';
import { startBooking } from '../features/booking/bookingSlice.js';
import {
  formatMoney,
  formatTime,
  formatDate,
  formatDuration,
  cabinLabel,
  stopsLabel,
} from '../utils/format.js';

export default function FlightDetails() {
  const { id } = useParams();
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const dispatch = useDispatch();
  const user = useSelector((s) => s.auth.user);

  const passengers = Number(params.get('passengers')) || 1;
  const preferredCabin = params.get('cabin') || 'economy';

  const { data: flight, loading, error, refetch } = useApi(`/flights/${id}`);

  useSeo({
    title: flight
      ? `${flight.origin?.city} → ${flight.destination?.city} · ${flight.flightNumber}`
      : 'Flight details',
    description: flight
      ? `Book flight ${flight.flightNumber} from ${flight.origin?.city} to ${flight.destination?.city} with ${flight.airline?.name}.`
      : undefined,
  });

  if (loading) return <PageSpinner label="Loading flight details…" />;
  if (error) return <div className="container-page py-16"><ErrorState message={error} onRetry={refetch} /></div>;
  if (!flight) return null;

  const bookable = flight.status === 'scheduled' && new Date(flight.departureTime) > new Date();

  const selectCabin = (cabin) => {
    dispatch(startBooking({ flight, cabin: cabin.cabin, passengerCount: passengers }));
    if (!user) {
      navigate('/login', { state: { from: '/booking/passengers' } });
    } else {
      navigate('/booking/passengers');
    }
  };

  return (
    <div className="bg-slate-50 py-8">
      <div className="container-page max-w-5xl">
        <button
          type="button"
          onClick={() => navigate(-1)}
          className="mb-4 inline-flex items-center gap-1.5 text-sm font-medium text-brand-600 hover:underline"
        >
          <ArrowLeft className="h-4 w-4" /> Back to results
        </button>

        {/* Itinerary card */}
        <section className="card p-6 sm:p-8">
          <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-brand-50 text-brand-700">
                <Plane className="h-6 w-6" />
              </span>
              <div>
                <p className="font-semibold text-slate-900">{flight.airline?.name}</p>
                <p className="text-sm text-slate-500">
                  {flight.flightNumber} · {flight.aircraft?.model}
                </p>
              </div>
            </div>
            <Badge status={flight.status} />
          </div>

          <div className="grid grid-cols-1 gap-6 sm:grid-cols-[1fr_auto_1fr]">
            <div>
              <p className="text-3xl font-bold text-slate-900">{formatTime(flight.departureTime)}</p>
              <p className="mt-1 font-medium text-slate-700">
                {flight.origin?.city} ({flight.origin?.iata})
              </p>
              <p className="text-sm text-slate-500">{flight.origin?.name}</p>
              <p className="text-sm text-slate-500">{formatDate(flight.departureTime)}</p>
            </div>
            <div className="flex flex-col items-center justify-center text-center">
              <Clock className="mb-1 h-4 w-4 text-slate-400" />
              <p className="text-sm font-medium text-slate-600">{formatDuration(flight.durationMinutes)}</p>
              <p className="text-xs text-slate-500">{stopsLabel(flight.stops)}</p>
              {flight.stops?.length > 0 && (
                <p className="mt-1 text-xs text-slate-400">
                  via {flight.stops.map((s) => s.airportCode).join(', ')}
                </p>
              )}
            </div>
            <div className="sm:text-right">
              <p className="text-3xl font-bold text-slate-900">{formatTime(flight.arrivalTime)}</p>
              <p className="mt-1 font-medium text-slate-700">
                {flight.destination?.city} ({flight.destination?.iata})
              </p>
              <p className="text-sm text-slate-500">{flight.destination?.name}</p>
              <p className="text-sm text-slate-500">{formatDate(flight.arrivalTime)}</p>
            </div>
          </div>
        </section>

        {/* Cabin fares */}
        <section className="mt-8" aria-labelledby="fares-heading">
          <h2 id="fares-heading" className="mb-4 font-display text-xl font-bold text-slate-900">
            Choose your fare
          </h2>
          <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
            {flight.cabins?.map((cabinFare) => {
              const perPax = cabinFare.baseFare + cabinFare.taxes;
              const total = perPax * passengers;
              const soldOut = cabinFare.seatsAvailable < passengers;
              const highlighted = cabinFare.cabin === preferredCabin;
              return (
                <article
                  key={cabinFare.cabin}
                  className={`card flex flex-col p-6 ${highlighted ? 'ring-2 ring-brand-500' : ''}`}
                >
                  <div className="mb-4 flex items-start justify-between">
                    <div>
                      <h3 className="text-lg font-semibold text-slate-900">{cabinLabel(cabinFare.cabin)}</h3>
                      <p className="text-sm text-slate-500">
                        {soldOut
                          ? 'Not enough seats left'
                          : cabinFare.seatsAvailable <= 9
                            ? `Only ${cabinFare.seatsAvailable} seats left`
                            : `${cabinFare.seatsAvailable} seats available`}
                      </p>
                    </div>
                    <div className="text-right">
                      <p className="text-2xl font-bold text-brand-700">{formatMoney(total)}</p>
                      {passengers > 1 && (
                        <p className="text-xs text-slate-500">{formatMoney(perPax)} / traveller</p>
                      )}
                    </div>
                  </div>

                  <ul className="mb-5 space-y-2 text-sm text-slate-600">
                    <li className="flex items-center gap-2">
                      <Luggage className="h-4 w-4 text-slate-400" />
                      {cabinFare.baggage?.cabinKg ?? 7}kg cabin + {cabinFare.baggage?.checkedBags ?? 1}×
                      {cabinFare.baggage?.checkedKg ?? 23}kg checked baggage
                    </li>
                    <li className="flex items-center gap-2">
                      <Armchair className="h-4 w-4 text-slate-400" />
                      Free seat selection on standard seats
                    </li>
                    <li className="flex items-center gap-2">
                      {cabinFare.refundable ? (
                        <>
                          <RefreshCcw className="h-4 w-4 text-emerald-500" />
                          <span className="text-emerald-700">
                            Refundable{cabinFare.cancellationFee > 0 ? ` (fee ${formatMoney(cabinFare.cancellationFee)})` : ' free of charge'}
                          </span>
                        </>
                      ) : (
                        <>
                          <XCircle className="h-4 w-4 text-rose-400" />
                          Non-refundable fare
                        </>
                      )}
                    </li>
                    <li className="flex items-center gap-2">
                      <CheckCircle2 className="h-4 w-4 text-slate-400" />
                      Changes permitted up to 24h before departure
                    </li>
                  </ul>

                  <div className="mt-auto space-y-3 border-t border-slate-100 pt-4">
                    <dl className="space-y-1 text-xs text-slate-500">
                      <div className="flex justify-between">
                        <dt>Base fare × {passengers}</dt>
                        <dd>{formatMoney(cabinFare.baseFare * passengers)}</dd>
                      </div>
                      <div className="flex justify-between">
                        <dt>Taxes &amp; fees × {passengers}</dt>
                        <dd>{formatMoney(cabinFare.taxes * passengers)}</dd>
                      </div>
                      <div className="flex justify-between font-semibold text-slate-700">
                        <dt>Total</dt>
                        <dd>{formatMoney(total)}</dd>
                      </div>
                    </dl>
                    <button
                      type="button"
                      disabled={!bookable || soldOut}
                      onClick={() => selectCabin(cabinFare)}
                      className="btn-primary w-full disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      {soldOut ? 'Sold out' : bookable ? 'Select flight' : 'Not available'}
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        </section>

        {/* Fare rules */}
        <section className="card mt-8 p-6" aria-labelledby="rules-heading">
          <h2 id="rules-heading" className="mb-3 font-display text-lg font-bold text-slate-900">
            Fare rules &amp; cancellation policy
          </h2>
          <ul className="list-inside list-disc space-y-1.5 text-sm leading-relaxed text-slate-600">
            <li>Refundable fares can be cancelled up to 24 hours before departure; the cancellation fee shown above is deducted from your refund.</li>
            <li>Non-refundable fares are not eligible for a monetary refund after payment, except where required by law.</li>
            <li>Name corrections are free within 24 hours of booking.</li>
            <li>Baggage allowances are per passenger; additional bags can be purchased during booking at lower rates than at the airport.</li>
            <li>If the airline cancels or significantly delays this flight you are entitled to a full refund or free rebooking.</li>
          </ul>
        </section>
      </div>
    </div>
  );
}
