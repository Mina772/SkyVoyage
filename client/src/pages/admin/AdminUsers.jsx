import { useState } from 'react';
import { useSelector } from 'react-redux';
import { Eye, Trash2 } from 'lucide-react';
import { useApi, useMutation } from '../../hooks/useApi.js';
import { useSeo } from '../../hooks/useSeo.js';
import { AdminHeader, SearchBox, DataTable } from '../../components/admin/index.jsx';
import { Badge, Modal, ConfirmDialog, Alert, PageSpinner } from '../../components/ui/index.jsx';
import { formatDateTime, formatMoney } from '../../utils/format.js';

const ROLES = ['customer', 'support', 'manager', 'admin', 'superadmin'];

function UserDetail({ userId }) {
  const { data, loading, error, refetch } = useApi(`/admin/users/${userId}`);
  if (loading) return <PageSpinner label="Loading profile…" />;
  if (error) return <Alert variant="error">{error}</Alert>;
  if (!data) return null;
  const { user, bookings, payments, activity } = data;

  return (
    <div className="space-y-6 text-sm">
      <div className="grid grid-cols-2 gap-3 rounded-xl bg-slate-50 p-4">
        <div><span className="text-slate-500">Name</span><p className="font-medium">{user.firstName} {user.lastName}</p></div>
        <div><span className="text-slate-500">Email</span><p className="font-medium">{user.email}</p></div>
        <div><span className="text-slate-500">Role</span><p className="font-medium capitalize">{user.role}</p></div>
        <div><span className="text-slate-500">Status</span><p><Badge status={user.status} /></p></div>
        <div><span className="text-slate-500">Phone</span><p className="font-medium">{user.phone || '—'}</p></div>
        <div><span className="text-slate-500">Joined</span><p className="font-medium">{formatDateTime(user.createdAt)}</p></div>
      </div>

      <section>
        <h3 className="mb-2 font-semibold text-slate-900">Recent bookings ({bookings.length})</h3>
        {bookings.length === 0 ? (
          <p className="text-slate-500">No bookings yet.</p>
        ) : (
          <ul className="divide-y divide-slate-100">
            {bookings.map((b) => (
              <li key={b._id} className="flex items-center justify-between py-2">
                <span>
                  <span className="font-medium">{b.reference}</span>{' '}
                  <span className="text-slate-500">
                    {b.flight?.origin?.iata} → {b.flight?.destination?.iata}
                  </span>
                </span>
                <span className="flex items-center gap-3">
                  <span className="font-medium">{formatMoney(b.price?.grandTotal)}</span>
                  <Badge status={b.status} />
                </span>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section>
        <h3 className="mb-2 font-semibold text-slate-900">Recent payments ({payments.length})</h3>
        {payments.length === 0 ? (
          <p className="text-slate-500">No payments yet.</p>
        ) : (
          <ul className="divide-y divide-slate-100">
            {payments.map((p) => (
              <li key={p._id} className="flex items-center justify-between py-2">
                <span className="text-slate-600">{formatDateTime(p.createdAt)}</span>
                <span className="flex items-center gap-3">
                  <span className="font-medium">{formatMoney(p.amount)}</span>
                  <Badge status={p.status} />
                </span>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section>
        <h3 className="mb-2 font-semibold text-slate-900">Recent activity ({activity.length})</h3>
        {activity.length === 0 ? (
          <p className="text-slate-500">No recorded activity.</p>
        ) : (
          <ul className="divide-y divide-slate-100">
            {activity.map((a) => (
              <li key={a._id} className="flex items-center justify-between py-2">
                <span className="font-medium">{a.action}</span>
                <span className="text-slate-500">{formatDateTime(a.createdAt)}</span>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}

export default function AdminUsers() {
  useSeo({ title: 'Manage users' });
  const me = useSelector((s) => s.auth.user);
  const isAdmin = ['admin', 'superadmin'].includes(me?.role);
  const isSuperadmin = me?.role === 'superadmin';

  const [q, setQ] = useState('');
  const [role, setRole] = useState('');
  const [status, setStatus] = useState('');
  const [page, setPage] = useState(1);
  const [viewing, setViewing] = useState(null);
  const [deleting, setDeleting] = useState(null);

  const params = { page, limit: 15 };
  if (q) params.q = q;
  if (role) params.role = role;
  if (status) params.status = status;

  const { data: users, meta, loading, error, refetch } = useApi('/admin/users', { params });
  const { mutate, loading: saving, error: actionError, setError } = useMutation();

  const changeRole = async (user, newRole) => {
    setError(null);
    const res = await mutate('patch', `/admin/users/${user._id}/role`, { role: newRole });
    if (res.ok) refetch();
  };

  const toggleStatus = async (user) => {
    setError(null);
    const next = user.status === 'suspended' ? 'active' : 'suspended';
    const res = await mutate('patch', `/admin/users/${user._id}/status`, { status: next });
    if (res.ok) refetch();
  };

  const remove = async () => {
    const res = await mutate('delete', `/admin/users/${deleting._id}`);
    setDeleting(null);
    if (res.ok) refetch();
  };

  const columns = [
    {
      key: 'name',
      header: 'User',
      render: (u) => (
        <div>
          <p className="font-medium text-slate-800">{u.firstName} {u.lastName}</p>
          <p className="text-xs text-slate-500">{u.email}</p>
        </div>
      ),
    },
    {
      key: 'role',
      header: 'Role',
      render: (u) =>
        isAdmin && u._id !== me?._id ? (
          <select
            className="input w-auto py-1 text-xs capitalize"
            value={u.role}
            onChange={(e) => changeRole(u, e.target.value)}
            aria-label={`Change role for ${u.email}`}
          >
            {ROLES.map((r) => (
              <option key={r} value={r}>{r}</option>
            ))}
          </select>
        ) : (
          <span className="capitalize">{u.role}</span>
        ),
    },
    { key: 'status', header: 'Status', render: (u) => <Badge status={u.status} /> },
    { key: 'createdAt', header: 'Joined', render: (u) => formatDateTime(u.createdAt) },
    {
      key: 'actions',
      header: 'Actions',
      render: (u) => (
        <div className="flex items-center gap-1">
          <button
            type="button"
            aria-label={`View ${u.email}`}
            className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100"
            onClick={() => setViewing(u)}
          >
            <Eye className="h-4 w-4" />
          </button>
          {isAdmin && u._id !== me?._id && (
            <button
              type="button"
              className={`rounded-lg px-2 py-1 text-xs font-medium ${
                u.status === 'suspended'
                  ? 'text-emerald-600 hover:bg-emerald-50'
                  : 'text-amber-600 hover:bg-amber-50'
              }`}
              onClick={() => toggleStatus(u)}
            >
              {u.status === 'suspended' ? 'Activate' : 'Suspend'}
            </button>
          )}
          {isSuperadmin && u._id !== me?._id && (
            <button
              type="button"
              aria-label={`Delete ${u.email}`}
              className="rounded-lg p-1.5 text-rose-500 hover:bg-rose-50"
              onClick={() => setDeleting(u)}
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
        title="Users"
        subtitle={meta ? `${meta.total} accounts` : undefined}
        actions={
          <>
            <SearchBox value={q} onChange={(v) => { setQ(v); setPage(1); }} placeholder="Search name or email…" />
            <label htmlFor="user-role-filter" className="sr-only">Filter by role</label>
            <select id="user-role-filter" className="input w-auto capitalize" value={role} onChange={(e) => { setRole(e.target.value); setPage(1); }}>
              <option value="">All roles</option>
              {ROLES.map((r) => (
                <option key={r} value={r}>{r}</option>
              ))}
            </select>
            <label htmlFor="user-status-filter" className="sr-only">Filter by status</label>
            <select id="user-status-filter" className="input w-auto" value={status} onChange={(e) => { setStatus(e.target.value); setPage(1); }}>
              <option value="">All statuses</option>
              <option value="active">Active</option>
              <option value="suspended">Suspended</option>
            </select>
          </>
        }
      />

      {actionError && <div className="mb-4"><Alert variant="error">{actionError}</Alert></div>}

      <DataTable
        columns={columns}
        rows={users}
        loading={loading}
        error={error}
        onRetry={refetch}
        meta={meta}
        onPage={setPage}
        emptyTitle="No users match your filters"
      />

      <Modal
        open={Boolean(viewing)}
        onClose={() => setViewing(null)}
        title={viewing ? `${viewing.firstName} ${viewing.lastName}` : ''}
      >
        {viewing && <UserDetail userId={viewing._id} />}
      </Modal>

      <ConfirmDialog
        open={Boolean(deleting)}
        onClose={() => setDeleting(null)}
        onConfirm={remove}
        danger
        loading={saving}
        title="Delete account?"
        message={deleting ? `Permanently delete ${deleting.email}? This action cannot be undone.` : ''}
        confirmLabel="Delete account"
      />
    </div>
  );
}
