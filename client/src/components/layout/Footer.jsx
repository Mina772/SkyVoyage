import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Plane, Mail, Phone, MapPin, ShieldCheck, CreditCard, Headphones } from 'lucide-react';

export default function Footer() {
  const [email, setEmail] = useState('');
  const [subscribed, setSubscribed] = useState(false);

  const handleSubscribe = (e) => {
    e.preventDefault();
    if (email.includes('@')) {
      setSubscribed(true);
      setEmail('');
    }
  };

  return (
    <footer className="mt-16 bg-brand-950 text-slate-300">
      <div className="container-page grid grid-cols-1 gap-10 py-14 sm:grid-cols-2 lg:grid-cols-4">
        <div>
          <div className="mb-4 flex items-center gap-2">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-white/10 text-gold-400">
              <Plane className="h-5 w-5" />
            </span>
            <span className="font-display text-xl font-bold text-white">SkyVoyage</span>
          </div>
          <p className="text-sm leading-relaxed text-slate-400">
            Compare fares across leading airlines, pick your exact seat, and pay securely.
            Your journey starts with a better booking experience.
          </p>
          <div className="mt-5 flex flex-col gap-2 text-sm text-slate-400">
            <span className="flex items-center gap-2"><Mail className="h-4 w-4" /> support@skyvoyage.example.com</span>
            <span className="flex items-center gap-2"><Phone className="h-4 w-4" /> +20 2 2266 7788</span>
            <span className="flex items-center gap-2"><MapPin className="h-4 w-4" /> 14 Nile Corniche, Cairo, Egypt</span>
          </div>
        </div>

        <div>
          <h3 className="mb-4 text-sm font-semibold uppercase tracking-wide text-white">Explore</h3>
          <ul className="space-y-2.5 text-sm">
            <li><Link to="/search" className="hover:text-white">Search flights</Link></li>
            <li><Link to="/" className="hover:text-white">Popular destinations</Link></li>
            <li><Link to="/" className="hover:text-white">Travel deals</Link></li>
            <li><Link to="/contact" className="hover:text-white">Contact us</Link></li>
          </ul>
        </div>

        <div>
          <h3 className="mb-4 text-sm font-semibold uppercase tracking-wide text-white">Why SkyVoyage</h3>
          <ul className="space-y-3 text-sm">
            <li className="flex items-start gap-2.5">
              <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-gold-400" />
              Verified payments &amp; PCI-aware checkout via Paymob
            </li>
            <li className="flex items-start gap-2.5">
              <CreditCard className="mt-0.5 h-4 w-4 shrink-0 text-gold-400" />
              Transparent pricing — no surprises at checkout
            </li>
            <li className="flex items-start gap-2.5">
              <Headphones className="mt-0.5 h-4 w-4 shrink-0 text-gold-400" />
              Human support, 7 days a week
            </li>
          </ul>
        </div>

        <div>
          <h3 className="mb-4 text-sm font-semibold uppercase tracking-wide text-white">Newsletter</h3>
          <p className="mb-3 text-sm text-slate-400">Fare drops and destination guides, twice a month.</p>
          {subscribed ? (
            <p className="rounded-xl bg-emerald-500/15 px-4 py-3 text-sm text-emerald-300">
              You're subscribed. Watch your inbox for deals!
            </p>
          ) : (
            <form onSubmit={handleSubscribe} className="flex gap-2">
              <label htmlFor="newsletter-email" className="sr-only">Email address</label>
              <input
                id="newsletter-email"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                className="w-full rounded-xl border border-white/15 bg-white/10 px-3.5 py-2.5 text-sm text-white placeholder-slate-400 focus:border-gold-400 focus:outline-none"
              />
              <button type="submit" className="btn bg-gold-500 text-brand-950 hover:bg-gold-400">
                Join
              </button>
            </form>
          )}
        </div>
      </div>
      <div className="border-t border-white/10">
        <div className="container-page flex flex-col items-center justify-between gap-2 py-5 text-xs text-slate-500 sm:flex-row">
          <p>© {new Date().getFullYear()} SkyVoyage. All rights reserved.</p>
          <p>Prices shown include taxes unless stated otherwise.</p>
        </div>
      </div>
    </footer>
  );
}
