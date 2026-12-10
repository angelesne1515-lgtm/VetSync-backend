import { Router } from 'express';
import { getVeterinarians } from '../controllers/veterinarians.controller.js';
import { verifyToken, requireRole, ALL_ROLES } from '../middlewares/auth.middleware.js';
import { cacheResponse } from '../middlewares/cache.middleware.js';

const router = Router();

router.get('/', verifyToken, requireRole(...ALL_ROLES), cacheResponse('veterinarians', 300), getVeterinarians);

export default router;
