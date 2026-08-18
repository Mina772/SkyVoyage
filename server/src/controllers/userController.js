import { User } from '../models/User.js';
import { Passenger } from '../models/Passenger.js';
import { Notification } from '../models/Notification.js';
import { Airport } from '../models/Airport.js';
import { ApiError } from '../utils/ApiError.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { ok, created, noContent } from '../utils/apiResponse.js';
import { getPagination } from '../utils/pagination.js';

export const updateProfile = asyncHandler(async (req, res) => {
  const allowed = [
    'firstName',
    'lastName',
    'phone',
    'nationality',
    'dateOfBirth',
    'gender',
    'preferences',
  ];
  for (const key of allowed) {
    if (req.body[key] !== undefined) {
      if (key === 'preferences') {
        req.user.preferences = { ...req.user.preferences.toObject(), ...req.body.preferences };
      } else {
        req.user[key] = req.body[key];
      }
    }
  }
  await req.user.save();
  return ok(res, { user: req.user.toSafeJSON() });
});

// ---- Saved passengers ----
export const listSavedPassengers = asyncHandler(async (req, res) => {
  const passengers = await Passenger.find({ user: req.user._id }).sort({ createdAt: -1 });
  return ok(res, passengers);
});

export const createSavedPassenger = asyncHandler(async (req, res) => {
  const count = await Passenger.countDocuments({ user: req.user._id });
  if (count >= 20) throw ApiError.badRequest('You can save up to 20 passengers');
  const passenger = await Passenger.create({ ...req.body, user: req.user._id });
  return created(res, passenger);
});

export const updateSavedPassenger = asyncHandler(async (req, res) => {
  const passenger = await Passenger.findOneAndUpdate(
    { _id: req.params.id, user: req.user._id },
    req.body,
    { new: true, runValidators: true }
  );
  if (!passenger) throw ApiError.notFound('Saved passenger not found');
  return ok(res, passenger);
});

export const deleteSavedPassenger = asyncHandler(async (req, res) => {
  const result = await Passenger.deleteOne({ _id: req.params.id, user: req.user._id });
  if (result.deletedCount === 0) throw ApiError.notFound('Saved passenger not found');
  return noContent(res);
});

// ---- Favorite destinations ----
export const listFavorites = asyncHandler(async (req, res) => {
  const user = await User.findById(req.user._id).populate(
    'favoriteDestinations',
    'name iata city country imageUrl'
  );
  return ok(res, user.favoriteDestinations || []);
});

export const toggleFavorite = asyncHandler(async (req, res) => {
  const airport = await Airport.findById(req.params.id);
  if (!airport) throw ApiError.notFound('Airport not found');

  const idx = req.user.favoriteDestinations.findIndex((a) => a.equals(airport._id));
  if (idx >= 0) {
    req.user.favoriteDestinations.splice(idx, 1);
  } else {
    req.user.favoriteDestinations.push(airport._id);
  }
  await req.user.save();
  return ok(res, { favorited: idx < 0 });
});

// ---- Notifications ----
export const listNotifications = asyncHandler(async (req, res) => {
  const { page, limit, skip } = getPagination(req.query);
  const filter = { user: req.user._id };
  const [items, total, unreadCount] = await Promise.all([
    Notification.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit),
    Notification.countDocuments(filter),
    Notification.countDocuments({ ...filter, isRead: false }),
  ]);
  return res.status(200).json({
    success: true,
    data: items,
    meta: {
      total,
      page,
      limit,
      totalPages: Math.max(1, Math.ceil(total / limit)),
      unreadCount,
    },
  });
});

export const markNotificationRead = asyncHandler(async (req, res) => {
  const notification = await Notification.findOneAndUpdate(
    { _id: req.params.id, user: req.user._id },
    { isRead: true, readAt: new Date() },
    { new: true }
  );
  if (!notification) throw ApiError.notFound('Notification not found');
  return ok(res, notification);
});

export const markAllNotificationsRead = asyncHandler(async (req, res) => {
  await Notification.updateMany(
    { user: req.user._id, isRead: false },
    { isRead: true, readAt: new Date() }
  );
  return ok(res, { message: 'All notifications marked as read' });
});
