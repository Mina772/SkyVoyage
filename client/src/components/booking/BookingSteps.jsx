import { Check } from 'lucide-react';

const STEPS = ['Passengers', 'Seats', 'Extras', 'Review', 'Payment'];

export default function BookingSteps({ current }) {
  return (
    <nav aria-label="Booking progress" className="mb-8">
      <ol className="flex items-center justify-between gap-2 sm:gap-4">
        {STEPS.map((step, i) => {
          const done = i < current;
          const active = i === current;
          return (
            <li key={step} className="flex flex-1 items-center gap-2 sm:gap-3">
              <span
                className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-sm font-semibold ${
                  done
                    ? 'bg-emerald-500 text-white'
                    : active
                      ? 'bg-brand-600 text-white'
                      : 'bg-slate-200 text-slate-500'
                }`}
                aria-current={active ? 'step' : undefined}
              >
                {done ? <Check className="h-4 w-4" /> : i + 1}
              </span>
              <span
                className={`hidden text-sm sm:block ${active ? 'font-semibold text-slate-900' : 'text-slate-500'}`}
              >
                {step}
              </span>
              {i < STEPS.length - 1 && <span className="hidden h-px flex-1 bg-slate-200 sm:block" />}
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
