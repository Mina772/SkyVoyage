import { Link } from 'react-router-dom';
import { Plane, Luggage, RefreshCcw } from 'lucide-react';
import { formatMoney, formatTime, formatDateShort, formatDuration, stopsLabel, cabinLabel } from '../../utils/format.js';
import { Badge } from '../ui/index.jsx';

export default function FlightCard({ flight, cabin = 'economy', passengers = 1, query = '' }) {
  const fare = flight.cabins?.find((c) => c.cabin === cabin) || flight.cabins?.[0];
  const total = fare ? (fare.baseFare + fare.taxes) * passengers : null;

  return (
    <article className="card flex flex-col gap-4 p-5 transition-shadow hover:shadow-lift sm:flex-row sm:items-center">
      <div className="flex min-w-0 flex-1 flex-col gap-4">
        <div className="flex items-center gap-3">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-brand-50 text-brand-700">
            <Plane className="h-5 w-5" />
          </span>
          <div className="min-w-0">
            <p className="truncate text-sm font-semibold text-slate-800">{flight.airline?.name}</p>
            <p className="text-xs text-slate-500">
              {flight.flightNumber} · {flight.aircraft?.model}
            </p>
          </div>
          {flight.status === 'delayed' && <Badge status="delayed" />}
        </div>

        <div className="flex items-center gap-3 sm:gap-6">
          <div className="text-left">
            <p className="text-xl font-bold text-slate-900">{formatTime(flight.departureTime)}</p>
            <p className="text-sm font-medium text-slate-600">{flight.origin?.iata}</p>
            <p className="text-xs text-slate-400">{formatDateShort(flight.departureTime)}</p>
          </div>
          <div className="flex flex-1 flex-col items-center px-2">
            <p className="text-xs font-medium text-slate-500">{formatDuration(flight.durationMinutes)}</p>
            <div className="relative my-1.5 h-px w-full bg-slate-300">
              <span className="absolute left-1/2 top-1/2 h-2 w-2 -translate-x-1/2 -translate-y-1/2 rounded-full bg-brand-500" />
            </div>
            <p className="text-xs text-slate-500">{stopsLabel(flight.stops)}</p>
          </div>
          <div className="text-right">
            <p className="text-xl font-bold text-slate-900">{formatTime(flight.arrivalTime)}</p>
            <p className="text-sm font-medium text-slate-600">{flight.destination?.iata}</p>
            <p className="text-xs text-slate-400">{formatDateShort(flight.arrivalTime)}</p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-500">
          <span className="inline-flex items-center gap-1">
            <Luggage className="h-3.5 w-3.5" />
            {fare?.baggage?.checkedBags ?? 1}× {fare?.baggage?.checkedKg ?? 23}kg checked
          </span>
          {fare?.refundable && (
            <span className="inline-flex items-center gap-1 text-emerald-600">
              <RefreshCcw className="h-3.5 w-3.5" /> Refundable
            </span>
          )}
          <span>{cabinLabel(fare?.cabin)}</span>
          <span className={fare?.seatsAvailable <= 9 ? 'font-medium text-rose-600' : ''}>
            {fare?.seatsAvailable <= 9 ? `Only ${fare.seatsAvailable} seats left` : `${fare?.seatsAvailable} seats available`}
          </span>
        </div>
      </div>

      <div className="flex items-center justify-between gap-4 border-t border-slate-100 pt-4 sm:flex-col sm:items-end sm:border-l sm:border-t-0 sm:pl-6 sm:pt-0">
        <div className="text-right">
          <p className="text-2xl font-bold text-brand-700">{total != null ? formatMoney(total) : '—'}</p>
          <p className="text-xs text-slate-500">
            {passengers > 1 ? `total for ${passengers} travellers` : 'incl. taxes'}
          </p>
        </div>
        <Link to={`/flights/${flight._id}?${query}`} className="btn-primary whitespace-nowrap">
          Select flight
        </Link>
      </div>
    </article>
  );
}
