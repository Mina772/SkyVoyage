import { useMemo, useState } from 'react';
import { useSearchParams, Link } from 'react-router-dom';
import { SlidersHorizontal, X } from 'lucide-react';
import SearchWidget from '../components/flight/SearchWidget.jsx';
import FlightCard from '../components/flight/FlightCard.jsx';
import FiltersSidebar from '../components/flight/FiltersSidebar.jsx';
import { useApi } from '../hooks/useApi.js';
import { useSeo } from '../hooks/useSeo.js';
import { Skeleton, ErrorState, EmptyState, Pagination } from '../components/ui/index.jsx';
import { formatDate } from '../utils/format.js';

const SORTS = [
  { value: 'price', label: 'Cheapest' },
  { value: 'duration', label: 'Fastest' },
  { value: 'departure', label: 'Earliest departure' },
  { value: 'arrival', label: 'Earliest arrival' },
];

export default function SearchResults() {
  const [params] = useSearchParams();
  const origin = params.get('origin') || '';
  const destination = params.get('destination') || '';
  const date = params.get('date') || '';
  const returnDate = params.get('returnDate') || '';
  const passengers = Number(params.get('passengers')) || 1;
  const cabin = params.get('cabin') || 'economy';

  const [sort, setSort] = useState('price');
  const [page, setPage] = useState(1);
  const [filters, setFilters] = useState({
    airlines: '',
    maxStops: '',
    departureWindow: '',
    arrivalWindow: '',
    maxPrice: '',
    refundable: false,
  });
  const [showFilters, setShowFilters] = useState(false);
  const [leg, setLeg] = useState('outbound'); // outbound | return

  useSeo({
    title: origin && destination ? `Flights ${origin} → ${destination}` : 'Search flights',
    description: `Compare flight fares from ${origin || 'anywhere'} to ${destination || 'anywhere'} and book securely online with SkyVoyage.`,
  });

  const activeDate = leg === 'return' ? returnDate : date;
  const activeOrigin = leg === 'return' ? destination : origin;
  const activeDestination = leg === 'return' ? origin : destination;

  const queryParams = useMemo(() => {
    const p = {
      origin: activeOrigin,
      destination: activeDestination,
      date: activeDate,
      passengers,
      cabin,
      sort,
      page,
      limit: 10,
    };
    if (filters.airlines) p.airlines = filters.airlines;
    if (filters.maxStops !== '') p.maxStops = filters.maxStops;
    if (filters.departureWindow) p.departureWindow = filters.departureWindow;
    if (filters.arrivalWindow) p.arrivalWindow = filters.arrivalWindow;
    if (filters.maxPrice) p.maxPrice = filters.maxPrice;
    if (filters.refundable) p.refundable = 'true';
    return p;
  }, [activeOrigin, activeDestination, activeDate, passengers, cabin, sort, page, filters]);

  const canSearch = Boolean(activeOrigin && activeDestination && activeDate);
  const { data: flights, meta, loading, error, refetch } = useApi(canSearch ? '/flights/search' : null, {
    params: queryParams,
  });

  const flightQuery = `passengers=${passengers}&cabin=${cabin}${returnDate ? `&returnDate=${returnDate}` : ''}`;

  const handleFilters = (next) => {
    setFilters(next);
    setPage(1);
  };

  return (
    <div className="bg-slate-50">
      <div className="border-b border-slate-200 bg-white py-6">
        <div className="container-page">
          <SearchWidget compact />
        </div>
      </div>

      <div className="container-page py-8">
        {!canSearch ? (
          <EmptyState
            title="Start your search"
            description="Choose an origin, destination and date above to see available flights."
          />
        ) : (
          <>
            {returnDate && (
              <div className="mb-5 flex gap-2" role="tablist" aria-label="Trip legs">
                {[
                  { v: 'outbound', label: `Outbound · ${formatDate(date)}` },
                  { v: 'return', label: `Return · ${formatDate(returnDate)}` },
                ].map(({ v, label }) => (
                  <button
                    key={v}
                    type="button"
                    role="tab"
                    aria-selected={leg === v}
                    onClick={() => {
                      setLeg(v);
                      setPage(1);
                    }}
                    className={`rounded-full px-4 py-2 text-sm font-medium ${
                      leg === v ? 'bg-brand-600 text-white' : 'bg-white text-slate-600 shadow-sm hover:bg-slate-100'
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>
            )}

            <div className="grid grid-cols-1 gap-6 lg:grid-cols-[280px_1fr]">
              <div className="hidden lg:block">
                <FiltersSidebar filters={filters} onChange={handleFilters} />
              </div>

              <div className="min-w-0">
                <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
                  <p className="text-sm text-slate-600">
                    {loading ? 'Searching…' : `${meta?.total ?? flights?.length ?? 0} flights found`}{' '}
                    <span className="font-medium">
                      {activeOrigin} → {activeDestination}
                    </span>
                  </p>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      className="btn-secondary lg:hidden"
                      onClick={() => setShowFilters(true)}
                    >
                      <SlidersHorizontal className="h-4 w-4" /> Filters
                    </button>
                    <label htmlFor="sort" className="sr-only">
                      Sort by
                    </label>
                    <select
                      id="sort"
                      className="input w-auto py-2"
                      value={sort}
                      onChange={(e) => {
                        setSort(e.target.value);
                        setPage(1);
                      }}
                    >
                      {SORTS.map((s) => (
                        <option key={s.value} value={s.value}>
                          Sort: {s.label}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                {error && <ErrorState message={error} onRetry={refetch} />}

                {loading && (
                  <div className="space-y-4">
                    {Array.from({ length: 4 }).map((_, i) => (
                      <Skeleton key={i} className="h-44 rounded-2xl" />
                    ))}
                  </div>
                )}

                {!loading && !error && flights?.length === 0 && (
                  <EmptyState
                    title="No flights match your search"
                    description="Try different dates, remove some filters, or search a nearby airport."
                    action={
                      <Link to="/" className="btn-secondary">
                        New search
                      </Link>
                    }
                  />
                )}

                {!loading && !error && flights?.length > 0 && (
                  <div className="space-y-4">
                    {flights.map((flight) => (
                      <FlightCard
                        key={flight._id}
                        flight={flight}
                        cabin={cabin}
                        passengers={passengers}
                        query={flightQuery}
                      />
                    ))}
                  </div>
                )}

                <Pagination meta={meta} onPage={setPage} />
              </div>
            </div>
          </>
        )}
      </div>

      {/* Mobile filter drawer */}
      {showFilters && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div className="absolute inset-0 bg-black/50" onClick={() => setShowFilters(false)} aria-hidden="true" />
          <div className="absolute inset-y-0 right-0 w-80 max-w-full overflow-y-auto bg-slate-50 p-4">
            <div className="mb-3 flex items-center justify-between">
              <h2 className="font-semibold">Filters</h2>
              <button
                type="button"
                onClick={() => setShowFilters(false)}
                aria-label="Close filters"
                className="rounded-lg p-2 hover:bg-slate-200"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <FiltersSidebar filters={filters} onChange={handleFilters} />
          </div>
        </div>
      )}
    </div>
  );
}
