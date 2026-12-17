import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';

export default function generateToken(user) {
  return jwt.sign(
    { role: user.role },
    env.jwtSecret,
    {
      algorithm: 'HS256',
      audience: 'login',
      expiresIn: env.jwtExpiresIn,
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
