import { AppError } from '../middleware/error.middleware';
import * as collectionRepo from '../repositories/collection.repository';
import * as designRepo from '../repositories/design.repository';
import type {
  CreateDesignInput,
  ListDesignsQuery,
  UpdateDesignInput,
} from '../validators/design.validator';

export async function listDesigns(query: ListDesignsQuery) {
  return designRepo.findAllDesigns(query);
}

export async function getDesign(id: string) {
  const design = await designRepo.findDesignById(id);
  if (!design) throw new AppError('Design not found.', 404, 'DESIGN_NOT_FOUND');
  return design;
}

export async function createDesign(input: CreateDesignInput) {
  const collection = await collectionRepo.findCollectionById(input.collection_id);
  if (!collection) {
    throw new AppError('Target collection does not exist.', 400, 'INVALID_COLLECTION');
  }
  return designRepo.insertDesign(input);
}

export async function updateDesign(
  id: string,
  input: UpdateDesignInput,
  adminUserId?: string
) {
  const existing = await designRepo.findDesignById(id);
  if (!existing) throw new AppError('Design not found.', 404, 'DESIGN_NOT_FOUND');

  if (input.collection_id) {
    const collection = await collectionRepo.findCollectionById(input.collection_id);
    if (!collection) {
      throw new AppError('Target collection does not exist.', 400, 'INVALID_COLLECTION');
    }
  }

  const { change_reason, ...fieldsToUpdate } = input;
  const updated = await designRepo.updateDesignById(id, fieldsToUpdate);
  if (!updated) throw new AppError('Design not found.', 404, 'DESIGN_NOT_FOUND');

  const historyEntries: Array<{
    design_id: string;
    field_name: string;
    previous_value: string | null;
    new_value: string;
    change_reason?: string;
    changed_by?: string;
  }> = [];

  const trackedFields: Array<keyof typeof fieldsToUpdate> = [
    'price_inr',
    'minimum_work_duration',
    'availability_status',
    'collection_id',
  ];

  for (const field of trackedFields) {
    const nextVal = fieldsToUpdate[field];
    if (nextVal !== undefined && String(existing[field]) !== String(nextVal)) {
      historyEntries.push({
        design_id: id,
        field_name: field,
        previous_value: String(existing[field]),
        new_value: String(nextVal),
        change_reason,
        changed_by: adminUserId,
      });
    }
  }

  await designRepo.insertDesignChangeHistory(historyEntries);
  return updated;
}

export async function deleteOrArchiveDesign(
  id: string,
  archiveOnly: boolean,
  adminUserId?: string
) {
  const existing = await designRepo.findDesignById(id);
  if (!existing) throw new AppError('Design not found.', 404, 'DESIGN_NOT_FOUND');

  const orderRefs = await designRepo.countOrderItemsForDesign(id);
  if (archiveOnly || orderRefs > 0) {
    const archived = await designRepo.updateDesignById(id, {
      availability_status: 'archived',
    });
    await designRepo.insertDesignChangeHistory([
      {
        design_id: id,
        field_name: 'availability_status',
        previous_value: existing.availability_status,
        new_value: 'archived',
        change_reason:
          orderRefs > 0
            ? 'Archived instead of hard-deleted to preserve order history.'
            : 'Archived by admin.',
        changed_by: adminUserId,
      },
    ]);
    return { action: 'archived' as const, design: archived };
  }

  await designRepo.deleteDesignById(id);
  return { action: 'deleted' as const, id };
}
