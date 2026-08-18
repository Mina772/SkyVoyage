import { useEffect } from 'react';
import { Loader2, AlertTriangle, Inbox, X, ChevronLeft, ChevronRight } from 'lucide-react';
import { statusColor } from '../../utils/format.js';

export const Spinner = ({ className = 'h-6 w-6' }) => (
  <Loader2 className={`animate-spin text-brand-600 ${className}`} aria-label="Loading" />
);

export const PageSpinner = ({ label = 'Loading…' }) => (
  <div className="flex flex-col items-center justify-center gap-3 py-24" role="status">
    <Spinner className="h-8 w-8" />
    <p className="text-sm text-slate-500">{label}</p>
  </div>
);

export const Skeleton = ({ className = '' }) => <div className={`skeleton ${className}`} />;

export const Badge = ({ status, children, className = '' }) => (
  <span
    className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium capitalize ${statusColor(status)} ${className}`}
  >
    {children ?? String(status).replace(/_/g, ' ')}
  </span>
);

export const ErrorState = ({ message = 'Something went wrong', onRetry }) => (
  <div className="card mx-auto flex max-w-md flex-col items-center gap-3 p-8 text-center" role="alert">
    <AlertTriangle className="h-10 w-10 text-amber-500" />
    <p className="font-medium text-slate-800">{message}</p>
    {onRetry && (
      <button type="button" onClick={onRetry} className="btn-secondary">
        Try again
      </button>
    )}
  </div>
);

export const EmptyState = ({ title = 'Nothing here yet', description, action }) => (
  <div className="card mx-auto flex max-w-md flex-col items-center gap-2 p-10 text-center">
    <Inbox className="h-10 w-10 text-slate-300" />
    <h3 className="text-base font-semibold">{title}</h3>
    {description && <p className="text-sm text-slate-500">{description}</p>}
    {action}
  </div>
);

export const Alert = ({ variant = 'error', children }) => {
  const styles = {
    error: 'bg-rose-50 text-rose-700 border-rose-200',
    success: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    info: 'bg-sky-50 text-sky-700 border-sky-200',
    warning: 'bg-amber-50 text-amber-800 border-amber-200',
  };
  return (
    <div className={`rounded-xl border px-4 py-3 text-sm ${styles[variant]}`} role="alert">
      {children}
    </div>
  );
};

export const Modal = ({ open, onClose, title, children, footer }) => {
  useEffect(() => {
    const onKey = (e) => e.key === 'Escape' && onClose?.();
    if (open) {
      document.addEventListener('keydown', onKey);
      document.body.style.overflow = 'hidden';
    }
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = '';
    };
  }, [open, onClose]);

  if (!open) return null;
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4"
      onClick={onClose}
      role="presentation"
    >
      <div
        className="card w-full max-w-lg animate-fade-in p-6"
        role="dialog"
        aria-modal="true"
        aria-label={title}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mb-4 flex items-center justify-between">
          <h3 className="text-lg font-semibold">{title}</h3>
          <button type="button" onClick={onClose} className="btn-ghost p-1.5" aria-label="Close dialog">
            <X className="h-5 w-5" />
          </button>
        </div>
        <div className="max-h-[70vh] overflow-y-auto">{children}</div>
        {footer && <div className="mt-5 flex justify-end gap-3">{footer}</div>}
      </div>
    </div>
  );
};

export const ConfirmDialog = ({ open, onClose, onConfirm, title, message, confirmLabel = 'Confirm', danger = false, loading = false }) => (
  <Modal
    open={open}
    onClose={onClose}
    title={title}
    footer={
      <>
        <button type="button" className="btn-secondary" onClick={onClose} disabled={loading}>
          Cancel
        </button>
        <button
          type="button"
          className={danger ? 'btn-danger' : 'btn-primary'}
          onClick={onConfirm}
          disabled={loading}
        >
          {loading ? <Spinner className="h-4 w-4 text-white" /> : confirmLabel}
        </button>
      </>
    }
  >
    <p className="text-sm text-slate-600">{message}</p>
  </Modal>
);

export const Pagination = ({ meta, onPage }) => {
  if (!meta || meta.totalPages <= 1) return null;
  return (
    <nav className="mt-6 flex items-center justify-center gap-2" aria-label="Pagination">
      <button
        type="button"
        className="btn-secondary px-3"
        disabled={meta.page <= 1}
        onClick={() => onPage(meta.page - 1)}
        aria-label="Previous page"
      >
        <ChevronLeft className="h-4 w-4" />
      </button>
      <span className="text-sm text-slate-600">
        Page {meta.page} of {meta.totalPages}
      </span>
      <button
        type="button"
        className="btn-secondary px-3"
        disabled={meta.page >= meta.totalPages}
        onClick={() => onPage(meta.page + 1)}
        aria-label="Next page"
      >
        <ChevronRight className="h-4 w-4" />
      </button>
    </nav>
  );
};

export const Field = ({ label, error, children, htmlFor }) => (
  <div>
    {label && (
      <label className="label" htmlFor={htmlFor}>
        {label}
      </label>
    )}
    {children}
    {error && <p className="field-error">{error}</p>}
  </div>
);

export const ImageWithFallback = ({ src, alt, className, fallbackClassName = '' }) => {
  const handleError = (e) => {
    e.currentTarget.onerror = null;
    e.currentTarget.style.display = 'none';
    if (e.currentTarget.nextSibling) e.currentTarget.nextSibling.style.display = 'flex';
  };
  return (
    <>
      <img src={src} alt={alt} className={className} loading="lazy" onError={handleError} />
      <div
        className={`hidden items-center justify-center bg-gradient-to-br from-brand-800 to-brand-950 text-white/70 ${className} ${fallbackClassName}`}
        aria-hidden="true"
      >
        <svg viewBox="0 0 24 24" className="h-8 w-8" fill="currentColor">
          <path d="M21 16v-2l-8-5V3.5a1.5 1.5 0 0 0-3 0V9l-8 5v2l8-2.5V19l-2 1.5V22l3.5-1 3.5 1v-1.5L13 19v-5.5l8 2.5z" />
        </svg>
      </div>
    </>
  );
};
