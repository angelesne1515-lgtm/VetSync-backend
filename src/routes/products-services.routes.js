import { Router } from 'express';
import {
  getProductsServices,
  getProductServiceById,
  createProductService,
  updateProductService,
  deleteProductService,
} from '../controllers/products-services.controller.js';
import { verifyToken, requireRole, ALL_ROLES } from '../middlewares/auth.middleware.js';
import { validateBody, validateParams, validateQuery } from '../middlewares/validate.middleware.js';
import {
  createProductServiceSchema,
  updateProductServiceSchema,
  productsServicesQuerySchema,
} from '../validators/product-service.validator.js';
import { idParamSchema } from '../validators/common.validator.js';

const router = Router();
const id = validateParams(idParamSchema);
const managers = requireRole('master', 'admin');

router.use(verifyToken);

router.get('/', requireRole(...ALL_ROLES), validateQuery(productsServicesQuerySchema), getProductsServices);
router.get('/:id', requireRole(...ALL_ROLES), id, getProductServiceById);
router.post('/', managers, validateBody(createProductServiceSchema), createProductService);
router.patch('/:id', managers, id, validateBody(updateProductServiceSchema), updateProductService);
router.delete('/:id', managers, id, deleteProductService);

export default router;
