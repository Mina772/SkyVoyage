import { useState } from 'react';
import { useSelector } from 'react-redux';
import { Plus, Pencil, Trash2 } from 'lucide-react';
import { useApi, useMutation } from '../../hooks/useApi.js';
import { useSeo } from '../../hooks/useSeo.js';
import { AdminHeader, SearchBox, DataTable } from '../../components/admin/index.jsx';
import { Modal, ConfirmDialog, Alert, Field } from '../../components/ui/index.jsx';
import { formatMoney, formatDateShort } from '../../utils/format.js';

const toDateInput = (d) => (d ? new Date(d).toISOString().slice(0, 10) : '');

const emptyForm = {
  code: '',
  description: '',
  discountType: 'percentage',
  discountValue: 10,
  maxDiscount: '',
  minBookingValue: 0,
  startsAt: '',
  expiresAt: '',
  usageLimit: '',
  perUserLimit: 1,
  isActive: true,
};

function CouponForm({ initial, onSubmit, saving, error }) {
  const [form, setForm] = useState(initial);
  const set = (key, value) => setForm((f) => ({ ...f, [key]: value }));

  const submit = (e) => {
    e.preventDefault();
    const body = {
      code: form.code,
      description: form.description,
      discountType: form.discountType,
      discountValue: Number(form.discountValue),
      minBookingValue: Number(form.minBookingValue || 0),
      perUserLimit: Number(form.perUserLimit || 1),
      expiresAt: new Date(form.expiresAt).toISOString(),
      isActive: form.isActive,
      maxDiscount: form.maxDiscount === '' ? null : Number(form.maxDiscount),
      usageLimit: form.usageLimit === '' ? null : Number(form.usageLimit),
    };
    if (form.startsAt) body.startsAt = new Date(form.startsAt).toISOString();
    onSubmit(body);
  };

  return (
    <form onSubmit={submit} className="space-y-4">
      {error && <Alert variant="error">{error}</Alert>}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <Field label="Code" htmlFor="cp-code">
          <input id="cp-code" className="input uppercase" required minLength={3} maxLength={20} pattern="[A-Za-z0-9]+" value={form.code} onChange={(e) => set('code', e.target.value.toUpperCase())} />
        </Field>
        <Field label="Type" htmlFor="cp-type">
          <select id="cp-type" className="input" value={form.discountType} onChange={(e) => set('discountType', e.target.value)}>
            <option value="percentage">Percentage (%)</option>
            <option value="fixed">Fixed amount (USD)</option>
          </select>
        </Field>
        <Field label={form.discountType === 'percentage' ? 'Discount (%)' : 'Discount (USD)'} htmlFor="cp-value">
          <input id="cp-value" type="number" min="0" step="0.01" className="input" required value={form.discountValue} onChange={(e) => set('discountValue', e.target.value)} />
        </Field>
        <Field label="Max discount (USD, optional)" htmlFor="cp-max">
          <input id="cp-max" type="number" min="0" step="0.01" className="input" value={form.maxDiscount} onChange={(e) => set('maxDiscount', e.target.value)} />
        </Field>
        <Field label="Minimum booking value (USD)" htmlFor="cp-min">
          <input id="cp-min" type="number" min="0" step="0.01" className="input" value={form.minBookingValue} onChange={(e) => set('minBookingValue', e.target.value)} />
        </Field>
        <Field label="Per-user limit" htmlFor="cp-peruser">
          <input id="cp-peruser" type="number" min="1" className="input" value={form.perUserLimit} onChange={(e) => set('perUserLimit', e.target.value)} />
        </Field>
        <Field label="Total usage limit (blank = unlimited)" htmlFor="cp-limit">
          <input id="cp-limit" type="number" min="1" className="input" value={form.usageLimit} onChange={(e) => set('usageLimit', e.target.value)} />
        </Field>
        <div />
        <Field label="Starts (optional)" htmlFor="cp-starts">
          <input id="cp-starts" type="date" className="input" value={form.startsAt} onChange={(e) => set('startsAt', e.target.value)} />
        </Field>
        <Field label="Expires" htmlFor="cp-expires">
          <input id="cp-expires" type="date" className="input" required value={form.expiresAt} onChange={(e) => set('expiresAt', e.target.value)} />
        </Field>
      </div>
      <Field label="Description" htmlFor="cp-desc">
        <input id="cp-desc" className="input" maxLength={300} value={form.description} onChange={(e) => set('description', e.target.value)} />
      </Field>
      <label className="flex items-center gap-2 text-sm text-slate-700">
        <input type="checkbox" className="h-4 w-4 rounded accent-brand-600" checked={form.isActive} onChange={(e) => set('isActive', e.target.checked)} />
        Active
      </label>
      <div className="flex justify-end">
        <button type="submit" className="btn-primary" disabled={saving}>
          {saving ? 'Saving…' : 'Save coupon'}
        </button>
      </div>
    </form>
  );
}

export default function AdminCoupons() {
  useSeo({ title: 'Manage coupons' });
  const me = useSelector((s) => s.auth.user);
  const canDelete = ['admin', 'superadmin'].includes(me?.role);

  const [q, setQ] = useState('');
  const [page, setPage] = useState(1);
  const [modal, setModal] = useState(null);
  const [deleting, setDeleting] = useState(null);

  const params = { page, limit: 15 };
  if (q) params.q = q;

  const { data: coupons, meta, loading, error, refetch } = useApi('/coupons', { params });
  const { mutate, loading: saving, error: saveError, setError } = useMutation();

  const save = async (body) => {
    const res = modal?.mode === 'edit'
      ? await mutate('patch', `/coupons/${modal.coupon._id}`, body)
      : await mutate('post', '/coupons', body);
    if (res.ok) {
      setModal(null);
      refetch();
    }
  };

  const remove = async () => {
    const res = await mutate('delete', `/coupons/${deleting._id}`);
    setDeleting(null);
    if (res.ok) refetch();
  };

  const columns = [
    { key: 'code', header: 'Code', render: (c) => <span className="font-mono font-semibold text-slate-800">{c.code}</span> },
    {
      key: 'discount',
      header: 'Discount',
      render: (c) =>
        c.discountType === 'percentage'
          ? `${c.discountValue}%${c.maxDiscount ? ` (max ${formatMoney(c.maxDiscount)})` : ''}`
          : formatMoney(c.discountValue),
    },
    { key: 'minBookingValue', header: 'Min. booking', render: (c) => (c.minBookingValue ? formatMoney(c.minBookingValue) : '—') },
    {
      key: 'usage',
      header: 'Usage',
      render: (c) => `${c.usedCount ?? 0}${c.usageLimit ? ` / ${c.usageLimit}` : ''}`,
    },
    { key: 'expiresAt', header: 'Expires', render: (c) => formatDateShort(c.expiresAt) },
    {
      key: 'active',
      header: 'Status',
      render: (c) => {
        const expired = new Date(c.expiresAt) < new Date();
        return (
          <span className={`rounded px-1.5 py-0.5 text-xs font-medium ${
            expired ? 'bg-slate-200 text-slate-600' : c.isActive ? 'bg-emerald-100 text-emerald-700' : 'bg-amber-100 text-amber-700'
          }`}>
            {expired ? 'expired' : c.isActive ? 'active' : 'inactive'}
          </span>
        );
      },
    },
    {
      key: 'actions',
      header: 'Actions',
      render: (c) => (
        <div className="flex gap-1">
          <button
            type="button"
            aria-label={`Edit ${c.code}`}
            className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100"
            onClick={() => {
              setError(null);
              setModal({
                mode: 'edit',
                coupon: c,
                initial: {
                  code: c.code,
                  description: c.description || '',
                  discountType: c.discountType,
                  discountValue: c.discountValue,
                  maxDiscount: c.maxDiscount ?? '',
                  minBookingValue: c.minBookingValue ?? 0,
                  startsAt: toDateInput(c.startsAt),
                  expiresAt: toDateInput(c.expiresAt),
                  usageLimit: c.usageLimit ?? '',
                  perUserLimit: c.perUserLimit ?? 1,
                  isActive: Boolean(c.isActive),
                },
              });
            }}
          >
            <Pencil className="h-4 w-4" />
          </button>
          {canDelete && (
            <button
              type="button"
              aria-label={`Delete ${c.code}`}
              className="rounded-lg p-1.5 text-rose-500 hover:bg-rose-50"
              onClick={() => setDeleting(c)}
            >
              <Trash2 className="h-4 w-4" />
            </button>
          )}
        </div>
      ),
    },
  ];

  return (
    <div>
      <AdminHeader
        title="Coupons"
        subtitle={meta ? `${meta.total} coupons` : undefined}
        actions={
          <>
            <SearchBox value={q} onChange={(v) => { setQ(v); setPage(1); }} placeholder="Search codes…" />
            <button type="button" className="btn-primary" onClick={() => { setError(null); setModal({ mode: 'create', initial: emptyForm }); }}>
              <Plus className="h-4 w-4" /> New coupon
            </button>
          </>
        }
      />

      <DataTable
        columns={columns}
        rows={coupons}
        loading={loading}
        error={error}
        onRetry={refetch}
        meta={meta}
        onPage={setPage}
        emptyTitle="No coupons yet"
      />

      <Modal
        open={Boolean(modal)}
        onClose={() => setModal(null)}
        title={modal?.mode === 'edit' ? `Edit ${modal.coupon.code}` : 'Create coupon'}
      >
        {modal && (
          <CouponForm
            key={modal.coupon?._id || 'new'}
            initial={modal.initial}
            onSubmit={save}
            saving={saving}
            error={saveError}
          />
        )}
      </Modal>

      <ConfirmDialog
        open={Boolean(deleting)}
        onClose={() => setDeleting(null)}
        onConfirm={remove}
        danger
        loading={saving}
        title="Delete coupon?"
        message={deleting ? `Delete coupon ${deleting.code}? Existing bookings keep their discounts.` : ''}
        confirmLabel="Delete"
      />
    </div>
  );
}
