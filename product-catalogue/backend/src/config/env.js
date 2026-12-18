import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';

const configDirectory = dirname(fileURLToPath(import.meta.url));
dotenv.config({ path: resolve(configDirectory, '../../.env') });

const nodeEnv = process.env.NODE_ENV ?? 'development';
const port = Number(process.env.PORT ?? 5000);

if (!Number.isInteger(port) || port < 1 || port > 65535) {
  throw new Error('PORT must be an integer between 1 and 65535');
}

const clientOrigins = (process.env.CLIENT_ORIGINS ?? 'http://localhost:5173')
  .split(',')
  .map((origin) => origin.trim())
  .filter(Boolean);

const mongoUri = process.env.MONGODB_URI?.trim();

if (!mongoUri) {
  throw new Error('MONGODB_URI is required');
}

const jwtSecret = process.env.JWT_SECRET?.trim();

if (
  !jwtSecret ||
  jwtSecret.startsWith('replace-this') ||
  Buffer.byteLength(jwtSecret, 'utf8') < 32
) {
  throw new Error('Set JWT_SECRET to a random value of at least 32 bytes');
}

const emailUser = process.env.EMAIL_USER?.trim();
const emailPass = process.env.EMAIL_PASS?.trim();

if (!emailUser || !emailPass) {
  throw new Error('EMAIL_USER and EMAIL_PASS are required');
}

const stripeSecretKey = process.env.STRIPE_SECRET_KEY?.trim();

if (!stripeSecretKey || !stripeSecretKey.startsWith('sk_test_')) {
  throw new Error('STRIPE_SECRET_KEY must be a Stripe test-mode secret key');
}

const stripeWebhookSecret = process.env.STRIPE_WEBHOOK_SECRET?.trim();

if (stripeWebhookSecret && !stripeWebhookSecret.startsWith('whsec_')) {
  throw new Error('STRIPE_WEBHOOK_SECRET must be a Stripe webhook secret');
}

if (nodeEnv === 'production' && !stripeWebhookSecret) {
  throw new Error('STRIPE_WEBHOOK_SECRET is required in production');
}

export const env = Object.freeze({
  nodeEnv,
  port,
  clientOrigins,
  mongoUri,
  jwtSecret,
  jwtExpiresIn: process.env.JWT_EXPIRES_IN?.trim() || '1h',
  refreshTokenExpiresIn:
    process.env.JWT_REFRESH_EXPIRES_IN?.trim() || '3m',
  emailUser,
  emailPass,
  stripeSecretKey,
  stripeWebhookSecret,
  cloudinaryCloudName: process.env.CLOUDINARY_CLOUD_NAME?.trim(),
  cloudinaryApiKey: process.env.CLOUDINARY_API_KEY?.trim(),
  cloudinaryApiSecret: process.env.CLOUDINARY_API_SECRET?.trim()
});
