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
import { cacheResponse } from '../middlewares/cache.middleware.js';

const router = Router();
const cache = cacheResponse('reports', 60);

router.use(verifyToken);

router.get('/top-services', requireRole(...ALL_ROLES), validateQuery(topServicesQuerySchema), cache, getTopServicesReport);
router.get('/income', requireRole('master', 'admin'), validateQuery(incomeQuerySchema), cache, getIncomeReport);
router.get(
  '/pending-vaccinations',
  requireRole(...ALL_ROLES),
  validateQuery(pendingVaccinationsQuerySchema),
  cache,
  getPendingVaccinationsReport
);

export default router;
