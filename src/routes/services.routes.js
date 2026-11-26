import { Router } from 'express';
import {
  getProductsServices,
  getProductServiceById,
  createProductService,
  updateProductService,
  deleteProductService,
} from '../controllers/products-services.controller.js';
import { verifyToken, requireRole } from '../middlewares/auth.middleware.js';
import { validateBody } from '../middlewares/validate.middleware.js';
import {
  createProductServiceSchema,
  updateProductServiceSchema,
} from '../validators/product-service.validator.js';

const router = Router();

router.get(
  '/',
  verifyToken,
  requireRole('master', 'admin', 'veterinarian', 'receptionist'),
  getProductsServices
);

router.get(
  '/:id',
  verifyToken,
  requireRole('master', 'admin', 'veterinarian', 'receptionist'),
  getProductServiceById
);

router.post(
  '/',
  verifyToken,
  requireRole('master', 'admin'),
  validateBody(createProductServiceSchema),
  createProductService
);

router.patch(
  '/:id',
  verifyToken,
  requireRole('master', 'admin'),
  validateBody(updateProductServiceSchema),
  updateProductService
);

router.delete(
  '/:id',
  verifyToken,
  requireRole('master', 'admin'),
  deleteProductService
);

export default router;