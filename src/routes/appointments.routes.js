import { Router } from 'express';
import {
  getAppointments,
  getAppointmentById,
  createAppointment,
  updateAppointment,
  updateAppointmentStatus,
  deleteAppointment,
} from '../controllers/appointments.controller.js';
import { verifyToken, requireRole, ALL_ROLES } from '../middlewares/auth.middleware.js';
import { validateBody, validateParams } from '../middlewares/validate.middleware.js';
import {
  createAppointmentSchema,
  updateAppointmentSchema,
  updateAppointmentStatusSchema,
} from '../validators/appointment.validator.js';
import { idParamSchema } from '../validators/common.validator.js';

const router = Router();
const id = validateParams(idParamSchema);

router.use(verifyToken);

router.get('/', requireRole(...ALL_ROLES), getAppointments);
router.get('/:id', requireRole(...ALL_ROLES), id, getAppointmentById);
router.post('/', requireRole(...ALL_ROLES), validateBody(createAppointmentSchema), createAppointment);
router.patch('/:id', requireRole(...ALL_ROLES), id, validateBody(updateAppointmentSchema), updateAppointment);
router.patch(
  '/:id/status',
  requireRole(...ALL_ROLES),
  id,
  validateBody(updateAppointmentStatusSchema),
  updateAppointmentStatus
);
router.delete('/:id', requireRole('master', 'admin', 'receptionist'), id, deleteAppointment);

export default router;
