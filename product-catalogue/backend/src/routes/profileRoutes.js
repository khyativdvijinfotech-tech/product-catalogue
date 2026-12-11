import { Router } from 'express';
import {
  getProfile,
  updateProfile
} from '../controllers/profileController.js';
import authenticateToken from '../middleware/authenticateToken.js';

const router = Router();

router.get('/', authenticateToken, getProfile);
router.patch('/', authenticateToken, updateProfile);

export default router;
