import { getSupabaseAdminClient } from '../config/supabase';
import type { ColorFamily } from '../data/seedData';
import { AppError } from '../middleware/error.middleware';
import type {
  CreateColorInput,
  ListColorsQuery,
  UpdateColorInput,
} from '../validators/color.validator';

export interface ColorRow {
  id: string;
  name: string;
  hex_code: string;
  family: ColorFamily;
  is_active: boolean;
  display_order: number;
  created_at: string;
  updated_at: string;
}

export async function findAllColors(query: ListColorsQuery) {
  const supabase = getSupabaseAdminClient();
  const from = (query.page - 1) * query.limit;
  const to = from + query.limit - 1;

  let builder = supabase
    .from('colors')
    .select('*', { count: 'exact' })
    .order('display_order', { ascending: true })
    .order('name', { ascending: true });

  if (query.family) {
    builder = builder.eq('family', query.family);
  }
  if (query.is_active !== undefined) {
    builder = builder.eq('is_active', query.is_active);
  } else if (!query.includeInactive) {
    builder = builder.eq('is_active', true);
  }
  if (query.search) {
    const safe = query.search.replace(/[%_]/g, '');
    builder = builder.or(`name.ilike.%${safe}%,hex_code.ilike.%${safe}%,family.ilike.%${safe}%`);
  }

  const { data, error, count } = await builder.range(from, to);
  if (error) throw new AppError(error.message, 500, 'COLOR_QUERY_FAILED');

  return {
    items: (data ?? []) as ColorRow[],
    total: count ?? 0,
    page: query.page,
    limit: query.limit,
  };
}

export async function findColorById(id: string): Promise<ColorRow | null> {
  const supabase = getSupabaseAdminClient();
  const { data, error } = await supabase
    .from('colors')
    .select('*')
    .eq('id', id)
    .maybeSingle<ColorRow>();
  if (error) throw new AppError(error.message, 500, 'COLOR_QUERY_FAILED');
  return data;
}

export async function insertColor(input: CreateColorInput): Promise<ColorRow> {
  const supabase = getSupabaseAdminClient();
  const { data, error } = await supabase
    .from('colors')
    .insert(input)
    .select('*')
    .single<ColorRow>();

  if (error) {
    if (error.code === '23505') {
      throw new AppError('Colour name or HEX code already exists.', 409, 'DUPLICATE_COLOR');
    }
    throw new AppError(error.message, 500, 'COLOR_CREATE_FAILED');
  }
  return data;
}

export async function updateColorById(
  id: string,
  input: UpdateColorInput
): Promise<ColorRow | null> {
  const supabase = getSupabaseAdminClient();
  const { data, error } = await supabase
    .from('colors')
    .update(input)
    .eq('id', id)
    .select('*')
    .maybeSingle<ColorRow>();

  if (error) {
    if (error.code === '23505') {
      throw new AppError('Colour name or HEX code already exists.', 409, 'DUPLICATE_COLOR');
    }
    throw new AppError(error.message, 500, 'COLOR_UPDATE_FAILED');
  }
  return data;
}

export async function countOrderReferencesForColor(colorId: string): Promise<number> {
  const supabase = getSupabaseAdminClient();
  const { count, error } = await supabase
    .from('order_items')
    .select('id', { count: 'exact', head: true })
    .eq('color_id', colorId);
  if (error) throw new AppError(error.message, 500, 'COLOR_DEPENDENCY_CHECK_FAILED');
  return count ?? 0;
}

export async function deleteColorById(id: string): Promise<void> {
  const supabase = getSupabaseAdminClient();
  const { error } = await supabase.from('colors').delete().eq('id', id);
  if (error) throw new AppError(error.message, 500, 'COLOR_DELETE_FAILED');
}
