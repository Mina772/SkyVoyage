export const formatMoney = (amount, currency = 'USD') =>
  new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency,
    maximumFractionDigits: amount % 1 === 0 ? 0 : 2,
  }).format(amount ?? 0);

export const formatDuration = (minutes) => {
  if (minutes == null) return '—';
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return h > 0 ? `${h}h ${m ? `${m}m` : ''}`.trim() : `${m}m`;
};

export const formatTime = (date) =>
  new Date(date).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit', timeZone: 'UTC' });

export const formatDate = (date) =>
  new Date(date).toLocaleDateString('en-GB', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    timeZone: 'UTC',
  });

export const formatDateShort = (date) =>
  new Date(date).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', timeZone: 'UTC' });

export const formatDateTime = (date) =>
  new Date(date).toLocaleString('en-GB', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });

export const cabinLabel = (cabin) =>
  ({
    economy: 'Economy',
    premium_economy: 'Premium Economy',
    business: 'Business',
    first: 'First Class',
  })[cabin] || cabin;

export const stopsLabel = (stops) => {
  const n = stops?.length || 0;
  if (n === 0) return 'Non-stop';
  return n === 1 ? '1 stop' : `${n} stops`;
};

export const statusColor = (status) =>
  ({
    // bookings
    pending: 'bg-amber-100 text-amber-800',
    confirmed: 'bg-emerald-100 text-emerald-800',
    completed: 'bg-sky-100 text-sky-800',
    cancelled: 'bg-rose-100 text-rose-700',
    expired: 'bg-slate-100 text-slate-600',
    refunded: 'bg-violet-100 text-violet-700',
    // payments
    paid: 'bg-emerald-100 text-emerald-800',
    processing: 'bg-amber-100 text-amber-800',
    failed: 'bg-rose-100 text-rose-700',
    partially_refunded: 'bg-violet-100 text-violet-700',
    // flights
    scheduled: 'bg-emerald-100 text-emerald-800',
    boarding: 'bg-sky-100 text-sky-800',
    departed: 'bg-indigo-100 text-indigo-700',
    delayed: 'bg-amber-100 text-amber-800',
    // users / general
    active: 'bg-emerald-100 text-emerald-800',
    suspended: 'bg-rose-100 text-rose-700',
    deleted: 'bg-slate-100 text-slate-600',
    approved: 'bg-emerald-100 text-emerald-800',
    rejected: 'bg-rose-100 text-rose-700',
    hidden: 'bg-slate-100 text-slate-600',
    new: 'bg-sky-100 text-sky-800',
    in_progress: 'bg-amber-100 text-amber-800',
    resolved: 'bg-emerald-100 text-emerald-800',
    archived: 'bg-slate-100 text-slate-600',
    requested: 'bg-amber-100 text-amber-800',
    none: 'bg-slate-100 text-slate-600',
  })[status] || 'bg-slate-100 text-slate-700';

export const todayISO = () => new Date().toISOString().slice(0, 10);
