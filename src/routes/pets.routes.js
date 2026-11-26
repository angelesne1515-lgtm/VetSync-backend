import { Router } from 'express';
import {
  getPets,
  getPetById,
  createPet,
  updatePet,
  deletePet,
} from '../controllers/pets.controller.js';
import { verifyToken, requireRole } from '../middlewares/auth.middleware.js';
import { validateBody } from '../middlewares/validate.middleware.js';
import { createPetSchema, updatePetSchema } from '../validators/pet.validator.js';

const router = Router();

router.get('/', verifyToken, requireRole('master', 'admin', 'veterinarian', 'receptionist'), getPets);
router.get('/:id', verifyToken, requireRole('master', 'admin', 'veterinarian', 'receptionist'), getPetById);
router.post(
  '/',
  verifyToken,
  requireRole('master', 'admin', 'veterinarian', 'receptionist'),
  validateBody(createPetSchema),
  createPet
);
router.patch(
  '/:id',
  verifyToken,
  requireRole('master', 'admin', 'veterinarian', 'receptionist'),
  validateBody(updatePetSchema),
  updatePet
);
router.delete('/:id', verifyToken, requireRole('master', 'admin'), deletePet);

export default router;