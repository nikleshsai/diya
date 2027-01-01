import { z } from 'zod';
import { createCustomerSchema } from './customer.validator';

export const orderStatusSchema = z.enum([
  'pending',
  'confirmed',
  'in_progress',
  'completed',
  'cancelled',
]);

export const productionStatusSchema = z.enum([
  'queued',
  'in_progress',
  'completed',
  'on_hold',
]);

export const createOrderItemSchema = z.object({
  design_id: z.string().uuid('Valid design_id UUID is required.'),
  color_id: z.string().uuid('Valid color_id UUID is required.'),
  quantity: z.number().int().min(1).max(20).default(1),
});

export const createOrderSchema = z.object({
  customer: createCustomerSchema,
  items: z.array(createOrderItemSchema).min(1, 'At least one design item is required.').max(20),
  notes: z.string().trim().max(1000).default(''),
  idempotency_key: z.string().trim().min(6).max(100).optional(),
});

export const updateOrderStatusSchema = z.object({
  status: orderStatusSchema,
  change_reason: z.string().trim().max(300).optional(),
});

export const updateOrderDueDateSchema = z.object({
  current_expected_completion_date: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, 'Date must be in YYYY-MM-DD format.'),
  change_reason: z.string().trim().max(300).optional(),
});

export const updateOrderAdjustmentSchema = z.object({
  adjustment_inr: z.number().min(-50000).max(100000),
  change_reason: z.string().trim().max(300).optional(),
});

export const updateProductionStatusSchema = z.object({
  production_status: productionStatusSchema,
  notes: z.string().trim().max(300).optional(),
});

export const updateOrderNotesSchema = z.object({
  notes: z.string().trim().max(1000),
  change_reason: z.string().trim().max(300).optional(),
});

export const listOrdersQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
  status: orderStatusSchema.optional(),
  search: z.string().trim().optional(),
});

export type CreateOrderInput = z.infer<typeof createOrderSchema>;
export type ListOrdersQuery = z.infer<typeof listOrdersQuerySchema>;
