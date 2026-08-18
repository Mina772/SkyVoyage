import { useState } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { useDispatch } from 'react-redux';
import { UserPlus } from 'lucide-react';
import { register as registerThunk } from '../../features/auth/authSlice.js';
import { useSeo } from '../../hooks/useSeo.js';
import { Alert, Field } from '../../components/ui/index.jsx';

export default function Register() {
  useSeo({ title: 'Create account', description: 'Create a free SkyVoyage account to book flights faster.' });
  const [form, setForm] = useState({ firstName: '', lastName: '', email: '', phone: '', password: '', confirm: '' });
  const [error, setError] = useState('');
  const [fieldErrors, setFieldErrors] = useState({});
  const [loading, setLoading] = useState(false);
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const location = useLocation();
  const from = location.state?.from || '/account';

  const set = (key) => (e) => setForm({ ...form, [key]: e.target.value });

  const submit = async (e) => {
    e.preventDefault();
    setError('');
    setFieldErrors({});
    if (form.password !== form.confirm) {
      setFieldErrors({ confirm: 'Passwords do not match.' });
      return;
    }
    setLoading(true);
    try {
      await dispatch(
        registerThunk({
          firstName: form.firstName,
          lastName: form.lastName,
          email: form.email,
          phone: form.phone || undefined,
          password: form.password,
        })
      ).unwrap();
      navigate(from, { replace: true });
    } catch (err) {
      setError(typeof err === 'string' ? err : 'Unable to create your account. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex min-h-[70vh] items-center justify-center bg-slate-50 px-4 py-12">
      <div className="card w-full max-w-lg p-8">
        <div className="mb-6 text-center">
          <h1 className="font-display text-2xl font-bold text-slate-900">Create your account</h1>
          <p className="mt-1 text-sm text-slate-500">Book faster, track trips and unlock member deals</p>
        </div>
        {error && <div className="mb-4"><Alert variant="error">{error}</Alert></div>}
        <form onSubmit={submit} className="space-y-4">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Field label="First name" htmlFor="reg-first" error={fieldErrors.firstName}>
              <input id="reg-first" className="input" required maxLength={60} autoComplete="given-name" value={form.firstName} onChange={set('firstName')} />
            </Field>
            <Field label="Last name" htmlFor="reg-last" error={fieldErrors.lastName}>
              <input id="reg-last" className="input" required maxLength={60} autoComplete="family-name" value={form.lastName} onChange={set('lastName')} />
            </Field>
          </div>
          <Field label="Email address" htmlFor="reg-email" error={fieldErrors.email}>
            <input id="reg-email" type="email" className="input" required autoComplete="email" value={form.email} onChange={set('email')} />
          </Field>
          <Field label="Phone (optional)" htmlFor="reg-phone" error={fieldErrors.phone}>
            <input id="reg-phone" type="tel" className="input" autoComplete="tel" value={form.phone} onChange={set('phone')} />
          </Field>
          <Field label="Password" htmlFor="reg-password" error={fieldErrors.password}>
            <input
              id="reg-password"
              type="password"
              className="input"
              required
              minLength={8}
              autoComplete="new-password"
              value={form.password}
              onChange={set('password')}
              aria-describedby="password-hint"
            />
            <p id="password-hint" className="mt-1 text-xs text-slate-500">
              At least 8 characters with an uppercase letter, a number and a symbol.
            </p>
          </Field>
          <Field label="Confirm password" htmlFor="reg-confirm" error={fieldErrors.confirm}>
            <input id="reg-confirm" type="password" className="input" required autoComplete="new-password" value={form.confirm} onChange={set('confirm')} />
          </Field>
          <button type="submit" className="btn-primary w-full" disabled={loading}>
            <UserPlus className="h-4 w-4" />
            {loading ? 'Creating account…' : 'Create account'}
          </button>
        </form>
        <p className="mt-6 text-center text-sm text-slate-500">
          Already have an account?{' '}
          <Link to="/login" state={{ from }} className="font-medium text-brand-600 hover:underline">
            Sign in
          </Link>
        </p>
      </div>
    </div>
  );
}
