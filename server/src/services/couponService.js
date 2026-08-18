import { Coupon } from '../models/Coupon.js';
import { Booking } from '../models/Booking.js';
import { ApiError } from '../utils/ApiError.js';

const round2 = (n) => Math.round(n * 100) / 100;

export const validateCouponForBooking = async ({ code, user, flight, bookingValue }) => {
  const coupon = await Coupon.findOne({ code: code.toUpperCase() });
  if (!coupon) throw ApiError.badRequest('Coupon code not found');
  if (!coupon.isValidNow()) throw ApiError.badRequest('This coupon is no longer valid');

  if (coupon.minBookingValue && bookingValue < coupon.minBookingValue) {
    throw ApiError.badRequest(
      `This coupon requires a minimum booking value of ${coupon.minBookingValue}`
    );
  }

  if (coupon.allowedDestinations?.length) {
    const destId = String(flight.destination?._id || flight.destination);
    const allowed = coupon.allowedDestinations.map(String);
    if (!allowed.includes(destId)) {
      throw ApiError.badRequest('This coupon is not valid for the selected destination');
    }
  }

  if (coupon.allowedAirlines?.length) {
    const airlineId = String(flight.airline?._id || flight.airline);
    const allowed = coupon.allowedAirlines.map(String);
    if (!allowed.includes(airlineId)) {
      throw ApiError.badRequest('This coupon is not valid for the selected airline');
    }
  }

  if (user && coupon.perUserLimit) {
    const usedByUser = await Booking.countDocuments({
      user: user._id,
      coupon: coupon._id,
      status: { $in: ['pending', 'confirmed', 'completed'] },
    });
    if (usedByUser >= coupon.perUserLimit) {
      throw ApiError.badRequest('You have already used this coupon the maximum number of times');
    }
  }

  let discount =
    coupon.discountType === 'percentage'
      ? round2(bookingValue * (coupon.discountValue / 100))
      : coupon.discountValue;

  if (coupon.maxDiscount) discount = Math.min(discount, coupon.maxDiscount);
  discount = round2(Math.min(discount, bookingValue));

  return { coupon, discount };
};

export const consumeCoupon = async (couponId) => {
  if (!couponId) return;
  await Coupon.updateOne({ _id: couponId }, { $inc: { usedCount: 1 } });
};
