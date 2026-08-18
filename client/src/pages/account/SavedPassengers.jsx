import { useState } from 'react';
import { UserPlus, Pencil, Trash2 } from 'lucide-react';
import { useApi, useMutation } from '../../hooks/useApi.js';
import { useSeo } from '../../hooks/useSeo.js';
import {
  PageSpinner,
  ErrorState,
  EmptyState,
  Modal,
  ConfirmDialog,
  Alert,
  Field,
} from '../../components/ui/index.jsx';
import { formatDate } from '../../utils/format.js';

const empty = {
  firstName: '',
  lastName: '',
  dateOfBirth: '',
  gender: 'male',
  nationality: '',
  passportNumber: '',
  email: '',
  phone: '',
};

export default function SavedPassengers() {
  useSeo({ title: 'Saved passengers' });
  const { data: passengers, loading, error, refetch } = useApi('/users/passengers');
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(empty);
  const [deleting, setDeleting] = useState(null);
  const { mutate, loading: saving, error: saveError, setError } = useMutation();

  const openCreate = () => {
    setEditing(null);
    setForm(empty);
    setError(null);
    setModalOpen(true);
  };

  const openEdit = (p) => {
    setEditing(p);
    setForm({
      firstName: p.firstName,
      lastName: p.lastName,
      dateOfBirth: p.dateOfBirth ? p.dateOfBirth.slice(0, 10) : '',
      gender: p.gender,
      nationality: p.nationality,
      passportNumber: p.passportNumber || '',
      email: p.email || '',
      phone: p.phone || '',
    });
    setError(null);
    setModalOpen(true);
  };

  const save = async (e) => {
    e.preventDefault();
    const body = {
      ...form,
      passportNumber: form.passportNumber || undefined,
      email: form.email || undefined,
      phone: form.phone || undefined,
    };
    const res = editing
      ? await mutate('patch', `/users/passengers/${editing._id}`, body)
      : await mutate('post', '/users/passengers', body);
    if (res.ok) {
      setModalOpen(false);
      refetch();
    }
  };

  const doDelete = async () => {
    const res = await mutate('delete', `/users/passengers/${deleting._id}`);
    setDeleting(null);
    if (res.ok) refetch();
  };

  const set = (key) => (e) => setForm({ ...form, [key]: e.target.value });

  return (
    <div>
      <div className="mb-5 flex items-center justify-between">
        <h1 className="font-display text-2xl font-bold text-slate-900">Saved passengers</h1>
        <button type="button" className="btn-primary" onClick={openCreate}>
          <UserPlus className="h-4 w-4" /> Add passenger
        </button>
      </div>

      {loading && <PageSpinner />}
      {error && <ErrorState message={error} onRetry={refetch} />}
      {!loading && !error && passengers?.length === 0 && (
        <EmptyState
          title="No saved passengers"
          description="Save traveller details once and reuse them at checkout."
          action={<button type="button" className="btn-primary" onClick={openCreate}>Add your first passenger</button>}
        />
      )}

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        {(passengers || []).map((p) => (
          <div key={p._id} className="card p-5">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="font-semibold text-slate-900">{p.firstName} {p.lastName}</p>
                <p className="text-sm text-slate-500">
                  {p.nationality} · Born {p.dateOfBirth ? formatDate(p.dateOfBirth) : '—'}
                </p>
                {p.passportNumber && <p className="text-xs text-slate-400">Passport: {p.passportNumber}</p>}
              </div>
              <div className="flex gap-1">
                <button type="button" onClick={() => openEdit(p)} aria-label={`Edit ${p.firstName}`} className="rounded-lg p-2 text-slate-500 hover:bg-slate-100">
                  <Pencil className="h-4 w-4" />
                </button>
                <button type="button" onClick={() => setDeleting(p)} aria-label={`Delete ${p.firstName}`} className="rounded-lg p-2 text-rose-500 hover:bg-rose-50">
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            </div>
          </div>
        ))}
      </div>

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? 'Edit passenger' : 'Add passenger'}
      >
        <form onSubmit={save} className="space-y-4">
          {saveError && <Alert variant="error">{saveError}</Alert>}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Field label="First name" htmlFor="sp-first">
              <input id="sp-first" className="input" required maxLength={60} value={form.firstName} onChange={set('firstName')} />
            </Field>
            <Field label="Last name" htmlFor="sp-last">
              <input id="sp-last" className="input" required maxLength={60} value={form.lastName} onChange={set('lastName')} />
            </Field>
            <Field label="Date of birth" htmlFor="sp-dob">
              <input id="sp-dob" type="date" className="input" required max={new Date().toISOString().slice(0, 10)} value={form.dateOfBirth} onChange={set('dateOfBirth')} />
            </Field>
            <Field label="Gender" htmlFor="sp-gender">
              <select id="sp-gender" className="input" value={form.gender} onChange={set('gender')}>
                <option value="male">Male</option>
                <option value="female">Female</option>
                <option value="other">Other</option>
              </select>
            </Field>
            <Field label="Nationality" htmlFor="sp-nat">
              <input id="sp-nat" className="input" required maxLength={60} value={form.nationality} onChange={set('nationality')} />
            </Field>
            <Field label="Passport number (optional)" htmlFor="sp-passport">
              <input id="sp-passport" className="input" maxLength={20} value={form.passportNumber} onChange={set('passportNumber')} />
            </Field>
            <Field label="Email (optional)" htmlFor="sp-email">
              <input id="sp-email" type="email" className="input" value={form.email} onChange={set('email')} />
            </Field>
            <Field label="Phone (optional)" htmlFor="sp-phone">
              <input id="sp-phone" type="tel" className="input" value={form.phone} onChange={set('phone')} />
            </Field>
          </div>
          <div className="flex justify-end gap-3">
            <button type="button" className="btn-ghost" onClick={() => setModalOpen(false)}>Cancel</button>
            <button type="submit" className="btn-primary" disabled={saving}>
              {saving ? 'Saving…' : editing ? 'Save changes' : 'Add passenger'}
            </button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(deleting)}
        onClose={() => setDeleting(null)}
        onConfirm={doDelete}
        danger
        loading={saving}
        title="Delete saved passenger?"
        message={deleting ? `${deleting.firstName} ${deleting.lastName} will be removed from your saved passengers.` : ''}
        confirmLabel="Delete"
      />
    </div>
  );
}
