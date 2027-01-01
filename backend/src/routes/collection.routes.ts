import { Router } from 'express';
import * as collectionController from '../controllers/collection.controller';
import { requireAdminAuth, requirePermission } from '../middleware/auth.middleware';
import { validateBody, validateQuery } from '../middleware/validate.middleware';
import {
  createCollectionSchema,
  listCollectionsQuerySchema,
  updateCollectionOrderSchema,
  updateCollectionSchema,
  updateCollectionStatusSchema,
} from '../validators/collection.validator';

const collectionRoutes = Router();

collectionRoutes.get(
  '/',
  validateQuery(listCollectionsQuerySchema),
  collectionController.listCollections
);
collectionRoutes.get('/:id', collectionController.getCollectionById);

collectionRoutes.post(
  '/',
  requireAdminAuth,
  requirePermission('collections:create'),
  validateBody(createCollectionSchema),
  collectionController.createCollection
);

collectionRoutes.patch(
  '/:id',
  requireAdminAuth,
  requirePermission('collections:update'),
  validateBody(updateCollectionSchema),
  collectionController.updateCollection
);

collectionRoutes.patch(
  '/:id/order',
  requireAdminAuth,
  requirePermission('collections:update'),
  validateBody(updateCollectionOrderSchema),
  collectionController.updateCollection
);

collectionRoutes.patch(
  '/:id/status',
  requireAdminAuth,
  requirePermission('collections:update'),
  validateBody(updateCollectionStatusSchema),
  collectionController.updateCollection
);

collectionRoutes.delete(
  '/:id',
  requireAdminAuth,
  requirePermission('collections:delete'),
  collectionController.deleteCollection
);

export default collectionRoutes;
