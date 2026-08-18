import { lazy, Suspense, useEffect } from 'react';
import { Routes, Route, useLocation } from 'react-router-dom';
import { PageSpinner } from './components/ui/index.jsx';
import { RequireAuth, RequireStaff } from './routes/guards.jsx';

import PublicLayout from './layouts/PublicLayout.jsx';
import AccountLayout from './layouts/AccountLayout.jsx';

import Home from './pages/Home.jsx';
import SearchResults from './pages/SearchResults.jsx';
import FlightDetails from './pages/FlightDetails.jsx';
import Contact from './pages/Contact.jsx';
import NotFound from './pages/NotFound.jsx';

import Login from './pages/auth/Login.jsx';
import Register from './pages/auth/Register.jsx';
import ForgotPassword from './pages/auth/ForgotPassword.jsx';
import ResetPassword from './pages/auth/ResetPassword.jsx';

import BookingPassengers from './pages/booking/BookingPassengers.jsx';
import BookingSeats from './pages/booking/BookingSeats.jsx';
import BookingExtras from './pages/booking/BookingExtras.jsx';
import BookingReview from './pages/booking/BookingReview.jsx';
import BookingPayment from './pages/booking/BookingPayment.jsx';
import BookingConfirmation from './pages/booking/BookingConfirmation.jsx';

import AccountDashboard from './pages/account/AccountDashboard.jsx';
import MyBookings from './pages/account/MyBookings.jsx';
import BookingDetail from './pages/account/BookingDetail.jsx';
import Profile from './pages/account/Profile.jsx';
import SavedPassengers from './pages/account/SavedPassengers.jsx';
import Notifications from './pages/account/Notifications.jsx';

// Admin panel is code-split into its own chunk
const AdminLayout = lazy(() => import('./layouts/AdminLayout.jsx'));
const AdminDashboard = lazy(() => import('./pages/admin/AdminDashboard.jsx'));
const AdminReports = lazy(() => import('./pages/admin/AdminReports.jsx'));
const AdminFlights = lazy(() => import('./pages/admin/AdminFlights.jsx'));
const AdminBookings = lazy(() => import('./pages/admin/AdminBookings.jsx'));
const AdminPayments = lazy(() => import('./pages/admin/AdminPayments.jsx'));
const AdminCoupons = lazy(() => import('./pages/admin/AdminCoupons.jsx'));
const AdminAirlines = lazy(() => import('./pages/admin/AdminAirlines.jsx'));
const AdminAirports = lazy(() => import('./pages/admin/AdminAirports.jsx'));
const AdminAircraft = lazy(() => import('./pages/admin/AdminAircraft.jsx'));
const AdminUsers = lazy(() => import('./pages/admin/AdminUsers.jsx'));
const AdminReviews = lazy(() => import('./pages/admin/AdminReviews.jsx'));
const AdminMessages = lazy(() => import('./pages/admin/AdminMessages.jsx'));
const AdminAuditLogs = lazy(() => import('./pages/admin/AdminAuditLogs.jsx'));
const AdminSettings = lazy(() => import('./pages/admin/AdminSettings.jsx'));

function ScrollToTop() {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo({ top: 0, left: 0, behavior: 'instant' });
  }, [pathname]);
  return null;
}

export default function App() {
  return (
    <>
      <ScrollToTop />
      <Suspense fallback={<PageSpinner label="Loading…" />}>
        <Routes>
          <Route element={<PublicLayout />}>
            {/* Public */}
            <Route path="/" element={<Home />} />
            <Route path="/search" element={<SearchResults />} />
            <Route path="/flights/:id" element={<FlightDetails />} />
            <Route path="/contact" element={<Contact />} />

            {/* Auth */}
            <Route path="/login" element={<Login />} />
            <Route path="/register" element={<Register />} />
            <Route path="/forgot-password" element={<ForgotPassword />} />
            <Route path="/reset-password" element={<ResetPassword />} />

            {/* Booking flow (requires auth) */}
            <Route element={<RequireAuth />}>
              <Route path="/booking/passengers" element={<BookingPassengers />} />
              <Route path="/booking/seats" element={<BookingSeats />} />
              <Route path="/booking/extras" element={<BookingExtras />} />
              <Route path="/booking/review" element={<BookingReview />} />
              <Route path="/booking/payment" element={<BookingPayment />} />
              <Route path="/booking/confirmation/:id" element={<BookingConfirmation />} />

              {/* Customer account */}
              <Route element={<AccountLayout />}>
                <Route path="/account" element={<AccountDashboard />} />
                <Route path="/account/bookings" element={<MyBookings />} />
                <Route path="/account/bookings/:id" element={<BookingDetail />} />
                <Route path="/account/profile" element={<Profile />} />
                <Route path="/account/passengers" element={<SavedPassengers />} />
                <Route path="/account/notifications" element={<Notifications />} />
              </Route>
            </Route>

            <Route path="*" element={<NotFound />} />
          </Route>

          {/* Admin panel (staff only) */}
          <Route element={<RequireStaff />}>
            <Route element={<AdminLayout />}>
              <Route path="/admin" element={<AdminDashboard />} />
              <Route path="/admin/reports" element={<AdminReports />} />
              <Route path="/admin/flights" element={<AdminFlights />} />
              <Route path="/admin/bookings" element={<AdminBookings />} />
              <Route path="/admin/payments" element={<AdminPayments />} />
              <Route path="/admin/coupons" element={<AdminCoupons />} />
              <Route path="/admin/airlines" element={<AdminAirlines />} />
              <Route path="/admin/airports" element={<AdminAirports />} />
              <Route path="/admin/aircraft" element={<AdminAircraft />} />
              <Route path="/admin/users" element={<AdminUsers />} />
              <Route path="/admin/reviews" element={<AdminReviews />} />
              <Route path="/admin/messages" element={<AdminMessages />} />
              <Route path="/admin/audit-logs" element={<AdminAuditLogs />} />
              <Route path="/admin/settings" element={<AdminSettings />} />
            </Route>
          </Route>
        </Routes>
      </Suspense>
    </>
  );
}
