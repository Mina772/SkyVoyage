import { NavLink, Outlet } from 'react-router-dom';
import { useSelector } from 'react-redux';
import { LayoutDashboard, Ticket, User, Users, Bell } from 'lucide-react';
import Navbar from '../components/layout/Navbar.jsx';
import Footer from '../components/layout/Footer.jsx';

const links = [
  { to: '/account', end: true, icon: LayoutDashboard, label: 'Dashboard' },
  { to: '/account/bookings', icon: Ticket, label: 'My bookings' },
  { to: '/account/profile', icon: User, label: 'Profile' },
  { to: '/account/passengers', icon: Users, label: 'Saved passengers' },
  { to: '/account/notifications', icon: Bell, label: 'Notifications' },
];

export default function AccountLayout() {
  const user = useSelector((s) => s.auth.user);

  return (
    <div className="flex min-h-screen flex-col bg-slate-50">
      <Navbar />
      <div className="container-page flex-1 py-8">
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-[240px_1fr]">
          <aside aria-label="Account navigation">
            <div className="card p-4 lg:sticky lg:top-20">
              <p className="mb-3 truncate px-2 text-sm font-semibold text-slate-800">
                {user?.firstName} {user?.lastName}
              </p>
              <nav className="flex gap-1 overflow-x-auto lg:flex-col">
                {links.map(({ to, end, icon: Icon, label }) => (
                  <NavLink
                    key={to}
                    to={to}
                    end={end}
                    className={({ isActive }) =>
                      `flex items-center gap-2.5 whitespace-nowrap rounded-lg px-3 py-2 text-sm font-medium transition-colors ${
                        isActive ? 'bg-brand-50 text-brand-700' : 'text-slate-600 hover:bg-slate-100'
                      }`
                    }
                  >
                    <Icon className="h-4 w-4" />
                    {label}
                  </NavLink>
                ))}
              </nav>
            </div>
          </aside>
          <main className="min-w-0">
            <Outlet />
          </main>
        </div>
      </div>
      <Footer />
    </div>
  );
}
