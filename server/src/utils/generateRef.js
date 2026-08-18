import crypto from 'node:crypto';

const ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; // no ambiguous chars

export const generateBookingReference = (length = 6) => {
  const bytes = crypto.randomBytes(length);
  let ref = '';
  for (let i = 0; i < length; i += 1) {
    ref += ALPHABET[bytes[i] % ALPHABET.length];
  }
  return `SV-${ref}`;
};

export const generateToken = (bytes = 32) => crypto.randomBytes(bytes).toString('hex');

export const hashToken = (token) => crypto.createHash('sha256').update(token).digest('hex');
