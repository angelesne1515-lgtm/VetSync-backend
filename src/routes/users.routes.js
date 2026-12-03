import { Router } from 'express';
import { getUsers, getUserById, createUser, updateUser, deleteUser } from '../controllers/users.controller.js';
import { verifyToken, requireRole } from '../middlewares/auth.middleware.js';
import { validateBody, validateParams } from '../middlewares/validate.middleware.js';
import { createUserSchema, updateUserSchema } from '../validators/user.validator.js';
import { idParamSchema } from '../validators/common.validator.js';

const router = Router();

router.use(verifyToken, requireRole('master', 'admin'));

router.get('/', getUsers);
router.get('/:id', validateParams(idParamSchema), getUserById);
router.post('/', validateBody(createUserSchema), createUser);
router.patch('/:id', validateParams(idParamSchema), validateBody(updateUserSchema), updateUser);
router.delete('/:id', validateParams(idParamSchema), deleteUser);

export default router;
