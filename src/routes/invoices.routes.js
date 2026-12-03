import { Router } from 'express';
import {
  getInvoices,
  getInvoiceById,
  createInvoice,
  updateInvoice,
  deleteInvoice,
} from '../controllers/invoices.controller.js';
import { verifyToken, requireRole } from '../middlewares/auth.middleware.js';
import { validateBody, validateParams } from '../middlewares/validate.middleware.js';
import { createInvoiceSchema, updateInvoiceSchema } from '../validators/invoice.validator.js';
import { idParamSchema } from '../validators/common.validator.js';

const router = Router();
const id = validateParams(idParamSchema);

router.use(verifyToken, requireRole('master', 'admin', 'receptionist'));

router.get('/', getInvoices);
router.get('/:id', id, getInvoiceById);
router.post('/', validateBody(createInvoiceSchema), createInvoice);
router.patch('/:id', id, validateBody(updateInvoiceSchema), updateInvoice);
router.delete('/:id', requireRole('master', 'admin'), id, deleteInvoice);

export default router;
