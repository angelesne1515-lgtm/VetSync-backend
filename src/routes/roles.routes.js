import { Router } from 'express';
import { getRoles } from '../controllers/roles.controller.js';
import { verifyToken, requireRole } from '../middlewares/auth.middleware.js';

const router = Router();

router.get('/', verifyToken, requireRole('master', 'admin'), getRoles);

export default router;
