import { useState } from 'react';
import { useApi } from '../../hooks/useApi.js';
import { useSeo } from '../../hooks/useSeo.js';
import { AdminHeader } from '../../components/admin/index.jsx';
import { PageSpinner, ErrorState } from '../../components/ui/index.jsx';
import { formatMoney } from '../../utils/format.js';

const RANGES = [7, 30, 90, 180, 365];

export default function AdminReports() {
  useSeo({ title: 'Reports' });
  const [days, setDays] = useState(30);
  const { data, loading, error, refetch } = useApi('/admin/reports', { params: { days } });

  return (
    <div>
      <AdminHeader
        title="Reports"
        subtitle="Aggregated performance across bookings, payments and customers"
        actions={
          <>
            <label htmlFor="range" className="sr-only">Range in days</label>
            <select id="range" className="input w-auto" value={days} onChange={(e) => setDays(Number(e.target.value))}>
              {RANGES.map((d) => (
                <option key={d} value={d}>Last {d} days</option>
              ))}
            </select>
          </>
        }
      />

      {loading && <PageSpinner label="Crunching numbers…" />}
      {error && <ErrorState message={error} onRetry={refetch} />}

      {data && (
        <div className="grid grid-cols-1 gap-6 xl:grid-cols-2">
          <section className="card p-5">
            <h2 className="mb-3 font-semibold text-slate-900">Most booked flights</h2>
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-slate-200 text-xs uppercase text-slate-500">
                  <th className="py-2 font-semibold">Flight</th>
                  <th className="py-2 font-semibold">Route</th>
                  <th className="py-2 text-right font-semibold">Bookings</th>
                  <th className="py-2 text-right font-semibold">Revenue</th>
                </tr>
              </thead>
              <tbody>
                {data.mostBookedFlights.map((f) => (
                  <tr key={f.flightNumber + f.route} className="border-b border-slate-100 last:border-0">
                    <td className="py-2.5 font-medium text-slate-800">{f.flightNumber}</td>
                    <td className="py-2.5 text-slate-600">{f.route}</td>
                    <td className="py-2.5 text-right">{f.bookings}</td>
                    <td className="py-2.5 text-right font-medium">{formatMoney(f.revenue)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </section>

          <section className="card p-5">
            <h2 className="mb-3 font-semibold text-slate-900">Popular airlines</h2>
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-slate-200 text-xs uppercase text-slate-500">
                  <th className="py-2 font-semibold">Airline</th>
                  <th className="py-2 text-right font-semibold">Bookings</th>
                  <th className="py-2 text-right font-semibold">Revenue</th>
                </tr>
              </thead>
              <tbody>
                {data.popularAirlines.map((a) => (
                  <tr key={a.code} className="border-b border-slate-100 last:border-0">
                    <td className="py-2.5 font-medium text-slate-800">{a.name} ({a.code})</td>
                    <td className="py-2.5 text-right">{a.bookings}</td>
                    <td className="py-2.5 text-right font-medium">{formatMoney(a.revenue)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </section>

          <section className="card p-5">
            <h2 className="mb-3 font-semibold text-slate-900">Popular destinations</h2>
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-slate-200 text-xs uppercase text-slate-500">
                  <th className="py-2 font-semibold">Destination</th>
                  <th className="py-2 text-right font-semibold">Bookings</th>
                  <th className="py-2 text-right font-semibold">Revenue</th>
                </tr>
              </thead>
              <tbody>
                {data.popularDestinations.map((d) => (
                  <tr key={d.iata} className="border-b border-slate-100 last:border-0">
                    <td className="py-2.5 font-medium text-slate-800">{d.city}, {d.country} ({d.iata})</td>
                    <td className="py-2.5 text-right">{d.bookings}</td>
                    <td className="py-2.5 text-right font-medium">{formatMoney(d.revenue)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </section>

          <section className="card p-5">
            <h2 className="mb-3 font-semibold text-slate-900">Payment status breakdown</h2>
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-slate-200 text-xs uppercase text-slate-500">
                  <th className="py-2 font-semibold">Status</th>
                  <th className="py-2 text-right font-semibold">Count</th>
                  <th className="py-2 text-right font-semibold">Amount</th>
                </tr>
              </thead>
              <tbody>
                {data.paymentBreakdown.map((p) => (
                  <tr key={p.status} className="border-b border-slate-100 last:border-0">
                    <td className="py-2.5 font-medium capitalize text-slate-800">{p.status.replaceAll('_', ' ')}</td>
                    <td className="py-2.5 text-right">{p.count}</td>
                    <td className="py-2.5 text-right font-medium">{formatMoney(p.amount)}</td>
                  </tr>
                ))}
              </tbody>
            </table>

            <h2 className="mb-3 mt-6 font-semibold text-slate-900">Upcoming flights by status</h2>
            <ul className="space-y-1.5 text-sm">
              {data.flightsSummary.map((f) => (
                <li key={f.status} className="flex justify-between">
                  <span className="capitalize text-slate-600">{f.status}</span>
                  <span className="font-medium text-slate-800">{f.count}</span>
                </li>
              ))}
            </ul>
          </section>
        </div>
      )}
    </div>
  );
}
