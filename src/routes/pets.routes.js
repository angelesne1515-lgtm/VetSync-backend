import { Router } from 'express';
import { getPets, createPet } from '../controllers/pets.controller.js';
import { verifyToken, requireRole } from '../middlewares/auth.middleware.js';
import { validateBody } from '../middlewares/validate.middleware.js';
import { createPetSchema } from '../validators/pet.validator.js';

const router = Router();

router.get('/', getPets);
router.post(
  '/',
  verifyToken,
  requireRole('admin', 'veterinarian', 'receptionist'),
  validateBody(createPetSchema),
  createPet
);

export default router;