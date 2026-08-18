import { formatMoney } from '../../utils/format.js';
import { Skeleton } from '../ui/index.jsx';

export default function PriceSummary({ quote, loading }) {
  if (loading) {
    return (
      <div className="space-y-3">
        {Array.from({ length: 5 }).map((_, i) => (
          <Skeleton key={i} className="h-4 w-full" />
        ))}
      </div>
    );
  }
  if (!quote) return <p className="text-sm text-slate-500">Price will appear here.</p>;

  const rows = [
    ['Base fare', quote.baseFare],
    ['Taxes', quote.taxes],
    ['Seat fees', quote.seatFees],
    ['Extras', quote.extrasTotal],
    ['Service fee', quote.serviceFee],
  ];

  return (
    <dl className="space-y-2 text-sm">
      {rows.map(([label, value]) =>
        value > 0 || label === 'Base fare' || label === 'Taxes' ? (
          <div key={label} className="flex justify-between">
            <dt className="text-slate-600">{label}</dt>
            <dd className="font-medium text-slate-800">{formatMoney(value, quote.currency)}</dd>
          </div>
        ) : null
      )}
      {quote.discount > 0 && (
        <div className="flex justify-between text-emerald-600">
          <dt>Discount</dt>
          <dd className="font-medium">−{formatMoney(quote.discount, quote.currency)}</dd>
        </div>
      )}
      <div className="flex justify-between border-t border-slate-200 pt-3 text-base">
        <dt className="font-semibold text-slate-900">Total</dt>
        <dd className="font-bold text-brand-700">{formatMoney(quote.grandTotal, quote.currency)}</dd>
      </div>
    </dl>
  );
}
