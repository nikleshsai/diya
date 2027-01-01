import type { NextFunction, Request, Response } from 'express';
import { AppError } from '../middleware/error.middleware';
import * as storageService from '../services/storage.service';

export async function uploadDesignImage(req: Request, res: Response, next: NextFunction) {
  try {
    if (!req.file) {
      throw new AppError('Image file is required under field "image".', 400, 'FILE_REQUIRED');
    }
    const result = await storageService.uploadOrReplaceDesignMainImage(
      String(req.params.designId),
      req.file,
      req.adminUser?.id
    );
    res.status(200).json({
      success: true,
      message: 'Design image uploaded successfully.',
      data: result,
    });
  } catch (err) {
    next(err);
  }
}

export async function uploadDesignMasks(req: Request, res: Response, next: NextFunction) {
  try {
    const files = (req.files ?? {}) as Record<string, Express.Multer.File[]>;
    const result = await storageService.uploadDesignMasks(
      String(req.params.designId),
      {
        fabricMask: files.fabric_mask?.[0],
        embroideryMask: files.embroidery_mask?.[0],
      },
      req.adminUser?.id
    );
    res.status(200).json({
      success: true,
      message: 'Design segmentation masks uploaded successfully.',
      data: result,
    });
  } catch (err) {
    next(err);
  }
}

export async function deleteUnusedObject(req: Request, res: Response, next: NextFunction) {
  try {
    const storagePath = String((req.body as { path?: string })?.path ?? '').trim();
    if (!storagePath) {
      throw new AppError('Storage object "path" is required.', 400, 'VALIDATION_ERROR');
    }
    const result = await storageService.deleteUnusedStorageObject(
      String(req.params.designId),
      storagePath
    );
    res.status(200).json({
      success: true,
      message: 'Unused storage object removed.',
      data: result,
    });
  } catch (err) {
    next(err);
  }
}
