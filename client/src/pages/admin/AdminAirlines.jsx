import { useState } from 'react';
import { Plus, Pencil, Trash2 } from 'lucide-react';
import { useApi, useMutation } from '../../hooks/useApi.js';
import { useSeo } from '../../hooks/useSeo.js';
import { AdminHeader, SearchBox, DataTable } from '../../components/admin/index.jsx';
import { Modal, ConfirmDialog, Alert, Field, ImageWithFallback } from '../../components/ui/index.jsx';

const emptyForm = {
  name: '',
  code: '',
  logoUrl: '',
  description: '',
  country: '',
  website: '',
  contactEmail: '',
  contactPhone: '',
  isFeatured: false,
  isActive: true,
};

function AirlineForm({ initial, onSubmit, saving, error }) {
  const [form, setForm] = useState(initial);
  const set = (key, value) => setForm((f) => ({ ...f, [key]: value }));

  const submit = (e) => {
    e.preventDefault();
    onSubmit(form);
  };

  return (
    <form onSubmit={submit} className="space-y-4">
      {error && <Alert variant="error">{error}</Alert>}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <Field label="Airline name" htmlFor="al-name">
          <input id="al-name" className="input" required minLength={2} maxLength={120} value={form.name} onChange={(e) => set('name', e.target.value)} />
        </Field>
        <Field label="IATA code" htmlFor="al-code">
          <input id="al-code" className="input uppercase" required minLength={2} maxLength={3} value={form.code} onChange={(e) => set('code', e.target.value.toUpperCase())} />
        </Field>
        <Field label="Country" htmlFor="al-country">
          <input id="al-country" className="input" maxLength={80} value={form.country} onChange={(e) => set('country', e.target.value)} />
        </Field>
        <Field label="Website" htmlFor="al-website">
          <input id="al-website" type="url" className="input" placeholder="https://…" value={form.website} onChange={(e) => set('website', e.target.value)} />
        </Field>
        <Field label="Logo URL" htmlFor="al-logo">
          <input id="al-logo" type="url" className="input" placeholder="https://…" value={form.logoUrl} onChange={(e) => set('logoUrl', e.target.value)} />
        </Field>
        <Field label="Contact email" htmlFor="al-email">
          <input id="al-email" type="email" className="input" value={form.contactEmail} onChange={(e) => set('contactEmail', e.target.value)} />
        </Field>
        <Field label="Contact phone" htmlFor="al-phone">
          <input id="al-phone" className="input" maxLength={25} value={form.contactPhone} onChange={(e) => set('contactPhone', e.target.value)} />
        </Field>
      </div>
      <Field label="Description" htmlFor="al-desc">
        <textarea id="al-desc" className="input" rows={3} maxLength={2000} value={form.description} onChange={(e) => set('description', e.target.value)} />
      </Field>
      <div className="flex gap-6">
        <label className="flex items-center gap-2 text-sm text-slate-700">
          <input type="checkbox" className="h-4 w-4 rounded accent-brand-600" checked={form.isFeatured} onChange={(e) => set('isFeatured', e.target.checked)} />
          Featured
        </label>
        <label className="flex items-center gap-2 text-sm text-slate-700">
          <input type="checkbox" className="h-4 w-4 rounded accent-brand-600" checked={form.isActive} onChange={(e) => set('isActive', e.target.checked)} />
          Active
        </label>
      </div>
      <div className="flex justify-end">
        <button type="submit" className="btn-primary" disabled={saving}>
          {saving ? 'Saving…' : 'Save airline'}
        </button>
      </div>
    </form>
  );
}

export default function AdminAirlines() {
  useSeo({ title: 'Manage airlines' });
  const [q, setQ] = useState('');
  const [page, setPage] = useState(1);
  const [modal, setModal] = useState(null);
  const [deleting, setDeleting] = useState(null);

  const params = { page, limit: 15 };
  if (q) params.q = q;

  const { data: airlines, meta, loading, error, refetch } = useApi('/airlines', { params });
  const { mutate, loading: saving, error: saveError, setError } = useMutation();

  const save = async (body) => {
    const res = modal?.mode === 'edit'
      ? await mutate('patch', `/airlines/${modal.airline._id}`, body)
      : await mutate('post', '/airlines', body);
    if (res.ok) {
      setModal(null);
      refetch();
    }
  };

  const remove = async () => {
    const res = await mutate('delete', `/airlines/${deleting._id}`);
    setDeleting(null);
    if (res.ok) refetch();
  };

  const columns = [
    {
      key: 'name',
      header: 'Airline',
      render: (a) => (
        <div className="flex items-center gap-3">
          <ImageWithFallback
            src={a.logoUrl}
            alt={`${a.name} logo`}
            className="h-8 w-8 rounded-full object-cover"
            fallback={<span className="flex h-8 w-8 items-center justify-center rounded-full bg-brand-100 text-xs font-bold text-brand-700">{a.code}</span>}
          />
          <div>
            <p className="font-medium text-slate-800">{a.name}</p>
            <p className="text-xs text-slate-500">{a.code}</p>
          </div>
        </div>
      ),
    },
    { key: 'country', header: 'Country', render: (a) => a.country || '—' },
    { key: 'rating', header: 'Rating', render: (a) => (a.rating ? `${a.rating.toFixed(1)} ★` : '—') },
    {
      key: 'flags',
      header: 'Flags',
      render: (a) => (
        <span className="flex gap-1.5 text-xs">
          {a.isFeatured && <span className="rounded bg-gold-400/20 px-1.5 py-0.5 font-medium text-amber-700">featured</span>}
          <span className={`rounded px-1.5 py-0.5 font-medium ${a.isActive ? 'bg-emerald-100 text-emerald-700' : 'bg-slate-200 text-slate-600'}`}>
            {a.isActive ? 'active' : 'inactive'}
          </span>
        </span>
      ),
    },
    {
      key: 'actions',
      header: 'Actions',
      render: (a) => (
        <div className="flex gap-1">
          <button
            type="button"
            aria-label={`Edit ${a.name}`}
            className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100"
            onClick={() => {
              setError(null);
              setModal({
                mode: 'edit',
                airline: a,
                initial: {
                  name: a.name,
                  code: a.code,
                  logoUrl: a.logoUrl || '',
                  description: a.description || '',
                  country: a.country || '',
                  website: a.website || '',
                  contactEmail: a.contactEmail || '',
                  contactPhone: a.contactPhone || '',
                  isFeatured: Boolean(a.isFeatured),
                  isActive: Boolean(a.isActive),
                },
              });
            }}
          >
            <Pencil className="h-4 w-4" />
          </button>
          <button
            type="button"
            aria-label={`Delete ${a.name}`}
            className="rounded-lg p-1.5 text-rose-500 hover:bg-rose-50"
            onClick={() => setDeleting(a)}
          >
            <Trash2 className="h-4 w-4" />
          </button>
        </div>
      ),
    },
  ];

  return (
    <div>
      <AdminHeader
        title="Airlines"
        subtitle={meta ? `${meta.total} airlines` : undefined}
        actions={
          <>
            <SearchBox value={q} onChange={(v) => { setQ(v); setPage(1); }} placeholder="Search airlines…" />
            <button type="button" className="btn-primary" onClick={() => { setError(null); setModal({ mode: 'create', initial: emptyForm }); }}>
              <Plus className="h-4 w-4" /> New airline
            </button>
          </>
        }
      />

      <DataTable
        columns={columns}
        rows={airlines}
        loading={loading}
        error={error}
        onRetry={refetch}
        meta={meta}
        onPage={setPage}
        emptyTitle="No airlines found"
      />

      <Modal
        open={Boolean(modal)}
        onClose={() => setModal(null)}
        title={modal?.mode === 'edit' ? `Edit ${modal.airline.name}` : 'Create airline'}
      >
        {modal && (
          <AirlineForm
            key={modal.airline?._id || 'new'}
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
        title="Delete airline?"
        message={deleting ? `Delete ${deleting.name}? Flights referencing it will be affected.` : ''}
        confirmLabel="Delete"
      />
    </div>
  );
}
