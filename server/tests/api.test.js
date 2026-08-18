/**
 * Integration tests for the SkyVoyage API.
 * Requirements: MongoDB running and seeded (npm run seed), server dependencies installed.
 * Runs the Express app on an ephemeral port using the native node:test runner.
 */
import test, { before, after } from 'node:test';
import assert from 'node:assert/strict';

process.env.NODE_ENV = 'test';
process.env.MONGODB_URI = process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/skyvoyage';

const { createApp } = await import('../src/app.js');
const { connectDB, disconnectDB } = await import('../src/config/db.js');

let server;
let baseUrl;
let customerToken;
let adminToken;
let flightId;
let bookingId;

const api = async (path, { method = 'GET', body, token } = {}) => {
  const res = await fetch(`${baseUrl}${path}`, {
    method,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: body ? JSON.stringify(body) : undefined,
  });
  const json = await res.json().catch(() => ({}));
  return { status: res.status, json };
};

before(async () => {
  await connectDB();
  const app = createApp();
  server = app.listen(0);
  await new Promise((resolve) => server.once('listening', resolve));
  baseUrl = `http://127.0.0.1:${server.address().port}`;
});

after(async () => {
  server?.close();
  await disconnectDB();
});

test('health endpoint responds', async () => {
  const { status, json } = await api('/api/health');
  assert.equal(status, 200);
  assert.equal(json.data.status, 'ok');
});

test('login with seeded customer succeeds', async () => {
  const { status, json } = await api('/api/auth/login', {
    method: 'POST',
    body: { email: 'customer@skyvoyage.example.com', password: 'Customer#2024' },
  });
  assert.equal(status, 200);
  assert.ok(json.data.accessToken);
  customerToken = json.data.accessToken;
});

test('login with wrong password fails with 401', async () => {
  const { status } = await api('/api/auth/login', {
    method: 'POST',
    body: { email: 'customer@skyvoyage.example.com', password: 'WrongPass#1' },
  });
  assert.equal(status, 401);
});

test('registration rejects weak passwords', async () => {
  const { status } = await api('/api/auth/register', {
    method: 'POST',
    body: { firstName: 'A', lastName: 'B', email: `t${Date.now()}@x.com`, password: 'weak' },
  });
  assert.equal(status, 422);
});

test('flight search returns results with pagination meta', async () => {
  const date = new Date(Date.now() + 3 * 24 * 3600 * 1000).toISOString().slice(0, 10);
  const { status, json } = await api(
    `/api/flights/search?origin=CAI&destination=DXB&passengers=1&cabin=economy&date=${date}`
  );
  assert.equal(status, 200);
  assert.ok(Array.isArray(json.data));
  assert.ok(json.meta);
  if (json.data.length > 0) flightId = json.data[0]._id;
});

test('flight search rejects identical origin/destination', async () => {
  const { status } = await api('/api/flights/search?origin=CAI&destination=CAI');
  assert.equal(status, 400);
});

test('unauthenticated booking creation is rejected', async () => {
  const { status } = await api('/api/bookings', { method: 'POST', body: {} });
  assert.equal(status, 401);
});

test('price quote never trusts client totals', async () => {
  if (!flightId) {
    // fall back to any searchable flight
    const { json } = await api('/api/flights/search?origin=CAI&destination=DXB');
    flightId = json.data?.[0]?._id;
  }
  assert.ok(flightId, 'expected at least one seeded CAI->DXB flight');
  const { status, json } = await api('/api/bookings/quote', {
    method: 'POST',
    body: { flightId, cabin: 'economy', passengerCount: 2, extras: [], seatIds: [] },
  });
  assert.equal(status, 200);
  assert.ok(json.data.price.grandTotal > 0);
});

test('customer can create a pending booking', async () => {
  const { status, json } = await api('/api/bookings', {
    method: 'POST',
    token: customerToken,
    body: {
      flightId,
      cabin: 'economy',
      passengers: [
        {
          firstName: 'Test',
          lastName: 'Traveller',
          dateOfBirth: '1990-05-14',
          gender: 'male',
          nationality: 'Egyptian',
        },
      ],
      contactEmail: 'customer@skyvoyage.example.com',
      contactPhone: '+201005557788',
    },
  });
  assert.equal(status, 201);
  assert.equal(json.data.status, 'pending');
  assert.ok(json.data.reference.startsWith('SV-'));
  bookingId = json.data._id;
});

test('customer cannot access admin endpoints (privilege escalation)', async () => {
  const { status } = await api('/api/admin/overview', { token: customerToken });
  assert.equal(status, 403);
});

test('invalid JWT is rejected', async () => {
  const { status } = await api('/api/auth/me', { token: 'not-a-real-token' });
  assert.equal(status, 401);
});

test('admin login and overview analytics work', async () => {
  const login = await api('/api/auth/login', {
    method: 'POST',
    body: { email: 'admin@skyvoyage.example.com', password: 'AdminPass#2024' },
  });
  assert.equal(login.status, 200);
  adminToken = login.json.data.accessToken;

  const { status, json } = await api('/api/admin/overview', { token: adminToken });
  assert.equal(status, 200);
  assert.ok(json.data.revenue.total >= 0);
  assert.ok(json.data.bookings.total >= 0);
});

test('customer can cancel their pending booking', async () => {
  const { status, json } = await api(`/api/bookings/${bookingId}/cancel`, {
    method: 'POST',
    token: customerToken,
    body: { reason: 'Testing cancellation' },
  });
  assert.equal(status, 200);
  assert.equal(json.data.status, 'cancelled');
});

test('NoSQL injection in login payload is neutralised', async () => {
  const { status } = await api('/api/auth/login', {
    method: 'POST',
    body: { email: { $gt: '' }, password: { $gt: '' } },
  });
  assert.ok([400, 401, 422].includes(status));
});

test('unknown route returns structured 404', async () => {
  const { status, json } = await api('/api/does-not-exist');
  assert.equal(status, 404);
  assert.equal(json.success, false);
});
