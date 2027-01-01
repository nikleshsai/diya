import { z } from 'zod';

export const paymentMethodSchema = z.enum(['cash', 'upi', 'card', 'bank_transfer']);

export const recordPaymentSchema = z.object({
  amount_inr: z.number().positive('Payment amount must be greater than 0.'),
  payment_method: paymentMethodSchema,
  reference_number: z.string().trim().max(100).optional(),
  notes: z.string().trim().max(300).optional(),
});

export const listInvoicesQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
  payment_status: z.enum(['unpaid', 'partial', 'paid', 'refunded']).optional(),
});

export type RecordPaymentInput = z.infer<typeof recordPaymentSchema>;
export type ListInvoicesQuery = z.infer<typeof listInvoicesQuerySchema>;
