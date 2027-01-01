import { Router } from 'express';
import multer from 'multer';
import * as storageController from '../controllers/storage.controller';
import { requireAdminAuth, requirePermission } from '../middleware/auth.middleware';
import { MAX_UPLOAD_SIZE_BYTES } from '../services/storage.service';

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: MAX_UPLOAD_SIZE_BYTES },
});

const storageRoutes = Router();

storageRoutes.use(requireAdminAuth);

storageRoutes.post(
  '/designs/:designId/image',
  requirePermission('designs:update'),
  upload.single('image'),
  storageController.uploadDesignImage
);

storageRoutes.post(
  '/designs/:designId/masks',
  requirePermission('designs:update'),
  upload.fields([
    { name: 'fabric_mask', maxCount: 1 },
    { name: 'embroidery_mask', maxCount: 1 },
  ]),
  storageController.uploadDesignMasks
);

storageRoutes.delete(
  '/designs/:designId/unused',
  requirePermission('designs:delete'),
  storageController.deleteUnusedObject
);

export default storageRoutes;
