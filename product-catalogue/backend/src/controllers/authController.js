import bcrypt from 'bcryptjs';
import User from '../models/User.js';
import ApiError from '../utils/ApiError.js';
import generateToken from '../utils/generateToken.js';
import { validateRegistrationInput } from '../validation/authValidation.js';

const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const bcryptSaltRounds = 12;
const bcryptMaxBytes = 72;

export async function registerUser(req, res) {
  const { name, email, password } = validateRegistrationInput(req.body);

  const existingUser = await User.findOne({ email });

  if (existingUser) {
    throw new ApiError(409, 'An account with this email already exists.');
  }

  const hashedPassword = await bcrypt.hash(password, bcryptSaltRounds);
  let user;

  try {
    user = await User.create({
      name,
      email,
      password: hashedPassword,
      role: 'user'
    });
  } catch (error) {
    if (error?.code === 11000) {
      throw new ApiError(409, 'An account with this email already exists.');
    }
    throw error;
  }

  res.status(201).json({
    status: 'success',
    data: { user: user.toJSON() }
  });
}

export async function loginUser(req, res) {
  const { email, password } = req.body ?? {};

  if (typeof email !== 'string' || typeof password !== 'string') {
    throw new ApiError(400, 'Email and password are required.');
  }

  const normalizedEmail = email.trim().toLowerCase();

  if (
    normalizedEmail.length > 254 ||
    !emailPattern.test(normalizedEmail) ||
    Buffer.byteLength(password, 'utf8') > bcryptMaxBytes
  ) {
    throw new ApiError(400, 'Email or password is invalid.');
  }

  const user = await User.findOne({ email: normalizedEmail }).select('+password');
  const passwordMatches =
    user && (await bcrypt.compare(password, user.password));

  if (!passwordMatches) {
    throw new ApiError(401, 'Invalid email or password.');
  }

  const token = generateToken(user);

  res.status(200).json({
    status: 'success',
    data: {
      token,
      user: user.toJSON()
    }
  });
}

export function getAuthenticatedUser(req, res) {
  res.status(200).json({
    status: 'success',
    data: { user: req.auth }
  });
}
