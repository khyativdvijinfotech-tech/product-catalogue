import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';

const configDirectory = dirname(fileURLToPath(import.meta.url));
dotenv.config({ path: resolve(configDirectory, '../../.env') });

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

export const env = Object.freeze({
  nodeEnv: process.env.NODE_ENV ?? 'development',
  port,
  clientOrigins,
  mongoUri,
  jwtSecret,
  jwtExpiresIn: process.env.JWT_EXPIRES_IN?.trim() || '1h'
});
