import { useState } from 'react';
import { Plus, Pencil, Trash2 } from 'lucide-react';
import { useApi, useMutation } from '../../hooks/useApi.js';
import { useSeo } from '../../hooks/useSeo.js';
import { AdminHeader, SearchBox, DataTable } from '../../components/admin/index.jsx';
import { Modal, ConfirmDialog, Alert, Field } from '../../components/ui/index.jsx';
import { cabinLabel } from '../../utils/format.js';

const CABINS = ['economy', 'premium_economy', 'business', 'first'];

const emptyLayout = { cabin: 'economy', rows: 25, startRow: 10, seatsPerRow: 6, layout: '3-3', exitRows: '' };

const emptyForm = {
  model: '',
  manufacturer: '',
  registration: '',
  airline: '',
  totalSeats: 150,
  rangeKm: '',
  cruiseSpeedKmh: '',
  isActive: true,
  cabinLayouts: [{ ...emptyLayout }],
};

function AircraftForm({ initial, airlines, onSubmit, saving, error }) {
  const [form, setForm] = useState(initial);
  const set = (key, value) => setForm((f) => ({ ...f, [key]: value }));

  const setLayout = (i, key, value) =>
    setForm((f) => ({
      ...f,
      cabinLayouts: f.cabinLayouts.map((l, idx) => (idx === i ? { ...l, [key]: value } : l)),
    }));

  const addLayout = () =>
    setForm((f) => ({ ...f, cabinLayouts: [...f.cabinLayouts, { ...emptyLayout, cabin: 'business', layout: '2-2', seatsPerRow: 4, rows: 5, startRow: 1 }] }));

  const removeLayout = (i) =>
    setForm((f) => ({ ...f, cabinLayouts: f.cabinLayouts.filter((_, idx) => idx !== i) }));

  const submit = (e) => {
    e.preventDefault();
    const body = {
      model: form.model,
      manufacturer: form.manufacturer,
      registration: form.registration,
      airline: form.airline || null,
      totalSeats: Number(form.totalSeats),
      isActive: form.isActive,
      cabinLayouts: form.cabinLayouts.map((l) => ({
        cabin: l.cabin,
        rows: Number(l.rows),
        startRow: Number(l.startRow),
        seatsPerRow: Number(l.seatsPerRow),
        layout: l.layout,
        exitRows: String(l.exitRows || '')
          .split(',')
          .map((s) => Number(s.trim()))
          .filter((n) => Number.isInteger(n) && n > 0),
      })),
    };
    if (form.rangeKm !== '') body.rangeKm = Number(form.rangeKm);
    if (form.cruiseSpeedKmh !== '') body.cruiseSpeedKmh = Number(form.cruiseSpeedKmh);
    onSubmit(body);
  };

  return (
    <form onSubmit={submit} className="space-y-4">
      {error && <Alert variant="error">{error}</Alert>}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <Field label="Model" htmlFor="ac-model">
          <input id="ac-model" className="input" required minLength={2} maxLength={100} value={form.model} onChange={(e) => set('model', e.target.value)} />
        </Field>
        <Field label="Manufacturer" htmlFor="ac-manufacturer">
          <input id="ac-manufacturer" className="input" required minLength={2} maxLength={80} value={form.manufacturer} onChange={(e) => set('manufacturer', e.target.value)} />
        </Field>
        <Field label="Registration" htmlFor="ac-reg">
          <input id="ac-reg" className="input uppercase" maxLength={12} value={form.registration} onChange={(e) => set('registration', e.target.value.toUpperCase())} />
        </Field>
        <Field label="Airline (optional)" htmlFor="ac-airline">
          <select id="ac-airline" className="input" value={form.airline} onChange={(e) => set('airline', e.target.value)}>
            <option value="">Unassigned</option>
            {(airlines || []).map((a) => (
              <option key={a._id} value={a._id}>{a.name}</option>
            ))}
          </select>
        </Field>
        <Field label="Total seats" htmlFor="ac-seats">
          <input id="ac-seats" type="number" min="1" max="900" className="input" required value={form.totalSeats} onChange={(e) => set('totalSeats', e.target.value)} />
        </Field>
        <Field label="Range (km)" htmlFor="ac-range">
          <input id="ac-range" type="number" min="0" className="input" value={form.rangeKm} onChange={(e) => set('rangeKm', e.target.value)} />
        </Field>
        <Field label="Cruise speed (km/h)" htmlFor="ac-speed">
          <input id="ac-speed" type="number" min="0" className="input" value={form.cruiseSpeedKmh} onChange={(e) => set('cruiseSpeedKmh', e.target.value)} />
        </Field>
        <div className="flex items-end pb-1">
          <label className="flex items-center gap-2 text-sm text-slate-700">
            <input type="checkbox" className="h-4 w-4 rounded accent-brand-600" checked={form.isActive} onChange={(e) => set('isActive', e.target.checked)} />
            Active
          </label>
        </div>
      </div>

      <div>
        <div className="mb-2 flex items-center justify-between">
          <p className="label mb-0">Cabin layouts</p>
          <button type="button" className="text-sm font-medium text-brand-600 hover:underline" onClick={addLayout}>
            + Add layout
          </button>
        </div>
        <div className="space-y-3">
          {form.cabinLayouts.map((l, i) => (
            <div key={i} className="grid grid-cols-2 gap-3 rounded-xl border border-slate-200 p-4 sm:grid-cols-3">
              <Field label="Cabin" htmlFor={`acl-${i}-cabin`}>
                <select id={`acl-${i}-cabin`} className="input" value={l.cabin} onChange={(e) => setLayout(i, 'cabin', e.target.value)}>
                  {CABINS.map((c) => (
                    <option key={c} value={c}>{cabinLabel(c)}</option>
                  ))}
                </select>
              </Field>
              <Field label="Rows" htmlFor={`acl-${i}-rows`}>
                <input id={`acl-${i}-rows`} type="number" min="1" max="80" className="input" required value={l.rows} onChange={(e) => setLayout(i, 'rows', e.target.value)} />
              </Field>
              <Field label="Start row" htmlFor={`acl-${i}-start`}>
                <input id={`acl-${i}-start`} type="number" min="1" max="100" className="input" required value={l.startRow} onChange={(e) => setLayout(i, 'startRow', e.target.value)} />
              </Field>
              <Field label="Seats per row" htmlFor={`acl-${i}-spr`}>
                <input id={`acl-${i}-spr`} type="number" min="1" max="12" className="input" required value={l.seatsPerRow} onChange={(e) => setLayout(i, 'seatsPerRow', e.target.value)} />
              </Field>
              <Field label="Layout (e.g. 3-3)" htmlFor={`acl-${i}-layout`}>
                <input id={`acl-${i}-layout`} className="input" required pattern="\d(-\d)*" value={l.layout} onChange={(e) => setLayout(i, 'layout', e.target.value)} />
              </Field>
              <Field label="Exit rows (comma-sep)" htmlFor={`acl-${i}-exit`}>
                <div className="flex gap-2">
                  <input id={`acl-${i}-exit`} className="input" placeholder="12, 13" value={l.exitRows} onChange={(e) => setLayout(i, 'exitRows', e.target.value)} />
                  {form.cabinLayouts.length > 1 && (
                    <button type="button" className="text-sm font-medium text-rose-600 hover:underline" onClick={() => removeLayout(i)}>
                      Remove
                    </button>
                  )}
                </div>
              </Field>
            </div>
          ))}
        </div>
      </div>

      <div className="flex justify-end">
        <button type="submit" className="btn-primary" disabled={saving}>
          {saving ? 'Saving…' : 'Save aircraft'}
        </button>
      </div>
    </form>
  );
}

export default function AdminAircraft() {
  useSeo({ title: 'Manage aircraft' });
  const [q, setQ] = useState('');
  const [page, setPage] = useState(1);
  const [modal, setModal] = useState(null);
  const [deleting, setDeleting] = useState(null);

  const params = { page, limit: 15 };
  if (q) params.q = q;

  const { data: aircraft, meta, loading, error, refetch } = useApi('/aircraft', { params });
  const { data: airlines } = useApi('/airlines', { params: { limit: 100 } });
  const { mutate, loading: saving, error: saveError, setError } = useMutation();

  const save = async (body) => {
    const res = modal?.mode === 'edit'
      ? await mutate('patch', `/aircraft/${modal.aircraft._id}`, body)
      : await mutate('post', '/aircraft', body);
    if (res.ok) {
      setModal(null);
      refetch();
    }
  };

  const remove = async () => {
    const res = await mutate('delete', `/aircraft/${deleting._id}`);
    setDeleting(null);
    if (res.ok) refetch();
  };

  const columns = [
    {
      key: 'model',
      header: 'Aircraft',
      render: (a) => (
        <div>
          <p className="font-medium text-slate-800">{a.model}</p>
          <p className="text-xs text-slate-500">{a.manufacturer}</p>
        </div>
      ),
    },
    { key: 'registration', header: 'Registration', render: (a) => <span className="font-mono">{a.registration || '—'}</span> },
    { key: 'totalSeats', header: 'Seats', render: (a) => a.totalSeats },
    {
      key: 'layouts',
      header: 'Cabins',
      render: (a) => (a.cabinLayouts || []).map((l) => cabinLabel(l.cabin)).join(', ') || '—',
    },
    {
      key: 'active',
      header: 'Status',
      render: (a) => (
        <span className={`rounded px-1.5 py-0.5 text-xs font-medium ${a.isActive ? 'bg-emerald-100 text-emerald-700' : 'bg-slate-200 text-slate-600'}`}>
          {a.isActive ? 'active' : 'inactive'}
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
            aria-label={`Edit ${a.model}`}
            className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100"
            onClick={() => {
              setError(null);
              setModal({
                mode: 'edit',
                aircraft: a,
                initial: {
                  model: a.model,
                  manufacturer: a.manufacturer,
                  registration: a.registration || '',
                  airline: a.airline?._id || a.airline || '',
                  totalSeats: a.totalSeats,
                  rangeKm: a.rangeKm ?? '',
                  cruiseSpeedKmh: a.cruiseSpeedKmh ?? '',
                  isActive: Boolean(a.isActive),
                  cabinLayouts: (a.cabinLayouts || []).map((l) => ({
                    cabin: l.cabin,
                    rows: l.rows,
                    startRow: l.startRow,
                    seatsPerRow: l.seatsPerRow,
                    layout: l.layout,
                    exitRows: (l.exitRows || []).join(', '),
                  })),
                },
              });
            }}
          >
            <Pencil className="h-4 w-4" />
          </button>
          <button
            type="button"
            aria-label={`Delete ${a.model}`}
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
        title="Aircraft"
        subtitle={meta ? `${meta.total} aircraft` : undefined}
        actions={
          <>
            <SearchBox value={q} onChange={(v) => { setQ(v); setPage(1); }} placeholder="Search model…" />
            <button type="button" className="btn-primary" onClick={() => { setError(null); setModal({ mode: 'create', initial: emptyForm }); }}>
              <Plus className="h-4 w-4" /> New aircraft
            </button>
          </>
        }
      />

      <DataTable
        columns={columns}
        rows={aircraft}
        loading={loading}
        error={error}
        onRetry={refetch}
        meta={meta}
        onPage={setPage}
        emptyTitle="No aircraft found"
      />

      <Modal
        open={Boolean(modal)}
        onClose={() => setModal(null)}
        title={modal?.mode === 'edit' ? `Edit ${modal.aircraft.model}` : 'Create aircraft'}
      >
        {modal && (
          <AircraftForm
            key={modal.aircraft?._id || 'new'}
            initial={modal.initial}
            airlines={airlines}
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
        title="Delete aircraft?"
        message={deleting ? `Delete ${deleting.model}? Flights referencing it will be affected.` : ''}
        confirmLabel="Delete"
      />
    </div>
  );
}
