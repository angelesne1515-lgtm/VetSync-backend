import { Router } from 'express';
import {
  login,
  logout,
  me,
  updateMe,
  changeMyPassword,
  forgotPassword,
} from '../controllers/auth.controller.js';
import { createUser } from '../controllers/users.controller.js';
import { verifyToken, requireRole } from '../middlewares/auth.middleware.js';
import { validateBody } from '../middlewares/validate.middleware.js';
import { loginLimiter, forgotPasswordLimiter } from '../middlewares/rate-limit.middleware.js';
import { invalidateCache } from '../middlewares/cache.middleware.js';
import {
  loginSchema,
  forgotPasswordSchema,
  updateProfileSchema,
  changePasswordSchema,
} from '../validators/auth.validator.js';
import { createUserSchema } from '../validators/user.validator.js';

const router = Router();

router.post('/login', loginLimiter, validateBody(loginSchema), login);
router.post('/forgot-password', forgotPasswordLimiter, validateBody(forgotPasswordSchema), forgotPassword);
router.post('/logout', verifyToken, logout);
router.get('/me', verifyToken, me);
router.patch('/me', verifyToken, validateBody(updateProfileSchema), invalidateCache('veterinarians'), updateMe);
router.patch('/me/password', verifyToken, validateBody(changePasswordSchema), changeMyPassword);
router.post(
  '/register',
  verifyToken,
  requireRole('master', 'admin'),
  validateBody(createUserSchema),
  invalidateCache('veterinarians'),
  createUser
);

export default router;
