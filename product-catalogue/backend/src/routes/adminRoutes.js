import { Router } from 'express';
import { createAdminUser } from '../controllers/adminController.js';
import authenticateToken from '../middleware/authenticateToken.js';
import requireAdmin from '../middleware/requireAdmin.js';

const router = Router();

router.post(
  '/create-admin',
  authenticateToken,
  requireAdmin,
  createAdminUser
);

export default router;
