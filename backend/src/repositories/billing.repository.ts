import { getSupabaseAdminClient } from '../config/supabase';
import { AppError } from '../middleware/error.middleware';
import type { ListInvoicesQuery, RecordPaymentInput } from '../validators/billing.validator';

export interface InvoiceRow {
  id: string;
  invoice_number: string;
  order_id: string;
  subtotal_inr: number;
  adjustment_inr: number;
  total_amount_inr: number;
  payment_status: 'unpaid' | 'partial' | 'paid' | 'refunded';
  issued_at: string;
  created_at: string;
  updated_at: string;
  invoice_items?: Array<Record<string, unknown>>;
  payment_records?: Array<{ amount_inr: number } & Record<string, unknown>>;
}

export async function findAllInvoices(query: ListInvoicesQuery) {
  const supabase = getSupabaseAdminClient();
  const from = (query.page - 1) * query.limit;
  const to = from + query.limit - 1;

  let builder = supabase
    .from('invoices')
    .select('*, invoice_items(*), payment_records(*)', { count: 'exact' })
    .order('issued_at', { ascending: false });

  if (query.payment_status) {
    builder = builder.eq('payment_status', query.payment_status);
  }

  const { data, error, count } = await builder.range(from, to);
  if (error) throw new AppError(error.message, 500, 'INVOICE_QUERY_FAILED');

  return {
    items: (data ?? []) as InvoiceRow[],
    total: count ?? 0,
    page: query.page,
    limit: query.limit,
  };
}

export async function findInvoiceById(id: string): Promise<InvoiceRow | null> {
  const supabase = getSupabaseAdminClient();
  const { data, error } = await supabase
    .from('invoices')
    .select('*, invoice_items(*), payment_records(*)')
    .eq('id', id)
    .maybeSingle<InvoiceRow>();

  if (error) throw new AppError(error.message, 500, 'INVOICE_QUERY_FAILED');
  return data;
}

export async function findInvoiceByOrderId(orderId: string): Promise<InvoiceRow | null> {
  const supabase = getSupabaseAdminClient();
  const { data, error } = await supabase
    .from('invoices')
    .select('*, invoice_items(*), payment_records(*)')
    .eq('order_id', orderId)
    .maybeSingle<InvoiceRow>();

  if (error) throw new AppError(error.message, 500, 'INVOICE_QUERY_FAILED');
  return data;
}

export async function insertPaymentRecord(
  invoiceId: string,
  input: RecordPaymentInput,
  recordedBy?: string
) {
  const supabase = getSupabaseAdminClient();
  const { data, error } = await supabase
    .from('payment_records')
    .insert({
      invoice_id: invoiceId,
      amount_inr: input.amount_inr,
      payment_method: input.payment_method,
      reference_number: input.reference_number ?? null,
      notes: input.notes ?? null,
      recorded_by: recordedBy ?? null,
    })
    .select('*')
    .single();

  if (error) throw new AppError(error.message, 500, 'PAYMENT_RECORD_FAILED');
  return data;
}

export async function updateInvoicePaymentStatus(
  invoiceId: string,
  paymentStatus: 'unpaid' | 'partial' | 'paid' | 'refunded'
) {
  const supabase = getSupabaseAdminClient();
  const { data, error } = await supabase
    .from('invoices')
    .update({ payment_status: paymentStatus })
    .eq('id', invoiceId)
    .select('*')
    .single();

  if (error) throw new AppError(error.message, 500, 'INVOICE_UPDATE_FAILED');
  return data;
}
