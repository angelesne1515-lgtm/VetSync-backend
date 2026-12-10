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
import { cacheResponse, invalidateCache } from '../middlewares/cache.middleware.js';

const router = Router();
const id = validateParams(idParamSchema);
const managers = requireRole('master', 'admin');
const cache = cacheResponse('products-services', 300);
const refresh = invalidateCache('products-services', 'reports');

router.use(verifyToken);

router.get('/', requireRole(...ALL_ROLES), validateQuery(productsServicesQuerySchema), cache, getProductsServices);
router.get('/:id', requireRole(...ALL_ROLES), id, cache, getProductServiceById);
router.post('/', managers, validateBody(createProductServiceSchema), refresh, createProductService);
router.patch('/:id', managers, id, validateBody(updateProductServiceSchema), refresh, updateProductService);
router.delete('/:id', managers, id, refresh, deleteProductService);

export default router;
