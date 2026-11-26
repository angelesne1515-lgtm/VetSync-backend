import { Router } from 'express';
import { getOwners, createOwner, updateOwner } from '../controllers/owners.controller.js';
import { verifyToken, requireRole } from '../middlewares/auth.middleware.js';
import { validateBody } from '../middlewares/validate.middleware.js';
import { createOwnerSchema, updateOwnerSchema } from '../validators/owner.validator.js';

const router = Router();

router.get('/', verifyToken, requireRole('master', 'admin', 'veterinarian', 'receptionist'), getOwners);
router.post(
  '/',
  verifyToken,
  requireRole('master', 'admin', 'receptionist'),
  validateBody(createOwnerSchema),
  createOwner
);

router.patch(
  '/:id',
  verifyToken,
  requireRole('master', 'admin', 'receptionist'),
  validateBody(updateOwnerSchema),
  updateOwner
);

export default router;