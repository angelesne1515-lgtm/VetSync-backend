import { Router } from 'express';
import { getUsers, getUserById, createUser, updateUser } from '../controllers/users.controller.js';
import { verifyToken, requireRole } from '../middlewares/auth.middleware.js';
import { validateBody, validateParams } from '../middlewares/validate.middleware.js';
import { createUserSchema, updateUserSchema } from '../validators/user.validator.js';
import { idParamSchema } from '../validators/common.validator.js';
import { invalidateCache } from '../middlewares/cache.middleware.js';

const router = Router();
const refresh = invalidateCache('veterinarians');

router.use(verifyToken, requireRole('master', 'admin'));

router.get('/', getUsers);
router.get('/:id', validateParams(idParamSchema), getUserById);
router.post('/', validateBody(createUserSchema), refresh, createUser);
router.patch('/:id', validateParams(idParamSchema), validateBody(updateUserSchema), refresh, updateUser);

export default router;
