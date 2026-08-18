import { useState } from 'react';
import { NavLink, Outlet, Link } from 'react-router-dom';
import { useSelector, useDispatch } from 'react-redux';
import {
  LayoutDashboard,
  Plane,
  Ticket,
  Users,
  Building2,
  MapPin,
  PlaneTakeoff,
  CreditCard,
  TicketPercent,
  Star,
  Mail,
  BarChart3,
  ScrollText,
  Settings,
  Menu,
  X,
  LogOut,
  Globe,
} from 'lucide-react';
import { logout } from '../features/auth/authSlice.js';

const NAV = [
  { section: 'Overview', items: [
    { to: '/admin', end: true, icon: LayoutDashboard, label: 'Dashboard' },
    { to: '/admin/reports', icon: BarChart3, label: 'Reports' },
  ]},
  { section: 'Operations', items: [
    { to: '/admin/flights', icon: Plane, label: 'Flights' },
    { to: '/admin/bookings', icon: Ticket, label: 'Bookings' },
    { to: '/admin/payments', icon: CreditCard, label: 'Payments' },
    { to: '/admin/coupons', icon: TicketPercent, label: 'Coupons', minRole: 3 },
  ]},
  { section: 'Catalog', items: [
    { to: '/admin/airlines', icon: Building2, label: 'Airlines', minRole: 3 },
    { to: '/admin/airports', icon: MapPin, label: 'Airports', minRole: 3 },
    { to: '/admin/aircraft', icon: PlaneTakeoff, label: 'Aircraft', minRole: 3 },
  ]},
  { section: 'Community', items: [
    { to: '/admin/users', icon: Users, label: 'Users', minRole: 4 },
    { to: '/admin/reviews', icon: Star, label: 'Reviews' },
    { to: '/admin/messages', icon: Mail, label: 'Messages' },
  ]},
  { section: 'System', items: [
    { to: '/admin/audit-logs', icon: ScrollText, label: 'Audit logs', minRole: 4 },
    { to: '/admin/settings', icon: Settings, label: 'Settings', minRole: 5 },
  ]},
];

const ROLE_LEVELS = { customer: 1, support: 2, manager: 3, admin: 4, superadmin: 5 };

export default function AdminLayout() {
  const [open, setOpen] = useState(false);
  const user = useSelector((s) => s.auth.user);
  const dispatch = useDispatch();
  const level = ROLE_LEVELS[user?.role] || 0;

  const sidebar = (
    <nav className="flex h-full flex-col gap-5 overflow-y-auto px-4 py-6" aria-label="Admin navigation">
      <Link to="/" className="flex items-center gap-2 px-2 font-display text-lg font-bold text-white">
        <Plane className="h-5 w-5 text-gold-400" />
        SkyVoyage <span className="rounded bg-white/10 px-1.5 py-0.5 text-[10px] font-medium uppercase tracking-wide text-gold-300">Admin</span>
      </Link>
      {NAV.map(({ section, items }) => {
        const visible = items.filter((i) => !i.minRole || level >= i.minRole);
        if (visible.length === 0) return null;
        return (
          <div key={section}>
            <p className="mb-1.5 px-2 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
              {section}
            </p>
            <div className="space-y-0.5">
              {visible.map(({ to, end, icon: Icon, label }) => (
                <NavLink
                  key={to}
                  to={to}
                  end={end}
                  onClick={() => setOpen(false)}
                  className={({ isActive }) =>
                    `flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-medium transition-colors ${
                      isActive ? 'bg-white/10 text-white' : 'text-slate-300 hover:bg-white/5 hover:text-white'
                    }`
                  }
                >
                  <Icon className="h-4 w-4" />
                  {label}
                </NavLink>
              ))}
            </div>
          </div>
        );
      })}
      <div className="mt-auto space-y-0.5 border-t border-white/10 pt-4">
        <Link to="/" className="flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-medium text-slate-300 hover:bg-white/5 hover:text-white">
          <Globe className="h-4 w-4" /> View site
        </Link>
        <button
          type="button"
          onClick={() => dispatch(logout())}
          className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-medium text-slate-300 hover:bg-white/5 hover:text-white"
        >
          <LogOut className="h-4 w-4" /> Sign out
        </button>
      </div>
    </nav>
  );

  return (
    <div className="min-h-screen bg-slate-100">
      {/* Mobile top bar */}
      <header className="sticky top-0 z-40 flex items-center justify-between bg-brand-950 px-4 py-3 lg:hidden">
        <Link to="/admin" className="font-display text-base font-bold text-white">
          SkyVoyage Admin
        </Link>
        <button
          type="button"
          onClick={() => setOpen((v) => !v)}
          aria-label={open ? 'Close menu' : 'Open menu'}
          aria-expanded={open}
          className="rounded-lg p-2 text-white hover:bg-white/10"
        >
          {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </header>
      {open && (
        <div className="fixed inset-0 z-40 lg:hidden">
          <div className="absolute inset-0 bg-black/50" onClick={() => setOpen(false)} aria-hidden="true" />
          <div className="absolute inset-y-0 left-0 w-72 bg-brand-950">{sidebar}</div>
        </div>
      )}

      <div className="lg:grid lg:grid-cols-[260px_1fr]">
        <aside className="hidden bg-brand-950 lg:block lg:min-h-screen">
          <div className="sticky top-0 h-screen">{sidebar}</div>
        </aside>
        <main className="min-w-0 px-4 py-6 sm:px-6 lg:px-8">
          <div className="mb-6 hidden items-center justify-between lg:flex">
            <p className="text-sm text-slate-500">
              Signed in as <span className="font-medium text-slate-700">{user?.firstName} {user?.lastName}</span>{' '}
              <span className="ml-1 rounded-full bg-brand-100 px-2 py-0.5 text-xs font-medium capitalize text-brand-700">
                {user?.role}
              </span>
            </p>
          </div>
          <Outlet />
        </main>
      </div>
    </div>
  );
}
