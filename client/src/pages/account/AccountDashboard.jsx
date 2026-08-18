import { Link } from 'react-router-dom';
import { useSelector } from 'react-redux';
import { Ticket, PlaneTakeoff, Bell, ArrowRight } from 'lucide-react';
import { useApi } from '../../hooks/useApi.js';
import { useSeo } from '../../hooks/useSeo.js';
import { Skeleton, Badge, EmptyState } from '../../components/ui/index.jsx';
import { formatDate, formatTime } from '../../utils/format.js';

export default function AccountDashboard() {
  useSeo({ title: 'My account' });
  const user = useSelector((s) => s.auth.user);
  const { data: upcoming, loading } = useApi('/bookings/mine', { params: { upcoming: 'true', limit: 3 } });
  const { data: notifications, meta } = useApi('/users/notifications', { params: { limit: 5 } });

  return (
    <div className="space-y-6">
      <div className="card bg-gradient-to-r from-brand-900 to-brand-700 p-6 text-white">
        <h1 className="font-display text-2xl font-bold">Welcome back, {user?.firstName}!</h1>
        <p className="mt-1 text-brand-100">Manage your trips, passengers and preferences from here.</p>
      </div>

      <section aria-labelledby="upcoming-heading">
        <div className="mb-3 flex items-center justify-between">
          <h2 id="upcoming-heading" className="flex items-center gap-2 font-semibold text-slate-900">
            <PlaneTakeoff className="h-5 w-5 text-brand-600" /> Upcoming trips
          </h2>
          <Link to="/account/bookings" className="flex items-center gap-1 text-sm font-medium text-brand-600 hover:underline">
            All bookings <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>
        {loading ? (
          <div className="space-y-3">
            {Array.from({ length: 2 }).map((_, i) => (
              <Skeleton key={i} className="h-24 rounded-2xl" />
            ))}
          </div>
        ) : upcoming?.length === 0 ? (
          <EmptyState
            title="No upcoming trips"
            description="When you book a flight it will show up here."
            action={<Link to="/" className="btn-primary">Search flights</Link>}
          />
        ) : (
          <div className="space-y-3">
            {(upcoming || []).map((b) => (
              <Link key={b._id} to={`/account/bookings/${b._id}`} className="card flex flex-wrap items-center justify-between gap-3 p-5 transition-shadow hover:shadow-lift">
                <div>
                  <p className="font-semibold text-slate-900">
                    {b.flight?.origin?.city} → {b.flight?.destination?.city}
                  </p>
                  <p className="text-sm text-slate-500">
                    {formatDate(b.flight?.departureTime)} · {formatTime(b.flight?.departureTime)} · {b.flight?.flightNumber}
                  </p>
                </div>
                <div className="flex items-center gap-3">
                  <span className="font-mono text-sm font-semibold text-slate-600">{b.reference}</span>
                  <Badge status={b.status} />
                </div>
              </Link>
            ))}
          </div>
        )}
      </section>

      <section aria-labelledby="notif-heading">
        <div className="mb-3 flex items-center justify-between">
          <h2 id="notif-heading" className="flex items-center gap-2 font-semibold text-slate-900">
            <Bell className="h-5 w-5 text-brand-600" /> Recent notifications
            {meta?.unreadCount > 0 && (
              <span className="rounded-full bg-brand-600 px-2 py-0.5 text-xs font-semibold text-white">
                {meta.unreadCount} new
              </span>
            )}
          </h2>
          <Link to="/account/notifications" className="flex items-center gap-1 text-sm font-medium text-brand-600 hover:underline">
            View all <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>
        {notifications?.length > 0 ? (
          <div className="card divide-y divide-slate-100">
            {notifications.slice(0, 5).map((n) => (
              <div key={n._id} className="flex items-start gap-3 p-4">
                <span className={`mt-1.5 h-2 w-2 shrink-0 rounded-full ${n.isRead ? 'bg-slate-300' : 'bg-brand-600'}`} aria-hidden="true" />
                <div>
                  <p className="text-sm font-medium text-slate-800">{n.title}</p>
                  <p className="text-sm text-slate-500">{n.message}</p>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <p className="text-sm text-slate-500">No notifications yet.</p>
        )}
      </section>

      <section className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        {[
          { to: '/account/bookings', icon: Ticket, label: 'My bookings', desc: 'View, print or cancel bookings' },
          { to: '/account/passengers', icon: PlaneTakeoff, label: 'Saved passengers', desc: 'Book faster with saved details' },
          { to: '/account/profile', icon: Bell, label: 'Profile & security', desc: 'Update your info and password' },
        ].map(({ to, icon: Icon, label, desc }) => (
          <Link key={to} to={to} className="card p-5 transition-shadow hover:shadow-lift">
            <Icon className="mb-2 h-6 w-6 text-brand-600" />
            <p className="font-semibold text-slate-900">{label}</p>
            <p className="text-sm text-slate-500">{desc}</p>
          </Link>
        ))}
      </section>
    </div>
  );
}
