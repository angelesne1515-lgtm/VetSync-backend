import { Router } from 'express';
import {
  getTopServicesReport,
  getIncomeReport,
  getPendingVaccinationsReport,
} from '../controllers/reports.controller.js';
import { verifyToken, requireRole, ALL_ROLES } from '../middlewares/auth.middleware.js';
import { validateQuery } from '../middlewares/validate.middleware.js';
import {
  topServicesQuerySchema,
  incomeQuerySchema,
  pendingVaccinationsQuerySchema,
} from '../validators/report.validator.js';

const router = Router();

router.use(verifyToken);

router.get('/top-services', requireRole(...ALL_ROLES), validateQuery(topServicesQuerySchema), getTopServicesReport);
router.get('/income', requireRole('master', 'admin'), validateQuery(incomeQuerySchema), getIncomeReport);
router.get(
  '/pending-vaccinations',
  requireRole(...ALL_ROLES),
  validateQuery(pendingVaccinationsQuerySchema),
  getPendingVaccinationsReport
);

export default router;
