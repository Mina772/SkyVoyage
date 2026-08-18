import {
  BadgeDollarSign,
  CalendarDays,
  Ticket,
  Users,
  Percent,
  Undo2,
  TrendingUp,
  Wallet,
} from 'lucide-react';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  BarChart,
  Bar,
  PieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  Legend,
} from 'recharts';
import { useApi } from '../../hooks/useApi.js';
import { useSeo } from '../../hooks/useSeo.js';
import { AdminHeader, StatCard } from '../../components/admin/index.jsx';
import { PageSpinner, ErrorState } from '../../components/ui/index.jsx';
import { formatMoney } from '../../utils/format.js';

const PIE_COLORS = ['#10b981', '#f59e0b', '#ef4444', '#64748b', '#8b5cf6', '#0ea5e9', '#f97316'];

export default function AdminDashboard() {
  useSeo({ title: 'Admin dashboard' });
  const { data: overview, loading, error, refetch } = useApi('/admin/overview');
  const { data: reports, loading: reportsLoading } = useApi('/admin/reports', { params: { days: 30 } });

  if (loading) return <PageSpinner label="Loading dashboard…" />;
  if (error) return <ErrorState message={error} onRetry={refetch} />;
  if (!overview) return null;

  return (
    <div>
      <AdminHeader title="Dashboard" subtitle="Platform performance at a glance" />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard icon={BadgeDollarSign} label="Total revenue" value={formatMoney(overview.revenue.total)} hint={`${formatMoney(overview.revenue.refunded)} refunded`} />
        <StatCard icon={CalendarDays} label="Revenue today" value={formatMoney(overview.revenue.today)} hint={`${formatMoney(overview.revenue.month)} this month`} accent="text-emerald-600 bg-emerald-50" />
        <StatCard icon={Ticket} label="Total bookings" value={overview.bookings.total} hint={`${overview.bookings.confirmed} confirmed · ${overview.bookings.pending} pending · ${overview.bookings.cancelled} cancelled`} accent="text-sky-600 bg-sky-50" />
        <StatCard icon={Users} label="Customers" value={overview.customers.total} hint={`+${overview.customers.new30d} in last 30 days`} accent="text-violet-600 bg-violet-50" />
        <StatCard icon={Percent} label="Conversion rate" value={`${overview.conversionRate}%`} hint="confirmed bookings / searches (30d)" accent="text-amber-600 bg-amber-50" />
        <StatCard icon={Wallet} label="Avg booking value" value={formatMoney(overview.averageBookingValue)} accent="text-teal-600 bg-teal-50" />
        <StatCard icon={Undo2} label="Refunds" value={overview.refundCount} hint={formatMoney(overview.revenue.refunded)} accent="text-rose-600 bg-rose-50" />
        <StatCard icon={TrendingUp} label="Completed trips" value={overview.bookings.completed} accent="text-indigo-600 bg-indigo-50" />
      </div>

      {reportsLoading && <div className="mt-8"><PageSpinner label="Loading charts…" /></div>}

      {reports && (
        <div className="mt-8 grid grid-cols-1 gap-6 xl:grid-cols-2">
          <section className="card p-5" aria-label="Revenue over time">
            <h2 className="mb-4 font-semibold text-slate-900">Revenue — last 30 days</h2>
            <ResponsiveContainer width="100%" height={280}>
              <AreaChart data={reports.revenueTrend}>
                <defs>
                  <linearGradient id="rev" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#1d4ed8" stopOpacity={0.35} />
                    <stop offset="95%" stopColor="#1d4ed8" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="date" tick={{ fontSize: 11 }} />
                <YAxis tick={{ fontSize: 11 }} />
                <Tooltip formatter={(v) => formatMoney(v)} />
                <Area type="monotone" dataKey="revenue" stroke="#1d4ed8" fill="url(#rev)" strokeWidth={2} />
              </AreaChart>
            </ResponsiveContainer>
          </section>

          <section className="card p-5" aria-label="Booking volume">
            <h2 className="mb-4 font-semibold text-slate-900">Booking volume — last 30 days</h2>
            <ResponsiveContainer width="100%" height={280}>
              <BarChart data={reports.bookingTrend}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="date" tick={{ fontSize: 11 }} />
                <YAxis tick={{ fontSize: 11 }} allowDecimals={false} />
                <Tooltip />
                <Legend />
                <Bar dataKey="bookings" fill="#94a3b8" radius={[4, 4, 0, 0]} name="All" />
                <Bar dataKey="confirmed" fill="#10b981" radius={[4, 4, 0, 0]} name="Confirmed" />
              </BarChart>
            </ResponsiveContainer>
          </section>

          <section className="card p-5" aria-label="Payment status breakdown">
            <h2 className="mb-4 font-semibold text-slate-900">Payment status</h2>
            <ResponsiveContainer width="100%" height={280}>
              <PieChart>
                <Pie data={reports.paymentBreakdown} dataKey="count" nameKey="status" innerRadius={60} outerRadius={100} paddingAngle={2}>
                  {reports.paymentBreakdown.map((entry, i) => (
                    <Cell key={entry.status} fill={PIE_COLORS[i % PIE_COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip />
                <Legend />
              </PieChart>
            </ResponsiveContainer>
          </section>

          <section className="card p-5" aria-label="Popular destinations">
            <h2 className="mb-4 font-semibold text-slate-900">Popular destinations</h2>
            <ResponsiveContainer width="100%" height={280}>
              <BarChart data={reports.popularDestinations} layout="vertical">
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis type="number" tick={{ fontSize: 11 }} allowDecimals={false} />
                <YAxis type="category" dataKey="city" width={90} tick={{ fontSize: 11 }} />
                <Tooltip />
                <Bar dataKey="bookings" fill="#0ea5e9" radius={[0, 4, 4, 0]} name="Bookings" />
              </BarChart>
            </ResponsiveContainer>
          </section>

          <section className="card p-5 xl:col-span-2" aria-label="Customer growth">
            <h2 className="mb-4 font-semibold text-slate-900">Customer growth — last 90 days</h2>
            <ResponsiveContainer width="100%" height={240}>
              <AreaChart data={reports.customerGrowth}>
                <defs>
                  <linearGradient id="cust" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#8b5cf6" stopOpacity={0.35} />
                    <stop offset="95%" stopColor="#8b5cf6" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="date" tick={{ fontSize: 11 }} />
                <YAxis tick={{ fontSize: 11 }} allowDecimals={false} />
                <Tooltip />
                <Area type="monotone" dataKey="customers" stroke="#8b5cf6" fill="url(#cust)" strokeWidth={2} name="New customers" />
              </AreaChart>
            </ResponsiveContainer>
          </section>
        </div>
      )}
    </div>
  );
}
