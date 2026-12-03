import { Router } from 'express';
import { login, me } from '../controllers/auth.controller.js';
import { verifyToken } from '../middlewares/auth.middleware.js';
import { validateBody } from '../middlewares/validate.middleware.js';
import { loginSchema } from '../validators/auth.validator.js';

const router = Router();

router.post('/login', validateBody(loginSchema), login);
router.get('/me', verifyToken, me);

export default router;
