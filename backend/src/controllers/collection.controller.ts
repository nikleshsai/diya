import type { NextFunction, Request, Response } from 'express';
import * as collectionService from '../services/collection.service';
import type {
  CreateCollectionInput,
  ListCollectionsQuery,
  UpdateCollectionInput,
} from '../validators/collection.validator';

export async function listCollections(req: Request, res: Response, next: NextFunction) {
  try {
    const query = req.validatedQuery as ListCollectionsQuery;
    const result = await collectionService.listCollections(query);
    res.status(200).json({ success: true, data: result });
  } catch (err) {
    next(err);
  }
}

export async function getCollectionById(req: Request, res: Response, next: NextFunction) {
  try {
    const collection = await collectionService.getCollection(String(req.params.id));
    res.status(200).json({ success: true, data: { collection } });
  } catch (err) {
    next(err);
  }
}

export async function createCollection(req: Request, res: Response, next: NextFunction) {
  try {
    const collection = await collectionService.createCollection(req.body as CreateCollectionInput);
    res.status(201).json({
      success: true,
      message: 'Collection created successfully.',
      data: { collection },
    });
  } catch (err) {
    next(err);
  }
}

export async function updateCollection(req: Request, res: Response, next: NextFunction) {
  try {
    const collection = await collectionService.updateCollection(
      String(req.params.id),
      req.body as UpdateCollectionInput
    );
    res.status(200).json({
      success: true,
      message: 'Collection updated successfully.',
      data: { collection },
    });
  } catch (err) {
    next(err);
  }
}

export async function deleteCollection(req: Request, res: Response, next: NextFunction) {
  try {
    const archiveOnly = req.query.archive === 'true';
    const result = await collectionService.deleteOrArchiveCollection(
      String(req.params.id),
      archiveOnly
    );
    res.status(200).json({
      success: true,
      message:
        result.action === 'archived'
          ? 'Collection archived successfully.'
          : 'Collection deleted successfully.',
      data: result,
    });
  } catch (err) {
    next(err);
  }
}
