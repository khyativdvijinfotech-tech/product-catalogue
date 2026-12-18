import { Router } from 'express';
import {
  cancelMyOrder,
  createOrder,
  getAllOrders,
  getMyOrders,
  getOrderById,
  getPaymentHistoryByUser,
  updateOrderStatus
} from '../controllers/orderController.js';
import authenticateToken from '../middleware/authenticateToken.js';
import requireAdmin from '../middleware/requireAdmin.js';
import requireUser from '../middleware/requireUser.js';

const router = Router();

router.use(authenticateToken);

router.post('/', requireUser, createOrder);
router.get('/my', requireUser, getMyOrders);
router.patch('/:id/cancel', requireUser, cancelMyOrder);
router.get('/', requireAdmin, getAllOrders);
router.get('/payments/by-user', requireAdmin, getPaymentHistoryByUser);
router.get('/:id', getOrderById);
router.patch('/:id/status', requireAdmin, updateOrderStatus);

export default router;
