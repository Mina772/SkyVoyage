/* Seed realistic commercial data for the SkyVoyage platform.
 * Run with: npm run seed
 */
import mongoose from 'mongoose';
import { connectDB, disconnectDB } from '../config/db.js';
import { logger } from '../utils/logger.js';
import { User } from '../models/User.js';
import { Role, ROLE_NAMES, ROLE_LEVELS } from '../models/Role.js';
import { Airline } from '../models/Airline.js';
import { Airport } from '../models/Airport.js';
import { Aircraft } from '../models/Aircraft.js';
import { Flight } from '../models/Flight.js';
import { Seat } from '../models/Seat.js';
import { Booking } from '../models/Booking.js';
import { Payment } from '../models/Payment.js';
import { Coupon } from '../models/Coupon.js';
import { Review } from '../models/Review.js';
import { Notification } from '../models/Notification.js';
import { ContactMessage } from '../models/ContactMessage.js';
import { AuditLog } from '../models/AuditLog.js';
import { SearchHistory } from '../models/SearchHistory.js';
import { SystemSettings } from '../models/SystemSettings.js';
import { Passenger } from '../models/Passenger.js';
import { generateSeatsForFlight } from '../services/seatService.js';
import { generateBookingReference } from '../utils/generateRef.js';

const AIRPORTS = [
  { name: 'Cairo International Airport', iata: 'CAI', icao: 'HECA', city: 'Cairo', country: 'Egypt', timezone: 'Africa/Cairo', coordinates: { lat: 30.1219, lng: 31.4056 }, terminals: [{ name: 'Terminal 1', gates: 18 }, { name: 'Terminal 2', gates: 24 }, { name: 'Terminal 3', gates: 30 }], isFeatured: true, imageUrl: 'https://images.unsplash.com/photo-1572252009286-268acec5ca0a?w=800&q=70' },
  { name: 'Dubai International Airport', iata: 'DXB', icao: 'OMDB', city: 'Dubai', country: 'United Arab Emirates', timezone: 'Asia/Dubai', coordinates: { lat: 25.2532, lng: 55.3657 }, terminals: [{ name: 'Terminal 1', gates: 42 }, { name: 'Terminal 3', gates: 60 }], isFeatured: true, imageUrl: 'https://images.unsplash.com/photo-1512453979798-5ea266f8880c?w=800&q=70' },
  { name: 'Heathrow Airport', iata: 'LHR', icao: 'EGLL', city: 'London', country: 'United Kingdom', timezone: 'Europe/London', coordinates: { lat: 51.47, lng: -0.4543 }, terminals: [{ name: 'Terminal 2', gates: 28 }, { name: 'Terminal 5', gates: 53 }], isFeatured: true, imageUrl: 'https://images.unsplash.com/photo-1513635269975-59663e0ac1ad?w=800&q=70' },
  { name: 'Charles de Gaulle Airport', iata: 'CDG', icao: 'LFPG', city: 'Paris', country: 'France', timezone: 'Europe/Paris', coordinates: { lat: 49.0097, lng: 2.5479 }, terminals: [{ name: 'Terminal 1', gates: 30 }, { name: 'Terminal 2E', gates: 36 }], isFeatured: true, imageUrl: 'https://images.unsplash.com/photo-1502602898657-3e91760cbb34?w=800&q=70' },
  { name: 'Istanbul Airport', iata: 'IST', icao: 'LTFM', city: 'Istanbul', country: 'Türkiye', timezone: 'Europe/Istanbul', coordinates: { lat: 41.2753, lng: 28.7519 }, terminals: [{ name: 'Main Terminal', gates: 77 }], isFeatured: true, imageUrl: 'https://images.unsplash.com/photo-1524231757912-21f4fe3a7200?w=800&q=70' },
  { name: 'John F. Kennedy International Airport', iata: 'JFK', icao: 'KJFK', city: 'New York', country: 'United States', timezone: 'America/New_York', coordinates: { lat: 40.6413, lng: -73.7781 }, terminals: [{ name: 'Terminal 4', gates: 38 }, { name: 'Terminal 8', gates: 29 }], isFeatured: true, imageUrl: 'https://images.unsplash.com/photo-1496442226666-8d4d0e62e6e9?w=800&q=70' },
  { name: 'Frankfurt Airport', iata: 'FRA', icao: 'EDDF', city: 'Frankfurt', country: 'Germany', timezone: 'Europe/Berlin', coordinates: { lat: 50.0379, lng: 8.5622 }, terminals: [{ name: 'Terminal 1', gates: 54 }], imageUrl: 'https://images.unsplash.com/photo-1577185816322-21f2a92b1342?w=800&q=70' },
  { name: 'Rome Fiumicino Airport', iata: 'FCO', icao: 'LIRF', city: 'Rome', country: 'Italy', timezone: 'Europe/Rome', coordinates: { lat: 41.8003, lng: 12.2389 }, terminals: [{ name: 'Terminal 1', gates: 32 }], isFeatured: true, imageUrl: 'https://images.unsplash.com/photo-1552832230-c0197dd311b5?w=800&q=70' },
  { name: 'Madrid Barajas Airport', iata: 'MAD', icao: 'LEMD', city: 'Madrid', country: 'Spain', timezone: 'Europe/Madrid', coordinates: { lat: 40.4983, lng: -3.5676 }, terminals: [{ name: 'Terminal 4', gates: 40 }], imageUrl: 'https://images.unsplash.com/photo-1539037116277-4db20889f2d4?w=800&q=70' },
  { name: 'Hamad International Airport', iata: 'DOH', icao: 'OTHH', city: 'Doha', country: 'Qatar', timezone: 'Asia/Qatar', coordinates: { lat: 25.2731, lng: 51.6081 }, terminals: [{ name: 'Main Terminal', gates: 41 }], imageUrl: 'https://images.unsplash.com/photo-1539768942893-daf53e448371?w=800&q=70' },
  { name: 'Jeddah King Abdulaziz Airport', iata: 'JED', icao: 'OEJN', city: 'Jeddah', country: 'Saudi Arabia', timezone: 'Asia/Riyadh', coordinates: { lat: 21.6796, lng: 39.1565 }, terminals: [{ name: 'Terminal 1', gates: 46 }], imageUrl: 'https://images.unsplash.com/photo-1565552645632-d725f8bfc19a?w=800&q=70' },
  { name: 'Amsterdam Schiphol Airport', iata: 'AMS', icao: 'EHAM', city: 'Amsterdam', country: 'Netherlands', timezone: 'Europe/Amsterdam', coordinates: { lat: 52.3105, lng: 4.7683 }, terminals: [{ name: 'Main Terminal', gates: 62 }], imageUrl: 'https://images.unsplash.com/photo-1534351590666-13e3e96b5017?w=800&q=70' },
  { name: 'Athens International Airport', iata: 'ATH', icao: 'LGAV', city: 'Athens', country: 'Greece', timezone: 'Europe/Athens', coordinates: { lat: 37.9364, lng: 23.9445 }, terminals: [{ name: 'Main Terminal', gates: 24 }], imageUrl: 'https://images.unsplash.com/photo-1555993539-1732b0258235?w=800&q=70' },
  { name: 'Barcelona El Prat Airport', iata: 'BCN', icao: 'LEBL', city: 'Barcelona', country: 'Spain', timezone: 'Europe/Madrid', coordinates: { lat: 41.2974, lng: 2.0833 }, terminals: [{ name: 'Terminal 1', gates: 45 }], imageUrl: 'https://images.unsplash.com/photo-1583422409516-2895a77efded?w=800&q=70' },
  { name: 'Hurghada International Airport', iata: 'HRG', icao: 'HEGN', city: 'Hurghada', country: 'Egypt', timezone: 'Africa/Cairo', coordinates: { lat: 27.1783, lng: 33.7994 }, terminals: [{ name: 'Terminal 1', gates: 12 }], imageUrl: 'https://images.unsplash.com/photo-1544551763-46a013bb70d5?w=800&q=70' },
  { name: 'Sharm El Sheikh International Airport', iata: 'SSH', icao: 'HESH', city: 'Sharm El Sheikh', country: 'Egypt', timezone: 'Africa/Cairo', coordinates: { lat: 27.9773, lng: 34.395 }, terminals: [{ name: 'Terminal 2', gates: 10 }], imageUrl: 'https://images.unsplash.com/photo-1559827260-dc66d52bef19?w=800&q=70' },
  { name: 'King Khalid International Airport', iata: 'RUH', icao: 'OERK', city: 'Riyadh', country: 'Saudi Arabia', timezone: 'Asia/Riyadh', coordinates: { lat: 24.9576, lng: 46.6988 }, terminals: [{ name: 'Terminal 1', gates: 20 }, { name: 'Terminal 5', gates: 36 }], imageUrl: 'https://images.unsplash.com/photo-1586724237569-f3d0c1dee8c6?w=800&q=70' },
  { name: 'Zurich Airport', iata: 'ZRH', icao: 'LSZH', city: 'Zurich', country: 'Switzerland', timezone: 'Europe/Zurich', coordinates: { lat: 47.4581, lng: 8.5555 }, terminals: [{ name: 'Terminal 1', gates: 28 }, { name: 'Terminal 2', gates: 24 }], imageUrl: 'https://images.unsplash.com/photo-1515488764276-beab7607c1e6?w=800&q=70' },
];

const AIRLINES = [
  { name: 'EgyptAir', code: 'MS', country: 'Egypt', website: 'https://www.egyptair.com', contactEmail: 'care@egyptair.com', contactPhone: '+20 2 2696 3333', description: 'The flag carrier of Egypt and a Star Alliance member, connecting Cairo to the world since 1932.', isFeatured: true, rating: 4.1, logoUrl: 'https://logo.clearbit.com/egyptair.com' },
  { name: 'Emirates', code: 'EK', country: 'United Arab Emirates', website: 'https://www.emirates.com', contactEmail: 'support@emirates.com', contactPhone: '+971 600 555 555', description: 'Award-winning international airline based in Dubai, renowned for premium cabins and global reach.', isFeatured: true, rating: 4.7, logoUrl: 'https://logo.clearbit.com/emirates.com' },
  { name: 'Qatar Airways', code: 'QR', country: 'Qatar', website: 'https://www.qatarairways.com', contactEmail: 'tell-us@qatarairways.com', contactPhone: '+974 4023 0000', description: 'Doha-based carrier repeatedly voted airline of the year, flying to over 160 destinations.', isFeatured: true, rating: 4.8, logoUrl: 'https://logo.clearbit.com/qatarairways.com' },
  { name: 'Turkish Airlines', code: 'TK', country: 'Türkiye', website: 'https://www.turkishairlines.com', contactEmail: 'customer@thy.com', contactPhone: '+90 212 463 63 63', description: 'Flying to more countries than any other airline from its Istanbul hub.', isFeatured: true, rating: 4.4, logoUrl: 'https://logo.clearbit.com/turkishairlines.com' },
  { name: 'British Airways', code: 'BA', country: 'United Kingdom', website: 'https://www.britishairways.com', contactEmail: 'contact@ba.com', contactPhone: '+44 344 493 0787', description: 'The UK flag carrier operating a global network from London Heathrow.', rating: 4.2, logoUrl: 'https://logo.clearbit.com/britishairways.com' },
  { name: 'Lufthansa', code: 'LH', country: 'Germany', website: 'https://www.lufthansa.com', contactEmail: 'service@lufthansa.com', contactPhone: '+49 69 86 799 799', description: 'Germany\'s largest airline and founding member of Star Alliance.', rating: 4.3, logoUrl: 'https://logo.clearbit.com/lufthansa.com' },
  { name: 'Air France', code: 'AF', country: 'France', website: 'https://www.airfrance.com', contactEmail: 'mail.customercare@airfrance.fr', contactPhone: '+33 9 69 39 36 54', description: 'French flag carrier offering refined service from its Paris-CDG hub.', rating: 4.2, logoUrl: 'https://logo.clearbit.com/airfrance.com' },
  { name: 'KLM Royal Dutch Airlines', code: 'KL', country: 'Netherlands', website: 'https://www.klm.com', contactEmail: 'klmcares@klm.com', contactPhone: '+31 20 474 7747', description: 'The world\'s oldest operating airline, flying from Amsterdam Schiphol since 1919.', rating: 4.3, logoUrl: 'https://logo.clearbit.com/klm.com' },
  { name: 'Saudia', code: 'SV', country: 'Saudi Arabia', website: 'https://www.saudia.com', contactEmail: 'contact@saudia.com', contactPhone: '+966 920022222', description: 'The national flag carrier of Saudi Arabia, connecting Riyadh and Jeddah to over 100 destinations.', rating: 4.0, logoUrl: 'https://logo.clearbit.com/saudia.com' },
  { name: 'SWISS International Air Lines', code: 'LX', country: 'Switzerland', website: 'https://www.swiss.com', contactEmail: 'customerservice@swiss.com', contactPhone: '+41 848 700 700', description: 'The airline of Switzerland, renowned for punctuality and premium service from its Zurich hub.', rating: 4.5, logoUrl: 'https://logo.clearbit.com/swiss.com' },
];

const AIRCRAFT = [
  {
    model: 'Boeing 737-800', manufacturer: 'Boeing', totalSeats: 162, rangeKm: 5765, cruiseSpeedKmh: 842,
    cabinLayouts: [
      { cabin: 'business', rows: 4, startRow: 1, seatsPerRow: 4, layout: '2-2', exitRows: [] },
      { cabin: 'economy', rows: 26, startRow: 5, seatsPerRow: 6, layout: '3-3', exitRows: [14, 15] },
    ],
  },
  {
    model: 'Airbus A320neo', manufacturer: 'Airbus', totalSeats: 150, rangeKm: 6300, cruiseSpeedKmh: 833,
    cabinLayouts: [
      { cabin: 'business', rows: 3, startRow: 1, seatsPerRow: 4, layout: '2-2', exitRows: [] },
      { cabin: 'economy', rows: 23, startRow: 4, seatsPerRow: 6, layout: '3-3', exitRows: [12, 13] },
    ],
  },
  {
    model: 'Boeing 777-300ER', manufacturer: 'Boeing', totalSeats: 354, rangeKm: 13650, cruiseSpeedKmh: 892,
    cabinLayouts: [
      { cabin: 'first', rows: 2, startRow: 1, seatsPerRow: 4, layout: '1-2-1', exitRows: [] },
      { cabin: 'business', rows: 6, startRow: 3, seatsPerRow: 6, layout: '2-2-2', exitRows: [] },
      { cabin: 'premium_economy', rows: 4, startRow: 9, seatsPerRow: 8, layout: '2-4-2', exitRows: [] },
      { cabin: 'economy', rows: 28, startRow: 13, seatsPerRow: 9, layout: '3-3-3', exitRows: [25, 26] },
    ],
  },
  {
    model: 'Airbus A350-900', manufacturer: 'Airbus', totalSeats: 325, rangeKm: 15000, cruiseSpeedKmh: 903,
    cabinLayouts: [
      { cabin: 'business', rows: 7, startRow: 1, seatsPerRow: 4, layout: '1-2-1', exitRows: [] },
      { cabin: 'premium_economy', rows: 5, startRow: 8, seatsPerRow: 8, layout: '2-4-2', exitRows: [] },
      { cabin: 'economy', rows: 29, startRow: 13, seatsPerRow: 9, layout: '3-3-3', exitRows: [26, 27] },
    ],
  },
  {
    model: 'Boeing 787-9 Dreamliner', manufacturer: 'Boeing', totalSeats: 290, rangeKm: 14140, cruiseSpeedKmh: 903,
    cabinLayouts: [
      { cabin: 'business', rows: 6, startRow: 1, seatsPerRow: 4, layout: '1-2-1', exitRows: [] },
      { cabin: 'premium_economy', rows: 4, startRow: 7, seatsPerRow: 7, layout: '2-3-2', exitRows: [] },
      { cabin: 'economy', rows: 26, startRow: 11, seatsPerRow: 9, layout: '3-3-3', exitRows: [23, 24] },
    ],
  },
  {
    model: 'Airbus A321LR', manufacturer: 'Airbus', totalSeats: 180, rangeKm: 7400, cruiseSpeedKmh: 828,
    cabinLayouts: [
      { cabin: 'business', rows: 4, startRow: 1, seatsPerRow: 4, layout: '2-2', exitRows: [] },
      { cabin: 'economy', rows: 28, startRow: 5, seatsPerRow: 6, layout: '3-3', exitRows: [15, 16] },
    ],
  },
];

// Route network: [origin, destination, airline code, aircraft idx, duration min, economy fare USD, frequencyDays]
const ROUTES = [
  ['CAI', 'DXB', 'MS', 0, 205, 240, 1],
  ['DXB', 'CAI', 'EK', 3, 210, 255, 1],
  ['CAI', 'LHR', 'MS', 4, 320, 385, 1],
  ['LHR', 'CAI', 'BA', 4, 310, 395, 1],
  ['CAI', 'IST', 'TK', 1, 130, 175, 1],
  ['IST', 'CAI', 'TK', 1, 135, 168, 1],
  ['CAI', 'CDG', 'AF', 2, 295, 350, 2],
  ['CDG', 'CAI', 'AF', 2, 285, 340, 2],
  ['CAI', 'JED', 'MS', 0, 125, 190, 1],
  ['JED', 'CAI', 'MS', 0, 130, 185, 1],
  ['DXB', 'LHR', 'EK', 2, 460, 520, 1],
  ['LHR', 'DXB', 'EK', 2, 415, 540, 1],
  ['DXB', 'JFK', 'EK', 2, 850, 890, 2],
  ['JFK', 'DXB', 'EK', 2, 760, 920, 2],
  ['DOH', 'LHR', 'QR', 3, 435, 495, 1],
  ['LHR', 'DOH', 'QR', 3, 395, 510, 1],
  ['DOH', 'CAI', 'QR', 1, 175, 210, 1],
  ['CAI', 'DOH', 'QR', 1, 170, 205, 1],
  ['IST', 'LHR', 'TK', 4, 245, 230, 1],
  ['LHR', 'IST', 'TK', 4, 230, 240, 1],
  ['FRA', 'CAI', 'LH', 1, 250, 310, 2],
  ['CAI', 'FRA', 'LH', 1, 255, 305, 2],
  ['AMS', 'CAI', 'KL', 5, 270, 295, 2],
  ['CAI', 'AMS', 'KL', 5, 275, 290, 2],
  ['CAI', 'FCO', 'MS', 1, 200, 265, 2],
  ['FCO', 'CAI', 'MS', 1, 195, 260, 2],
  ['CAI', 'ATH', 'MS', 1, 110, 150, 2],
  ['CAI', 'MAD', 'MS', 5, 305, 330, 3],
  ['CAI', 'BCN', 'MS', 5, 290, 315, 3],
  ['CAI', 'HRG', 'MS', 0, 65, 85, 1],
  ['CAI', 'SSH', 'MS', 0, 60, 80, 1],
  ['LHR', 'JFK', 'BA', 3, 480, 610, 1],
  ['JFK', 'LHR', 'BA', 3, 420, 630, 1],
  ['CDG', 'JFK', 'AF', 3, 495, 580, 2],
  ['CAI', 'RUH', 'SV', 0, 150, 205, 1],
  ['RUH', 'CAI', 'SV', 0, 155, 200, 1],
  ['RUH', 'DXB', 'SV', 1, 115, 160, 1],
  ['JED', 'RUH', 'SV', 1, 105, 120, 1],
  ['ZRH', 'CAI', 'LX', 5, 245, 320, 2],
  ['CAI', 'ZRH', 'LX', 5, 250, 315, 2],
  ['ZRH', 'JFK', 'LX', 4, 525, 640, 2],
  ['ZRH', 'LHR', 'LX', 1, 105, 145, 1],
];

const FIRST_NAMES = ['Omar', 'Layla', 'Youssef', 'Nour', 'Ahmed', 'Salma', 'Karim', 'Farida', 'Hassan', 'Mariam', 'James', 'Emma', 'Lucas', 'Sofia', 'Mohamed', 'Aya'];
const LAST_NAMES = ['Hassan', 'ElSayed', 'Mahmoud', 'Khalil', 'Ibrahim', 'Fahmy', 'Smith', 'Miller', 'Garcia', 'Rossi', 'Younes', 'Abdelrahman'];

const REVIEW_SAMPLES = [
  { rating: 5, title: 'Smooth booking and a fantastic flight', comment: 'The whole experience from search to boarding pass was seamless. Seats were comfortable and the crew was wonderful.' },
  { rating: 4, title: 'Great value for money', comment: 'Found a fare well below what other sites quoted. Check-in was quick and the flight left on time.' },
  { rating: 5, title: 'Best seat selection experience', comment: 'Loved being able to pick our exact seats on the seat map. We got the extra legroom row for a small fee.' },
  { rating: 4, title: 'Reliable and easy to use', comment: 'Second time booking through SkyVoyage. Clear pricing with no surprises at checkout.' },
  { rating: 5, title: 'Excellent customer support', comment: 'Had to change plans and support processed my cancellation and refund within a day. Impressive.' },
  { rating: 3, title: 'Good, with minor delays', comment: 'The booking process was flawless but our flight was delayed 40 minutes. Notifications kept us informed though.' },
];

const rand = (arr) => arr[Math.floor(Math.random() * arr.length)];
const randInt = (min, max) => Math.floor(Math.random() * (max - min + 1)) + min;

const buildCabins = (aircraft, economyFare) => {
  const multipliers = { economy: 1, premium_economy: 1.7, business: 3.1, first: 5.2 };
  return aircraft.cabinLayouts.map((layout) => {
    const groups = layout.layout.split('-').map(Number);
    const perRow = groups.reduce((a, b) => a + b, 0);
    const totalSeats = perRow * layout.rows;
    const baseFare = Math.round(economyFare * multipliers[layout.cabin]);
    return {
      cabin: layout.cabin,
      baseFare,
      taxes: Math.round(baseFare * 0.14),
      totalSeats,
      seatsAvailable: totalSeats,
      baggage: {
        cabinKg: layout.cabin === 'economy' ? 7 : 10,
        checkedKg: layout.cabin === 'economy' ? 23 : 32,
        checkedBags: layout.cabin === 'economy' ? 1 : 2,
      },
      refundable: layout.cabin !== 'economy',
      changeFee: layout.cabin === 'economy' ? 60 : 0,
    };
  });
};

const seed = async () => {
  await connectDB();
  logger.info('Clearing existing data...');
  await Promise.all([
    User.deleteMany({}), Role.deleteMany({}), Airline.deleteMany({}), Airport.deleteMany({}),
    Aircraft.deleteMany({}), Flight.deleteMany({}), Seat.deleteMany({}), Booking.deleteMany({}),
    Payment.deleteMany({}), Coupon.deleteMany({}), Review.deleteMany({}), Notification.deleteMany({}),
    ContactMessage.deleteMany({}), AuditLog.deleteMany({}), SearchHistory.deleteMany({}),
    SystemSettings.deleteMany({}), Passenger.deleteMany({}),
  ]);

  logger.info('Seeding roles and settings...');
  await Role.insertMany(
    ROLE_NAMES.map((name) => ({ name, level: ROLE_LEVELS[name], description: `${name} role` }))
  );
  await SystemSettings.getSettings();

  logger.info('Seeding airports, airlines, aircraft...');
  const airports = await Airport.insertMany(AIRPORTS);
  const airlines = await Airline.insertMany(AIRLINES);
  const aircraft = await Aircraft.insertMany(
    AIRCRAFT.map((a, i) => ({ ...a, airline: airlines[i % airlines.length]._id, registration: `SU-GD${String.fromCharCode(65 + i)}` }))
  );

  const airportByIata = Object.fromEntries(airports.map((a) => [a.iata, a]));
  const airlineByCode = Object.fromEntries(airlines.map((a) => [a.code, a]));

  logger.info('Seeding users...');
  const superadmin = await User.create({
    firstName: 'Nadia', lastName: 'ElMasry', email: 'superadmin@skyvoyage.example.com',
    password: 'SuperAdmin#2024', role: 'superadmin', emailVerified: true, phone: '+20 100 123 4567',
  });
  const admin = await User.create({
    firstName: 'Tarek', lastName: 'Soliman', email: 'admin@skyvoyage.example.com',
    password: 'AdminPass#2024', role: 'admin', emailVerified: true, phone: '+20 100 234 5678',
  });
  await User.create({
    firstName: 'Rana', lastName: 'Adel', email: 'manager@skyvoyage.example.com',
    password: 'Manager#2024', role: 'manager', emailVerified: true,
  });
  await User.create({
    firstName: 'Sherif', lastName: 'Naguib', email: 'support@skyvoyage.example.com',
    password: 'Support#2024', role: 'support', emailVerified: true,
  });

  const customers = [];
  for (let i = 0; i < 24; i += 1) {
    const firstName = rand(FIRST_NAMES);
    const lastName = rand(LAST_NAMES);
    customers.push({
      firstName,
      lastName,
      email: `${firstName.toLowerCase()}.${lastName.toLowerCase()}${i}@mail.example.com`,
      password: 'Customer#2024',
      role: 'customer',
      emailVerified: true,
      phone: `+20 10${randInt(0, 9)} ${randInt(100, 999)} ${randInt(1000, 9999)}`,
      createdAt: new Date(Date.now() - randInt(0, 85) * 24 * 60 * 60 * 1000),
    });
  }
  // Demo customer with a stable login
  customers.push({
    firstName: 'Mina', lastName: 'Magdy', email: 'customer@skyvoyage.example.com',
    password: 'Customer#2024', role: 'customer', emailVerified: true, phone: '+20 101 555 7788',
  });
  const customerDocs = [];
  for (const c of customers) {
    // eslint-disable-next-line no-await-in-loop
    customerDocs.push(await User.create(c));
  }

  logger.info('Seeding flights (next 45 days)...');
  const flightDocs = [];
  const now = new Date();
  for (const [o, d, code, acIdx, duration, fare, freq] of ROUTES) {
    const origin = airportByIata[o];
    const destination = airportByIata[d];
    const airline = airlineByCode[code];
    const ac = aircraft[acIdx];
    for (let day = 1; day <= 45; day += freq) {
      const dep = new Date(now);
      dep.setUTCDate(dep.getUTCDate() + day);
      dep.setUTCHours(randInt(5, 22), rand([0, 15, 30, 45]), 0, 0);
      const arr = new Date(dep.getTime() + duration * 60 * 1000);
      const fareJitter = 1 + (randInt(-8, 12) / 100);
      flightDocs.push({
        flightNumber: `${code}${randInt(100, 999)}`,
        airline: airline._id,
        aircraft: ac._id,
        origin: origin._id,
        destination: destination._id,
        departureTime: dep,
        arrivalTime: arr,
        durationMinutes: duration,
        cabins: buildCabins(ac, Math.round(fare * fareJitter)),
        status: 'scheduled',
        gate: `${rand(['A', 'B', 'C', 'D'])}${randInt(1, 40)}`,
        terminal: rand(['1', '2', '3']),
        isFeatured: day <= 10 && Math.random() < 0.25,
      });
    }
  }
  // Also seed a handful of completed past flights for reviews/analytics
  const pastFlights = [];
  for (let i = 0; i < 20; i += 1) {
    const [o, d, code, acIdx, duration, fare] = rand(ROUTES);
    const dep = new Date(now.getTime() - randInt(2, 40) * 24 * 60 * 60 * 1000);
    dep.setUTCHours(randInt(5, 22), 0, 0, 0);
    pastFlights.push({
      flightNumber: `${code}${randInt(100, 999)}`,
      airline: airlineByCode[code]._id,
      aircraft: aircraft[acIdx]._id,
      origin: airportByIata[o]._id,
      destination: airportByIata[d]._id,
      departureTime: dep,
      arrivalTime: new Date(dep.getTime() + duration * 60000),
      durationMinutes: duration,
      cabins: buildCabins(aircraft[acIdx], fare),
      status: 'completed',
    });
  }

  const insertedFlights = [];
  for (const f of [...flightDocs, ...pastFlights]) {
    try {
      // eslint-disable-next-line no-await-in-loop
      insertedFlights.push(await Flight.create(f));
    } catch {
      // skip rare duplicate flightNumber+departureTime collisions
    }
  }
  logger.info(`Created ${insertedFlights.length} flights`);

  logger.info('Generating seat maps for the next 7 days of departures...');
  const soonFlights = insertedFlights.filter(
    (f) => f.status === 'scheduled' && f.departureTime < new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000)
  );
  for (const f of soonFlights) {
    // eslint-disable-next-line no-await-in-loop
    await generateSeatsForFlight(f._id);
  }

  logger.info('Seeding coupons...');
  await Coupon.insertMany([
    {
      code: 'WELCOME15', description: '15% off your first booking (up to $80)', discountType: 'percentage',
      discountValue: 15, maxDiscount: 80, minBookingValue: 100,
      expiresAt: new Date(now.getTime() + 180 * 24 * 60 * 60 * 1000), usageLimit: 1000, perUserLimit: 1,
    },
    {
      code: 'SUMMER50', description: '$50 off bookings over $400', discountType: 'fixed',
      discountValue: 50, minBookingValue: 400,
      expiresAt: new Date(now.getTime() + 90 * 24 * 60 * 60 * 1000), usageLimit: 500, perUserLimit: 2,
    },
    {
      code: 'REDSEA20', description: '20% off flights to Hurghada & Sharm El Sheikh', discountType: 'percentage',
      discountValue: 20, maxDiscount: 60,
      allowedDestinations: [airportByIata.HRG._id, airportByIata.SSH._id],
      expiresAt: new Date(now.getTime() + 120 * 24 * 60 * 60 * 1000), perUserLimit: 3,
    },
  ]);

  logger.info('Seeding bookings, payments, reviews...');
  const completedFlights = insertedFlights.filter((f) => f.status === 'completed');
  const upcomingFlights = insertedFlights.filter((f) => f.status === 'scheduled');
  let reviewIdx = 0;

  for (let i = 0; i < 60; i += 1) {
    const customer = rand(customerDocs);
    const isPast = i < 30 && completedFlights.length > 0;
    const flight = isPast ? rand(completedFlights) : rand(upcomingFlights);
    const cabinInfo = rand(flight.cabins);
    const paxCount = randInt(1, 3);
    const baseFare = cabinInfo.baseFare * paxCount;
    const taxes = cabinInfo.taxes * paxCount;
    const serviceFee = Math.round((baseFare + taxes) * 0.03 + 5);
    const grandTotal = baseFare + taxes + serviceFee;

    const passengers = Array.from({ length: paxCount }, () => ({
      firstName: rand(FIRST_NAMES),
      lastName: rand(LAST_NAMES),
      dateOfBirth: new Date(randInt(1960, 2005), randInt(0, 11), randInt(1, 28)),
      gender: rand(['male', 'female']),
      nationality: rand(['Egyptian', 'British', 'German', 'Emirati', 'French', 'American']),
      passportNumber: `A${randInt(10000000, 99999999)}`,
      type: 'adult',
    }));

    const createdAt = isPast
      ? new Date(flight.departureTime.getTime() - randInt(5, 30) * 24 * 60 * 60 * 1000)
      : new Date(now.getTime() - randInt(0, 10) * 24 * 60 * 60 * 1000);

    // eslint-disable-next-line no-await-in-loop
    const booking = await Booking.create({
      reference: generateBookingReference(),
      user: customer._id,
      flight: flight._id,
      cabin: cabinInfo.cabin,
      passengers,
      contactEmail: customer.email,
      contactPhone: customer.phone || '+20 100 000 0000',
      price: { baseFare, taxes, seatFees: 0, extrasTotal: 0, serviceFee, discount: 0, grandTotal, currency: 'USD' },
      status: isPast ? 'completed' : 'confirmed',
      confirmedAt: createdAt,
      createdAt,
    });

    // eslint-disable-next-line no-await-in-loop
    await Payment.create({
      booking: booking._id,
      user: customer._id,
      amount: grandTotal,
      currency: 'USD',
      status: 'paid',
      provider: 'paymob',
      paymobOrderId: `SEED-${booking.reference}`,
      paymobTransactionId: `SEEDTXN-${booking.reference}`,
      paidAt: createdAt,
      cardBrand: rand(['Visa', 'MasterCard']),
      cardLast4: String(randInt(1000, 9999)),
      createdAt,
    });

    if (isPast && reviewIdx < REVIEW_SAMPLES.length * 3) {
      const sample = REVIEW_SAMPLES[reviewIdx % REVIEW_SAMPLES.length];
      reviewIdx += 1;
      // eslint-disable-next-line no-await-in-loop
      await Review.create({
        user: customer._id,
        booking: booking._id,
        airline: flight.airline,
        flight: flight._id,
        ...sample,
        status: 'approved',
      }).catch(() => {});
    }
  }

  logger.info('Seeding contact messages and search history...');
  await ContactMessage.insertMany([
    { name: 'Dina Fawzy', email: 'dina.fawzy@mail.example.com', subject: 'Group booking inquiry', message: 'Hello, I would like to book flights for a group of 15 people travelling from Cairo to Istanbul in October. Do you offer group discounts?' },
    { name: 'Robert Keane', email: 'r.keane@mail.example.com', subject: 'Baggage allowance question', message: 'Could you confirm the checked baggage allowance for economy tickets on the Cairo to London route?' },
    { name: 'Heba Samir', email: 'heba.samir@mail.example.com', subject: 'Refund status', message: 'I cancelled booking SV-K2M4NP a few days ago and would like to check the status of my refund. Thank you.' },
  ]);

  const iatas = airports.map((a) => a.iata);
  const searches = Array.from({ length: 300 }, () => {
    const o = rand(iatas);
    let d = rand(iatas);
    while (d === o) d = rand(iatas);
    return {
      origin: o,
      destination: d,
      passengers: randInt(1, 4),
      cabin: rand(['economy', 'economy', 'economy', 'business']),
      resultsCount: randInt(0, 12),
      createdAt: new Date(now.getTime() - randInt(0, 30) * 24 * 60 * 60 * 1000),
    };
  });
  await SearchHistory.insertMany(searches);

  logger.info('Seed complete.');
  logger.info('--- Demo accounts ---');
  logger.info('superadmin@skyvoyage.example.com / SuperAdmin#2024');
  logger.info('admin@skyvoyage.example.com / AdminPass#2024');
  logger.info('manager@skyvoyage.example.com / Manager#2024');
  logger.info('support@skyvoyage.example.com / Support#2024');
  logger.info('customer@skyvoyage.example.com / Customer#2024');

  await disconnectDB();
  process.exit(0);
};

seed().catch(async (err) => {
  logger.error(err);
  await mongoose.disconnect().catch(() => {});
  process.exit(1);
});
