import { useMemo } from 'react';
import { formatMoney, cabinLabel } from '../../utils/format.js';

const seatColors = {
  available: 'bg-white border-slate-300 text-slate-600 hover:border-brand-500 hover:bg-brand-50 cursor-pointer',
  selected: 'bg-brand-600 border-brand-700 text-white cursor-pointer',
  booked: 'bg-slate-200 border-slate-200 text-slate-400 cursor-not-allowed',
  blocked: 'bg-slate-200 border-slate-200 text-slate-400 cursor-not-allowed',
};

const typeRing = {
  premium: 'ring-1 ring-gold-400',
  exit_row: 'ring-1 ring-emerald-400',
  extra_legroom: 'ring-1 ring-sky-400',
  standard: '',
};

export default function SeatMap({ seats, cabin, selectedSeats, maxSeats, onToggle }) {
  const cabinSeats = useMemo(() => seats.filter((s) => s.cabin === cabin), [seats, cabin]);

  const rows = useMemo(() => {
    const byRow = new Map();
    for (const seat of cabinSeats) {
      if (!byRow.has(seat.row)) byRow.set(seat.row, []);
      byRow.get(seat.row).push(seat);
    }
    return [...byRow.entries()]
      .sort((a, b) => a[0] - b[0])
      .map(([row, list]) => [row, list.sort((a, b) => a.column.localeCompare(b.column))]);
  }, [cabinSeats]);

  const columns = useMemo(() => {
    const cols = [...new Set(cabinSeats.map((s) => s.column))].sort();
    return cols;
  }, [cabinSeats]);

  // Insert an aisle gap roughly in the middle for readability
  const aisleAfter = columns[Math.ceil(columns.length / 2) - 1];

  if (cabinSeats.length === 0) {
    return (
      <p className="py-10 text-center text-sm text-slate-500">
        No seat map is available for the {cabinLabel(cabin)} cabin on this aircraft.
      </p>
    );
  }

  const isSelected = (seat) => selectedSeats.some((s) => s.seatId === seat._id);

  const handleClick = (seat) => {
    if (seat.status !== 'available') return;
    const selected = isSelected(seat);
    if (!selected && selectedSeats.length >= maxSeats) return;
    onToggle(seat);
  };

  return (
    <div>
      <div className="mb-4 flex flex-wrap gap-x-5 gap-y-2 text-xs text-slate-600">
        <span className="flex items-center gap-1.5"><span className="h-4 w-4 rounded border border-slate-300 bg-white" /> Available</span>
        <span className="flex items-center gap-1.5"><span className="h-4 w-4 rounded border border-brand-700 bg-brand-600" /> Selected</span>
        <span className="flex items-center gap-1.5"><span className="h-4 w-4 rounded border border-slate-200 bg-slate-200" /> Occupied</span>
        <span className="flex items-center gap-1.5"><span className="h-4 w-4 rounded border border-slate-300 bg-white ring-1 ring-gold-400" /> Premium</span>
        <span className="flex items-center gap-1.5"><span className="h-4 w-4 rounded border border-slate-300 bg-white ring-1 ring-emerald-400" /> Exit row</span>
        <span className="flex items-center gap-1.5"><span className="h-4 w-4 rounded border border-slate-300 bg-white ring-1 ring-sky-400" /> Extra legroom</span>
      </div>

      <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-slate-50 p-4">
        <div className="mx-auto w-max">
          {/* Column headers */}
          <div className="mb-2 flex items-center gap-1.5">
            <span className="w-8" />
            {columns.map((c) => (
              <span key={c} className={`flex w-9 justify-center text-xs font-medium text-slate-400 ${c === aisleAfter ? 'mr-5' : ''}`}>
                {c}
              </span>
            ))}
          </div>
          {rows.map(([row, list]) => (
            <div key={row} className="mb-1.5 flex items-center gap-1.5">
              <span className="w-8 text-right text-xs font-medium text-slate-400">{row}</span>
              {columns.map((col) => {
                const seat = list.find((s) => s.column === col);
                if (!seat) {
                  return <span key={col} className={`w-9 ${col === aisleAfter ? 'mr-5' : ''}`} />;
                }
                const state = isSelected(seat) ? 'selected' : seat.status;
                return (
                  <button
                    key={seat._id}
                    type="button"
                    disabled={seat.status !== 'available'}
                    onClick={() => handleClick(seat)}
                    title={`${seat.seatNumber} · ${cabinLabel(seat.cabin)}${seat.price > 0 ? ` · +${formatMoney(seat.price)}` : ' · Free'}`}
                    aria-label={`Seat ${seat.seatNumber}, ${seat.status === 'available' ? (seat.price > 0 ? `${formatMoney(seat.price)} fee` : 'free') : 'occupied'}`}
                    aria-pressed={state === 'selected'}
                    className={`flex h-9 w-9 items-center justify-center rounded-lg border text-[10px] font-semibold transition-colors ${seatColors[state]} ${typeRing[seat.type]} ${col === aisleAfter ? 'mr-5' : ''}`}
                  >
                    {seat.seatNumber}
                  </button>
                );
              })}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
