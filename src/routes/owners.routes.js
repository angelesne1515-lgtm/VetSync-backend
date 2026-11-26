import { Router } from 'express';
import { getOwners, createOwner } from '../controllers/owners.controller.js';
import { verifyToken, requireRole } from '../middlewares/auth.middleware.js';
import { validateBody } from '../middlewares/validate.middleware.js';
import { createOwnerSchema } from '../validators/owner.validator.js';

const router = Router();

router.get('/', verifyToken, requireRole('master', 'admin', 'veterinarian', 'receptionist'), getOwners);
router.post(
  '/',
  verifyToken,
  requireRole('master', 'admin', 'receptionist'),
  validateBody(createOwnerSchema),
  createOwner
);

export default router;