import { useSelector } from 'react-redux';
import { Plane } from 'lucide-react';
import {
  formatTime,
  formatDate,
  formatDuration,
  cabinLabel,
  formatMoney,
} from '../../utils/format.js';
import PriceSummary from './PriceSummary.jsx';

/** Sticky sidebar summary shown across booking steps. */
export default function FlightSummaryCard({ showQuote = false, quoteLoading = false }) {
  const { flight, cabin, passengerCount, seats, quote } = useSelector((s) => s.booking);
  if (!flight) return null;

  const fare = flight.cabins?.find((c) => c.cabin === cabin);
  const seatFees = seats.reduce((sum, s) => sum + (s.price || 0), 0);

  return (
    <aside className="h-fit lg:sticky lg:top-20" aria-label="Trip summary">
      <div className="card p-5">
        <h2 className="mb-4 flex items-center gap-2 font-semibold text-slate-900">
          <Plane className="h-4 w-4 text-brand-600" /> Your trip
        </h2>
        <div className="space-y-2 text-sm">
          <p className="font-semibold text-slate-800">
            {flight.origin?.city} ({flight.origin?.iata}) → {flight.destination?.city} ({flight.destination?.iata})
          </p>
          <p className="text-slate-600">
            {formatDate(flight.departureTime)} · {formatTime(flight.departureTime)}–{formatTime(flight.arrivalTime)}
          </p>
          <p className="text-slate-500">
            {flight.airline?.name} {flight.flightNumber} · {formatDuration(flight.durationMinutes)}
          </p>
          <p className="text-slate-500">
            {cabinLabel(cabin)} · {passengerCount} {passengerCount === 1 ? 'traveller' : 'travellers'}
          </p>
          {seats.length > 0 && (
            <p className="text-slate-500">
              Seats: {seats.map((s) => s.seatNumber).join(', ')}
              {seatFees > 0 && ` (+${formatMoney(seatFees)})`}
            </p>
          )}
        </div>

        <div className="mt-4 border-t border-slate-100 pt-4">
          {showQuote ? (
            <PriceSummary quote={quote} loading={quoteLoading} />
          ) : (
            fare && (
              <div className="flex justify-between text-sm">
                <span className="text-slate-600">Fare from</span>
                <span className="font-bold text-brand-700">
                  {formatMoney((fare.baseFare + fare.taxes) * passengerCount)}
                </span>
              </div>
            )
          )}
        </div>
      </div>
    </aside>
  );
}
