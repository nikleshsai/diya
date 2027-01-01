import { getSupabaseAdminClient } from '../config/supabase';
import { AppError } from '../middleware/error.middleware';
import type {
  CreateDesignInput,
  ListDesignsQuery,
  UpdateDesignInput,
} from '../validators/design.validator';

export interface DesignRow {
  id: string;
  design_number: string;
  name: string;
  description: string;
  collection_id: string;
  main_image_url: string;
  fabric_mask_url: string | null;
  embroidery_mask_url: string | null;
  minimum_work_duration: number;
  price_inr: number;
  availability_status: 'available' | 'paused' | 'draft' | 'archived';
  created_at: string;
  updated_at: string;
}

export async function findAllDesigns(query: ListDesignsQuery) {
  const supabase = getSupabaseAdminClient();
  const from = (query.page - 1) * query.limit;
  const to = from + query.limit - 1;

  let builder = supabase
    .from('designs')
    .select('*', { count: 'exact' })
    .order('created_at', { ascending: false });

  if (query.collection_id) {
    builder = builder.eq('collection_id', query.collection_id);
  }
  if (query.availability_status) {
    builder = builder.eq('availability_status', query.availability_status);
  } else if (!query.includeUnavailable) {
    builder = builder.eq('availability_status', 'available');
  }
  if (query.search) {
    const safe = query.search.replace(/[%_]/g, '');
    builder = builder.or(`design_number.ilike.%${safe}%,name.ilike.%${safe}%,description.ilike.%${safe}%`);
  }

  const { data, error, count } = await builder.range(from, to);
  if (error) throw new AppError(error.message, 500, 'DESIGN_QUERY_FAILED');

  return {
    items: (data ?? []) as DesignRow[],
    total: count ?? 0,
    page: query.page,
    limit: query.limit,
  };
}

export async function findDesignById(id: string): Promise<DesignRow | null> {
  const supabase = getSupabaseAdminClient();
  const { data, error } = await supabase
    .from('designs')
    .select('*')
    .eq('id', id)
    .maybeSingle<DesignRow>();
  if (error) throw new AppError(error.message, 500, 'DESIGN_QUERY_FAILED');
  return data;
}

export async function insertDesign(input: CreateDesignInput): Promise<DesignRow> {
  const supabase = getSupabaseAdminClient();
  const { data, error } = await supabase
    .from('designs')
    .insert(input)
    .select('*')
    .single<DesignRow>();

  if (error) {
    if (error.code === '23505') {
      throw new AppError('Design number already exists.', 409, 'DUPLICATE_DESIGN_NUMBER');
    }
    if (error.code === '23503') {
      throw new AppError('Referenced collection does not exist.', 400, 'INVALID_COLLECTION');
    }
    throw new AppError(error.message, 500, 'DESIGN_CREATE_FAILED');
  }
  return data;
}

export async function updateDesignById(
  id: string,
  payload: Omit<UpdateDesignInput, 'change_reason'>
): Promise<DesignRow | null> {
  const supabase = getSupabaseAdminClient();
  const { data, error } = await supabase
    .from('designs')
    .update(payload)
    .eq('id', id)
    .select('*')
    .maybeSingle<DesignRow>();

  if (error) {
    if (error.code === '23505') {
      throw new AppError('Design number already exists.', 409, 'DUPLICATE_DESIGN_NUMBER');
    }
    if (error.code === '23503') {
      throw new AppError('Referenced collection does not exist.', 400, 'INVALID_COLLECTION');
    }
    throw new AppError(error.message, 500, 'DESIGN_UPDATE_FAILED');
  }
  return data;
}

export async function countOrderItemsForDesign(designId: string): Promise<number> {
  const supabase = getSupabaseAdminClient();
  const { count, error } = await supabase
    .from('order_items')
    .select('id', { count: 'exact', head: true })
    .eq('design_id', designId);
  if (error) throw new AppError(error.message, 500, 'DESIGN_HISTORY_CHECK_FAILED');
  return count ?? 0;
}

export async function deleteDesignById(id: string): Promise<void> {
  const supabase = getSupabaseAdminClient();
  const { error } = await supabase.from('designs').delete().eq('id', id);
  if (error) throw new AppError(error.message, 500, 'DESIGN_DELETE_FAILED');
}

export async function insertDesignChangeHistory(
  entries: Array<{
    design_id: string;
    field_name: string;
    previous_value: string | null;
    new_value: string;
    change_reason?: string;
    changed_by?: string;
  }>
): Promise<void> {
  if (entries.length === 0) return;
  const supabase = getSupabaseAdminClient();
  const { error } = await supabase.from('design_change_history').insert(entries);
  if (error) {
    throw new AppError(error.message, 500, 'DESIGN_HISTORY_WRITE_FAILED');
  }
}
