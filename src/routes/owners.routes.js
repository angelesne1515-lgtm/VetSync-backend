import { Router } from 'express';
import {
  getOwners,
  getOwnerById,
  createOwner,
  updateOwner,
  deleteOwner,
} from '../controllers/owners.controller.js';
import { verifyToken, requireRole, ALL_ROLES } from '../middlewares/auth.middleware.js';
import { validateBody, validateParams } from '../middlewares/validate.middleware.js';
import { createOwnerSchema, updateOwnerSchema } from '../validators/owner.validator.js';
import { idParamSchema } from '../validators/common.validator.js';

const router = Router();
const id = validateParams(idParamSchema);

router.use(verifyToken);

router.get('/', requireRole(...ALL_ROLES), getOwners);
router.get('/:id', requireRole(...ALL_ROLES), id, getOwnerById);
router.post('/', requireRole('master', 'admin', 'receptionist'), validateBody(createOwnerSchema), createOwner);
router.patch('/:id', requireRole('master', 'admin', 'receptionist'), id, validateBody(updateOwnerSchema), updateOwner);
router.delete('/:id', requireRole('master', 'admin'), id, deleteOwner);

export default router;
