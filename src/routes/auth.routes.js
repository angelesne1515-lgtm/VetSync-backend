import { Router } from 'express';
import { login, me } from '../controllers/auth.controller.js';
import { createUser } from '../controllers/users.controller.js';
import { verifyToken, requireRole } from '../middlewares/auth.middleware.js';
import { validateBody } from '../middlewares/validate.middleware.js';
import { loginSchema } from '../validators/auth.validator.js';
import { createUserSchema } from '../validators/user.validator.js';

const router = Router();

router.post('/login', validateBody(loginSchema), login);
router.get('/me', verifyToken, me);
router.post(
  '/register',
  verifyToken,
  requireRole('master', 'admin'),
  validateBody(createUserSchema),
  createUser
);

export default router;
