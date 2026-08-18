import { useApi } from '../../hooks/useApi.js';

const WINDOWS = [
  { value: '', label: 'Any time' },
  { value: 'morning', label: 'Morning (05–12)' },
  { value: 'afternoon', label: 'Afternoon (12–18)' },
  { value: 'evening', label: 'Evening (18–24)' },
  { value: 'night', label: 'Night (00–05)' },
];

export default function FiltersSidebar({ filters, onChange }) {
  const { data: airlines } = useApi('/airlines', { params: { limit: 100 } });

  const set = (key, value) => onChange({ ...filters, [key]: value });

  const toggleAirline = (id) => {
    const list = filters.airlines ? filters.airlines.split(',') : [];
    const next = list.includes(id) ? list.filter((x) => x !== id) : [...list, id];
    set('airlines', next.join(','));
  };

  return (
    <aside className="card sticky top-20 space-y-6 p-5" aria-label="Search filters">
      <div className="flex items-center justify-between">
        <h2 className="text-sm font-semibold uppercase tracking-wide text-slate-500">Filters</h2>
        <button
          type="button"
          className="text-xs font-medium text-brand-600 hover:underline"
          onClick={() =>
            onChange({ airlines: '', maxStops: '', departureWindow: '', arrivalWindow: '', maxPrice: '', refundable: false })
          }
        >
          Clear all
        </button>
      </div>

      <fieldset>
        <legend className="label">Stops</legend>
        <div className="space-y-1.5">
          {[
            { v: '', label: 'Any' },
            { v: '0', label: 'Non-stop only' },
            { v: '1', label: 'Up to 1 stop' },
          ].map(({ v, label }) => (
            <label key={v} className="flex cursor-pointer items-center gap-2 text-sm text-slate-700">
              <input
                type="radio"
                name="stops"
                checked={String(filters.maxStops ?? '') === v}
                onChange={() => set('maxStops', v)}
                className="h-4 w-4 accent-brand-600"
              />
              {label}
            </label>
          ))}
        </div>
      </fieldset>

      <div>
        <label className="label" htmlFor="filter-departure">Departure time</label>
        <select
          id="filter-departure"
          className="input"
          value={filters.departureWindow || ''}
          onChange={(e) => set('departureWindow', e.target.value)}
        >
          {WINDOWS.map((w) => (
            <option key={w.value} value={w.value}>{w.label}</option>
          ))}
        </select>
      </div>

      <div>
        <label className="label" htmlFor="filter-arrival">Arrival time</label>
        <select
          id="filter-arrival"
          className="input"
          value={filters.arrivalWindow || ''}
          onChange={(e) => set('arrivalWindow', e.target.value)}
        >
          {WINDOWS.map((w) => (
            <option key={w.value} value={w.value}>{w.label}</option>
          ))}
        </select>
      </div>

      <div>
        <label className="label" htmlFor="filter-maxprice">Max base fare (USD)</label>
        <input
          id="filter-maxprice"
          type="number"
          min="0"
          step="10"
          placeholder="e.g. 500"
          className="input"
          value={filters.maxPrice || ''}
          onChange={(e) => set('maxPrice', e.target.value)}
        />
      </div>

      <label className="flex cursor-pointer items-center gap-2 text-sm text-slate-700">
        <input
          type="checkbox"
          checked={Boolean(filters.refundable)}
          onChange={(e) => set('refundable', e.target.checked)}
          className="h-4 w-4 rounded accent-brand-600"
        />
        Refundable fares only
      </label>

      <fieldset>
        <legend className="label">Airlines</legend>
        <div className="max-h-48 space-y-1.5 overflow-y-auto pr-1">
          {(airlines || []).map((a) => (
            <label key={a._id} className="flex cursor-pointer items-center gap-2 text-sm text-slate-700">
              <input
                type="checkbox"
                checked={(filters.airlines || '').split(',').includes(a._id)}
                onChange={() => toggleAirline(a._id)}
                className="h-4 w-4 rounded accent-brand-600"
              />
              <span className="truncate">{a.name}</span>
            </label>
          ))}
        </div>
      </fieldset>
    </aside>
  );
}
