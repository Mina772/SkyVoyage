import { useEffect, useState } from 'react';
import { useSelector } from 'react-redux';
import { useApi, useMutation } from '../../hooks/useApi.js';
import { useSeo } from '../../hooks/useSeo.js';
import { AdminHeader } from '../../components/admin/index.jsx';
import { Alert, Field, PageSpinner, ErrorState } from '../../components/ui/index.jsx';

const TOGGLES = [
  { key: 'maintenanceMode', label: 'Maintenance mode', hint: 'Blocks public APIs; only staff can use the platform.' },
  { key: 'allowRegistration', label: 'Allow user registration', hint: 'When off, new customers cannot create accounts.' },
  { key: 'autoApproveReviews', label: 'Auto-approve reviews', hint: 'When off, reviews require manual moderation.' },
  { key: 'couponsEnabled', label: 'Coupon system', hint: 'Allow customers to apply discount codes at checkout.' },
  { key: 'paymentsEnabled', label: 'Payments', hint: 'When off, checkout is disabled platform-wide.' },
  { key: 'emailNotifications', label: 'Email notifications', hint: 'Send transactional emails when configured.' },
];

export default function AdminSettings() {
  useSeo({ title: 'System settings' });
  const me = useSelector((s) => s.auth.user);
  const canEdit = me?.role === 'superadmin';

  const { data, loading, error, refetch } = useApi('/settings');
  const { mutate, loading: saving, error: saveError, setError } = useMutation();
  const [form, setForm] = useState(null);
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    if (data) {
      setForm({
        siteName: data.siteName ?? '',
        logoUrl: data.logoUrl ?? '',
        contactEmail: data.contactEmail ?? '',
        contactPhone: data.contactPhone ?? '',
        contactAddress: data.contactAddress ?? '',
        currency: data.currency ?? 'USD',
        serviceFeePercent: data.serviceFeePercent ?? 0,
        serviceFeeFixed: data.serviceFeeFixed ?? 0,
        bookingHoldMinutes: data.bookingHoldMinutes ?? 30,
        freeCancellationHours: data.freeCancellationHours ?? 24,
        cancellationFeePercent: data.cancellationFeePercent ?? 10,
        maxPassengersPerBooking: data.maxPassengersPerBooking ?? 9,
        maintenanceMode: Boolean(data.maintenanceMode),
        allowRegistration: data.allowRegistration !== false,
        autoApproveReviews: Boolean(data.autoApproveReviews),
        couponsEnabled: data.couponsEnabled !== false,
        paymentsEnabled: data.paymentsEnabled !== false,
        emailNotifications: Boolean(data.emailNotifications),
      });
    }
  }, [data]);

  const set = (key, value) => {
    setSaved(false);
    setForm((f) => ({ ...f, [key]: value }));
  };

  const submit = async (e) => {
    e.preventDefault();
    setError(null);
    setSaved(false);
    const res = await mutate('patch', '/settings', {
      ...form,
      serviceFeePercent: Number(form.serviceFeePercent),
      serviceFeeFixed: Number(form.serviceFeeFixed),
      bookingHoldMinutes: Number(form.bookingHoldMinutes),
      freeCancellationHours: Number(form.freeCancellationHours),
      cancellationFeePercent: Number(form.cancellationFeePercent),
      maxPassengersPerBooking: Number(form.maxPassengersPerBooking),
    });
    if (res.ok) {
      setSaved(true);
      refetch();
    }
  };

  if (loading && !form) return <PageSpinner label="Loading settings…" />;
  if (error && !form) return <ErrorState message={error} onRetry={refetch} />;
  if (!form) return null;

  return (
    <div>
      <AdminHeader
        title="System settings"
        subtitle={canEdit ? 'Changes apply platform-wide immediately' : 'Read-only — only the superadmin can modify settings'}
      />

      <form onSubmit={submit} className="max-w-3xl space-y-6">
        {saveError && <Alert variant="error">{saveError}</Alert>}
        {saved && <Alert variant="success">Settings saved.</Alert>}

        <section className="card p-5">
          <h2 className="mb-4 font-semibold text-slate-900">Brand & contact</h2>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Field label="Site name" htmlFor="st-name">
              <input id="st-name" className="input" required maxLength={80} disabled={!canEdit} value={form.siteName} onChange={(e) => set('siteName', e.target.value)} />
            </Field>
            <Field label="Logo URL" htmlFor="st-logo">
              <input id="st-logo" className="input" disabled={!canEdit} value={form.logoUrl} onChange={(e) => set('logoUrl', e.target.value)} />
            </Field>
            <Field label="Contact email" htmlFor="st-email">
              <input id="st-email" type="email" className="input" disabled={!canEdit} value={form.contactEmail} onChange={(e) => set('contactEmail', e.target.value)} />
            </Field>
            <Field label="Contact phone" htmlFor="st-phone">
              <input id="st-phone" className="input" maxLength={30} disabled={!canEdit} value={form.contactPhone} onChange={(e) => set('contactPhone', e.target.value)} />
            </Field>
          </div>
          <div className="mt-4">
            <Field label="Contact address" htmlFor="st-address">
              <input id="st-address" className="input" maxLength={200} disabled={!canEdit} value={form.contactAddress} onChange={(e) => set('contactAddress', e.target.value)} />
            </Field>
          </div>
        </section>

        <section className="card p-5">
          <h2 className="mb-4 font-semibold text-slate-900">Pricing & fees</h2>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <Field label="Currency (ISO)" htmlFor="st-currency">
              <input id="st-currency" className="input uppercase" minLength={3} maxLength={3} disabled={!canEdit} value={form.currency} onChange={(e) => set('currency', e.target.value.toUpperCase())} />
            </Field>
            <Field label="Service fee (%)" htmlFor="st-feepct">
              <input id="st-feepct" type="number" min="0" max="25" step="0.1" className="input" disabled={!canEdit} value={form.serviceFeePercent} onChange={(e) => set('serviceFeePercent', e.target.value)} />
            </Field>
            <Field label="Fixed service fee" htmlFor="st-feefixed">
              <input id="st-feefixed" type="number" min="0" step="0.01" className="input" disabled={!canEdit} value={form.serviceFeeFixed} onChange={(e) => set('serviceFeeFixed', e.target.value)} />
            </Field>
          </div>
        </section>

        <section className="card p-5">
          <h2 className="mb-4 font-semibold text-slate-900">Booking & cancellation</h2>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Field label="Booking hold (minutes)" htmlFor="st-hold">
              <input id="st-hold" type="number" min="5" max="240" className="input" disabled={!canEdit} value={form.bookingHoldMinutes} onChange={(e) => set('bookingHoldMinutes', e.target.value)} />
            </Field>
            <Field label="Max passengers per booking" htmlFor="st-maxpax">
              <input id="st-maxpax" type="number" min="1" max="9" className="input" disabled={!canEdit} value={form.maxPassengersPerBooking} onChange={(e) => set('maxPassengersPerBooking', e.target.value)} />
            </Field>
            <Field label="Free cancellation window (hours before departure)" htmlFor="st-freecancel">
              <input id="st-freecancel" type="number" min="0" className="input" disabled={!canEdit} value={form.freeCancellationHours} onChange={(e) => set('freeCancellationHours', e.target.value)} />
            </Field>
            <Field label="Cancellation fee (%)" htmlFor="st-cancelfee">
              <input id="st-cancelfee" type="number" min="0" max="100" className="input" disabled={!canEdit} value={form.cancellationFeePercent} onChange={(e) => set('cancellationFeePercent', e.target.value)} />
            </Field>
          </div>
        </section>

        <section className="card p-5">
          <h2 className="mb-4 font-semibold text-slate-900">Platform toggles</h2>
          <div className="space-y-4">
            {TOGGLES.map((t) => (
              <label key={t.key} className="flex items-start gap-3">
                <input
                  type="checkbox"
                  className="mt-0.5 h-4 w-4 rounded accent-brand-600"
                  disabled={!canEdit}
                  checked={Boolean(form[t.key])}
                  onChange={(e) => set(t.key, e.target.checked)}
                />
                <span>
                  <span className="block text-sm font-medium text-slate-800">{t.label}</span>
                  <span className="block text-xs text-slate-500">{t.hint}</span>
                </span>
              </label>
            ))}
          </div>
        </section>

        {canEdit && (
          <div className="flex justify-end">
            <button type="submit" className="btn-primary" disabled={saving}>
              {saving ? 'Saving…' : 'Save settings'}
            </button>
          </div>
        )}
      </form>
    </div>
  );
}
