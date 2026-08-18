import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useApi } from '../../hooks/useApi.js';
import { useSeo } from '../../hooks/useSeo.js';
import { Skeleton, Badge, EmptyState, ErrorState, Pagination } from '../../components/ui/index.jsx';
import { formatDate, formatTime, formatMoney, cabinLabel } from '../../utils/format.js';

const TABS = [
  { value: 'upcoming', label: 'Upcoming' },
  { value: 'all', label: 'All bookings' },
  { value: 'cancelled', label: 'Cancelled' },
];

export default function MyBookings() {
  useSeo({ title: 'My bookings' });
  const [tab, setTab] = useState('upcoming');
  const [page, setPage] = useState(1);

  const params = { page, limit: 10 };
  if (tab === 'upcoming') params.upcoming = 'true';
  if (tab === 'cancelled') params.status = 'cancelled';

  const { data: bookings, meta, loading, error, refetch } = useApi('/bookings/mine', { params });

  return (
    <div>
      <h1 className="mb-5 font-display text-2xl font-bold text-slate-900">My bookings</h1>

      <div className="mb-5 flex gap-2" role="tablist" aria-label="Booking filters">
        {TABS.map(({ value, label }) => (
          <button
            key={value}
            type="button"
            role="tab"
            aria-selected={tab === value}
            onClick={() => {
              setTab(value);
              setPage(1);
            }}
            className={`rounded-full px-4 py-2 text-sm font-medium ${
              tab === value ? 'bg-brand-600 text-white' : 'bg-white text-slate-600 shadow-sm hover:bg-slate-100'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {error && <ErrorState message={error} onRetry={refetch} />}
      {loading && (
        <div className="space-y-3">
          {Array.from({ length: 4 }).map((_, i) => (
            <Skeleton key={i} className="h-28 rounded-2xl" />
          ))}
        </div>
      )}
      {!loading && !error && bookings?.length === 0 && (
        <EmptyState
          title="No bookings found"
          description={tab === 'upcoming' ? 'You have no upcoming trips.' : 'Nothing to show here yet.'}
          action={<Link to="/" className="btn-primary">Search flights</Link>}
        />
      )}

      <div className="space-y-3">
        {(bookings || []).map((b) => (
          <Link
            key={b._id}
            to={`/account/bookings/${b._id}`}
            className="card flex flex-wrap items-center justify-between gap-4 p-5 transition-shadow hover:shadow-lift"
          >
            <div className="min-w-0">
              <p className="font-semibold text-slate-900">
                {b.flight?.origin?.city} ({b.flight?.origin?.iata}) → {b.flight?.destination?.city} ({b.flight?.destination?.iata})
              </p>
              <p className="text-sm text-slate-500">
                {formatDate(b.flight?.departureTime)} · {formatTime(b.flight?.departureTime)} · {cabinLabel(b.cabin)} ·{' '}
                {b.passengers?.length} {b.passengers?.length === 1 ? 'passenger' : 'passengers'}
              </p>
              <p className="mt-1 font-mono text-xs font-semibold text-slate-400">{b.reference}</p>
            </div>
            <div className="flex items-center gap-4">
              <p className="font-bold text-brand-700">{formatMoney(b.price?.grandTotal, b.price?.currency)}</p>
              <Badge status={b.status} />
            </div>
          </Link>
        ))}
      </div>

      <Pagination meta={meta} onPage={setPage} />
    </div>
  );
}
