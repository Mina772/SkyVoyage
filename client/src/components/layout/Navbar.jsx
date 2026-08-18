import { useState, useEffect } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { useSelector, useDispatch } from 'react-redux';
import { Plane, Menu, X, User, Bell, LogOut, LayoutDashboard, Ticket } from 'lucide-react';
import { logout } from '../../features/auth/authSlice.js';
import { api } from '../../services/api.js';

const navLinkClass = ({ isActive }) =>
  `rounded-lg px-3 py-2 text-sm font-medium transition-colors ${
    isActive ? 'text-brand-700 bg-brand-50' : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
  }`;

export default function Navbar() {
  const { user, status } = useSelector((s) => s.auth);
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [unread, setUnread] = useState(0);

  const isStaff = user && ['support', 'manager', 'admin', 'superadmin'].includes(user.role);

  useEffect(() => {
    let cancelled = false;
    if (status === 'authenticated') {
      api
        .get('/users/notifications', { params: { limit: 1 } })
        .then(({ data }) => !cancelled && setUnread(data.meta?.unreadCount || 0))
        .catch(() => {});
    }
    return () => {
      cancelled = true;
    };
  }, [status]);

  const handleLogout = async () => {
    await dispatch(logout());
    setMenuOpen(false);
    navigate('/');
  };

  return (
    <header className="sticky top-0 z-40 border-b border-slate-200 bg-white/90 backdrop-blur">
      <div className="container-page flex h-16 items-center justify-between">
        <Link to="/" className="flex items-center gap-2" aria-label="SkyVoyage home">
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-brand-950 text-gold-400">
            <Plane className="h-5 w-5" />
          </span>
          <span className="font-display text-xl font-bold text-brand-950">SkyVoyage</span>
        </Link>

        <nav className="hidden items-center gap-1 md:flex" aria-label="Main navigation">
          <NavLink to="/" className={navLinkClass} end>
            Home
          </NavLink>
          <NavLink to="/search" className={navLinkClass}>
            Flights
          </NavLink>
          <NavLink to="/contact" className={navLinkClass}>
            Contact
          </NavLink>
          {isStaff && (
            <NavLink to="/admin" className={navLinkClass}>
              Admin
            </NavLink>
          )}
        </nav>

        <div className="hidden items-center gap-2 md:flex">
          {status === 'authenticated' ? (
            <>
              <Link
                to="/account/notifications"
                className="relative rounded-lg p-2 text-slate-500 hover:bg-slate-100"
                aria-label={`Notifications${unread ? ` (${unread} unread)` : ''}`}
              >
                <Bell className="h-5 w-5" />
                {unread > 0 && (
                  <span className="absolute -right-0.5 -top-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-rose-500 px-1 text-[10px] font-bold text-white">
                    {unread > 9 ? '9+' : unread}
                  </span>
                )}
              </Link>
              <div className="relative">
                <button
                  type="button"
                  onClick={() => setMenuOpen((v) => !v)}
                  className="flex items-center gap-2 rounded-xl border border-slate-200 py-1.5 pl-2 pr-3 text-sm font-medium hover:bg-slate-50"
                  aria-expanded={menuOpen}
                  aria-haspopup="menu"
                >
                  <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-brand-100 text-brand-700">
                    {user.firstName?.[0]}
                    {user.lastName?.[0]}
                  </span>
                  {user.firstName}
                </button>
                {menuOpen && (
                  <div
                    className="absolute right-0 mt-2 w-52 animate-fade-in rounded-xl border border-slate-200 bg-white p-1.5 shadow-lift"
                    role="menu"
                  >
                    <Link to="/account" className="flex items-center gap-2 rounded-lg px-3 py-2 text-sm hover:bg-slate-50" role="menuitem" onClick={() => setMenuOpen(false)}>
                      <User className="h-4 w-4" /> My account
                    </Link>
                    <Link to="/account/bookings" className="flex items-center gap-2 rounded-lg px-3 py-2 text-sm hover:bg-slate-50" role="menuitem" onClick={() => setMenuOpen(false)}>
                      <Ticket className="h-4 w-4" /> My bookings
                    </Link>
                    {isStaff && (
                      <Link to="/admin" className="flex items-center gap-2 rounded-lg px-3 py-2 text-sm hover:bg-slate-50" role="menuitem" onClick={() => setMenuOpen(false)}>
                        <LayoutDashboard className="h-4 w-4" /> Admin panel
                      </Link>
                    )}
                    <button
                      type="button"
                      onClick={handleLogout}
                      className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-sm text-rose-600 hover:bg-rose-50"
                      role="menuitem"
                    >
                      <LogOut className="h-4 w-4" /> Log out
                    </button>
                  </div>
                )}
              </div>
            </>
          ) : (
            <>
              <Link to="/login" className="btn-ghost">
                Log in
              </Link>
              <Link to="/register" className="btn-primary">
                Sign up
              </Link>
            </>
          )}
        </div>

        <button
          type="button"
          className="rounded-lg p-2 text-slate-600 hover:bg-slate-100 md:hidden"
          onClick={() => setMobileOpen((v) => !v)}
          aria-label="Toggle menu"
          aria-expanded={mobileOpen}
        >
          {mobileOpen ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
        </button>
      </div>

      {mobileOpen && (
        <nav className="border-t border-slate-200 bg-white px-4 py-3 md:hidden" aria-label="Mobile navigation">
          <div className="flex flex-col gap-1">
            <NavLink to="/" className={navLinkClass} end onClick={() => setMobileOpen(false)}>
              Home
            </NavLink>
            <NavLink to="/search" className={navLinkClass} onClick={() => setMobileOpen(false)}>
              Flights
            </NavLink>
            <NavLink to="/contact" className={navLinkClass} onClick={() => setMobileOpen(false)}>
              Contact
            </NavLink>
            {status === 'authenticated' ? (
              <>
                <NavLink to="/account" className={navLinkClass} onClick={() => setMobileOpen(false)}>
                  My account
                </NavLink>
                <NavLink to="/account/bookings" className={navLinkClass} onClick={() => setMobileOpen(false)}>
                  My bookings
                </NavLink>
                {isStaff && (
                  <NavLink to="/admin" className={navLinkClass} onClick={() => setMobileOpen(false)}>
                    Admin panel
                  </NavLink>
                )}
                <button type="button" onClick={handleLogout} className="rounded-lg px-3 py-2 text-left text-sm font-medium text-rose-600 hover:bg-rose-50">
                  Log out
                </button>
              </>
            ) : (
              <div className="mt-2 flex gap-2">
                <Link to="/login" className="btn-secondary flex-1" onClick={() => setMobileOpen(false)}>
                  Log in
                </Link>
                <Link to="/register" className="btn-primary flex-1" onClick={() => setMobileOpen(false)}>
                  Sign up
                </Link>
              </div>
            )}
          </div>
        </nav>
      )}
    </header>
  );
}
