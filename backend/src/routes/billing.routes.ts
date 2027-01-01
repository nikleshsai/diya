import { Router } from 'express';
import * as billingController from '../controllers/billing.controller';
import { requireAdminAuth, requirePermission } from '../middleware/auth.middleware';
import { validateBody, validateQuery } from '../middleware/validate.middleware';
import { listInvoicesQuerySchema, recordPaymentSchema } from '../validators/billing.validator';

const billingRoutes = Router();

billingRoutes.use(requireAdminAuth);

billingRoutes.get(
  '/invoices',
  requirePermission('orders:read'),
  validateQuery(listInvoicesQuerySchema),
  billingController.listInvoices
);
billingRoutes.get(
  '/invoices/order/:orderId',
  requirePermission('orders:read'),
  billingController.getInvoiceByOrderId
);
billingRoutes.get(
  '/invoices/:id',
  requirePermission('orders:read'),
  billingController.getInvoiceById
);
billingRoutes.post(
  '/invoices/:id/payments',
  requirePermission('orders:update'),
  validateBody(recordPaymentSchema),
  billingController.recordPayment
);

export default billingRoutes;
