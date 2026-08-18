import { useState } from 'react';
import { Mail, Phone, MapPin } from 'lucide-react';
import { useMutation } from '../hooks/useApi.js';
import { useSeo } from '../hooks/useSeo.js';
import { Alert, Field } from '../components/ui/index.jsx';

export default function Contact() {
  useSeo({
    title: 'Contact us',
    description: 'Get in touch with the SkyVoyage support team — we reply within one business day.',
  });

  const [form, setForm] = useState({ name: '', email: '', subject: '', message: '' });
  const [sent, setSent] = useState(false);
  const { mutate, loading, error } = useMutation();

  const set = (key) => (e) => setForm({ ...form, [key]: e.target.value });

  const submit = async (e) => {
    e.preventDefault();
    const res = await mutate('post', '/contact', form);
    if (res.ok) {
      setSent(true);
      setForm({ name: '', email: '', subject: '', message: '' });
    }
  };

  return (
    <div className="bg-slate-50 py-12">
      <div className="container-page max-w-5xl">
        <div className="mb-10 text-center">
          <h1 className="font-display text-3xl font-bold text-slate-900">We&apos;re here to help</h1>
          <p className="mt-2 text-slate-500">Questions about a booking, refund or route? Send us a message.</p>
        </div>

        <div className="grid grid-cols-1 gap-8 lg:grid-cols-[1fr_1.5fr]">
          <div className="space-y-4">
            {[
              { icon: Mail, title: 'Email', lines: ['support@skyvoyage.example.com', 'Replies within 1 business day'] },
              { icon: Phone, title: 'Phone', lines: ['+20 2 2739 0000', 'Daily 08:00 – 24:00 (Cairo time)'] },
              { icon: MapPin, title: 'Head office', lines: ['12 Nile Corniche, Garden City', 'Cairo, Egypt'] },
            ].map(({ icon: Icon, title, lines }) => (
              <div key={title} className="card flex items-start gap-4 p-5">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-brand-50 text-brand-700">
                  <Icon className="h-5 w-5" />
                </span>
                <div>
                  <p className="font-semibold text-slate-900">{title}</p>
                  {lines.map((l) => (
                    <p key={l} className="text-sm text-slate-600">{l}</p>
                  ))}
                </div>
              </div>
            ))}
          </div>

          <form onSubmit={submit} className="card space-y-4 p-6 sm:p-8">
            {sent && <Alert variant="success">Thanks! Your message has been received — we&apos;ll reply shortly.</Alert>}
            {error && <Alert variant="error">{error}</Alert>}
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <Field label="Your name" htmlFor="contact-name">
                <input id="contact-name" className="input" required maxLength={100} value={form.name} onChange={set('name')} />
              </Field>
              <Field label="Email address" htmlFor="contact-email">
                <input id="contact-email" type="email" className="input" required value={form.email} onChange={set('email')} />
              </Field>
            </div>
            <Field label="Subject" htmlFor="contact-subject">
              <input id="contact-subject" className="input" required maxLength={150} value={form.subject} onChange={set('subject')} />
            </Field>
            <Field label="Message" htmlFor="contact-message">
              <textarea
                id="contact-message"
                className="input min-h-36 resize-y"
                required
                maxLength={2000}
                value={form.message}
                onChange={set('message')}
              />
            </Field>
            <button type="submit" className="btn-primary" disabled={loading}>
              {loading ? 'Sending…' : 'Send message'}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
