import { AppError } from '../middleware/error.middleware';
import * as customerRepo from '../repositories/customer.repository';
import type {
  CreateCustomerInput,
  ListCustomersQuery,
  UpdateCustomerInput,
} from '../validators/customer.validator';

export async function listCustomers(query: ListCustomersQuery) {
  return customerRepo.findAllCustomers(query);
}

export async function getCustomer(id: string) {
  const customer = await customerRepo.findCustomerById(id);
  if (!customer) throw new AppError('Customer not found.', 404, 'CUSTOMER_NOT_FOUND');
  return customer;
}

export async function identifyOrCreateCustomer(input: CreateCustomerInput) {
  const existing = await customerRepo.findCustomerByPhone(input.phone);
  if (existing) {
    const patch: UpdateCustomerInput = {};
    if (input.full_name && input.full_name !== existing.full_name) {
      patch.full_name = input.full_name;
    }
    if (input.email && !existing.email) patch.email = input.email;
    if (input.address && !existing.address) patch.address = input.address;

    if (Object.keys(patch).length > 0) {
      return (await customerRepo.updateCustomerById(existing.id, patch)) ?? existing;
    }
    return existing;
  }

  return customerRepo.insertCustomer(input);
}

export async function updateCustomer(id: string, input: UpdateCustomerInput) {
  const updated = await customerRepo.updateCustomerById(id, input);
  if (!updated) throw new AppError('Customer not found.', 404, 'CUSTOMER_NOT_FOUND');
  return updated;
}

export async function getCustomerOrders(id: string) {
  await getCustomer(id);
  return customerRepo.findCustomerOrderHistory(id);
}
