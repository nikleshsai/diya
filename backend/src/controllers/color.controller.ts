import type { NextFunction, Request, Response } from 'express';
import * as colorService from '../services/color.service';
import type {
  CreateColorInput,
  ListColorsQuery,
  UpdateColorInput,
} from '../validators/color.validator';

export async function listColors(req: Request, res: Response, next: NextFunction) {
  try {
    const query = req.validatedQuery as ListColorsQuery;
    const result = await colorService.listColors(query);
    res.status(200).json({ success: true, data: result });
  } catch (err) {
    next(err);
  }
}

export async function getCustomerPalette(_req: Request, res: Response, next: NextFunction) {
  try {
    const palette = await colorService.getActiveCustomerPalette();
    res.status(200).json({ success: true, data: palette });
  } catch (err) {
    next(err);
  }
}

export async function getColorById(req: Request, res: Response, next: NextFunction) {
  try {
    const color = await colorService.getColor(String(req.params.id));
    res.status(200).json({ success: true, data: { color } });
  } catch (err) {
    next(err);
  }
}

export async function createColor(req: Request, res: Response, next: NextFunction) {
  try {
    const color = await colorService.createColor(req.body as CreateColorInput);
    res.status(201).json({
      success: true,
      message: 'Master colour shade created and available across all designs.',
      data: { color },
    });
  } catch (err) {
    next(err);
  }
}

export async function updateColor(req: Request, res: Response, next: NextFunction) {
  try {
    const color = await colorService.updateColor(
      String(req.params.id),
      req.body as UpdateColorInput
    );
    res.status(200).json({
      success: true,
      message: 'Master colour shade updated globally.',
      data: { color },
    });
  } catch (err) {
    next(err);
  }
}

export async function activateColor(req: Request, res: Response, next: NextFunction) {
  try {
    const color = await colorService.updateColor(String(req.params.id), { is_active: true });
    res.status(200).json({
      success: true,
      message: 'Colour shade activated across all designs.',
      data: { color },
    });
  } catch (err) {
    next(err);
  }
}

export async function deactivateColor(req: Request, res: Response, next: NextFunction) {
  try {
    const color = await colorService.updateColor(String(req.params.id), { is_active: false });
    res.status(200).json({
      success: true,
      message: 'Colour shade deactivated from customer palettes.',
      data: { color },
    });
  } catch (err) {
    next(err);
  }
}

export async function deleteColor(req: Request, res: Response, next: NextFunction) {
  try {
    const result = await colorService.deleteColor(String(req.params.id));
    res.status(200).json({
      success: true,
      message: 'Colour shade deleted from master library.',
      data: result,
    });
  } catch (err) {
    next(err);
  }
}
