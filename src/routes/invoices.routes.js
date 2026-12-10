import { Router } from 'express';
import {
  getInvoices,
  getInvoiceById,
  createInvoice,
  updateInvoiceStatus,
} from '../controllers/invoices.controller.js';
import { verifyToken, requireRole } from '../middlewares/auth.middleware.js';
import { validateBody, validateParams } from '../middlewares/validate.middleware.js';
import { createInvoiceSchema, updateInvoiceStatusSchema } from '../validators/invoice.validator.js';
import { idParamSchema } from '../validators/common.validator.js';
import { invalidateCache } from '../middlewares/cache.middleware.js';

const router = Router();
const id = validateParams(idParamSchema);
const refresh = invalidateCache('products-services', 'reports');

router.use(verifyToken, requireRole('master', 'admin', 'receptionist'));

router.get('/', getInvoices);
router.get('/:id', id, getInvoiceById);
router.post('/', validateBody(createInvoiceSchema), refresh, createInvoice);
router.patch('/:id/status', id, validateBody(updateInvoiceStatusSchema), refresh, updateInvoiceStatus);

export default router;
