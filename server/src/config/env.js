import dotenv from 'dotenv';

dotenv.config();

const required = (name, fallback) => {
  const value = process.env[name] ?? fallback;
  if (value === undefined) {
    // eslint-disable-next-line no-console
    console.error(`Missing required environment variable: ${name}`);
    process.exit(1);
  }
  return value;
};

export const env = {
  nodeEnv: process.env.NODE_ENV || 'development',
  isProduction: process.env.NODE_ENV === 'production',
  port: Number(process.env.PORT || 5000),
  clientUrl: process.env.CLIENT_URL || 'http://localhost:5173',
  mongoUri: required('MONGODB_URI', 'mongodb://127.0.0.1:27017/skyvoyage'),
  jwt: {
    secret: required('JWT_SECRET', 'dev-only-secret-change-me'),
    expiresIn: process.env.JWT_EXPIRES_IN || '15m',
    refreshSecret: required('JWT_REFRESH_SECRET', 'dev-only-refresh-secret-change-me'),
    refreshExpiresIn: process.env.JWT_REFRESH_EXPIRES_IN || '7d',
  },
  paymob: {
    apiKey: process.env.PAYMOB_API_KEY || '',
    integrationId: process.env.PAYMOB_INTEGRATION_ID || '',
    iframeId: process.env.PAYMOB_IFRAME_ID || '',
    hmacSecret: process.env.PAYMOB_HMAC_SECRET || '',
    publicKey: process.env.PAYMOB_PUBLIC_KEY || '',
    baseUrl: process.env.PAYMOB_BASE_URL || 'https://accept.paymob.com/api',
    currency: process.env.PAYMOB_CURRENCY || 'EGP',
    enabled: Boolean(process.env.PAYMOB_API_KEY && process.env.PAYMOB_INTEGRATION_ID),
  },
  bookingHoldMinutes: Number(process.env.BOOKING_HOLD_MINUTES || 30),
};
