import { Router } from 'express';
import {
  createOrder,
  getAllOrders,
  getMyOrders,
  getOrderById,
  updateOrderStatus
} from '../controllers/orderController.js';
import authenticateToken from '../middleware/authenticateToken.js';
import requireAdmin from '../middleware/requireAdmin.js';

const router = Router();

router.use(authenticateToken);

router.post('/', createOrder);
router.get('/my', getMyOrders);
router.get('/', requireAdmin, getAllOrders);
router.get('/:id', getOrderById);
router.patch('/:id/status', requireAdmin, updateOrderStatus);

export default router;
