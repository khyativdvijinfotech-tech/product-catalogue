import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';
import ApiError from '../utils/ApiError.js';

const allowedRoles = ['admin', 'user'];

export default function authenticateToken(req, _res, next) {
  const [scheme, token, ...extraParts] = (req.get('authorization') ?? '')
    .trim()
    .split(/\s+/);

  if (scheme?.toLowerCase() !== 'bearer' || !token || extraParts.length > 0) {
    return next(new ApiError(401, 'Authentication required. Use a Bearer token.'));
  }

  try {
    const payload = jwt.verify(token, env.jwtSecret, {
      algorithms: ['HS256'],
      audience: 'login'
    });

    if (
      typeof payload !== 'object' ||
      typeof payload.sub !== 'string' ||
      !allowedRoles.includes(payload.role)
    ) {
      throw new Error('Token payload is invalid');
    }

    req.auth = {
      userId: payload.sub,
      role: payload.role
    };
    return next();
  } catch {
    return next(new ApiError(401, 'Invalid or expired authentication token.'));
  }
}
