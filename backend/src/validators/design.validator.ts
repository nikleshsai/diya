import { z } from 'zod';

export const designAvailabilitySchema = z.enum(['available', 'paused', 'draft', 'archived']);

export const createDesignSchema = z.object({
  design_number: z.string().trim().min(1, 'Design number is required.').max(30),
  name: z.string().trim().min(2, 'Design name is required.').max(150),
  description: z.string().trim().max(2000).default(''),
  collection_id: z.string().uuid('Valid collection_id UUID is required.'),
  main_image_url: z.string().trim().min(1, 'Main image URL is required.'),
  fabric_mask_url: z.string().trim().optional().nullable(),
  embroidery_mask_url: z.string().trim().optional().nullable(),
  minimum_work_duration: z.number().int().min(1).max(90),
  price_inr: z.number().nonnegative(),
  availability_status: designAvailabilitySchema.default('available'),
});

export const updateDesignSchema = z
  .object({
    design_number: z.string().trim().min(1).max(30).optional(),
    name: z.string().trim().min(2).max(150).optional(),
    description: z.string().trim().max(2000).optional(),
    collection_id: z.string().uuid().optional(),
    main_image_url: z.string().trim().min(1).optional(),
    fabric_mask_url: z.string().trim().optional().nullable(),
    embroidery_mask_url: z.string().trim().optional().nullable(),
    minimum_work_duration: z.number().int().min(1).max(90).optional(),
    price_inr: z.number().nonnegative().optional(),
    availability_status: designAvailabilitySchema.optional(),
    change_reason: z.string().trim().max(300).optional(),
  })
  .refine((obj) => Object.keys(obj).some((k) => k !== 'change_reason'), {
    message: 'At least one design field must be provided.',
  });

export const updateDesignPriceSchema = z.object({
  price_inr: z.number().nonnegative(),
  change_reason: z.string().trim().max(300).optional(),
});

export const updateDesignDurationSchema = z.object({
  minimum_work_duration: z.number().int().min(1).max(90),
  change_reason: z.string().trim().max(300).optional(),
});

export const updateDesignAvailabilitySchema = z.object({
  availability_status: designAvailabilitySchema,
  change_reason: z.string().trim().max(300).optional(),
});

export const listDesignsQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
  collection_id: z.string().uuid().optional(),
  availability_status: designAvailabilitySchema.optional(),
  search: z.string().trim().optional(),
  includeUnavailable: z.coerce.boolean().optional().default(false),
});

export type CreateDesignInput = z.infer<typeof createDesignSchema>;
export type UpdateDesignInput = z.infer<typeof updateDesignSchema>;
export type ListDesignsQuery = z.infer<typeof listDesignsQuerySchema>;
