import { Router } from 'express';
import {
  getMedicalRecords,
  getMedicalRecordById,
  createMedicalRecord,
  updateMedicalRecord,
  deleteMedicalRecord,
} from '../controllers/medical-records.controller.js';
import { verifyToken, requireRole } from '../middlewares/auth.middleware.js';
import { validateBody } from '../middlewares/validate.middleware.js';
import {
  createMedicalRecordSchema,
  updateMedicalRecordSchema,
} from '../validators/medical-record.validator.js';

const router = Router();

router.get(
  '/',
  verifyToken,
  requireRole('master', 'admin', 'veterinarian', 'receptionist'),
  getMedicalRecords
);

router.get(
  '/:id',
  verifyToken,
  requireRole('master', 'admin', 'veterinarian', 'receptionist'),
  getMedicalRecordById
);

router.post(
  '/',
  verifyToken,
  requireRole('master', 'admin', 'veterinarian'),
  validateBody(createMedicalRecordSchema),
  createMedicalRecord
);

router.patch(
  '/:id',
  verifyToken,
  requireRole('master', 'admin', 'veterinarian'),
  validateBody(updateMedicalRecordSchema),
  updateMedicalRecord
);

router.delete(
  '/:id',
  verifyToken,
  requireRole('master', 'admin'),
  deleteMedicalRecord
);

export default router;