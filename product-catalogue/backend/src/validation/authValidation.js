import ApiError from '../utils/ApiError.js';

const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const bcryptMaxBytes = 72;
const otpPattern = /^\d{6}$/;

export function validateRegistrationInput(body) {
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    throw new ApiError(400, 'Request body must be a JSON object.');
  }

  const allowedFields = ['name', 'email', 'password', 'role'];
  const unknownFields = Object.keys(body).filter(
    (field) => !allowedFields.includes(field)
  );

  if (unknownFields.length > 0) {
    throw new ApiError(
      400,
      'Only name, email, password, and role are allowed.'
    );
  }

  const { name, email, password } = body;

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

  return {
    name: normalizedName,
    email: normalizedEmail,
    password
  };
}

export function validateEmailInput(body) {
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    throw new ApiError(400, 'Request body must be a JSON object.');
  }

  const unknownFields = Object.keys(body).filter((field) => field !== 'email');

  if (unknownFields.length > 0) {
    throw new ApiError(400, 'Only email is allowed.');
  }

  if (typeof body.email !== 'string') {
    throw new ApiError(400, 'Email is required.');
  }

  const email = body.email.trim().toLowerCase();

  if (email.length > 254 || !emailPattern.test(email)) {
    throw new ApiError(400, 'Please provide a valid email address.');
  }

  return email;
}

export function validateOtpInput(body) {
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    throw new ApiError(400, 'Request body must be a JSON object.');
  }

  const allowedFields = ['email', 'otp'];
  const unknownFields = Object.keys(body).filter(
    (field) => !allowedFields.includes(field)
  );

  if (unknownFields.length > 0) {
    throw new ApiError(400, 'Only email and otp are allowed.');
  }

  if (typeof body.email !== 'string' || typeof body.otp !== 'string') {
    throw new ApiError(400, 'Email and OTP are required.');
  }

  const email = body.email.trim().toLowerCase();

  if (email.length > 254 || !emailPattern.test(email)) {
    throw new ApiError(400, 'Please provide a valid email address.');
  }

  if (!otpPattern.test(body.otp)) {
    throw new ApiError(400, 'OTP must be a 6-digit number.');
  }

  return { email, otp: body.otp };
}

export function validatePasswordResetInput(body) {
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    throw new ApiError(400, 'Request body must be a JSON object.');
  }

  const allowedFields = ['password', 'resetToken'];
  const unknownFields = Object.keys(body).filter(
    (field) => !allowedFields.includes(field)
  );

  if (unknownFields.length > 0) {
    throw new ApiError(400, 'Only password and resetToken are allowed.');
  }

  if (
    typeof body.password !== 'string' ||
    (body.resetToken !== undefined && typeof body.resetToken !== 'string')
  ) {
    throw new ApiError(400, 'Password and reset token are required.');
  }

  if (
    body.password.length < 8 ||
    Buffer.byteLength(body.password, 'utf8') > bcryptMaxBytes
  ) {
    throw new ApiError(
      400,
      'Password must be at least 8 characters and no more than 72 UTF-8 bytes.'
    );
  }

  return {
    password: body.password,
    resetToken: body.resetToken
  };
}
