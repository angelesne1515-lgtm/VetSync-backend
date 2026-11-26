import { Router } from 'express';
import {
  getAppointments,
  getAppointmentById,
  createAppointment,
  updateAppointment,
  updateAppointmentStatus,
  deleteAppointment,
} from '../controllers/appointments.controller.js';
import { verifyToken, requireRole } from '../middlewares/auth.middleware.js';
import { validateBody } from '../middlewares/validate.middleware.js';
import {
  createAppointmentSchema,
  updateAppointmentSchema,
  updateAppointmentStatusSchema,
} from '../validators/appointment.validator.js';

const router = Router();

router.get('/', verifyToken, getAppointments);
router.get('/:id', verifyToken, getAppointmentById);
router.post(
  '/',
  verifyToken,
  requireRole('admin', 'veterinarian', 'receptionist'),
  validateBody(createAppointmentSchema),
  createAppointment
);
router.patch(
  '/:id',
  verifyToken,
  requireRole('admin', 'veterinarian', 'receptionist'),
  validateBody(updateAppointmentSchema),
  updateAppointment
);
router.patch(
  '/:id/status',
  verifyToken,
  requireRole('admin', 'veterinarian', 'receptionist'),
  validateBody(updateAppointmentStatusSchema),
  updateAppointmentStatus
);
router.delete(
  '/:id',
  verifyToken,
  requireRole('admin', 'receptionist'),
  deleteAppointment
);

export default router;