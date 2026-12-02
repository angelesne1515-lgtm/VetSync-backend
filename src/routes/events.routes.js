import { Router } from 'express';
import { subscribe } from '../sse/events.js';
import { verifyTokenForStream, requireRole, ALL_ROLES } from '../middlewares/auth.middleware.js';

const router = Router();

router.get('/', verifyTokenForStream, requireRole(...ALL_ROLES), subscribe);

export default router;
