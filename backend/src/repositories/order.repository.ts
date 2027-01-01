import { getSupabaseAdminClient } from '../config/supabase';
import { AppError } from '../middleware/error.middleware';
import type { ListOrdersQuery } from '../validators/order.validator';

export async function getScheduledCountsFromDate(fromIsoDate: string): Promise<Map<string, number>> {
  const supabase = getSupabaseAdminClient();
  const { data, error } = await supabase
    .from('production_schedules')
    .select('scheduled_date, production_status')
    .gte('scheduled_date', fromIsoDate);

  if (error) throw new AppError(error.message, 500, 'PRODUCTION_QUERY_FAILED');

  const counts = new Map<string, number>();
  for (const row of data ?? []) {
    const r = row as { scheduled_date: string; production_status: string };
    if (r.production_status === 'on_hold') continue;
    counts.set(r.scheduled_date, (counts.get(r.scheduled_date) ?? 0) + 1);
  }
  return counts;
}

export async function findAllOrders(query: ListOrdersQuery) {
  const supabase = getSupabaseAdminClient();
  const from = (query.page - 1) * query.limit;
  const to = from + query.limit - 1;

  let builder = supabase
    .from('orders')
    .select('*, customers(id, full_name, phone, email), order_items(*)', { count: 'exact' })
    .order('created_at', { ascending: false });

  if (query.status) {
    builder = builder.eq('status', query.status);
  }
  if (query.search) {
    const safe = query.search.replace(/[%_]/g, '');
    builder = builder.ilike('order_reference', `%${safe}%`);
  }

  const { data, error, count } = await builder.range(from, to);
  if (error) throw new AppError(error.message, 500, 'ORDER_QUERY_FAILED');

  return {
    items: data ?? [],
    total: count ?? 0,
    page: query.page,
    limit: query.limit,
  };
}

export async function findOrderById(id: string) {
  const supabase = getSupabaseAdminClient();
  const { data, error } = await supabase
    .from('orders')
    .select(
      '*, customers(id, full_name, phone, email, address), order_items(*), production_schedules(*), order_change_history(*), pricing_adjustment_history(*), invoices(*, invoice_items(*))'
    )
    .eq('id', id)
    .maybeSingle();

  if (error) throw new AppError(error.message, 500, 'ORDER_QUERY_FAILED');
  return data;
}
