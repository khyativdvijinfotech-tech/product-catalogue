import { Router } from 'express';
import { handleCheckoutWebhook } from '../controllers/checkoutController.js';

const router = Router();

router.post('/', handleCheckoutWebhook);

export default router;
