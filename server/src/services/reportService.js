import { Booking } from '../models/Booking.js';
import { Payment } from '../models/Payment.js';
import { User } from '../models/User.js';
import { Flight } from '../models/Flight.js';

const startOfDay = (d = new Date()) => {
  const x = new Date(d);
  x.setUTCHours(0, 0, 0, 0);
  return x;
};

const startOfMonth = (d = new Date()) => {
  const x = new Date(d);
  x.setUTCDate(1);
  x.setUTCHours(0, 0, 0, 0);
  return x;
};

const daysAgo = (n) => new Date(Date.now() - n * 24 * 60 * 60 * 1000);

export const getDashboardOverview = async () => {
  const [
    revenueAgg,
    todayRevenueAgg,
    monthRevenueAgg,
    bookingCounts,
    totalCustomers,
    newCustomers30d,
    refundsAgg,
    searchesCount,
  ] = await Promise.all([
    Payment.aggregate([
      { $match: { status: { $in: ['paid', 'partially_refunded'] } } },
      { $group: { _id: null, total: { $sum: '$amount' }, count: { $sum: 1 } } },
    ]),
    Payment.aggregate([
      { $match: { status: { $in: ['paid', 'partially_refunded'] }, paidAt: { $gte: startOfDay() } } },
      { $group: { _id: null, total: { $sum: '$amount' } } },
    ]),
    Payment.aggregate([
      { $match: { status: { $in: ['paid', 'partially_refunded'] }, paidAt: { $gte: startOfMonth() } } },
      { $group: { _id: null, total: { $sum: '$amount' } } },
    ]),
    Booking.aggregate([{ $group: { _id: '$status', count: { $sum: 1 } } }]),
    User.countDocuments({ role: 'customer' }),
    User.countDocuments({ role: 'customer', createdAt: { $gte: daysAgo(30) } }),
    Payment.aggregate([
      { $match: { refundedAmount: { $gt: 0 } } },
      { $group: { _id: null, total: { $sum: '$refundedAmount' }, count: { $sum: 1 } } },
    ]),
    (await import('../models/SearchHistory.js')).SearchHistory.countDocuments({
      createdAt: { $gte: daysAgo(30) },
    }),
  ]);

  const byStatus = Object.fromEntries(bookingCounts.map((b) => [b._id, b.count]));
  const totalBookings = bookingCounts.reduce((s, b) => s + b.count, 0);
  const paidCount = revenueAgg[0]?.count || 0;
  const totalRevenue = revenueAgg[0]?.total || 0;

  return {
    revenue: {
      total: totalRevenue,
      today: todayRevenueAgg[0]?.total || 0,
      month: monthRevenueAgg[0]?.total || 0,
      refunded: refundsAgg[0]?.total || 0,
    },
    bookings: {
      total: totalBookings,
      confirmed: byStatus.confirmed || 0,
      pending: byStatus.pending || 0,
      cancelled: (byStatus.cancelled || 0) + (byStatus.refunded || 0),
      completed: byStatus.completed || 0,
      expired: byStatus.expired || 0,
    },
    customers: { total: totalCustomers, new30d: newCustomers30d },
    conversionRate: searchesCount > 0 ? Math.round(((byStatus.confirmed || 0) / searchesCount) * 1000) / 10 : 0,
    averageBookingValue: paidCount > 0 ? Math.round((totalRevenue / paidCount) * 100) / 100 : 0,
    refundCount: refundsAgg[0]?.count || 0,
  };
};

export const getRevenueTrend = async ({ days = 30 }) => {
  const since = daysAgo(days);
  return Payment.aggregate([
    { $match: { status: { $in: ['paid', 'partially_refunded'] }, paidAt: { $gte: since } } },
    {
      $group: {
        _id: { $dateToString: { format: '%Y-%m-%d', date: '$paidAt' } },
        revenue: { $sum: '$amount' },
        payments: { $sum: 1 },
      },
    },
    { $sort: { _id: 1 } },
    { $project: { _id: 0, date: '$_id', revenue: 1, payments: 1 } },
  ]);
};

export const getBookingTrend = async ({ days = 30 }) => {
  const since = daysAgo(days);
  return Booking.aggregate([
    { $match: { createdAt: { $gte: since } } },
    {
      $group: {
        _id: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt' } },
        bookings: { $sum: 1 },
        confirmed: { $sum: { $cond: [{ $in: ['$status', ['confirmed', 'completed']] }, 1, 0] } },
      },
    },
    { $sort: { _id: 1 } },
    { $project: { _id: 0, date: '$_id', bookings: 1, confirmed: 1 } },
  ]);
};

export const getPopularDestinations = async ({ limit = 8 }) => {
  return Booking.aggregate([
    { $match: { status: { $in: ['confirmed', 'completed'] } } },
    {
      $lookup: { from: 'flights', localField: 'flight', foreignField: '_id', as: 'flightDoc' },
    },
    { $unwind: '$flightDoc' },
    {
      $group: {
        _id: '$flightDoc.destination',
        bookings: { $sum: 1 },
        revenue: { $sum: '$price.grandTotal' },
      },
    },
    { $sort: { bookings: -1 } },
    { $limit: limit },
    { $lookup: { from: 'airports', localField: '_id', foreignField: '_id', as: 'airport' } },
    { $unwind: '$airport' },
    {
      $project: {
        _id: 0,
        bookings: 1,
        revenue: 1,
        city: '$airport.city',
        country: '$airport.country',
        iata: '$airport.iata',
      },
    },
  ]);
};

export const getPopularAirlines = async ({ limit = 8 }) => {
  return Booking.aggregate([
    { $match: { status: { $in: ['confirmed', 'completed'] } } },
    { $lookup: { from: 'flights', localField: 'flight', foreignField: '_id', as: 'flightDoc' } },
    { $unwind: '$flightDoc' },
    {
      $group: {
        _id: '$flightDoc.airline',
        bookings: { $sum: 1 },
        revenue: { $sum: '$price.grandTotal' },
      },
    },
    { $sort: { bookings: -1 } },
    { $limit: limit },
    { $lookup: { from: 'airlines', localField: '_id', foreignField: '_id', as: 'airline' } },
    { $unwind: '$airline' },
    { $project: { _id: 0, bookings: 1, revenue: 1, name: '$airline.name', code: '$airline.code' } },
  ]);
};

export const getMostBookedFlights = async ({ limit = 8 }) => {
  return Booking.aggregate([
    { $match: { status: { $in: ['confirmed', 'completed'] } } },
    { $group: { _id: '$flight', bookings: { $sum: 1 }, revenue: { $sum: '$price.grandTotal' } } },
    { $sort: { bookings: -1 } },
    { $limit: limit },
    { $lookup: { from: 'flights', localField: '_id', foreignField: '_id', as: 'flight' } },
    { $unwind: '$flight' },
    {
      $lookup: { from: 'airports', localField: 'flight.origin', foreignField: '_id', as: 'origin' },
    },
    {
      $lookup: {
        from: 'airports',
        localField: 'flight.destination',
        foreignField: '_id',
        as: 'destination',
      },
    },
    { $unwind: '$origin' },
    { $unwind: '$destination' },
    {
      $project: {
        _id: 0,
        bookings: 1,
        revenue: 1,
        flightNumber: '$flight.flightNumber',
        route: { $concat: ['$origin.iata', ' → ', '$destination.iata'] },
      },
    },
  ]);
};

export const getPaymentStatusBreakdown = async () =>
  Payment.aggregate([
    { $group: { _id: '$status', count: { $sum: 1 }, amount: { $sum: '$amount' } } },
    { $project: { _id: 0, status: '$_id', count: 1, amount: 1 } },
    { $sort: { count: -1 } },
  ]);

export const getCustomerGrowth = async ({ days = 90 }) => {
  const since = daysAgo(days);
  return User.aggregate([
    { $match: { role: 'customer', createdAt: { $gte: since } } },
    {
      $group: {
        _id: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt' } },
        customers: { $sum: 1 },
      },
    },
    { $sort: { _id: 1 } },
    { $project: { _id: 0, date: '$_id', customers: 1 } },
  ]);
};

export const getUpcomingFlightsSummary = async () =>
  Flight.aggregate([
    { $match: { departureTime: { $gte: new Date() }, isActive: true } },
    { $group: { _id: '$status', count: { $sum: 1 } } },
    { $project: { _id: 0, status: '$_id', count: 1 } },
  ]);
