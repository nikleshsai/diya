import { Router } from 'express';
import * as customerController from '../controllers/customer.controller';
import { requireAdminAuth, requirePermission } from '../middleware/auth.middleware';
import { validateBody, validateQuery } from '../middleware/validate.middleware';
import {
  createCustomerSchema,
  listCustomersQuerySchema,
  updateCustomerSchema,
} from '../validators/customer.validator';

const customerRoutes = Router();

// All customer endpoints are strictly protected for authorised admin roles
customerRoutes.use(requireAdminAuth);

customerRoutes.get(
  '/',
  requirePermission('customers:read'),
  validateQuery(listCustomersQuerySchema),
  customerController.listCustomers
);
customerRoutes.get(
  '/:id',
  requirePermission('customers:read'),
  customerController.getCustomerById
);
customerRoutes.get(
  '/:id/orders',
  requirePermission('customers:read'),
  customerController.getCustomerOrders
);
customerRoutes.post(
  '/',
  requirePermission('customers:create'),
  validateBody(createCustomerSchema),
  customerController.createOrIdentifyCustomer
);
customerRoutes.patch(
  '/:id',
  requirePermission('customers:update'),
  validateBody(updateCustomerSchema),
  customerController.updateCustomer
);

export default customerRoutes;
