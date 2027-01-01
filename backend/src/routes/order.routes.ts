import { Router } from 'express';
import * as orderController from '../controllers/order.controller';
import { requireAdminAuth, requirePermission } from '../middleware/auth.middleware';
import { validateBody, validateQuery } from '../middleware/validate.middleware';
import {
  createOrderSchema,
  listOrdersQuerySchema,
  updateOrderAdjustmentSchema,
  updateOrderDueDateSchema,
  updateOrderNotesSchema,
  updateOrderStatusSchema,
  updateProductionStatusSchema,
} from '../validators/order.validator';

const orderRoutes = Router();

// Customer order submission & non-PII artisan QR lookup (public storefront / kiosk)
orderRoutes.post('/', validateBody(createOrderSchema), orderController.createOrder);
orderRoutes.get('/production-queue', orderController.getProductionQueue);
orderRoutes.get('/artisan/:orderRef', orderController.getArtisanOrderByRef);

// Protected admin order & production management endpoints
orderRoutes.get(
  '/',
  requireAdminAuth,
  requirePermission('orders:read'),
  validateQuery(listOrdersQuerySchema),
  orderController.listOrders
);
orderRoutes.get(
  '/:id',
  requireAdminAuth,
  requirePermission('orders:read'),
  orderController.getOrderById
);
orderRoutes.patch(
  '/:id/status',
  requireAdminAuth,
  requirePermission('orders:update'),
  validateBody(updateOrderStatusSchema),
  orderController.updateOrderStatus
);
orderRoutes.patch(
  '/:id/due-date',
  requireAdminAuth,
  requirePermission('orders:update'),
  validateBody(updateOrderDueDateSchema),
  orderController.updateOrderDueDate
);
orderRoutes.patch(
  '/:id/adjustment',
  requireAdminAuth,
  requirePermission('orders:update'),
  validateBody(updateOrderAdjustmentSchema),
  orderController.updateOrderAdjustment
);
orderRoutes.patch(
  '/:id/production-status',
  requireAdminAuth,
  requirePermission('production:update'),
  validateBody(updateProductionStatusSchema),
  orderController.updateProductionStatus
);
orderRoutes.patch(
  '/:id/notes',
  requireAdminAuth,
  requirePermission('orders:update'),
  validateBody(updateOrderNotesSchema),
  orderController.updateOrderNotes
);
orderRoutes.get(
  '/:id/history',
  requireAdminAuth,
  requirePermission('orders:read'),
  orderController.getOrderHistory
);

export default orderRoutes;
