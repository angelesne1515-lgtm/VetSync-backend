import { Router } from 'express';
import { getRoles } from '../controllers/roles.controller.js';
import { verifyToken, requireRole } from '../middlewares/auth.middleware.js';
import { cacheResponse } from '../middlewares/cache.middleware.js';

const router = Router();

router.get('/', verifyToken, requireRole('master', 'admin'), cacheResponse('roles', 3600), getRoles);

export default router;
