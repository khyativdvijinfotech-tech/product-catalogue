import { Router } from 'express';
import { createRefund } from '../controllers/refundController.js';
import authenticateToken from '../middleware/authenticateToken.js';
import requireAdmin from '../middleware/requireAdmin.js';

const router = Router();

router.use(authenticateToken);
router.post('/:orderId', requireAdmin, createRefund);

export default router;
