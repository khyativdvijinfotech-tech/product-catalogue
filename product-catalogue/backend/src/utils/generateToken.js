import jwt from 'jsonwebtoken';
import { randomUUID } from 'node:crypto';
import { env } from '../config/env.js';

export default function generateToken(user) {
  return jwt.sign(
    { role: user.role },
    env.jwtSecret,
    {
      algorithm: 'HS256',
      audience: 'login',
      expiresIn: env.jwtExpiresIn,
      jwtid: randomUUID(),
      subject: user.id
    }
  );
}

export function generateRefreshToken(user) {
  return jwt.sign(
    { role: user.role },
    env.jwtSecret,
    {
      algorithm: 'HS256',
      audience: 'refresh',
      expiresIn: env.refreshTokenExpiresIn,
      jwtid: randomUUID(),
      subject: user.id
    }
  );
}

export function generatePasswordResetToken(user, resetTokenId) {
  return jwt.sign(
    { role: user.role },
    env.jwtSecret,
    {
      algorithm: 'HS256',
      audience: 'fp',
      expiresIn: '10m',
      subject: user.id,
      jwtid: resetTokenId
    }
  );
}
