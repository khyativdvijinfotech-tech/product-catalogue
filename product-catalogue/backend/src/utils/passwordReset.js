import {
  createHmac,
  randomBytes,
  randomInt,
  timingSafeEqual
} from 'node:crypto';
import { env } from '../config/env.js';

export function generateOtp() {
  return randomInt(100000, 1000000).toString();
}

export function hashOtp(otp) {
  return createHmac('sha256', env.jwtSecret).update(otp).digest('hex');
}

export function otpMatches(otp, storedHash) {
  if (typeof storedHash !== 'string') {
    return false;
  }

  const suppliedHash = Buffer.from(hashOtp(otp), 'hex');
  const expectedHash = Buffer.from(storedHash, 'hex');

  return (
    suppliedHash.length === expectedHash.length &&
    timingSafeEqual(suppliedHash, expectedHash)
  );
}

export function generateResetTokenId() {
  return randomBytes(32).toString('hex');
}
