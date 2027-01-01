import { Router } from 'express';
import * as authController from '../controllers/auth.controller';
import { requireAdminAuth } from '../middleware/auth.middleware';
import { validateBody } from '../middleware/validate.middleware';
import { loginSchema } from '../validators/auth.validator';

const authRoutes = Router();

authRoutes.post('/login', validateBody(loginSchema), authController.login);
authRoutes.post('/logout', requireAdminAuth, authController.logout);
authRoutes.get('/me', requireAdminAuth, authController.getMe);

export default authRoutes;
