import { useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { useSeo } from '../../hooks/useSeo.js';
import { useMutation } from '../../hooks/useApi.js';
import { userUpdated } from '../../features/auth/authSlice.js';
import { Alert, Field } from '../../components/ui/index.jsx';

export default function Profile() {
  useSeo({ title: 'Profile & security' });
  const user = useSelector((s) => s.auth.user);
  const dispatch = useDispatch();

  const [form, setForm] = useState({
    firstName: user?.firstName || '',
    lastName: user?.lastName || '',
    phone: user?.phone || '',
  });
  const [profileMsg, setProfileMsg] = useState('');
  const profileMutation = useMutation();

  const [pw, setPw] = useState({ currentPassword: '', newPassword: '', confirm: '' });
  const [pwMsg, setPwMsg] = useState('');
  const [pwLocalError, setPwLocalError] = useState('');
  const pwMutation = useMutation();

  const saveProfile = async (e) => {
    e.preventDefault();
    setProfileMsg('');
    const res = await profileMutation.mutate('patch', '/users/profile', form);
    if (res.ok) {
      dispatch(userUpdated(res.data));
      setProfileMsg('Profile updated successfully.');
    }
  };

  const changePassword = async (e) => {
    e.preventDefault();
    setPwMsg('');
    setPwLocalError('');
    if (pw.newPassword !== pw.confirm) {
      setPwLocalError('New passwords do not match.');
      return;
    }
    const res = await pwMutation.mutate('post', '/auth/change-password', {
      currentPassword: pw.currentPassword,
      newPassword: pw.newPassword,
    });
    if (res.ok) {
      setPwMsg('Password changed successfully.');
      setPw({ currentPassword: '', newPassword: '', confirm: '' });
    }
  };

  return (
    <div className="space-y-6">
      <h1 className="font-display text-2xl font-bold text-slate-900">Profile &amp; security</h1>

      <section className="card p-6">
        <h2 className="mb-4 font-semibold text-slate-900">Personal information</h2>
        {profileMsg && <div className="mb-4"><Alert variant="success">{profileMsg}</Alert></div>}
        {profileMutation.error && <div className="mb-4"><Alert variant="error">{profileMutation.error}</Alert></div>}
        <form onSubmit={saveProfile} className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Field label="First name" htmlFor="pf-first">
            <input id="pf-first" className="input" required maxLength={60} value={form.firstName} onChange={(e) => setForm({ ...form, firstName: e.target.value })} />
          </Field>
          <Field label="Last name" htmlFor="pf-last">
            <input id="pf-last" className="input" required maxLength={60} value={form.lastName} onChange={(e) => setForm({ ...form, lastName: e.target.value })} />
          </Field>
          <Field label="Email (cannot be changed)" htmlFor="pf-email">
            <input id="pf-email" className="input bg-slate-100" value={user?.email || ''} disabled />
          </Field>
          <Field label="Phone" htmlFor="pf-phone">
            <input id="pf-phone" type="tel" className="input" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
          </Field>
          <div className="sm:col-span-2">
            <button type="submit" className="btn-primary" disabled={profileMutation.loading}>
              {profileMutation.loading ? 'Saving…' : 'Save changes'}
            </button>
          </div>
        </form>
      </section>

      <section className="card p-6">
        <h2 className="mb-4 font-semibold text-slate-900">Change password</h2>
        {pwMsg && <div className="mb-4"><Alert variant="success">{pwMsg}</Alert></div>}
        {(pwMutation.error || pwLocalError) && (
          <div className="mb-4"><Alert variant="error">{pwLocalError || pwMutation.error}</Alert></div>
        )}
        <form onSubmit={changePassword} className="grid max-w-lg grid-cols-1 gap-4">
          <Field label="Current password" htmlFor="pw-current">
            <input id="pw-current" type="password" className="input" required autoComplete="current-password" value={pw.currentPassword} onChange={(e) => setPw({ ...pw, currentPassword: e.target.value })} />
          </Field>
          <Field label="New password" htmlFor="pw-new">
            <input id="pw-new" type="password" className="input" required minLength={8} autoComplete="new-password" value={pw.newPassword} onChange={(e) => setPw({ ...pw, newPassword: e.target.value })} />
          </Field>
          <Field label="Confirm new password" htmlFor="pw-confirm">
            <input id="pw-confirm" type="password" className="input" required autoComplete="new-password" value={pw.confirm} onChange={(e) => setPw({ ...pw, confirm: e.target.value })} />
          </Field>
          <div>
            <button type="submit" className="btn-primary" disabled={pwMutation.loading}>
              {pwMutation.loading ? 'Updating…' : 'Change password'}
            </button>
          </div>
        </form>
      </section>
    </div>
  );
}
