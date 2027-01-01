import { Router } from 'express';
import * as designController from '../controllers/design.controller';
import { requireAdminAuth, requirePermission } from '../middleware/auth.middleware';
import { validateBody, validateQuery } from '../middleware/validate.middleware';
import {
  createDesignSchema,
  listDesignsQuerySchema,
  updateDesignAvailabilitySchema,
  updateDesignDurationSchema,
  updateDesignPriceSchema,
  updateDesignSchema,
} from '../validators/design.validator';

const designRoutes = Router();

designRoutes.get('/', validateQuery(listDesignsQuerySchema), designController.listDesigns);
designRoutes.get(
  '/collection/:collectionId',
  validateQuery(listDesignsQuerySchema),
  designController.listDesignsByCollection
);
designRoutes.get('/:id/recolor-bundle', designController.getDesignRecolorBundle);
designRoutes.get('/:id', designController.getDesignById);

designRoutes.post(
  '/',
  requireAdminAuth,
  requirePermission('designs:create'),
  validateBody(createDesignSchema),
  designController.createDesign
);

designRoutes.patch(
  '/:id',
  requireAdminAuth,
  requirePermission('designs:update'),
  validateBody(updateDesignSchema),
  designController.updateDesign
);

designRoutes.patch(
  '/:id/price',
  requireAdminAuth,
  requirePermission('designs:update'),
  validateBody(updateDesignPriceSchema),
  designController.updateDesign
);

designRoutes.patch(
  '/:id/duration',
  requireAdminAuth,
  requirePermission('designs:update'),
  validateBody(updateDesignDurationSchema),
  designController.updateDesign
);

designRoutes.patch(
  '/:id/availability',
  requireAdminAuth,
  requirePermission('designs:update'),
  validateBody(updateDesignAvailabilitySchema),
  designController.updateDesign
);

designRoutes.delete(
  '/:id',
  requireAdminAuth,
  requirePermission('designs:delete'),
  designController.deleteDesign
);

export default designRoutes;
