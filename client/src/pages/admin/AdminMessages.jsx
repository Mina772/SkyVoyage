import { useState } from 'react';
import { Eye } from 'lucide-react';
import { useApi, useMutation } from '../../hooks/useApi.js';
import { useSeo } from '../../hooks/useSeo.js';
import { AdminHeader, SearchBox, DataTable } from '../../components/admin/index.jsx';
import { Badge, Modal, Alert, Field } from '../../components/ui/index.jsx';
import { formatDateTime } from '../../utils/format.js';

const STATUSES = ['new', 'in_progress', 'resolved', 'archived'];

function MessageDetail({ message, onSaved }) {
  const [status, setStatus] = useState(message.status);
  const [reply, setReply] = useState(message.reply || '');
  const { mutate, loading, error } = useMutation();

  const save = async (e) => {
    e.preventDefault();
    const res = await mutate('patch', `/contact/admin/${message._id}`, { status, reply });
    if (res.ok) onSaved();
  };

  return (
    <div className="space-y-4 text-sm">
      <div className="grid grid-cols-2 gap-3 rounded-xl bg-slate-50 p-4">
        <div><span className="text-slate-500">From</span><p className="font-medium">{message.name}</p></div>
        <div><span className="text-slate-500">Email</span><p className="font-medium">{message.email}</p></div>
        <div><span className="text-slate-500">Received</span><p className="font-medium">{formatDateTime(message.createdAt)}</p></div>
        <div><span className="text-slate-500">Status</span><p><Badge status={message.status} /></p></div>
      </div>

      <div>
        <h3 className="mb-1 font-semibold text-slate-900">{message.subject}</h3>
        <p className="whitespace-pre-wrap text-slate-600">{message.message}</p>
      </div>

      <form onSubmit={save} className="space-y-3 border-t border-slate-200 pt-4">
        {error && <Alert variant="error">{error}</Alert>}
        <Field label="Status" htmlFor="msg-status">
          <select id="msg-status" className="input" value={status} onChange={(e) => setStatus(e.target.value)}>
            {STATUSES.map((s) => (
              <option key={s} value={s}>{s.replaceAll('_', ' ')}</option>
            ))}
          </select>
        </Field>
        <Field label="Internal reply / resolution note" htmlFor="msg-reply">
          <textarea
            id="msg-reply"
            className="input"
            rows={4}
            maxLength={5000}
            placeholder="Add a reply or resolution note…"
            value={reply}
            onChange={(e) => setReply(e.target.value)}
          />
        </Field>
        <div className="flex justify-end">
          <button type="submit" className="btn-primary" disabled={loading}>
            {loading ? 'Saving…' : 'Save'}
          </button>
        </div>
      </form>
    </div>
  );
}

export default function AdminMessages() {
  useSeo({ title: 'Contact messages' });
  const [q, setQ] = useState('');
  const [status, setStatus] = useState('');
  const [page, setPage] = useState(1);
  const [viewing, setViewing] = useState(null);

  const params = { page, limit: 15 };
  if (q) params.q = q;
  if (status) params.status = status;

  const { data: messages, meta, loading, error, refetch } = useApi('/contact/admin/all', { params });

  const columns = [
    {
      key: 'from',
      header: 'From',
      render: (m) => (
        <div>
          <p className="font-medium text-slate-800">{m.name}</p>
          <p className="text-xs text-slate-500">{m.email}</p>
        </div>
      ),
    },
    {
      key: 'subject',
      header: 'Subject',
      className: 'max-w-md',
      render: (m) => (
        <div>
          <p className="font-medium text-slate-800">{m.subject}</p>
          <p className="line-clamp-1 text-xs text-slate-500">{m.message}</p>
        </div>
      ),
    },
    { key: 'createdAt', header: 'Received', render: (m) => formatDateTime(m.createdAt) },
    { key: 'status', header: 'Status', render: (m) => <Badge status={m.status} /> },
    {
      key: 'actions',
      header: '',
      render: (m) => (
        <button
          type="button"
          aria-label={`View message from ${m.name}`}
          className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100"
          onClick={() => setViewing(m)}
        >
          <Eye className="h-4 w-4" />
        </button>
      ),
    },
  ];

  return (
    <div>
      <AdminHeader
        title="Contact messages"
        subtitle={meta ? `${meta.total} messages` : undefined}
        actions={
          <>
            <SearchBox value={q} onChange={(v) => { setQ(v); setPage(1); }} placeholder="Search messages…" />
            <label htmlFor="msg-status-filter" className="sr-only">Filter by status</label>
            <select id="msg-status-filter" className="input w-auto" value={status} onChange={(e) => { setStatus(e.target.value); setPage(1); }}>
              <option value="">All statuses</option>
              {STATUSES.map((s) => (
                <option key={s} value={s}>{s.replaceAll('_', ' ')}</option>
              ))}
            </select>
          </>
        }
      />

      <DataTable
        columns={columns}
        rows={messages}
        loading={loading}
        error={error}
        onRetry={refetch}
        meta={meta}
        onPage={setPage}
        emptyTitle="No messages"
      />

      <Modal
        open={Boolean(viewing)}
        onClose={() => setViewing(null)}
        title="Contact message"
      >
        {viewing && (
          <MessageDetail
            message={viewing}
            onSaved={() => {
              setViewing(null);
              refetch();
            }}
          />
        )}
      </Modal>
    </div>
  );
}
