import { Router } from 'express';
import {
  getMedicalRecords,
  getMedicalRecordById,
  createMedicalRecord,
  updateMedicalRecord,
  deleteMedicalRecord,
} from '../controllers/medical-records.controller.js';
import { verifyToken, requireRole, ALL_ROLES } from '../middlewares/auth.middleware.js';
import { validateBody, validateParams, validateQuery } from '../middlewares/validate.middleware.js';
import {
  createMedicalRecordSchema,
  updateMedicalRecordSchema,
  medicalRecordsQuerySchema,
} from '../validators/medical-record.validator.js';
import { idParamSchema } from '../validators/common.validator.js';

const router = Router();
const id = validateParams(idParamSchema);
const clinical = requireRole('master', 'admin', 'veterinarian');

router.use(verifyToken);

router.get('/', requireRole(...ALL_ROLES), validateQuery(medicalRecordsQuerySchema), getMedicalRecords);
router.get('/:id', requireRole(...ALL_ROLES), id, getMedicalRecordById);
router.post('/', clinical, validateBody(createMedicalRecordSchema), createMedicalRecord);
router.patch('/:id', clinical, id, validateBody(updateMedicalRecordSchema), updateMedicalRecord);
router.delete('/:id', requireRole('master', 'admin'), id, deleteMedicalRecord);

export default router;
