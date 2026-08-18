import { useState } from 'react';
import { Plus, Pencil, Copy, Ban, Star } from 'lucide-react';
import { useApi, useMutation } from '../../hooks/useApi.js';
import { useSeo } from '../../hooks/useSeo.js';
import { AdminHeader, SearchBox, DataTable } from '../../components/admin/index.jsx';
import { Modal, ConfirmDialog, Alert, Field } from '../../components/ui/index.jsx';
import { formatMoney, formatDateTime, cabinLabel } from '../../utils/format.js';

const STATUSES = ['scheduled', 'boarding', 'departed', 'completed', 'cancelled', 'delayed'];
const CABINS = ['economy', 'premium_economy', 'business', 'first'];

const toLocalInput = (d) => (d ? new Date(d).toISOString().slice(0, 16) : '');

const emptyForm = {
  flightNumber: '',
  airline: '',
  aircraft: '',
  origin: '',
  destination: '',
  departureTime: '',
  arrivalTime: '',
  gate: '',
  terminal: '',
  isFeatured: false,
  isActive: true,
  cabins: [
    {
      cabin: 'economy',
      baseFare: 100,
      taxes: 20,
      totalSeats: 150,
      seatsAvailable: 150,
      refundable: false,
      baggage: { cabinKg: 7, checkedKg: 23, checkedBags: 1 },
    },
  ],
};

function FlightForm({ initial, airlines, airports, aircraft, onSubmit, saving, error }) {
  const [form, setForm] = useState(initial);
  const set = (key, value) => setForm((f) => ({ ...f, [key]: value }));

  const setCabin = (i, key, value) =>
    setForm((f) => ({
      ...f,
      cabins: f.cabins.map((c, idx) => (idx === i ? { ...c, [key]: value } : c)),
    }));

  const addCabin = () =>
    setForm((f) => ({
      ...f,
      cabins: [
        ...f.cabins,
        {
          cabin: CABINS.find((c) => !f.cabins.some((x) => x.cabin === c)) || 'economy',
          baseFare: 200,
          taxes: 40,
          totalSeats: 20,
          seatsAvailable: 20,
          refundable: true,
          baggage: { cabinKg: 7, checkedKg: 32, checkedBags: 2 },
        },
      ],
    }));

  const removeCabin = (i) =>
    setForm((f) => ({ ...f, cabins: f.cabins.filter((_, idx) => idx !== i) }));

  const submit = (e) => {
    e.preventDefault();
    onSubmit({
      ...form,
      departureTime: new Date(form.departureTime).toISOString(),
      arrivalTime: new Date(form.arrivalTime).toISOString(),
      gate: form.gate || '',
      terminal: form.terminal || '',
      cabins: form.cabins.map((c) => ({
        ...c,
        baseFare: Number(c.baseFare),
        taxes: Number(c.taxes),
        totalSeats: Number(c.totalSeats),
        seatsAvailable: Number(c.seatsAvailable),
      })),
    });
  };

  return (
    <form onSubmit={submit} className="space-y-4">
      {error && <Alert variant="error">{error}</Alert>}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <Field label="Flight number" htmlFor="ff-number">
          <input id="ff-number" className="input uppercase" required maxLength={8} value={form.flightNumber} onChange={(e) => set('flightNumber', e.target.value.toUpperCase())} />
        </Field>
        <Field label="Airline" htmlFor="ff-airline">
          <select id="ff-airline" className="input" required value={form.airline} onChange={(e) => set('airline', e.target.value)}>
            <option value="" disabled>Select airline…</option>
            {(airlines || []).map((a) => (
              <option key={a._id} value={a._id}>{a.name} ({a.code})</option>
            ))}
          </select>
        </Field>
        <Field label="Aircraft" htmlFor="ff-aircraft">
          <select id="ff-aircraft" className="input" required value={form.aircraft} onChange={(e) => set('aircraft', e.target.value)}>
            <option value="" disabled>Select aircraft…</option>
            {(aircraft || []).map((a) => (
              <option key={a._id} value={a._id}>{a.model} ({a.registration})</option>
            ))}
          </select>
        </Field>
        <div />
        <Field label="Origin airport" htmlFor="ff-origin">
          <select id="ff-origin" className="input" required value={form.origin} onChange={(e) => set('origin', e.target.value)}>
            <option value="" disabled>Select origin…</option>
            {(airports || []).map((a) => (
              <option key={a._id} value={a._id}>{a.city} ({a.iata})</option>
            ))}
          </select>
        </Field>
        <Field label="Destination airport" htmlFor="ff-dest">
          <select id="ff-dest" className="input" required value={form.destination} onChange={(e) => set('destination', e.target.value)}>
            <option value="" disabled>Select destination…</option>
            {(airports || []).map((a) => (
              <option key={a._id} value={a._id}>{a.city} ({a.iata})</option>
            ))}
          </select>
        </Field>
        <Field label="Departure (UTC)" htmlFor="ff-dep">
          <input id="ff-dep" type="datetime-local" className="input" required value={form.departureTime} onChange={(e) => set('departureTime', e.target.value)} />
        </Field>
        <Field label="Arrival (UTC)" htmlFor="ff-arr">
          <input id="ff-arr" type="datetime-local" className="input" required value={form.arrivalTime} onChange={(e) => set('arrivalTime', e.target.value)} />
        </Field>
        <Field label="Terminal" htmlFor="ff-terminal">
          <input id="ff-terminal" className="input" maxLength={10} value={form.terminal} onChange={(e) => set('terminal', e.target.value)} />
        </Field>
        <Field label="Gate" htmlFor="ff-gate">
          <input id="ff-gate" className="input" maxLength={10} value={form.gate} onChange={(e) => set('gate', e.target.value)} />
        </Field>
      </div>

      <div className="flex gap-6">
        <label className="flex items-center gap-2 text-sm text-slate-700">
          <input type="checkbox" className="h-4 w-4 rounded accent-brand-600" checked={form.isFeatured} onChange={(e) => set('isFeatured', e.target.checked)} />
          Featured on homepage
        </label>
        <label className="flex items-center gap-2 text-sm text-slate-700">
          <input type="checkbox" className="h-4 w-4 rounded accent-brand-600" checked={form.isActive} onChange={(e) => set('isActive', e.target.checked)} />
          Active (visible in search)
        </label>
      </div>

      <div>
        <div className="mb-2 flex items-center justify-between">
          <p className="label mb-0">Cabin fares</p>
          {form.cabins.length < 4 && (
            <button type="button" className="text-sm font-medium text-brand-600 hover:underline" onClick={addCabin}>
              + Add cabin
            </button>
          )}
        </div>
        <div className="space-y-3">
          {form.cabins.map((c, i) => (
            <div key={i} className="rounded-xl border border-slate-200 p-4">
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                <Field label="Cabin" htmlFor={`fc-${i}-cabin`}>
                  <select id={`fc-${i}-cabin`} className="input" value={c.cabin} onChange={(e) => setCabin(i, 'cabin', e.target.value)}>
                    {CABINS.map((cc) => (
                      <option key={cc} value={cc}>{cabinLabel(cc)}</option>
                    ))}
                  </select>
                </Field>
                <Field label="Base fare (USD)" htmlFor={`fc-${i}-fare`}>
                  <input id={`fc-${i}-fare`} type="number" min="0" step="0.01" className="input" required value={c.baseFare} onChange={(e) => setCabin(i, 'baseFare', e.target.value)} />
                </Field>
                <Field label="Taxes (USD)" htmlFor={`fc-${i}-tax`}>
                  <input id={`fc-${i}-tax`} type="number" min="0" step="0.01" className="input" required value={c.taxes} onChange={(e) => setCabin(i, 'taxes', e.target.value)} />
                </Field>
                <Field label="Total seats" htmlFor={`fc-${i}-total`}>
                  <input id={`fc-${i}-total`} type="number" min="0" className="input" required value={c.totalSeats} onChange={(e) => setCabin(i, 'totalSeats', e.target.value)} />
                </Field>
                <Field label="Seats available" htmlFor={`fc-${i}-avail`}>
                  <input id={`fc-${i}-avail`} type="number" min="0" className="input" required value={c.seatsAvailable} onChange={(e) => setCabin(i, 'seatsAvailable', e.target.value)} />
                </Field>
                <div className="flex items-end gap-3 pb-1">
                  <label className="flex items-center gap-2 text-sm text-slate-700">
                    <input type="checkbox" className="h-4 w-4 rounded accent-brand-600" checked={Boolean(c.refundable)} onChange={(e) => setCabin(i, 'refundable', e.target.checked)} />
                    Refundable
                  </label>
                  {form.cabins.length > 1 && (
                    <button type="button" className="text-sm font-medium text-rose-600 hover:underline" onClick={() => removeCabin(i)}>
                      Remove
                    </button>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>

      <div className="flex justify-end">
        <button type="submit" className="btn-primary" disabled={saving}>
          {saving ? 'Saving…' : 'Save flight'}
        </button>
      </div>
    </form>
  );
}

export default function AdminFlights() {
  useSeo({ title: 'Manage flights' });
  const [q, setQ] = useState('');
  const [status, setStatus] = useState('');
  const [page, setPage] = useState(1);
  const [modal, setModal] = useState(null); // { mode: 'create' | 'edit', flight? }
  const [deactivating, setDeactivating] = useState(null);

  const params = { page, limit: 15 };
  if (q) params.q = q;
  if (status) params.status = status;

  const { data: flights, meta, loading, error, refetch } = useApi('/flights/admin/all', { params });
  const { data: airlines } = useApi('/airlines', { params: { limit: 100 } });
  const { data: airports } = useApi('/airports', { params: { limit: 200 } });
  const { data: aircraft } = useApi('/aircraft', { params: { limit: 100 } });
  const { mutate, loading: saving, error: saveError, setError } = useMutation();

  const save = async (body) => {
    const res = modal?.mode === 'edit'
      ? await mutate('patch', `/flights/${modal.flight._id}`, body)
      : await mutate('post', '/flights', body);
    if (res.ok) {
      setModal(null);
      refetch();
    }
  };

  const duplicate = async (flight) => {
    const res = await mutate('post', `/flights/${flight._id}/duplicate`);
    if (res.ok) refetch();
  };

  const changeStatus = async (flight, newStatus) => {
    const res = await mutate('patch', `/flights/${flight._id}/status`, { status: newStatus });
    if (res.ok) refetch();
  };

  const deactivate = async () => {
    const res = await mutate('delete', `/flights/${deactivating._id}`);
    setDeactivating(null);
    if (res.ok) refetch();
  };

  const columns = [
    {
      key: 'flightNumber',
      header: 'Flight',
      render: (f) => (
        <span className="flex items-center gap-1.5 font-semibold text-slate-800">
          {f.flightNumber}
          {f.isFeatured && <Star className="h-3.5 w-3.5 fill-gold-400 text-gold-400" />}
          {!f.isActive && <span className="rounded bg-slate-200 px-1.5 py-0.5 text-[10px] text-slate-600">inactive</span>}
        </span>
      ),
    },
    {
      key: 'route',
      header: 'Route',
      render: (f) => `${f.origin?.iata} → ${f.destination?.iata}`,
    },
    { key: 'airline', header: 'Airline', render: (f) => f.airline?.code },
    { key: 'departureTime', header: 'Departure', render: (f) => formatDateTime(f.departureTime) },
    {
      key: 'price',
      header: 'From',
      render: (f) => {
        const min = Math.min(...(f.cabins || []).map((c) => c.baseFare + c.taxes));
        return Number.isFinite(min) ? formatMoney(min) : '—';
      },
    },
    {
      key: 'status',
      header: 'Status',
      render: (f) => (
        <select
          className="input w-auto py-1 text-xs"
          value={f.status}
          onChange={(e) => changeStatus(f, e.target.value)}
          aria-label={`Change status for ${f.flightNumber}`}
        >
          {STATUSES.map((s) => (
            <option key={s} value={s}>{s}</option>
          ))}
        </select>
      ),
    },
    {
      key: 'actions',
      header: 'Actions',
      render: (f) => (
        <div className="flex gap-1">
          <button
            type="button"
            aria-label={`Edit ${f.flightNumber}`}
            className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100"
            onClick={() => {
              setError(null);
              setModal({
                mode: 'edit',
                flight: f,
                initial: {
                  flightNumber: f.flightNumber,
                  airline: f.airline?._id || f.airline,
                  aircraft: f.aircraft?._id || f.aircraft,
                  origin: f.origin?._id || f.origin,
                  destination: f.destination?._id || f.destination,
                  departureTime: toLocalInput(f.departureTime),
                  arrivalTime: toLocalInput(f.arrivalTime),
                  gate: f.gate || '',
                  terminal: f.terminal || '',
                  isFeatured: Boolean(f.isFeatured),
                  isActive: Boolean(f.isActive),
                  cabins: (f.cabins || []).map((c) => ({
                    cabin: c.cabin,
                    baseFare: c.baseFare,
                    taxes: c.taxes,
                    totalSeats: c.totalSeats,
                    seatsAvailable: c.seatsAvailable,
                    refundable: Boolean(c.refundable),
                    baggage: c.baggage || { cabinKg: 7, checkedKg: 23, checkedBags: 1 },
                  })),
                },
              });
            }}
          >
            <Pencil className="h-4 w-4" />
          </button>
          <button
            type="button"
            aria-label={`Duplicate ${f.flightNumber}`}
            className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100"
            onClick={() => duplicate(f)}
          >
            <Copy className="h-4 w-4" />
          </button>
          <button
            type="button"
            aria-label={`Deactivate ${f.flightNumber}`}
            className="rounded-lg p-1.5 text-rose-500 hover:bg-rose-50"
            onClick={() => setDeactivating(f)}
          >
            <Ban className="h-4 w-4" />
          </button>
        </div>
      ),
    },
  ];

  return (
    <div>
      <AdminHeader
        title="Flights"
        subtitle={meta ? `${meta.total} flights` : undefined}
        actions={
          <>
            <SearchBox value={q} onChange={(v) => { setQ(v); setPage(1); }} placeholder="Search flight number…" />
            <label htmlFor="flight-status-filter" className="sr-only">Filter by status</label>
            <select id="flight-status-filter" className="input w-auto" value={status} onChange={(e) => { setStatus(e.target.value); setPage(1); }}>
              <option value="">All statuses</option>
              {STATUSES.map((s) => (
                <option key={s} value={s}>{s}</option>
              ))}
            </select>
            <button type="button" className="btn-primary" onClick={() => { setError(null); setModal({ mode: 'create', initial: emptyForm }); }}>
              <Plus className="h-4 w-4" /> New flight
            </button>
          </>
        }
      />

      {saveError && !modal && <div className="mb-4"><Alert variant="error">{saveError}</Alert></div>}

      <DataTable
        columns={columns}
        rows={flights}
        loading={loading}
        error={error}
        onRetry={refetch}
        meta={meta}
        onPage={setPage}
        emptyTitle="No flights match your filters"
      />

      <Modal
        open={Boolean(modal)}
        onClose={() => setModal(null)}
        title={modal?.mode === 'edit' ? `Edit flight ${modal.flight.flightNumber}` : 'Create flight'}
      >
        {modal && (
          <FlightForm
            key={modal.flight?._id || 'new'}
            initial={modal.initial}
            airlines={airlines}
            airports={airports}
            aircraft={aircraft}
            onSubmit={save}
            saving={saving}
            error={saveError}
          />
        )}
      </Modal>

      <ConfirmDialog
        open={Boolean(deactivating)}
        onClose={() => setDeactivating(null)}
        onConfirm={deactivate}
        danger
        loading={saving}
        title="Deactivate flight?"
        message={deactivating ? `Flight ${deactivating.flightNumber} will be hidden from search. Existing bookings are unaffected.` : ''}
        confirmLabel="Deactivate"
      />
    </div>
  );
}
