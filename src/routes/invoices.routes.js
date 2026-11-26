import { Router } from 'express';
import {
  getInvoices,
  getInvoiceById,
  createInvoice,
  updateInvoiceStatus,
} from '../controllers/invoices.controller.js';
import { verifyToken, requireRole } from '../middlewares/auth.middleware.js';
import { validateBody } from '../middlewares/validate.middleware.js';
import {
  createInvoiceSchema,
  updateInvoiceStatusSchema,
} from '../validators/invoice.validator.js';

const router = Router();

router.get(
  '/',
  verifyToken,
  requireRole('master', 'admin', 'receptionist'),
  getInvoices
);

router.get(
  '/:id',
  verifyToken,
  requireRole('master', 'admin', 'receptionist'),
  getInvoiceById
);

router.post(
  '/',
  verifyToken,
  requireRole('master', 'admin', 'receptionist'),
  validateBody(createInvoiceSchema),
  createInvoice
);

router.patch(
  '/:id/status',
  verifyToken,
  requireRole('master', 'admin', 'receptionist'),
  validateBody(updateInvoiceStatusSchema),
  updateInvoiceStatus
);

export default router;