import { useState } from 'react';
import { Link } from 'react-router-dom';
import { KeyRound } from 'lucide-react';
import { useMutation } from '../../hooks/useApi.js';
import { useSeo } from '../../hooks/useSeo.js';
import { Alert, Field } from '../../components/ui/index.jsx';

export default function ForgotPassword() {
  useSeo({ title: 'Forgot password' });
  const [email, setEmail] = useState('');
  const [result, setResult] = useState(null);
  const { mutate, loading, error } = useMutation();

  const submit = async (e) => {
    e.preventDefault();
    const res = await mutate('post', '/auth/forgot-password', { email });
    if (res.ok) setResult(res.data);
  };

  return (
    <div className="flex min-h-[70vh] items-center justify-center bg-slate-50 px-4 py-12">
      <div className="card w-full max-w-md p-8">
        <div className="mb-6 text-center">
          <span className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-brand-50 text-brand-700">
            <KeyRound className="h-6 w-6" />
          </span>
          <h1 className="font-display text-2xl font-bold text-slate-900">Reset your password</h1>
          <p className="mt-1 text-sm text-slate-500">
            Enter your account email and we&apos;ll send you a reset link.
          </p>
        </div>
        {result ? (
          <div className="space-y-4">
            <Alert variant="success">
              If an account exists for {email}, a password reset link has been issued.
            </Alert>
            {result.resetToken && (
              <div className="rounded-xl bg-slate-100 p-4 text-sm">
                <p className="mb-2 font-medium text-slate-700">
                  Development mode — use this link to reset:
                </p>
                <Link
                  to={`/reset-password?token=${result.resetToken}`}
                  className="break-all font-medium text-brand-600 hover:underline"
                >
                  Reset password now
                </Link>
              </div>
            )}
            <Link to="/login" className="btn-secondary w-full">Back to sign in</Link>
          </div>
        ) : (
          <form onSubmit={submit} className="space-y-4">
            {error && <Alert variant="error">{error}</Alert>}
            <Field label="Email address" htmlFor="fp-email">
              <input
                id="fp-email"
                type="email"
                className="input"
                required
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
            </Field>
            <button type="submit" className="btn-primary w-full" disabled={loading}>
              {loading ? 'Sending…' : 'Send reset link'}
            </button>
            <p className="text-center text-sm text-slate-500">
              Remembered it?{' '}
              <Link to="/login" className="font-medium text-brand-600 hover:underline">Sign in</Link>
            </p>
          </form>
        )}
      </div>
    </div>
  );
}
