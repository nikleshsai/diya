import { AppError } from '../middleware/error.middleware';
import * as collectionRepo from '../repositories/collection.repository';
import type {
  CreateCollectionInput,
  ListCollectionsQuery,
  UpdateCollectionInput,
} from '../validators/collection.validator';

export async function listCollections(query: ListCollectionsQuery) {
  return collectionRepo.findAllCollections(query);
}

export async function getCollection(id: string) {
  const col = await collectionRepo.findCollectionById(id);
  if (!col) throw new AppError('Collection not found.', 404, 'COLLECTION_NOT_FOUND');
  return col;
}

export async function createCollection(input: CreateCollectionInput) {
  return collectionRepo.insertCollection(input);
}

export async function updateCollection(id: string, input: UpdateCollectionInput) {
  const updated = await collectionRepo.updateCollectionById(id, input);
  if (!updated) throw new AppError('Collection not found.', 404, 'COLLECTION_NOT_FOUND');
  return updated;
}

export async function deleteOrArchiveCollection(id: string, archiveOnly: boolean) {
  const existing = await collectionRepo.findCollectionById(id);
  if (!existing) throw new AppError('Collection not found.', 404, 'COLLECTION_NOT_FOUND');

  if (archiveOnly) {
    const archived = await collectionRepo.updateCollectionById(id, { status: 'archived' });
    return { action: 'archived' as const, collection: archived };
  }

  const dependentDesigns = await collectionRepo.countDesignsInCollection(id);
  if (dependentDesigns > 0) {
    throw new AppError(
      `Cannot delete collection because ${dependentDesigns} design(s) depend on it. Archive it instead.`,
      409,
      'COLLECTION_HAS_DESIGNS'
    );
  }

  await collectionRepo.deleteCollectionById(id);
  return { action: 'deleted' as const, id };
}
