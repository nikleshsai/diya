import { z } from 'zod';
import { COLOR_FAMILIES } from '../data/seedData';

export const colorFamilySchema = z.enum(COLOR_FAMILIES);
export const hexCodeSchema = z
  .string()
  .trim()
  .regex(/^#[0-9A-Fa-f]{6}$/, 'HEX code must be in #RRGGBB format.')
  .transform((val) => val.toUpperCase());

export const createColorSchema = z.object({
  name: z.string().trim().min(2, 'Colour name must be at least 2 characters.').max(80),
  hex_code: hexCodeSchema,
  family: colorFamilySchema,
  is_active: z.boolean().default(true),
  display_order: z.number().int().min(0).default(0),
});

export const updateColorSchema = z
  .object({
    name: z.string().trim().min(2).max(80).optional(),
    hex_code: hexCodeSchema.optional(),
    family: colorFamilySchema.optional(),
    is_active: z.boolean().optional(),
    display_order: z.number().int().min(0).optional(),
  })
  .refine((obj) => Object.keys(obj).length > 0, {
    message: 'At least one colour field must be provided.',
  });

export const listColorsQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(200).default(100),
  family: colorFamilySchema.optional(),
  search: z.string().trim().optional(),
  is_active: z
    .enum(['true', 'false'])
    .transform((v) => v === 'true')
    .optional(),
  includeInactive: z.coerce.boolean().optional().default(false),
});

export type CreateColorInput = z.infer<typeof createColorSchema>;
export type UpdateColorInput = z.infer<typeof updateColorSchema>;
export type ListColorsQuery = z.infer<typeof listColorsQuerySchema>;
