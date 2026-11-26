import { Router } from 'express';
import {
  getTopServicesReport,
  getIncomeReport,
  getPendingVaccinationsReport,
} from '../controllers/reports.controller.js';
import { verifyToken, requireRole } from '../middlewares/auth.middleware.js';

const router = Router();

router.get(
  '/top-services',
  verifyToken,
  requireRole('master', 'admin', 'veterinarian', 'receptionist'),
  getTopServicesReport
);

router.get(
  '/income',
  verifyToken,
  requireRole('master', 'admin'),
  getIncomeReport
);

router.get(
  '/pending-vaccinations',
  verifyToken,
  requireRole('master', 'admin', 'veterinarian', 'receptionist'),
  getPendingVaccinationsReport
);

export default router;