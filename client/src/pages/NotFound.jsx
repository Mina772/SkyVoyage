import { Link } from 'react-router-dom';
import { Plane } from 'lucide-react';
import { useSeo } from '../hooks/useSeo.js';

export default function NotFound() {
  useSeo({ title: 'Page not found' });
  return (
    <div className="flex min-h-[60vh] flex-col items-center justify-center gap-4 px-4 text-center">
      <Plane className="h-14 w-14 rotate-45 text-brand-200" />
      <h1 className="font-display text-4xl font-extrabold text-slate-900">404</h1>
      <p className="max-w-md text-slate-500">
        This page seems to have departed without you. Let&apos;s get you back on course.
      </p>
      <div className="flex gap-3">
        <Link to="/" className="btn-primary">Back to home</Link>
        <Link to="/search" className="btn-secondary">Search flights</Link>
      </div>
    </div>
  );
}
