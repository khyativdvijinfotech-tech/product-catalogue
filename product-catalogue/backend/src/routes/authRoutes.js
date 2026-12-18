import { rateLimit } from 'express-rate-limit';
import { Router } from 'express';
import {
  forgotPassword,
  getAuthenticatedUser,
  loginUser,
  refreshAuthTokens,
  registerUser,
  resetPassword,
  verifyOtp
} from '../controllers/authController.js';
import authenticateToken from '../middleware/authenticateToken.js';

const router = Router();

const authRateLimit = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  standardHeaders: true,
  legacyHeaders: false,
  handler(_req, res) {
    res.status(429).json({
      status: 'error',
      message: 'Too many authentication attempts. Try again later.'
    });
  }
});

const passwordResetRateLimit = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  standardHeaders: true,
  legacyHeaders: false,
  handler(_req, res) {
    res.status(429).json({
      status: 'error',
      message: 'Too many password reset requests. Try again later.'
    });
  }
});

router.post('/register', authRateLimit, registerUser);
router.post('/login', authRateLimit, loginUser);
router.post('/refresh', authRateLimit, refreshAuthTokens);
router.post('/forgot-password', passwordResetRateLimit, forgotPassword);
router.post('/verify-otp', passwordResetRateLimit, verifyOtp);
router.post('/reset-password', passwordResetRateLimit, resetPassword);
router.get('/me', authenticateToken, getAuthenticatedUser);

export default router;
