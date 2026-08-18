import { useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { Search, ArrowLeftRight, Users } from 'lucide-react';
import AirportSelect from './AirportSelect.jsx';
import { todayISO } from '../../utils/format.js';

const CABINS = [
  { value: 'economy', label: 'Economy' },
  { value: 'premium_economy', label: 'Premium Economy' },
  { value: 'business', label: 'Business' },
  { value: 'first', label: 'First Class' },
];

export default function SearchWidget({ compact = false }) {
  const [params] = useSearchParams();
  const navigate = useNavigate();

  const [tripType, setTripType] = useState(params.get('returnDate') ? 'round' : 'oneway');
  const [origin, setOrigin] = useState(params.get('origin') || '');
  const [destination, setDestination] = useState(params.get('destination') || '');
  const [date, setDate] = useState(params.get('date') || todayISO());
  const [returnDate, setReturnDate] = useState(params.get('returnDate') || '');
  const [passengers, setPassengers] = useState(Number(params.get('passengers')) || 1);
  const [cabin, setCabin] = useState(params.get('cabin') || 'economy');
  const [formError, setFormError] = useState('');

  const swap = () => {
    setOrigin(destination);
    setDestination(origin);
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!origin || !destination) {
      setFormError('Please choose both origin and destination airports.');
      return;
    }
    if (origin === destination) {
      setFormError('Origin and destination must be different.');
      return;
    }
    if (!date) {
      setFormError('Please pick a departure date.');
      return;
    }
    setFormError('');
    const search = new URLSearchParams({
      origin,
      destination,
      date,
      passengers: String(passengers),
      cabin,
    });
    if (tripType === 'round' && returnDate) search.set('returnDate', returnDate);
    navigate(`/search?${search.toString()}`);
  };

  return (
    <form
      onSubmit={handleSubmit}
      className={`card p-5 sm:p-6 ${compact ? '' : 'shadow-lift'}`}
      aria-label="Flight search"
    >
      <div className="mb-4 flex flex-wrap items-center gap-2" role="radiogroup" aria-label="Trip type">
        {[
          { v: 'oneway', label: 'One way' },
          { v: 'round', label: 'Round trip' },
        ].map(({ v, label }) => (
          <button
            key={v}
            type="button"
            role="radio"
            aria-checked={tripType === v}
            onClick={() => setTripType(v)}
            className={`rounded-full px-4 py-1.5 text-sm font-medium transition-colors ${
              tripType === v ? 'bg-brand-600 text-white' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-12">
        <div className="lg:col-span-3">
          <AirportSelect id="origin" label="From" value={origin} onChange={setOrigin} />
        </div>
        <div className="relative lg:col-span-3">
          <button
            type="button"
            onClick={swap}
            aria-label="Swap origin and destination"
            className="absolute -left-6 top-9 z-10 hidden h-8 w-8 items-center justify-center rounded-full border border-slate-200 bg-white text-slate-500 shadow-sm hover:text-brand-600 lg:flex"
          >
            <ArrowLeftRight className="h-4 w-4" />
          </button>
          <AirportSelect id="destination" label="To" value={destination} onChange={setDestination} />
        </div>
        <div className="lg:col-span-2">
          <label htmlFor="depart-date" className="label">
            Depart
          </label>
          <input
            id="depart-date"
            type="date"
            className="input"
            min={todayISO()}
            value={date}
            onChange={(e) => setDate(e.target.value)}
            required
          />
        </div>
        {tripType === 'round' && (
          <div className="lg:col-span-2">
            <label htmlFor="return-date" className="label">
              Return
            </label>
            <input
              id="return-date"
              type="date"
              className="input"
              min={date || todayISO()}
              value={returnDate}
              onChange={(e) => setReturnDate(e.target.value)}
            />
          </div>
        )}
        <div className={tripType === 'round' ? 'lg:col-span-2' : 'lg:col-span-2'}>
          <label htmlFor="passengers" className="label">
            <Users className="mr-1 inline h-3.5 w-3.5" />
            Passengers
          </label>
          <select
            id="passengers"
            className="input"
            value={passengers}
            onChange={(e) => setPassengers(Number(e.target.value))}
          >
            {Array.from({ length: 9 }, (_, i) => i + 1).map((n) => (
              <option key={n} value={n}>
                {n} {n === 1 ? 'passenger' : 'passengers'}
              </option>
            ))}
          </select>
        </div>
        <div className={tripType === 'round' ? 'lg:col-span-12 xl:col-span-2' : 'lg:col-span-2'}>
          <label htmlFor="cabin" className="label">
            Cabin
          </label>
          <select id="cabin" className="input" value={cabin} onChange={(e) => setCabin(e.target.value)}>
            {CABINS.map((c) => (
              <option key={c.value} value={c.value}>
                {c.label}
              </option>
            ))}
          </select>
        </div>
      </div>

      {formError && <p className="field-error mt-3" role="alert">{formError}</p>}

      <button type="submit" className="btn-primary mt-5 w-full py-3 text-base md:w-auto md:px-10">
        <Search className="h-5 w-5" />
        Search flights
      </button>
    </form>
  );
}
