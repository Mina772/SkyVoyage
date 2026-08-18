import { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { useMutation } from '../../hooks/useApi.js';
import { useSeo } from '../../hooks/useSeo.js';
import { Alert, Field } from '../../components/ui/index.jsx';

export default function ResetPassword() {
  useSeo({ title: 'Set new password' });
  const [params] = useSearchParams();
  const token = params.get('token') || '';
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [localError, setLocalError] = useState('');
  const [done, setDone] = useState(false);
  const { mutate, loading, error } = useMutation();
  const navigate = useNavigate();

  const submit = async (e) => {
    e.preventDefault();
    setLocalError('');
    if (password !== confirm) {
      setLocalError('Passwords do not match.');
      return;
    }
    const res = await mutate('post', '/auth/reset-password', { token, password });
    if (res.ok) {
      setDone(true);
      setTimeout(() => navigate('/login'), 2500);
    }
  };

  if (!token) {
    return (
      <div className="flex min-h-[70vh] items-center justify-center px-4">
        <div className="card w-full max-w-md p-8 text-center">
          <h1 className="font-display text-xl font-bold text-slate-900">Invalid reset link</h1>
          <p className="mt-2 text-sm text-slate-500">This link is missing its token. Please request a new one.</p>
          <Link to="/forgot-password" className="btn-primary mt-5">Request new link</Link>
        </div>
      </div>
    );
  }

  return (
    <div className="flex min-h-[70vh] items-center justify-center bg-slate-50 px-4 py-12">
      <div className="card w-full max-w-md p-8">
        <h1 className="mb-6 text-center font-display text-2xl font-bold text-slate-900">Choose a new password</h1>
        {done ? (
          <Alert variant="success">Password updated! Redirecting you to sign in…</Alert>
        ) : (
          <form onSubmit={submit} className="space-y-4">
            {(error || localError) && <Alert variant="error">{localError || error}</Alert>}
            <Field label="New password" htmlFor="rp-password">
              <input
                id="rp-password"
                type="password"
                className="input"
                required
                minLength={8}
                autoComplete="new-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
            </Field>
            <Field label="Confirm new password" htmlFor="rp-confirm">
              <input
                id="rp-confirm"
                type="password"
                className="input"
                required
                autoComplete="new-password"
                value={confirm}
                onChange={(e) => setConfirm(e.target.value)}
              />
            </Field>
            <button type="submit" className="btn-primary w-full" disabled={loading}>
              {loading ? 'Updating…' : 'Update password'}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
