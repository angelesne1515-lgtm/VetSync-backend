import { Router } from 'express';
import { getVeterinarians } from '../controllers/veterinarians.controller.js';
import { verifyToken, requireRole, ALL_ROLES } from '../middlewares/auth.middleware.js';

const router = Router();

router.get('/', verifyToken, requireRole(...ALL_ROLES), getVeterinarians);

export default router;
