import { CheckCheck } from 'lucide-react';
import { useApi, useMutation } from '../../hooks/useApi.js';
import { useSeo } from '../../hooks/useSeo.js';
import { PageSpinner, ErrorState, EmptyState } from '../../components/ui/index.jsx';
import { formatDateTime } from '../../utils/format.js';

export default function Notifications() {
  useSeo({ title: 'Notifications' });
  const { data: notifications, meta, loading, error, refetch } = useApi('/users/notifications', {
    params: { limit: 50 },
  });
  const { mutate } = useMutation();

  const markRead = async (n) => {
    if (n.isRead) return;
    await mutate('patch', `/users/notifications/${n._id}/read`);
    refetch();
  };

  const markAll = async () => {
    await mutate('patch', '/users/notifications/read-all');
    refetch();
  };

  return (
    <div>
      <div className="mb-5 flex items-center justify-between">
        <h1 className="font-display text-2xl font-bold text-slate-900">
          Notifications
          {meta?.unreadCount > 0 && (
            <span className="ml-2 rounded-full bg-brand-600 px-2.5 py-0.5 text-sm font-semibold text-white">
              {meta.unreadCount}
            </span>
          )}
        </h1>
        {meta?.unreadCount > 0 && (
          <button type="button" className="btn-secondary" onClick={markAll}>
            <CheckCheck className="h-4 w-4" /> Mark all read
          </button>
        )}
      </div>

      {loading && <PageSpinner />}
      {error && <ErrorState message={error} onRetry={refetch} />}
      {!loading && !error && notifications?.length === 0 && (
        <EmptyState title="No notifications" description="Booking and payment updates will appear here." />
      )}

      <div className="space-y-2">
        {(notifications || []).map((n) => (
          <button
            key={n._id}
            type="button"
            onClick={() => markRead(n)}
            className={`card block w-full p-4 text-left transition-colors ${n.isRead ? '' : 'border-l-4 border-l-brand-600 bg-brand-50/40'}`}
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className={`text-sm ${n.isRead ? 'font-medium text-slate-700' : 'font-semibold text-slate-900'}`}>
                  {n.title}
                </p>
                <p className="mt-0.5 text-sm text-slate-600">{n.message}</p>
              </div>
              <time className="shrink-0 text-xs text-slate-400">{formatDateTime(n.createdAt)}</time>
            </div>
          </button>
        ))}
      </div>
    </div>
  );
}
