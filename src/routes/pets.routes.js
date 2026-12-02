import { Router } from 'express';
import { getPets, getPetById, createPet, updatePet, deletePet } from '../controllers/pets.controller.js';
import { verifyToken, requireRole, ALL_ROLES } from '../middlewares/auth.middleware.js';
import { validateBody, validateParams } from '../middlewares/validate.middleware.js';
import { createPetSchema, updatePetSchema } from '../validators/pet.validator.js';
import { idParamSchema } from '../validators/common.validator.js';

const router = Router();
const id = validateParams(idParamSchema);

router.use(verifyToken);

router.get('/', requireRole(...ALL_ROLES), getPets);
router.get('/:id', requireRole(...ALL_ROLES), id, getPetById);
router.post('/', requireRole(...ALL_ROLES), validateBody(createPetSchema), createPet);
router.patch('/:id', requireRole(...ALL_ROLES), id, validateBody(updatePetSchema), updatePet);
router.delete('/:id', requireRole('master', 'admin'), id, deletePet);

export default router;
