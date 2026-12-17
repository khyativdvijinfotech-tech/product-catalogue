import { Router } from 'express';
import {
  completeCheckoutSession,
  createCheckoutSession,
  validateCoupon
} from '../controllers/checkoutController.js';
import authenticateToken from '../middleware/authenticateToken.js';
import requireUser from '../middleware/requireUser.js';

const router = Router();

router.use(authenticateToken);
router.post('/session', requireUser, createCheckoutSession);
router.post('/coupon/validate', requireUser, validateCoupon);
router.post(
  '/session/:sessionId/complete',
  requireUser,
  completeCheckoutSession
);

export default router;
