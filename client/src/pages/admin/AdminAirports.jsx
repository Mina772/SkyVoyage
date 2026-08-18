import { useState } from 'react';
import { Plus, Pencil, Trash2 } from 'lucide-react';
import { useApi, useMutation } from '../../hooks/useApi.js';
import { useSeo } from '../../hooks/useSeo.js';
import { AdminHeader, SearchBox, DataTable } from '../../components/admin/index.jsx';
import { Modal, ConfirmDialog, Alert, Field } from '../../components/ui/index.jsx';

const emptyForm = {
  name: '',
  iata: '',
  icao: '',
  city: '',
  country: '',
  timezone: 'UTC',
  lat: '',
  lng: '',
  imageUrl: '',
  isFeatured: false,
  isActive: true,
};

function AirportForm({ initial, onSubmit, saving, error }) {
  const [form, setForm] = useState(initial);
  const set = (key, value) => setForm((f) => ({ ...f, [key]: value }));

  const submit = (e) => {
    e.preventDefault();
    const body = {
      name: form.name,
      iata: form.iata,
      icao: form.icao,
      city: form.city,
      country: form.country,
      timezone: form.timezone,
      imageUrl: form.imageUrl,
      isFeatured: form.isFeatured,
      isActive: form.isActive,
    };
    if (form.lat !== '' && form.lng !== '') {
      body.coordinates = { lat: Number(form.lat), lng: Number(form.lng) };
    }
    onSubmit(body);
  };

  return (
    <form onSubmit={submit} className="space-y-4">
      {error && <Alert variant="error">{error}</Alert>}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <Field label="Airport name" htmlFor="ap-name">
          <input id="ap-name" className="input" required minLength={2} maxLength={150} value={form.name} onChange={(e) => set('name', e.target.value)} />
        </Field>
        <Field label="City" htmlFor="ap-city">
          <input id="ap-city" className="input" required maxLength={80} value={form.city} onChange={(e) => set('city', e.target.value)} />
        </Field>
        <Field label="IATA code" htmlFor="ap-iata">
          <input id="ap-iata" className="input uppercase" required minLength={3} maxLength={3} value={form.iata} onChange={(e) => set('iata', e.target.value.toUpperCase())} />
        </Field>
        <Field label="ICAO code" htmlFor="ap-icao">
          <input id="ap-icao" className="input uppercase" minLength={4} maxLength={4} value={form.icao} onChange={(e) => set('icao', e.target.value.toUpperCase())} />
        </Field>
        <Field label="Country" htmlFor="ap-country">
          <input id="ap-country" className="input" required minLength={2} maxLength={80} value={form.country} onChange={(e) => set('country', e.target.value)} />
        </Field>
        <Field label="Timezone" htmlFor="ap-tz">
          <input id="ap-tz" className="input" maxLength={50} placeholder="Africa/Cairo" value={form.timezone} onChange={(e) => set('timezone', e.target.value)} />
        </Field>
        <Field label="Latitude" htmlFor="ap-lat">
          <input id="ap-lat" type="number" step="any" min="-90" max="90" className="input" value={form.lat} onChange={(e) => set('lat', e.target.value)} />
        </Field>
        <Field label="Longitude" htmlFor="ap-lng">
          <input id="ap-lng" type="number" step="any" min="-180" max="180" className="input" value={form.lng} onChange={(e) => set('lng', e.target.value)} />
        </Field>
      </div>
      <Field label="Image URL" htmlFor="ap-image">
        <input id="ap-image" type="url" className="input" placeholder="https://…" value={form.imageUrl} onChange={(e) => set('imageUrl', e.target.value)} />
      </Field>
      <div className="flex gap-6">
        <label className="flex items-center gap-2 text-sm text-slate-700">
          <input type="checkbox" className="h-4 w-4 rounded accent-brand-600" checked={form.isFeatured} onChange={(e) => set('isFeatured', e.target.checked)} />
          Featured destination
        </label>
        <label className="flex items-center gap-2 text-sm text-slate-700">
          <input type="checkbox" className="h-4 w-4 rounded accent-brand-600" checked={form.isActive} onChange={(e) => set('isActive', e.target.checked)} />
          Active
        </label>
      </div>
      <div className="flex justify-end">
        <button type="submit" className="btn-primary" disabled={saving}>
          {saving ? 'Saving…' : 'Save airport'}
        </button>
      </div>
    </form>
  );
}

export default function AdminAirports() {
  useSeo({ title: 'Manage airports' });
  const [q, setQ] = useState('');
  const [page, setPage] = useState(1);
  const [modal, setModal] = useState(null);
  const [deleting, setDeleting] = useState(null);

  const params = { page, limit: 15 };
  if (q) params.q = q;

  const { data: airports, meta, loading, error, refetch } = useApi('/airports', { params });
  const { mutate, loading: saving, error: saveError, setError } = useMutation();

  const save = async (body) => {
    const res = modal?.mode === 'edit'
      ? await mutate('patch', `/airports/${modal.airport._id}`, body)
      : await mutate('post', '/airports', body);
    if (res.ok) {
      setModal(null);
      refetch();
    }
  };

  const remove = async () => {
    const res = await mutate('delete', `/airports/${deleting._id}`);
    setDeleting(null);
    if (res.ok) refetch();
  };

  const columns = [
    {
      key: 'name',
      header: 'Airport',
      render: (a) => (
        <div>
          <p className="font-medium text-slate-800">{a.name}</p>
          <p className="text-xs text-slate-500">{a.city}, {a.country}</p>
        </div>
      ),
    },
    { key: 'iata', header: 'IATA', render: (a) => <span className="font-mono font-semibold">{a.iata}</span> },
    { key: 'icao', header: 'ICAO', render: (a) => <span className="font-mono">{a.icao || '—'}</span> },
    { key: 'timezone', header: 'Timezone', render: (a) => a.timezone || '—' },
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
                airport: a,
                initial: {
                  name: a.name,
                  iata: a.iata,
                  icao: a.icao || '',
                  city: a.city,
                  country: a.country,
                  timezone: a.timezone || 'UTC',
                  lat: a.coordinates?.lat ?? '',
                  lng: a.coordinates?.lng ?? '',
                  imageUrl: a.imageUrl || '',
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
        title="Airports"
        subtitle={meta ? `${meta.total} airports` : undefined}
        actions={
          <>
            <SearchBox value={q} onChange={(v) => { setQ(v); setPage(1); }} placeholder="Search airports…" />
            <button type="button" className="btn-primary" onClick={() => { setError(null); setModal({ mode: 'create', initial: emptyForm }); }}>
              <Plus className="h-4 w-4" /> New airport
            </button>
          </>
        }
      />

      <DataTable
        columns={columns}
        rows={airports}
        loading={loading}
        error={error}
        onRetry={refetch}
        meta={meta}
        onPage={setPage}
        emptyTitle="No airports found"
      />

      <Modal
        open={Boolean(modal)}
        onClose={() => setModal(null)}
        title={modal?.mode === 'edit' ? `Edit ${modal.airport.name}` : 'Create airport'}
      >
        {modal && (
          <AirportForm
            key={modal.airport?._id || 'new'}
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
        title="Delete airport?"
        message={deleting ? `Delete ${deleting.name} (${deleting.iata})? Flights referencing it will be affected.` : ''}
        confirmLabel="Delete"
      />
    </div>
  );
}
