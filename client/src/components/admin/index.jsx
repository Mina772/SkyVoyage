import { Search } from 'lucide-react';
import { Skeleton, EmptyState, ErrorState, Pagination } from '../ui/index.jsx';

/** Page header used across admin pages. */
export const AdminHeader = ({ title, subtitle, actions }) => (
  <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
    <div>
      <h1 className="font-display text-2xl font-bold text-slate-900">{title}</h1>
      {subtitle && <p className="mt-0.5 text-sm text-slate-500">{subtitle}</p>}
    </div>
    {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
  </div>
);

/** KPI stat card. */
export const StatCard = ({ icon: Icon, label, value, hint, accent = 'text-brand-600 bg-brand-50' }) => (
  <div className="card flex items-start gap-4 p-5">
    {Icon && (
      <span className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ${accent}`}>
        <Icon className="h-5 w-5" />
      </span>
    )}
    <div className="min-w-0">
      <p className="text-sm text-slate-500">{label}</p>
      <p className="truncate text-2xl font-bold text-slate-900">{value}</p>
      {hint && <p className="text-xs text-slate-400">{hint}</p>}
    </div>
  </div>
);

/** Debounce-free simple search box (submit on enter). */
export const SearchBox = ({ id = 'admin-search', value, onChange, placeholder = 'Search…' }) => (
  <div className="relative">
    <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
    <label htmlFor={id} className="sr-only">{placeholder}</label>
    <input
      id={id}
      type="search"
      className="input w-64 pl-9"
      placeholder={placeholder}
      value={value}
      onChange={(e) => onChange(e.target.value)}
    />
  </div>
);

/**
 * Generic admin data table.
 * columns: [{ key, header, render?(row), className? }]
 */
export const DataTable = ({ columns, rows, loading, error, onRetry, meta, onPage, emptyTitle = 'No records found', rowKey = '_id' }) => {
  if (error) return <ErrorState message={error} onRetry={onRetry} />;
  if (loading) {
    return (
      <div className="space-y-2">
        {Array.from({ length: 6 }).map((_, i) => (
          <Skeleton key={i} className="h-14 rounded-xl" />
        ))}
      </div>
    );
  }
  if (!rows || rows.length === 0) return <EmptyState title={emptyTitle} />;

  return (
    <>
      <div className="card overflow-x-auto">
        <table className="w-full min-w-max text-left text-sm">
          <thead>
            <tr className="border-b border-slate-200 bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
              {columns.map((c) => (
                <th key={c.key} className={`px-4 py-3 font-semibold ${c.className || ''}`}>
                  {c.header}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr key={row[rowKey]} className="border-b border-slate-100 last:border-0 hover:bg-slate-50/70">
                {columns.map((c) => (
                  <td key={c.key} className={`px-4 py-3 ${c.className || ''}`}>
                    {c.render ? c.render(row) : row[c.key] ?? '—'}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <Pagination meta={meta} onPage={onPage} />
    </>
  );
};
