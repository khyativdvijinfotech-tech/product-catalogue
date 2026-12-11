import bcrypt from 'bcryptjs';
import User from '../models/User.js';
import ApiError from '../utils/ApiError.js';
import generateToken from '../utils/generateToken.js';

const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const bcryptSaltRounds = 12;
const bcryptMaxBytes = 72;

export async function registerUser(req, res) {
  const { name, email, password } = req.body ?? {};

  if (
    typeof name !== 'string' ||
    typeof email !== 'string' ||
    typeof password !== 'string'
  ) {
    throw new ApiError(400, 'Name, email, and password are required.');
  }

  const normalizedName = name.trim();
  const normalizedEmail = email.trim().toLowerCase();

  if (normalizedName.length < 2 || normalizedName.length > 80) {
    throw new ApiError(400, 'Name must be between 2 and 80 characters.');
  }

  if (
    normalizedEmail.length > 254 ||
    !emailPattern.test(normalizedEmail)
  ) {
    throw new ApiError(400, 'Please provide a valid email address.');
  }

  if (
    password.length < 8 ||
    Buffer.byteLength(password, 'utf8') > bcryptMaxBytes
  ) {
    throw new ApiError(
      400,
      'Password must be at least 8 characters and no more than 72 UTF-8 bytes.'
    );
  }

  const existingUser = await User.findOne({ email: normalizedEmail });

  if (existingUser) {
    throw new ApiError(409, 'An account with this email already exists.');
  }

  const hashedPassword = await bcrypt.hash(password, bcryptSaltRounds);
  let user;

  try {
    user = await User.create({
      name: normalizedName,
      email: normalizedEmail,
      password: hashedPassword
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
