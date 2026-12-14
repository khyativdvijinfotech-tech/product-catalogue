import ApiError from '../utils/ApiError.js';

export default function requireUser(req, _res, next) {
  if (req.auth.role !== 'user') {
    throw new ApiError(403, 'User access required.');
  }

  next();
}
