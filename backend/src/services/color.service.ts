import { COLOR_FAMILIES } from '../data/seedData';
import { AppError } from '../middleware/error.middleware';
import * as colorRepo from '../repositories/color.repository';
import type {
  CreateColorInput,
  ListColorsQuery,
  UpdateColorInput,
} from '../validators/color.validator';

export async function listColors(query: ListColorsQuery) {
  return colorRepo.findAllColors(query);
}

export async function getActiveCustomerPalette() {
  const result = await colorRepo.findAllColors({
    page: 1,
    limit: 200,
    includeInactive: false,
  });

  const families = COLOR_FAMILIES.map((family) => ({
    family,
    shades: result.items.filter((c) => c.family === family),
  })).filter((g) => g.shades.length > 0);

  return {
    totalActiveShades: result.items.length,
    shades: result.items,
    families,
  };
}

export async function getColor(id: string) {
  const color = await colorRepo.findColorById(id);
  if (!color) throw new AppError('Colour shade not found.', 404, 'COLOR_NOT_FOUND');
  return color;
}

export async function createColor(input: CreateColorInput) {
  return colorRepo.insertColor(input);
}

export async function updateColor(id: string, input: UpdateColorInput) {
  const updated = await colorRepo.updateColorById(id, input);
  if (!updated) throw new AppError('Colour shade not found.', 404, 'COLOR_NOT_FOUND');
  return updated;
}

export async function deleteColor(id: string) {
  const existing = await colorRepo.findColorById(id);
  if (!existing) throw new AppError('Colour shade not found.', 404, 'COLOR_NOT_FOUND');

  const refs = await colorRepo.countOrderReferencesForColor(id);
  if (refs > 0) {
    throw new AppError(
      `Cannot delete colour '${existing.name}' because it is referenced by ${refs} order item(s). Deactivate it instead.`,
      409,
      'COLOR_REFERENCED_IN_ORDERS'
    );
  }

  await colorRepo.deleteColorById(id);
  return { id };
}
