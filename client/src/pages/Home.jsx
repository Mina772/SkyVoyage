import { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ShieldCheck,
  BadgeDollarSign,
  Headphones,
  Zap,
  Star,
  ChevronDown,
  Send,
} from 'lucide-react';
import SearchWidget from '../components/flight/SearchWidget.jsx';
import FlightCard from '../components/flight/FlightCard.jsx';
import { useApi, useMutation } from '../hooks/useApi.js';
import { useSeo } from '../hooks/useSeo.js';
import { Skeleton, ImageWithFallback, Alert } from '../components/ui/index.jsx';
import { todayISO } from '../utils/format.js';

const WHY_US = [
  {
    icon: BadgeDollarSign,
    title: 'Best price guarantee',
    text: 'Transparent fares with taxes included up front — no surprises at checkout.',
  },
  {
    icon: ShieldCheck,
    title: 'Secure payments',
    text: 'Bank-grade encryption and verified payment processing through Paymob.',
  },
  {
    icon: Zap,
    title: 'Instant confirmation',
    text: 'Your e-ticket and booking reference are issued the moment payment clears.',
  },
  {
    icon: Headphones,
    title: '24/7 support',
    text: 'Real humans ready to help with changes, cancellations and refunds.',
  },
];

const FAQS = [
  {
    q: 'How do I change or cancel my booking?',
    a: 'Sign in, open My Bookings, select the trip and choose Cancel. Refund eligibility depends on the fare rules shown at booking; refundable fares are reimbursed minus any applicable fee.',
  },
  {
    q: 'When will I receive my booking confirmation?',
    a: 'Immediately after successful payment you will see a confirmation page with your booking reference, and a confirmation notification is added to your account.',
  },
  {
    q: 'What baggage is included in my fare?',
    a: 'Each fare shows its cabin and checked baggage allowance on the flight details page before you pay. You can add extra checked bags during booking.',
  },
  {
    q: 'Which payment methods are accepted?',
    a: 'We accept cards and local payment methods via the secure Paymob checkout, including Visa, Mastercard and Meeza.',
  },
  {
    q: 'Can I select my seat in advance?',
    a: 'Yes — an interactive seat map lets you pick exact seats for every passenger during booking. Standard seats are often free; premium and extra-legroom seats carry a small fee.',
  },
];

function FaqItem({ q, a }) {
  const [open, setOpen] = useState(false);
  return (
    <div className="card overflow-hidden">
      <button
        type="button"
        className="flex w-full items-center justify-between gap-4 px-5 py-4 text-left"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
      >
        <span className="font-medium text-slate-800">{q}</span>
        <ChevronDown className={`h-5 w-5 shrink-0 text-slate-400 transition-transform ${open ? 'rotate-180' : ''}`} />
      </button>
      {open && <p className="px-5 pb-5 text-sm leading-relaxed text-slate-600">{a}</p>}
    </div>
  );
}

function Newsletter() {
  const [email, setEmail] = useState('');
  const [done, setDone] = useState(false);
  const { mutate, loading, error } = useMutation();

  const submit = async (e) => {
    e.preventDefault();
    const res = await mutate('post', '/contact', {
      name: 'Newsletter subscriber',
      email,
      subject: 'Newsletter subscription',
      message: `Please subscribe ${email} to the SkyVoyage newsletter.`,
    });
    if (res.ok) setDone(true);
  };

  return (
    <section className="bg-brand-900 py-16">
      <div className="container-page text-center">
        <h2 className="font-display text-2xl font-bold text-white sm:text-3xl">Never miss a deal</h2>
        <p className="mx-auto mt-2 max-w-xl text-brand-100">
          Join our newsletter for exclusive fares, route launches and members-only promotions.
        </p>
        {done ? (
          <p className="mx-auto mt-6 max-w-md rounded-xl bg-emerald-500/15 px-4 py-3 text-emerald-200">
            You&apos;re subscribed! Watch your inbox for our next deals digest.
          </p>
        ) : (
          <form onSubmit={submit} className="mx-auto mt-6 flex max-w-md flex-col gap-3 sm:flex-row">
            <label htmlFor="newsletter-email" className="sr-only">
              Email address
            </label>
            <input
              id="newsletter-email"
              type="email"
              required
              placeholder="you@example.com"
              className="input flex-1 border-transparent bg-white/95"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
            <button type="submit" className="btn-primary bg-gold-500 text-brand-950 hover:bg-gold-400" disabled={loading}>
              <Send className="h-4 w-4" />
              Subscribe
            </button>
          </form>
        )}
        {error && !done && <p className="mt-3 text-sm text-rose-300">{error}</p>}
      </div>
    </section>
  );
}

export default function Home() {
  useSeo({
    title: 'SkyVoyage — Compare & Book Cheap Flights Worldwide',
    description:
      'Search hundreds of routes, compare fares, pick your seat and pay securely. Book flights to Cairo, Dubai, London, Paris and beyond with SkyVoyage.',
  });

  const { data: featured, loading: loadingFeatured, error: featuredError } = useApi('/flights/featured');
  const { data: destinations, loading: loadingDest } = useApi('/airports', {
    params: { featured: 'true', limit: 8 },
  });
  const { data: airlines } = useApi('/airlines', { params: { limit: 8 } });
  const { data: reviews, loading: loadingReviews } = useApi('/reviews', { params: { limit: 6 } });

  return (
    <div className="animate-fade-in">
      {/* Hero */}
      <section className="relative overflow-hidden bg-gradient-to-br from-brand-950 via-brand-900 to-brand-800 pb-28 pt-16 sm:pt-24">
        <div
          className="pointer-events-none absolute inset-0 opacity-20"
          style={{
            backgroundImage:
              'radial-gradient(circle at 20% 30%, rgba(250,204,21,.35) 0, transparent 40%), radial-gradient(circle at 80% 70%, rgba(56,189,248,.3) 0, transparent 45%)',
          }}
          aria-hidden="true"
        />
        <div className="container-page relative">
          <div className="mx-auto max-w-3xl text-center">
            <p className="mb-3 inline-block rounded-full bg-white/10 px-4 py-1.5 text-sm font-medium text-gold-300">
              Trusted by thousands of travellers
            </p>
            <h1 className="font-display text-4xl font-extrabold leading-tight text-white sm:text-5xl lg:text-6xl">
              Your journey starts with the <span className="text-gold-400">right flight</span>
            </h1>
            <p className="mx-auto mt-4 max-w-2xl text-lg text-brand-100">
              Compare real fares across leading airlines, choose your exact seat, and pay securely — all
              in a few minutes.
            </p>
          </div>
        </div>
      </section>

      {/* Search widget overlapping hero */}
      <div className="container-page relative z-10 -mt-20">
        <SearchWidget />
      </div>

      {/* Popular destinations */}
      <section className="container-page py-16" aria-labelledby="destinations-heading">
        <div className="mb-8 flex items-end justify-between">
          <div>
            <h2 id="destinations-heading" className="font-display text-2xl font-bold text-slate-900 sm:text-3xl">
              Popular destinations
            </h2>
            <p className="mt-1 text-slate-500">Hand-picked cities travellers love right now</p>
          </div>
        </div>
        {loadingDest ? (
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {Array.from({ length: 8 }).map((_, i) => (
              <Skeleton key={i} className="h-52 rounded-2xl" />
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {(destinations || []).map((airport) => (
              <Link
                key={airport._id}
                to={`/search?destination=${airport.iata}&date=${todayISO()}&passengers=1&cabin=economy`}
                className="group relative block h-52 overflow-hidden rounded-2xl bg-brand-900"
              >
                <ImageWithFallback
                  src={airport.imageUrl}
                  alt={`${airport.city}, ${airport.country}`}
                  className="absolute inset-0 h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/20 to-transparent" />
                <div className="absolute bottom-0 left-0 right-0 p-4">
                  <p className="text-lg font-bold text-white">{airport.city}</p>
                  <p className="text-sm text-slate-200">
                    {airport.country} · {airport.iata}
                  </p>
                </div>
              </Link>
            ))}
          </div>
        )}
      </section>

      {/* Featured flights */}
      <section className="bg-slate-100 py-16" aria-labelledby="featured-heading">
        <div className="container-page">
          <div className="mb-8">
            <h2 id="featured-heading" className="font-display text-2xl font-bold text-slate-900 sm:text-3xl">
              Featured flights
            </h2>
            <p className="mt-1 text-slate-500">Great fares on top routes departing soon</p>
          </div>
          {featuredError && <Alert variant="error">{featuredError}</Alert>}
          {loadingFeatured ? (
            <div className="space-y-4">
              {Array.from({ length: 3 }).map((_, i) => (
                <Skeleton key={i} className="h-40 rounded-2xl" />
              ))}
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-5 xl:grid-cols-2">
              {(featured || []).slice(0, 6).map((flight) => (
                <FlightCard key={flight._id} flight={flight} query="passengers=1&cabin=economy" />
              ))}
            </div>
          )}
        </div>
      </section>

      {/* Airlines */}
      <section className="container-page py-16" aria-labelledby="airlines-heading">
        <h2 id="airlines-heading" className="mb-8 text-center font-display text-2xl font-bold text-slate-900 sm:text-3xl">
          We partner with leading airlines
        </h2>
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
          {(airlines || []).map((airline) => (
            <div key={airline._id} className="card flex items-center gap-3 p-4">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-brand-50 text-sm font-bold text-brand-700">
                {airline.code}
              </span>
              <div className="min-w-0">
                <p className="truncate text-sm font-semibold text-slate-800">{airline.name}</p>
                <p className="truncate text-xs text-slate-500">{airline.country}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Why choose us */}
      <section className="bg-slate-100 py-16" aria-labelledby="why-heading">
        <div className="container-page">
          <h2 id="why-heading" className="mb-10 text-center font-display text-2xl font-bold text-slate-900 sm:text-3xl">
            Why book with SkyVoyage
          </h2>
          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {WHY_US.map(({ icon: Icon, title, text }) => (
              <div key={title} className="card p-6 text-center">
                <span className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-2xl bg-brand-50 text-brand-700">
                  <Icon className="h-6 w-6" />
                </span>
                <h3 className="mb-2 font-semibold text-slate-900">{title}</h3>
                <p className="text-sm leading-relaxed text-slate-600">{text}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Reviews */}
      <section className="container-page py-16" aria-labelledby="reviews-heading">
        <h2 id="reviews-heading" className="mb-8 text-center font-display text-2xl font-bold text-slate-900 sm:text-3xl">
          What travellers say
        </h2>
        {loadingReviews ? (
          <div className="grid grid-cols-1 gap-5 md:grid-cols-3">
            {Array.from({ length: 3 }).map((_, i) => (
              <Skeleton key={i} className="h-44 rounded-2xl" />
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-5 md:grid-cols-3">
            {(reviews || []).slice(0, 6).map((review) => (
              <blockquote key={review._id} className="card flex flex-col p-6">
                <div className="mb-3 flex items-center gap-1" aria-label={`${review.rating} out of 5 stars`}>
                  {Array.from({ length: 5 }).map((_, i) => (
                    <Star
                      key={i}
                      className={`h-4 w-4 ${i < review.rating ? 'fill-gold-400 text-gold-400' : 'text-slate-300'}`}
                    />
                  ))}
                </div>
                <p className="flex-1 text-sm leading-relaxed text-slate-700">“{review.comment}”</p>
                <footer className="mt-4 text-sm">
                  <p className="font-semibold text-slate-800">
                    {review.user?.firstName} {review.user?.lastName?.[0]}.
                  </p>
                  <p className="text-xs text-slate-500">flew with {review.airline?.name}</p>
                </footer>
              </blockquote>
            ))}
          </div>
        )}
      </section>

      {/* FAQ */}
      <section className="bg-slate-100 py-16" aria-labelledby="faq-heading">
        <div className="container-page max-w-3xl">
          <h2 id="faq-heading" className="mb-8 text-center font-display text-2xl font-bold text-slate-900 sm:text-3xl">
            Frequently asked questions
          </h2>
          <div className="space-y-3">
            {FAQS.map((f) => (
              <FaqItem key={f.q} {...f} />
            ))}
          </div>
        </div>
      </section>

      <Newsletter />
    </div>
  );
}
