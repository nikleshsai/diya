import { Router } from 'express';
import * as tallyController from '../controllers/tally.controller';
import { requireAdminAuth, requirePermission } from '../middleware/auth.middleware';

const tallyRoutes = Router();

tallyRoutes.use(requireAdminAuth);

tallyRoutes.get('/status', requirePermission('orders:read'), tallyController.getTallyStatus);
tallyRoutes.get(
  '/xml/:orderId',
  requirePermission('orders:read'),
  tallyController.exportOrderTallyXml
);
tallyRoutes.post(
  '/sync/:orderId',
  requirePermission('orders:update'),
  tallyController.syncOrderToTally
);

export default tallyRoutes;
