import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';

export default function generateToken(user) {
  return jwt.sign(
    { role: user.role },
    env.jwtSecret,
    {
      algorithm: 'HS256',
      expiresIn: env.jwtExpiresIn,
      subject: user.id
    }
  );
}
