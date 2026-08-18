import { useState } from 'react';
import { useSelector } from 'react-redux';
import { Star, Check, X, EyeOff, Trash2 } from 'lucide-react';
import { useApi, useMutation } from '../../hooks/useApi.js';
import { useSeo } from '../../hooks/useSeo.js';
import { AdminHeader, DataTable } from '../../components/admin/index.jsx';
import { Badge, ConfirmDialog, Alert } from '../../components/ui/index.jsx';
import { formatDateShort } from '../../utils/format.js';

const STATUSES = ['pending', 'approved', 'rejected', 'hidden'];

export default function AdminReviews() {
  useSeo({ title: 'Moderate reviews' });
  const me = useSelector((s) => s.auth.user);
  const canDelete = ['manager', 'admin', 'superadmin'].includes(me?.role);

  const [status, setStatus] = useState('');
  const [page, setPage] = useState(1);
  const [deleting, setDeleting] = useState(null);

  const params = { page, limit: 15 };
  if (status) params.status = status;

  const { data: reviews, meta, loading, error, refetch } = useApi('/reviews/admin/all', { params });
  const { mutate, loading: acting, error: actionError, setError } = useMutation();

  const moderate = async (review, newStatus) => {
    setError(null);
    const res = await mutate('patch', `/reviews/admin/${review._id}`, { status: newStatus });
    if (res.ok) refetch();
  };

  const remove = async () => {
    const res = await mutate('delete', `/reviews/admin/${deleting._id}`);
    setDeleting(null);
    if (res.ok) refetch();
  };

  const columns = [
    {
      key: 'author',
      header: 'Customer',
      render: (r) => (
        <div>
          <p className="font-medium text-slate-800">{r.user?.firstName} {r.user?.lastName}</p>
          <p className="text-xs text-slate-500">{formatDateShort(r.createdAt)}</p>
        </div>
      ),
    },
    {
      key: 'rating',
      header: 'Rating',
      render: (r) => (
        <span className="flex items-center gap-0.5" aria-label={`${r.rating} out of 5 stars`}>
          {[1, 2, 3, 4, 5].map((n) => (
            <Star key={n} className={`h-3.5 w-3.5 ${n <= r.rating ? 'fill-gold-400 text-gold-400' : 'text-slate-300'}`} />
          ))}
        </span>
      ),
    },
    {
      key: 'content',
      header: 'Review',
      className: 'max-w-md',
      render: (r) => (
        <div>
          <p className="font-medium text-slate-800">{r.title}</p>
          <p className="line-clamp-2 text-xs text-slate-500">{r.comment}</p>
        </div>
      ),
    },
    { key: 'airline', header: 'Airline', render: (r) => r.airline?.name || '—' },
    { key: 'status', header: 'Status', render: (r) => <Badge status={r.status} /> },
    {
      key: 'actions',
      header: 'Actions',
      render: (r) => (
        <div className="flex gap-1">
          {r.status !== 'approved' && (
            <button type="button" aria-label="Approve review" title="Approve" className="rounded-lg p-1.5 text-emerald-600 hover:bg-emerald-50" onClick={() => moderate(r, 'approved')}>
              <Check className="h-4 w-4" />
            </button>
          )}
          {r.status !== 'rejected' && (
            <button type="button" aria-label="Reject review" title="Reject" className="rounded-lg p-1.5 text-amber-600 hover:bg-amber-50" onClick={() => moderate(r, 'rejected')}>
              <X className="h-4 w-4" />
            </button>
          )}
          {r.status !== 'hidden' && (
            <button type="button" aria-label="Hide review" title="Hide" className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100" onClick={() => moderate(r, 'hidden')}>
              <EyeOff className="h-4 w-4" />
            </button>
          )}
          {canDelete && (
            <button type="button" aria-label="Delete review" title="Delete" className="rounded-lg p-1.5 text-rose-500 hover:bg-rose-50" onClick={() => setDeleting(r)}>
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
        title="Reviews"
        subtitle={meta ? `${meta.total} reviews` : undefined}
        actions={
          <>
            <label htmlFor="review-status-filter" className="sr-only">Filter by status</label>
            <select id="review-status-filter" className="input w-auto" value={status} onChange={(e) => { setStatus(e.target.value); setPage(1); }}>
              <option value="">All statuses</option>
              {STATUSES.map((s) => (
                <option key={s} value={s}>{s}</option>
              ))}
            </select>
          </>
        }
      />

      {actionError && <div className="mb-4"><Alert variant="error">{actionError}</Alert></div>}

      <DataTable
        columns={columns}
        rows={reviews}
        loading={loading}
        error={error}
        onRetry={refetch}
        meta={meta}
        onPage={setPage}
        emptyTitle="No reviews match your filters"
      />

      <ConfirmDialog
        open={Boolean(deleting)}
        onClose={() => setDeleting(null)}
        onConfirm={remove}
        danger
        loading={acting}
        title="Delete review?"
        message="This review will be permanently removed."
        confirmLabel="Delete"
      />
    </div>
  );
}
