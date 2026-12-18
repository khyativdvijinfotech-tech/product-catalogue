import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';
import User from '../models/User.js';
import { sendPasswordResetOtp } from '../services/email.js';
import ApiError from '../utils/ApiError.js';
import generateToken, {
  generatePasswordResetToken,
  generateRefreshToken
} from '../utils/generateToken.js';
import {
  generateOtp,
  generateResetTokenId,
  hashOtp,
  otpMatches
} from '../utils/passwordReset.js';
import {
  validateEmailInput,
  validateOtpInput,
  validatePasswordResetInput,
  validateRegistrationInput
} from '../validation/authValidation.js';

const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const bcryptSaltRounds = 12;
const bcryptMaxBytes = 72;
const otpLifetimeMs = 5 * 60 * 1000;
const resetTokenLifetimeMs = 10 * 60 * 1000;
const maxOtpAttempts = 5;
const allowedRoles = ['admin', 'user'];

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
  const refreshToken = generateRefreshToken(user);

  res.status(200).json({
    status: 'success',
    data: {
      token,
      refreshToken,
      user: user.toJSON()
    }
  });
}

export function refreshAuthTokens(req, res) {
  const refreshToken = req.body?.refreshToken;

  if (typeof refreshToken !== 'string' || refreshToken.trim() === '') {
    throw new ApiError(401, 'A refresh token is required.');
  }

  let payload;

  try {
    payload = jwt.verify(refreshToken, env.jwtSecret, {
      algorithms: ['HS256'],
      audience: 'refresh'
    });
  } catch {
    throw new ApiError(401, 'Invalid or expired refresh token.');
  }

  if (
    typeof payload !== 'object' ||
    typeof payload.sub !== 'string' ||
    !allowedRoles.includes(payload.role)
  ) {
    throw new ApiError(401, 'Invalid or expired refresh token.');
  }

  const user = { id: payload.sub, role: payload.role };
  const token = generateToken(user);
  const newRefreshToken = generateRefreshToken(user);

  res.status(200).json({
    status: 'success',
    data: {
      token,
      refreshToken: newRefreshToken
    }
  });
}

export function getAuthenticatedUser(req, res) {
  res.status(200).json({
    status: 'success',
    data: { user: req.auth }
  });
}

export async function forgotPassword(req, res) {
  const email = validateEmailInput(req.body);
  const user = await User.findOne({ email });

  if (user) {
    const otp = generateOtp();
    const otpHash = hashOtp(otp);
    const otpExpires = new Date(Date.now() + otpLifetimeMs);

    await User.updateOne(
      { _id: user._id },
      {
        $set: {
          resetOtpHash: otpHash,
          resetOtpExpires: otpExpires,
          resetOtpAttempts: 0
        },
        $unset: {
          resetTokenId: 1,
          resetTokenExpires: 1
        }
      }
    );

    try {
      await sendPasswordResetOtp(email, otp);
    } catch (error) {
      await User.updateOne(
        { _id: user._id, resetOtpHash: otpHash },
        {
          $unset: {
            resetOtpHash: 1,
            resetOtpExpires: 1,
            resetOtpAttempts: 1
          }
        }
      );
      console.error('Unable to send password reset OTP:', error);
      throw new ApiError(502, 'Unable to send password reset OTP.');
    }
  }

  res.status(200).json({
    status: 'success',
    message: 'If an account exists for that email, an OTP has been sent.'
  });
}

export async function verifyOtp(req, res) {
  const { email, otp } = validateOtpInput(req.body);
  const user = await User.findOne({ email }).select(
    '+resetOtpHash +resetOtpExpires +resetOtpAttempts'
  );
  const now = new Date();

  if (
    !user ||
    !user.resetOtpExpires ||
    user.resetOtpExpires <= now ||
    user.resetOtpAttempts >= maxOtpAttempts ||
    !otpMatches(otp, user.resetOtpHash)
  ) {
    if (user && user.resetOtpExpires > now && user.resetOtpAttempts < maxOtpAttempts) {
      await User.updateOne(
        {
          _id: user._id,
          resetOtpExpires: { $gt: now },
          resetOtpAttempts: { $lt: maxOtpAttempts }
        },
        { $inc: { resetOtpAttempts: 1 } }
      );
    }

    throw new ApiError(400, 'Invalid or expired OTP.');
  }

  const resetTokenId = generateResetTokenId();
  const resetTokenExpires = new Date(Date.now() + resetTokenLifetimeMs);
  const verifiedUser = await User.findOneAndUpdate(
    {
      _id: user._id,
      resetOtpHash: user.resetOtpHash,
      resetOtpExpires: { $gt: now },
      resetOtpAttempts: { $lt: maxOtpAttempts }
    },
    {
      $set: {
        resetTokenId,
        resetTokenExpires
      },
      $unset: {
        resetOtpHash: 1,
        resetOtpExpires: 1,
        resetOtpAttempts: 1
      }
    },
    { new: true }
  );

  if (!verifiedUser) {
    throw new ApiError(400, 'Invalid or expired OTP.');
  }

  const resetToken = generatePasswordResetToken(verifiedUser, resetTokenId);

  res.status(200).json({
    status: 'success',
    data: { resetToken }
  });
}

export async function resetPassword(req, res) {
  const { password, resetToken: bodyResetToken } =
    validatePasswordResetInput(req.body);
  const authorization = req.get('authorization') ?? '';
  const [scheme, headerResetToken, ...extraParts] = authorization
    .trim()
    .split(/\s+/);
  const resetToken =
    bodyResetToken ??
    (scheme?.toLowerCase() === 'bearer' &&
    headerResetToken &&
    extraParts.length === 0
      ? headerResetToken
      : undefined);

  if (!resetToken) {
    throw new ApiError(401, 'A password reset token is required.');
  }

  let payload;

  try {
    payload = jwt.verify(resetToken, env.jwtSecret, {
      algorithms: ['HS256'],
      audience: 'fp'
    });
  } catch {
    throw new ApiError(401, 'Invalid or expired password reset token.');
  }

  if (
    typeof payload !== 'object' ||
    typeof payload.sub !== 'string' ||
    typeof payload.jti !== 'string'
  ) {
    throw new ApiError(401, 'Invalid or expired password reset token.');
  }

  const user = await User.findById(payload.sub).select(
    '+resetTokenId +resetTokenExpires'
  );

  if (
    !user ||
    typeof user.resetTokenId !== 'string' ||
    !user.resetTokenExpires ||
    user.resetTokenExpires <= new Date() ||
    user.resetTokenId !== payload.jti
  ) {
    throw new ApiError(401, 'Invalid or expired password reset token.');
  }

  const hashedPassword = await bcrypt.hash(password, bcryptSaltRounds);
  const updatedUser = await User.findOneAndUpdate(
    {
      _id: user._id,
      resetTokenId: payload.jti,
      resetTokenExpires: { $gt: new Date() }
    },
    {
      $set: { password: hashedPassword },
      $unset: {
        resetTokenId: 1,
        resetTokenExpires: 1,
        resetOtpHash: 1,
        resetOtpExpires: 1,
        resetOtpAttempts: 1
      }
    },
    { new: true }
  );

  if (!updatedUser) {
    throw new ApiError(401, 'Invalid or expired password reset token.');
  }

  res.status(200).json({
    status: 'success',
    message: 'Password has been reset.'
  });
}
