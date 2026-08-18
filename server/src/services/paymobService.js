import axios from 'axios';
import crypto from 'node:crypto';
import { env } from '../config/env.js';
import { ApiError } from '../utils/ApiError.js';
import { logger } from '../utils/logger.js';

/**
 * Paymob Accept integration (https://accept.paymob.com/api)
 * Flow: authenticate -> register order -> request payment key -> iframe checkout
 * Webhook/redirect callbacks are verified with HMAC-SHA512 per Paymob docs.
 */

const client = axios.create({ baseURL: env.paymob.baseUrl, timeout: 20000 });

const authenticate = async () => {
  const { data } = await client.post('/auth/tokens', { api_key: env.paymob.apiKey });
  if (!data?.token) throw ApiError.internal('Paymob authentication failed');
  return data.token;
};

const registerOrder = async ({ authToken, amountCents, currency, merchantOrderId, items }) => {
  const { data } = await client.post('/ecommerce/orders', {
    auth_token: authToken,
    delivery_needed: 'false',
    amount_cents: String(amountCents),
    currency,
    merchant_order_id: merchantOrderId,
    items,
  });
  if (!data?.id) throw ApiError.internal('Paymob order registration failed');
  return data;
};

const requestPaymentKey = async ({ authToken, orderId, amountCents, currency, billingData }) => {
  const { data } = await client.post('/acceptance/payment_keys', {
    auth_token: authToken,
    amount_cents: String(amountCents),
    expiration: 3600,
    order_id: orderId,
    billing_data: billingData,
    currency,
    integration_id: Number(env.paymob.integrationId),
    lock_order_when_paid: 'true',
  });
  if (!data?.token) throw ApiError.internal('Paymob payment key request failed');
  return data.token;
};

/**
 * Create a Paymob checkout session for a booking.
 * Returns iframe URL + order id. Amount is always the server-computed total.
 */
export const createCheckoutSession = async ({ booking, user, payment }) => {
  if (!env.paymob.enabled) {
    throw new ApiError(
      503,
      'Online payments are not configured. Set the PAYMOB_* environment variables to enable checkout.'
    );
  }

  const amountCents = Math.round(booking.price.grandTotal * 100);
  const authToken = await authenticate();

  const merchantOrderId = `${booking.reference}-${payment._id}`;
  const order = await registerOrder({
    authToken,
    amountCents,
    currency: env.paymob.currency,
    merchantOrderId,
    items: [
      {
        name: `Flight booking ${booking.reference}`,
        amount_cents: String(amountCents),
        description: `${booking.passengers.length} passenger(s), ${booking.cabin} cabin`,
        quantity: '1',
      },
    ],
  });

  const billingData = {
    first_name: user.firstName || 'NA',
    last_name: user.lastName || 'NA',
    email: booking.contactEmail || user.email,
    phone_number: booking.contactPhone || user.phone || 'NA',
    apartment: 'NA',
    floor: 'NA',
    street: 'NA',
    building: 'NA',
    shipping_method: 'NA',
    postal_code: 'NA',
    city: 'NA',
    country: 'NA',
    state: 'NA',
  };

  const paymentKey = await requestPaymentKey({
    authToken,
    orderId: order.id,
    amountCents,
    currency: env.paymob.currency,
    billingData,
  });

  const iframeUrl = `${env.paymob.baseUrl.replace('/api', '')}/api/acceptance/iframes/${env.paymob.iframeId}?payment_token=${paymentKey}`;

  return {
    paymobOrderId: String(order.id),
    paymentKey,
    iframeUrl,
    amountCents,
    currency: env.paymob.currency,
  };
};

/** Fields Paymob concatenates (in this exact order) for transaction HMAC verification. */
const HMAC_FIELDS = [
  'amount_cents',
  'created_at',
  'currency',
  'error_occured',
  'has_parent_transaction',
  'id',
  'integration_id',
  'is_3d_secure',
  'is_auth',
  'is_capture',
  'is_refunded',
  'is_standalone_payment',
  'is_voided',
  'order.id',
  'owner',
  'pending',
  'source_data.pan',
  'source_data.sub_type',
  'source_data.type',
  'success',
];

const getPath = (obj, path) =>
  path.split('.').reduce((acc, key) => (acc == null ? acc : acc[key]), obj);

/** Verify webhook payload (transaction object) HMAC. */
export const verifyWebhookHmac = (transactionObj, receivedHmac) => {
  if (!env.paymob.hmacSecret || !receivedHmac) return false;
  const concatenated = HMAC_FIELDS.map((field) => {
    const value = getPath(transactionObj, field);
    if (value === undefined || value === null) return '';
    return String(value);
  }).join('');
  const computed = crypto
    .createHmac('sha512', env.paymob.hmacSecret)
    .update(concatenated)
    .digest('hex');
  try {
    return crypto.timingSafeEqual(Buffer.from(computed), Buffer.from(String(receivedHmac)));
  } catch {
    return false;
  }
};

/** Verify redirect (GET) callback query params HMAC. */
export const verifyRedirectHmac = (query) => {
  if (!env.paymob.hmacSecret || !query.hmac) return false;
  const concatenated = HMAC_FIELDS.map((field) => {
    const key = field.replace('order.id', 'order').replace('source_data.', 'source_data_');
    const value = query[key];
    return value === undefined || value === null ? '' : String(value);
  }).join('');
  const computed = crypto
    .createHmac('sha512', env.paymob.hmacSecret)
    .update(concatenated)
    .digest('hex');
  try {
    return crypto.timingSafeEqual(Buffer.from(computed), Buffer.from(String(query.hmac)));
  } catch {
    return false;
  }
};

/** Server-to-server transaction inquiry for authoritative verification. */
export const fetchTransaction = async (transactionId) => {
  try {
    const authToken = await authenticate();
    const { data } = await client.get(`/acceptance/transactions/${transactionId}`, {
      headers: { Authorization: `Bearer ${authToken}` },
    });
    return data;
  } catch (err) {
    logger.warn(`Paymob transaction inquiry failed: ${err.message}`);
    return null;
  }
};

/** Request a refund through Paymob. */
export const refundTransaction = async ({ transactionId, amountCents }) => {
  const authToken = await authenticate();
  const { data } = await client.post('/acceptance/void_refund/refund', {
    auth_token: authToken,
    transaction_id: transactionId,
    amount_cents: String(amountCents),
  });
  return data;
};
