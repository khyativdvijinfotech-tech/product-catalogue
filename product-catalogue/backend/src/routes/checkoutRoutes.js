import { Router } from 'express';
import {
  completeCheckoutSession,
  createCheckoutSession
} from '../controllers/checkoutController.js';
import authenticateToken from '../middleware/authenticateToken.js';
import requireUser from '../middleware/requireUser.js';

const router = Router();

router.use(authenticateToken);
router.post('/session', requireUser, createCheckoutSession);
router.post(
  '/session/:sessionId/complete',
  requireUser,
  completeCheckoutSession
);

export default router;
