import { rateLimit } from 'express-rate-limit';
import { Router } from 'express';
import {
  getAuthenticatedUser,
  loginUser,
  registerUser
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

router.post('/register', authRateLimit, registerUser);
router.post('/login', authRateLimit, loginUser);
router.get('/me', authenticateToken, getAuthenticatedUser);

export default router;
