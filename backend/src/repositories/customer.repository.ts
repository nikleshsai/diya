import { getSupabaseAdminClient } from '../config/supabase';
import { AppError } from '../middleware/error.middleware';
import type {
  CreateCustomerInput,
  ListCustomersQuery,
  UpdateCustomerInput,
} from '../validators/customer.validator';

export interface CustomerRow {
  id: string;
  full_name: string;
  phone: string;
  email: string | null;
  address: string | null;
  created_at: string;
  updated_at: string;
}

export async function findAllCustomers(query: ListCustomersQuery) {
  const supabase = getSupabaseAdminClient();
  const from = (query.page - 1) * query.limit;
  const to = from + query.limit - 1;

  let builder = supabase
    .from('customers')
    .select('*', { count: 'exact' })
    .order('created_at', { ascending: false });

  if (query.search) {
    const safe = query.search.replace(/[%_]/g, '');
    builder = builder.or(`full_name.ilike.%${safe}%,phone.ilike.%${safe}%,email.ilike.%${safe}%`);
  }

  const { data, error, count } = await builder.range(from, to);
  if (error) throw new AppError(error.message, 500, 'CUSTOMER_QUERY_FAILED');

  return {
    items: (data ?? []) as CustomerRow[],
    total: count ?? 0,
    page: query.page,
    limit: query.limit,
  };
}

export async function findCustomerById(id: string): Promise<CustomerRow | null> {
  const supabase = getSupabaseAdminClient();
  const { data, error } = await supabase
    .from('customers')
    .select('*')
    .eq('id', id)
    .maybeSingle<CustomerRow>();
  if (error) throw new AppError(error.message, 500, 'CUSTOMER_QUERY_FAILED');
  return data;
}

export async function findCustomerByPhone(phone: string): Promise<CustomerRow | null> {
  const supabase = getSupabaseAdminClient();
  const { data, error } = await supabase
    .from('customers')
    .select('*')
    .eq('phone', phone)
    .maybeSingle<CustomerRow>();
  if (error) throw new AppError(error.message, 500, 'CUSTOMER_QUERY_FAILED');
  return data;
}

export async function insertCustomer(input: CreateCustomerInput): Promise<CustomerRow> {
  const supabase = getSupabaseAdminClient();
  const { data, error } = await supabase
    .from('customers')
    .insert({
      full_name: input.full_name,
      phone: input.phone,
      email: input.email ?? null,
      address: input.address ?? null,
    })
    .select('*')
    .single<CustomerRow>();

  if (error) {
    if (error.code === '23505') {
      throw new AppError('Customer with this phone number already exists.', 409, 'DUPLICATE_CUSTOMER');
    }
    throw new AppError(error.message, 500, 'CUSTOMER_CREATE_FAILED');
  }
  return data;
}

export async function updateCustomerById(
  id: string,
  input: UpdateCustomerInput
): Promise<CustomerRow | null> {
  const supabase = getSupabaseAdminClient();
  const { data, error } = await supabase
    .from('customers')
    .update(input)
    .eq('id', id)
    .select('*')
    .maybeSingle<CustomerRow>();

  if (error) {
    if (error.code === '23505') {
      throw new AppError('Phone number already belongs to another customer.', 409, 'DUPLICATE_CUSTOMER');
    }
    throw new AppError(error.message, 500, 'CUSTOMER_UPDATE_FAILED');
  }
  return data;
}

export async function findCustomerOrderHistory(customerId: string) {
  const supabase = getSupabaseAdminClient();
  const { data, error } = await supabase
    .from('orders')
    .select('*, order_items(*)')
    .eq('customer_id', customerId)
    .order('created_at', { ascending: false });

  if (error) throw new AppError(error.message, 500, 'CUSTOMER_ORDERS_QUERY_FAILED');
  return data ?? [];
}
