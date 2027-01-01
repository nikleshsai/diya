import { Router } from 'express';
import * as colorController from '../controllers/color.controller';
import { requireAdminAuth, requirePermission } from '../middleware/auth.middleware';
import { validateBody, validateQuery } from '../middleware/validate.middleware';
import {
  createColorSchema,
  listColorsQuerySchema,
  updateColorSchema,
} from '../validators/color.validator';

const colorRoutes = Router();

colorRoutes.get('/', validateQuery(listColorsQuerySchema), colorController.listColors);
colorRoutes.get('/palette', colorController.getCustomerPalette);
colorRoutes.get('/:id', colorController.getColorById);

colorRoutes.post(
  '/',
  requireAdminAuth,
  requirePermission('colors:create'),
  validateBody(createColorSchema),
  colorController.createColor
);

colorRoutes.patch(
  '/:id',
  requireAdminAuth,
  requirePermission('colors:update'),
  validateBody(updateColorSchema),
  colorController.updateColor
);

colorRoutes.patch(
  '/:id/activate',
  requireAdminAuth,
  requirePermission('colors:update'),
  colorController.activateColor
);

colorRoutes.patch(
  '/:id/deactivate',
  requireAdminAuth,
  requirePermission('colors:update'),
  colorController.deactivateColor
);

colorRoutes.delete(
  '/:id',
  requireAdminAuth,
  requirePermission('colors:delete'),
  colorController.deleteColor
);

export default colorRoutes;
