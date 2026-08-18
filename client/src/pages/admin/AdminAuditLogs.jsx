import { useState } from 'react';
import { useApi } from '../../hooks/useApi.js';
import { useSeo } from '../../hooks/useSeo.js';
import { AdminHeader, SearchBox, DataTable } from '../../components/admin/index.jsx';
import { formatDateTime } from '../../utils/format.js';

const ENTITY_TYPES = ['User', 'Flight', 'Booking', 'Payment', 'Airline', 'Airport', 'Aircraft', 'Coupon', 'Review', 'ContactMessage', 'SystemSettings'];

export default function AdminAuditLogs() {
  useSeo({ title: 'Audit logs' });
  const [action, setAction] = useState('');
  const [entityType, setEntityType] = useState('');
  const [page, setPage] = useState(1);

  const params = { page, limit: 25 };
  if (action) params.action = action;
  if (entityType) params.entityType = entityType;

  const { data: logs, meta, loading, error, refetch } = useApi('/admin/audit-logs', { params });

  const columns = [
    { key: 'createdAt', header: 'Time', render: (l) => formatDateTime(l.createdAt) },
    {
      key: 'actor',
      header: 'Actor',
      render: (l) =>
        l.actor ? (
          <div>
            <p className="font-medium text-slate-800">{l.actor.firstName} {l.actor.lastName}</p>
            <p className="text-xs capitalize text-slate-500">{l.actor.role}</p>
          </div>
        ) : (
          <span className="text-slate-400">system</span>
        ),
    },
    { key: 'action', header: 'Action', render: (l) => <span className="font-mono text-xs font-medium text-slate-700">{l.action}</span> },
    { key: 'entityType', header: 'Entity', render: (l) => l.entityType || '—' },
    {
      key: 'entityId',
      header: 'Entity ID',
      render: (l) => <span className="font-mono text-xs text-slate-500">{l.entityId ? String(l.entityId).slice(-8) : '—'}</span>,
    },
    { key: 'ip', header: 'IP', render: (l) => <span className="font-mono text-xs text-slate-500">{l.ip || '—'}</span> },
  ];

  return (
    <div>
      <AdminHeader
        title="Audit logs"
        subtitle={meta ? `${meta.total} recorded actions` : undefined}
        actions={
          <>
            <SearchBox value={action} onChange={(v) => { setAction(v); setPage(1); }} placeholder="Filter by action…" />
            <label htmlFor="audit-entity-filter" className="sr-only">Filter by entity type</label>
            <select id="audit-entity-filter" className="input w-auto" value={entityType} onChange={(e) => { setEntityType(e.target.value); setPage(1); }}>
              <option value="">All entities</option>
              {ENTITY_TYPES.map((t) => (
                <option key={t} value={t}>{t}</option>
              ))}
            </select>
          </>
        }
      />

      <DataTable
        columns={columns}
        rows={logs}
        loading={loading}
        error={error}
        onRetry={refetch}
        meta={meta}
        onPage={setPage}
        emptyTitle="No audit entries match your filters"
      />
    </div>
  );
}
