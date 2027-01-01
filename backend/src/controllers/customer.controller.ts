import type { NextFunction, Request, Response } from 'express';
import * as customerService from '../services/customer.service';
import type {
  CreateCustomerInput,
  ListCustomersQuery,
  UpdateCustomerInput,
} from '../validators/customer.validator';

export async function listCustomers(req: Request, res: Response, next: NextFunction) {
  try {
    const query = req.validatedQuery as ListCustomersQuery;
    const result = await customerService.listCustomers(query);
    res.status(200).json({ success: true, data: result });
  } catch (err) {
    next(err);
  }
}

export async function getCustomerById(req: Request, res: Response, next: NextFunction) {
  try {
    const customer = await customerService.getCustomer(String(req.params.id));
    res.status(200).json({ success: true, data: { customer } });
  } catch (err) {
    next(err);
  }
}

export async function createOrIdentifyCustomer(req: Request, res: Response, next: NextFunction) {
  try {
    const customer = await customerService.identifyOrCreateCustomer(
      req.body as CreateCustomerInput
    );
    res.status(200).json({
      success: true,
      message: 'Customer record resolved.',
      data: { customer },
    });
  } catch (err) {
    next(err);
  }
}

export async function updateCustomer(req: Request, res: Response, next: NextFunction) {
  try {
    const customer = await customerService.updateCustomer(
      String(req.params.id),
      req.body as UpdateCustomerInput
    );
    res.status(200).json({
      success: true,
      message: 'Customer details updated.',
      data: { customer },
    });
  } catch (err) {
    next(err);
  }
}

export async function getCustomerOrders(req: Request, res: Response, next: NextFunction) {
  try {
    const orders = await customerService.getCustomerOrders(String(req.params.id));
    res.status(200).json({ success: true, data: { orders } });
  } catch (err) {
    next(err);
  }
}
