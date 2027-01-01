import type { NextFunction, Request, Response } from 'express';
import * as orderService from '../services/order.service';
import type { CreateOrderInput, ListOrdersQuery } from '../validators/order.validator';

export async function createOrder(req: Request, res: Response, next: NextFunction) {
  try {
    const result = await orderService.createCustomerOrder(req.body as CreateOrderInput);
    res.status(201).json({
      success: true,
      message: 'Order placed successfully.',
      data: result,
    });
  } catch (err) {
    next(err);
  }
}

export async function listOrders(req: Request, res: Response, next: NextFunction) {
  try {
    const result = await orderService.listOrders(req.validatedQuery as ListOrdersQuery);
    res.status(200).json({ success: true, data: result });
  } catch (err) {
    next(err);
  }
}

export async function getOrderById(req: Request, res: Response, next: NextFunction) {
  try {
    const order = await orderService.getOrderById(String(req.params.id));
    res.status(200).json({ success: true, data: { order } });
  } catch (err) {
    next(err);
  }
}

export async function getProductionQueue(_req: Request, res: Response, next: NextFunction) {
  try {
    const queue = await orderService.getPublicProductionQueue();
    res.status(200).json({ success: true, data: queue });
  } catch (err) {
    next(err);
  }
}

export async function getArtisanOrderByRef(req: Request, res: Response, next: NextFunction) {
  try {
    const order = await orderService.getPublicArtisanOrderByRef(String(req.params.orderRef));
    res.status(200).json({ success: true, data: { order } });
  } catch (err) {
    next(err);
  }
}

export async function updateOrderStatus(req: Request, res: Response, next: NextFunction) {
  try {
    const { status, change_reason } = req.body as { status: string; change_reason?: string };
    const order = await orderService.updateOrderStatus(
      String(req.params.id),
      status,
      change_reason,
      req.adminUser?.id
    );
    res.status(200).json({ success: true, message: 'Order status updated.', data: { order } });
  } catch (err) {
    next(err);
  }
}

export async function updateOrderDueDate(req: Request, res: Response, next: NextFunction) {
  try {
    const { current_expected_completion_date, change_reason } = req.body as {
      current_expected_completion_date: string;
      change_reason?: string;
    };
    const order = await orderService.updateOrderDueDate(
      String(req.params.id),
      current_expected_completion_date,
      change_reason,
      req.adminUser?.id
    );
    res.status(200).json({ success: true, message: 'Order due date updated.', data: { order } });
  } catch (err) {
    next(err);
  }
}

export async function updateOrderAdjustment(req: Request, res: Response, next: NextFunction) {
  try {
    const { adjustment_inr, change_reason } = req.body as {
      adjustment_inr: number;
      change_reason?: string;
    };
    const order = await orderService.updateOrderAdjustment(
      String(req.params.id),
      adjustment_inr,
      change_reason,
      req.adminUser?.id
    );
    res.status(200).json({ success: true, message: 'Order amount updated.', data: { order } });
  } catch (err) {
    next(err);
  }
}

export async function updateProductionStatus(req: Request, res: Response, next: NextFunction) {
  try {
    const { production_status, notes } = req.body as {
      production_status: 'queued' | 'in_progress' | 'completed' | 'on_hold';
      notes?: string;
    };
    const schedule = await orderService.updateProductionStatus(
      String(req.params.id),
      production_status,
      notes,
      req.adminUser?.id
    );
    res.status(200).json({
      success: true,
      message: 'Production status updated.',
      data: { schedule },
    });
  } catch (err) {
    next(err);
  }
}

export async function updateOrderNotes(req: Request, res: Response, next: NextFunction) {
  try {
    const { notes, change_reason } = req.body as { notes: string; change_reason?: string };
    const order = await orderService.updateOrderNotes(
      String(req.params.id),
      notes,
      change_reason,
      req.adminUser?.id
    );
    res.status(200).json({ success: true, message: 'Order notes updated.', data: { order } });
  } catch (err) {
    next(err);
  }
}

export async function getOrderHistory(req: Request, res: Response, next: NextFunction) {
  try {
    const history = await orderService.getOrderHistory(String(req.params.id));
    res.status(200).json({ success: true, data: history });
  } catch (err) {
    next(err);
  }
}
