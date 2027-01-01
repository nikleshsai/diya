import { z } from 'zod';

export const collectionStatusSchema = z.enum(['active', 'inactive', 'archived']);

export const createCollectionSchema = z.object({
  collection_code: z
    .string()
    .trim()
    .min(2, 'Collection code must be at least 2 characters.')
    .max(30)
    .toUpperCase(),
  name: z.string().trim().min(2, 'Collection name must be at least 2 characters.').max(100),
  description: z.string().trim().max(1000).default(''),
  range_label: z.string().trim().max(60).optional(),
  display_order: z.number().int().min(0).default(0),
  status: collectionStatusSchema.default('active'),
});

export const updateCollectionSchema = z
  .object({
    collection_code: z.string().trim().min(2).max(30).toUpperCase().optional(),
    name: z.string().trim().min(2).max(100).optional(),
    description: z.string().trim().max(1000).optional(),
    range_label: z.string().trim().max(60).optional(),
    display_order: z.number().int().min(0).optional(),
    status: collectionStatusSchema.optional(),
  })
  .refine((obj) => Object.keys(obj).length > 0, {
    message: 'At least one field must be provided to update.',
  });

export const updateCollectionOrderSchema = z.object({
  display_order: z.number().int().min(0),
});

export const updateCollectionStatusSchema = z.object({
  status: collectionStatusSchema,
});

export const listCollectionsQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
  status: collectionStatusSchema.optional(),
  includeInactive: z.coerce.boolean().optional().default(false),
});

export type CreateCollectionInput = z.infer<typeof createCollectionSchema>;
export type UpdateCollectionInput = z.infer<typeof updateCollectionSchema>;
export type ListCollectionsQuery = z.infer<typeof listCollectionsQuerySchema>;
