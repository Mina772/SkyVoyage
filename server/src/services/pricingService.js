import { ApiError } from '../utils/ApiError.js';
import { SystemSettings } from '../models/SystemSettings.js';
import { Seat } from '../models/Seat.js';
import { validateCouponForBooking } from './couponService.js';

export const EXTRAS_CATALOG = {
  extra_baggage: { label: 'Extra checked bag (23kg)', unitPrice: 45, maxQuantity: 3, perPassenger: true },
  meal: { label: 'Premium in-flight meal', unitPrice: 18, maxQuantity: 3, perPassenger: true },
  priority_boarding: { label: 'Priority boarding', unitPrice: 12, maxQuantity: 1, perPassenger: true },
  lounge_access: { label: 'Airport lounge access', unitPrice: 39, maxQuantity: 1, perPassenger: true },
  travel_insurance: { label: 'Travel insurance', unitPrice: 24, maxQuantity: 1, perPassenger: true },
};

const round2 = (n) => Math.round(n * 100) / 100;

/**
 * Server-side authoritative price calculation. Never trusts client totals.
 *
 * @param {object} params
 * @param {import('mongoose').Document} params.flight - flight doc (populated cabins)
 * @param {string} params.cabin
 * @param {number} params.passengerCount
 * @param {Array<{type:string, quantity:number}>} params.extras
 * @param {Array<string>} params.seatIds - Seat _ids selected
 * @param {string|null} params.couponCode
 * @param {object|null} params.user
 */
export const calculateBookingPrice = async ({
  flight,
  cabin,
  passengerCount,
  extras = [],
  seatIds = [],
  couponCode = null,
  user = null,
}) => {
  const settings = await SystemSettings.getSettings();

  const cabinFare = flight.cabins.find((c) => c.cabin === cabin);
  if (!cabinFare) throw ApiError.badRequest(`Cabin class "${cabin}" is not offered on this flight`);

  const baseFare = round2(cabinFare.baseFare * passengerCount);
  const taxes = round2(cabinFare.taxes * passengerCount);

  // Seat fees - authoritative from the Seat collection
  let seatFees = 0;
  if (seatIds.length > 0) {
    const seats = await Seat.find({ _id: { $in: seatIds }, flight: flight._id });
    if (seats.length !== seatIds.length) {
      throw ApiError.badRequest('One or more selected seats are invalid for this flight');
    }
    const wrongCabin = seats.find((s) => s.cabin !== cabin);
    if (wrongCabin) {
      throw ApiError.badRequest(`Seat ${wrongCabin.seatNumber} does not belong to the ${cabin} cabin`);
    }
    seatFees = round2(seats.reduce((sum, s) => sum + s.price, 0));
  }

  // Extras - authoritative from the catalog
  const normalizedExtras = [];
  let extrasTotal = 0;
  for (const item of extras) {
    const def = EXTRAS_CATALOG[item.type];
    if (!def) throw ApiError.badRequest(`Unknown extra: ${item.type}`);
    const maxQty = def.maxQuantity * (def.perPassenger ? passengerCount : 1);
    const quantity = Math.min(Math.max(1, Math.trunc(item.quantity || 1)), maxQty);
    const total = round2(def.unitPrice * quantity);
    normalizedExtras.push({
      type: item.type,
      label: def.label,
      quantity,
      unitPrice: def.unitPrice,
      total,
    });
    extrasTotal = round2(extrasTotal + total);
  }

  const subtotal = round2(baseFare + taxes + seatFees + extrasTotal);
  const serviceFee = round2(subtotal * (settings.serviceFeePercent / 100) + settings.serviceFeeFixed);

  // Coupon - validated server-side
  let discount = 0;
  let coupon = null;
  if (couponCode && settings.couponsEnabled) {
    const result = await validateCouponForBooking({
      code: couponCode,
      user,
      flight,
      bookingValue: round2(subtotal + serviceFee),
    });
    coupon = result.coupon;
    discount = result.discount;
  }

  const grandTotal = round2(Math.max(0, subtotal + serviceFee - discount));

  return {
    price: {
      baseFare,
      taxes,
      seatFees,
      extrasTotal,
      serviceFee,
      discount,
      grandTotal,
      currency: settings.currency,
    },
    normalizedExtras,
    coupon,
    settings,
  };
};
