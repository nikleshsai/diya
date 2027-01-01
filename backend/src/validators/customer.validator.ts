import { z } from 'zod';

export function normalizePhone(raw: string): string {
  return raw.replace(/[\s\-()]/g, '');
}

export const phoneSchema = z
  .string()
  .trim()
  .transform(normalizePhone)
  .refine((val) => /^\+?\d{10,15}$/.test(val), {
    message: 'Phone number must contain 10 to 15 digits.',
  });

export const createCustomerSchema = z.object({
  full_name: z.string().trim().min(2, 'Customer name is required.').max(120),
  phone: phoneSchema,
  email: z
    .string()
    .trim()
    .email('Invalid email address.')
    .optional()
    .or(z.literal('').transform(() => undefined)),
  address: z.string().trim().max(500).optional(),
});

export const updateCustomerSchema = z
  .object({
    full_name: z.string().trim().min(2).max(120).optional(),
    phone: phoneSchema.optional(),
    email: z
      .string()
      .trim()
      .email('Invalid email address.')
      .optional()
      .nullable(),
    address: z.string().trim().max(500).optional().nullable(),
  })
  .refine((obj) => Object.keys(obj).length > 0, {
    message: 'At least one customer field must be provided.',
  });

export const listCustomersQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
  search: z.string().trim().optional(),
});

export type CreateCustomerInput = z.infer<typeof createCustomerSchema>;
export type UpdateCustomerInput = z.infer<typeof updateCustomerSchema>;
export type ListCustomersQuery = z.infer<typeof listCustomersQuerySchema>;
