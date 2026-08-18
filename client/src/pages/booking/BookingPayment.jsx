import { useEffect, useRef, useState } from 'react';
import { useSelector } from 'react-redux';
import { useNavigate, useSearchParams, Navigate, Link } from 'react-router-dom';
import { ShieldCheck, Clock } from 'lucide-react';
import BookingSteps from '../../components/booking/BookingSteps.jsx';
import FlightSummaryCard from '../../components/booking/FlightSummaryCard.jsx';
import { api, errorMessage } from '../../services/api.js';
import { useSeo } from '../../hooks/useSeo.js';
import { PageSpinner, Alert } from '../../components/ui/index.jsx';
import { formatMoney } from '../../utils/format.js';

const POLL_INTERVAL_MS = 5000;

export default function BookingPayment() {
  useSeo({ title: 'Secure payment' });
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const booking = useSelector((s) => s.booking);

  const [session, setSession] = useState(null);
  const [error, setError] = useState('');
  const [status, setStatus] = useState('initializing'); // initializing | awaiting | verifying | failed
  const [remaining, setRemaining] = useState(null);
  const pollRef = useRef(null);
  const startedRef = useRef(false);

  // Returned from Paymob redirect?
  const returnedTxn = params.get('id');
  const returnedOrder = params.get('order');

  useEffect(() => {
    if (startedRef.current) return;
    startedRef.current = true;

    const run = async () => {
      // Case 1: user returned from Paymob checkout — verify server-side.
      if (returnedTxn && returnedOrder) {
        setStatus('verifying');
        try {
          const query = {};
          for (const [k, v] of params.entries()) query[k] = v;
          const { data } = await api.get('/payments/verify', { params: query });
          const { payment, booking: b } = data.data;
          if (payment.status === 'paid') {
            navigate(`/booking/confirmation/${payment.booking}`, { replace: true });
          } else {
            setStatus('failed');
            setError(
              payment.status === 'cancelled'
                ? 'The payment was cancelled. You can try again below.'
                : 'The payment was not successful. Please try again with a different card.'
            );
          }
        } catch (err) {
          setStatus('failed');
          setError(errorMessage(err));
        }
        return;
      }

      // Case 2: fresh checkout — create Paymob session for the pending booking.
      if (!booking.bookingId) return;
      try {
        const { data } = await api.post('/payments/checkout', { bookingId: booking.bookingId });
        setSession(data.data);
        setStatus('awaiting');
      } catch (err) {
        setStatus('failed');
        setError(errorMessage(err));
      }
    };
    run();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Poll payment status while the iframe is displayed (webhook may confirm first).
  useEffect(() => {
    if (status !== 'awaiting' || !session?.paymentId) return undefined;
    pollRef.current = setInterval(async () => {
      try {
        const { data } = await api.get(`/payments/${session.paymentId}/status`);
        const { payment, booking: b } = data.data;
        if (payment.status === 'paid') {
          clearInterval(pollRef.current);
          navigate(`/booking/confirmation/${payment.booking}`, { replace: true });
        } else if (['failed', 'cancelled'].includes(payment.status)) {
          clearInterval(pollRef.current);
          setStatus('failed');
          setError('The payment did not complete. You can try again below.');
        }
      } catch {
        /* keep polling */
      }
    }, POLL_INTERVAL_MS);
    return () => clearInterval(pollRef.current);
  }, [status, session, navigate]);

  // Countdown for booking hold expiry
  useEffect(() => {
    if (!session?.expiresAt) return undefined;
    const tick = () => {
      const ms = new Date(session.expiresAt) - Date.now();
      if (ms <= 0) {
        setRemaining('expired');
        setStatus('failed');
        setError('Your booking hold has expired. Please start a new booking.');
      } else {
        const min = Math.floor(ms / 60000);
        const sec = Math.floor((ms % 60000) / 1000);
        setRemaining(`${min}:${String(sec).padStart(2, '0')}`);
      }
    };
    tick();
    const t = setInterval(tick, 1000);
    return () => clearInterval(t);
  }, [session]);

  if (!returnedTxn && !booking.bookingId) return <Navigate to="/" replace />;

  const retry = async () => {
    setError('');
    setStatus('initializing');
    try {
      const { data } = await api.post('/payments/checkout', { bookingId: booking.bookingId });
      setSession(data.data);
      setStatus('awaiting');
    } catch (err) {
      setStatus('failed');
      setError(errorMessage(err));
    }
  };

  return (
    <div className="container-page max-w-6xl py-8">
      <BookingSteps current={4} />
      <div className="grid grid-cols-1 gap-8 lg:grid-cols-[1fr_340px]">
        <div className="space-y-4">
          <section className="card overflow-hidden">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 p-5">
              <h1 className="flex items-center gap-2 font-display text-lg font-bold text-slate-900">
                <ShieldCheck className="h-5 w-5 text-emerald-500" />
                Secure payment via Paymob
              </h1>
              {session && remaining && remaining !== 'expired' && (
                <p className="flex items-center gap-1.5 text-sm font-medium text-amber-600" role="timer">
                  <Clock className="h-4 w-4" /> Hold expires in {remaining}
                </p>
              )}
            </div>

            {status === 'initializing' && <PageSpinner label="Preparing secure checkout…" />}
            {status === 'verifying' && <PageSpinner label="Verifying your payment…" />}

            {status === 'failed' && (
              <div className="space-y-4 p-6">
                <Alert variant="error">{error || 'Payment failed.'}</Alert>
                <div className="flex gap-3">
                  {booking.bookingId && remaining !== 'expired' && (
                    <button type="button" className="btn-primary" onClick={retry}>
                      Try payment again
                    </button>
                  )}
                  <Link to="/account/bookings" className="btn-secondary">My bookings</Link>
                  <Link to="/" className="btn-ghost">Home</Link>
                </div>
              </div>
            )}

            {status === 'awaiting' && session && (
              <>
                <div className="flex items-center justify-between bg-slate-50 px-5 py-3 text-sm">
                  <span className="text-slate-600">Amount to pay</span>
                  <span className="font-bold text-brand-700">
                    {formatMoney(session.amount, session.currency === 'EGP' ? 'EGP' : 'USD')}
                  </span>
                </div>
                <iframe
                  src={session.iframeUrl}
                  title="Paymob secure checkout"
                  className="h-[640px] w-full border-0"
                  allow="payment"
                />
              </>
            )}
          </section>
          <p className="text-center text-xs text-slate-500">
            Payments are processed by Paymob. Your card details never touch SkyVoyage servers.
          </p>
        </div>

        <FlightSummaryCard showQuote />
      </div>
    </div>
  );
}
