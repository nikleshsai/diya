import type { NextFunction, Request, Response } from 'express';
import * as colorService from '../services/color.service';
import * as designService from '../services/design.service';
import type {
  CreateDesignInput,
  ListDesignsQuery,
  UpdateDesignInput,
} from '../validators/design.validator';

export async function listDesigns(req: Request, res: Response, next: NextFunction) {
  try {
    const query = req.validatedQuery as ListDesignsQuery;
    const result = await designService.listDesigns(query);
    res.status(200).json({ success: true, data: result });
  } catch (err) {
    next(err);
  }
}

export async function listDesignsByCollection(req: Request, res: Response, next: NextFunction) {
  try {
    const query = {
      ...(req.validatedQuery as ListDesignsQuery),
      collection_id: String(req.params.collectionId),
    };
    const result = await designService.listDesigns(query);
    res.status(200).json({ success: true, data: result });
  } catch (err) {
    next(err);
  }
}

export async function getDesignById(req: Request, res: Response, next: NextFunction) {
  try {
    const design = await designService.getDesign(String(req.params.id));
    res.status(200).json({ success: true, data: { design } });
  } catch (err) {
    next(err);
  }
}

export async function getDesignRecolorBundle(req: Request, res: Response, next: NextFunction) {
  try {
    const [design, palette] = await Promise.all([
      designService.getDesign(String(req.params.id)),
      colorService.getActiveCustomerPalette(),
    ]);
    res.status(200).json({
      success: true,
      data: {
        design,
        assets: {
          main_image_url: design.main_image_url,
          fabric_mask_url: design.fabric_mask_url,
          embroidery_mask_url: design.embroidery_mask_url,
        },
        activePalette: palette,
      },
    });
  } catch (err) {
    next(err);
  }
}

export async function createDesign(req: Request, res: Response, next: NextFunction) {
  try {
    const design = await designService.createDesign(req.body as CreateDesignInput);
    res.status(201).json({
      success: true,
      message: 'Aari design created successfully.',
      data: { design },
    });
  } catch (err) {
    next(err);
  }
}

export async function updateDesign(req: Request, res: Response, next: NextFunction) {
  try {
    const design = await designService.updateDesign(
      String(req.params.id),
      req.body as UpdateDesignInput,
      req.adminUser?.id
    );
    res.status(200).json({
      success: true,
      message: 'Aari design updated successfully.',
      data: { design },
    });
  } catch (err) {
    next(err);
  }
}

export async function deleteDesign(req: Request, res: Response, next: NextFunction) {
  try {
    const archiveOnly = req.query.archive === 'true';
    const result = await designService.deleteOrArchiveDesign(
      String(req.params.id),
      archiveOnly,
      req.adminUser?.id
    );
    res.status(200).json({
      success: true,
      message:
        result.action === 'archived'
          ? 'Aari design archived to preserve historical order records.'
          : 'Aari design deleted successfully.',
      data: result,
    });
  } catch (err) {
    next(err);
  }
}
