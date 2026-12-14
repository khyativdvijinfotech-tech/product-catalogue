import bcrypt from 'bcryptjs';
import User from '../models/User.js';
import ApiError from '../utils/ApiError.js';
import { validateAdminCreationInput } from '../validation/adminValidation.js';

const bcryptSaltRounds = 12;

export async function createAdminUser(req, res) {
  const { name, email, password } = validateAdminCreationInput(req.body);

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
      role: 'admin'
    });
  } catch (error) {
    if (error?.code === 11000) {
      throw new ApiError(409, 'An account with this email already exists.');
    }
    throw error;
  }

  res.status(201).json({
    status: 'success',
    message: 'Admin account created successfully.',
    data: { user: user.toJSON() }
  });
}
