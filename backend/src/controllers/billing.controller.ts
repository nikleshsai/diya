import type { NextFunction, Request, Response } from 'express';
import * as billingService from '../services/billing.service';
import type { ListInvoicesQuery, RecordPaymentInput } from '../validators/billing.validator';

export async function listInvoices(req: Request, res: Response, next: NextFunction) {
  try {
    const result = await billingService.listInvoices(req.validatedQuery as ListInvoicesQuery);
    res.status(200).json({ success: true, data: result });
  } catch (err) {
    next(err);
  }
}

export async function getInvoiceById(req: Request, res: Response, next: NextFunction) {
  try {
    const invoice = await billingService.getInvoiceById(String(req.params.id));
    res.status(200).json({ success: true, data: { invoice } });
  } catch (err) {
    next(err);
  }
}

export async function getInvoiceByOrderId(req: Request, res: Response, next: NextFunction) {
  try {
    const invoice = await billingService.getInvoiceByOrderId(String(req.params.orderId));
    res.status(200).json({ success: true, data: { invoice } });
  } catch (err) {
    next(err);
  }
}

export async function recordPayment(req: Request, res: Response, next: NextFunction) {
  try {
    const result = await billingService.recordPayment(
      String(req.params.id),
      req.body as RecordPaymentInput,
      req.adminUser?.id
    );
    res.status(201).json({
      success: true,
      message: 'Payment recorded successfully.',
      data: result,
    });
  } catch (err) {
    next(err);
  }
}
