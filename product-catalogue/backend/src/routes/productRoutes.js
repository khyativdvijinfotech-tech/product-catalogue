import { Router } from 'express';
import {
  createProduct,
  deleteProduct,
  getProductById,
  getProducts,
  updateProduct
} from '../controllers/productController.js';
import authenticateToken from '../middleware/authenticateToken.js';
import requireAdmin from '../middleware/requireAdmin.js';
import { uploadProductImage } from '../middleware/uploadProductImage.js';

const router = Router();

router.get('/', getProducts);
router.get('/:id', getProductById);
router.post(
  '/',
  authenticateToken,
  requireAdmin,
  uploadProductImage,
  createProduct
);
router.put(
  '/:id',
  authenticateToken,
  requireAdmin,
  uploadProductImage,
  updateProduct
);
router.delete('/:id', authenticateToken, requireAdmin, deleteProduct);

export default router;
