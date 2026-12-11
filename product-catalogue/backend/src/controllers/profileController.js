import User from '../models/User.js';
import ApiError from '../utils/ApiError.js';

const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const allowedFields = ['name', 'email'];

export async function getProfile(req, res) {
  const user = await User.findById(req.auth.userId).select('-password');

  if (!user) {
    throw new ApiError(404, 'User profile not found.');
  }

  res.status(200).json({
    status: 'success',
    data: { user: user.toJSON() }
  });
}

export async function updateProfile(req, res) {
  const body = req.body;

  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    throw new ApiError(400, 'Request body must be a JSON object.');
  }

  const fields = Object.keys(body);

  if (fields.length === 0) {
    throw new ApiError(400, 'Provide a name or email to update.');
  }

  if (fields.some((field) => !allowedFields.includes(field))) {
    throw new ApiError(400, 'Only name and email may be updated.');
  }

  const updates = {};

  if (Object.hasOwn(body, 'name')) {
    if (typeof body.name !== 'string') {
      throw new ApiError(400, 'Name must be a string.');
    }

    updates.name = body.name.trim();

    if (updates.name.length < 2 || updates.name.length > 80) {
      throw new ApiError(400, 'Name must be between 2 and 80 characters.');
    }
  }

  if (Object.hasOwn(body, 'email')) {
    if (typeof body.email !== 'string') {
      throw new ApiError(400, 'Email must be a string.');
    }

    updates.email = body.email.trim().toLowerCase();

    if (updates.email.length > 254 || !emailPattern.test(updates.email)) {
      throw new ApiError(400, 'Please provide a valid email address.');
    }
  }

  let user;

  try {
    user = await User.findByIdAndUpdate(req.auth.userId, updates, {
      new: true,
      runValidators: true
    }).select('-password');
  } catch (error) {
    if (error?.code === 11000) {
      throw new ApiError(409, 'An account with this email already exists.');
    }
    throw error;
  }

  if (!user) {
    throw new ApiError(404, 'User profile not found.');
  }

  res.status(200).json({
    status: 'success',
    data: { user: user.toJSON() }
  });
}
