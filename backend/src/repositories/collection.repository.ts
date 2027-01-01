import { getSupabaseAdminClient } from '../config/supabase';
import { AppError } from '../middleware/error.middleware';
import type {
  CreateCollectionInput,
  ListCollectionsQuery,
  UpdateCollectionInput,
} from '../validators/collection.validator';

export interface CollectionRow {
  id: string;
  collection_code: string;
  name: string;
  description: string;
  range_label: string | null;
  display_order: number;
  status: 'active' | 'inactive' | 'archived';
  created_at: string;
  updated_at: string;
}

export async function findAllCollections(query: ListCollectionsQuery) {
  const supabase = getSupabaseAdminClient();
  const from = (query.page - 1) * query.limit;
  const to = from + query.limit - 1;

  let builder = supabase
    .from('collections')
    .select('*', { count: 'exact' })
    .order('display_order', { ascending: true })
    .order('created_at', { ascending: true });

  if (query.status) {
    builder = builder.eq('status', query.status);
  } else if (!query.includeInactive) {
    builder = builder.eq('status', 'active');
  }

  const { data, error, count } = await builder.range(from, to);
  if (error) throw new AppError(error.message, 500, 'COLLECTION_QUERY_FAILED');

  return {
    items: (data ?? []) as CollectionRow[],
    total: count ?? 0,
    page: query.page,
    limit: query.limit,
  };
}

export async function findCollectionById(id: string): Promise<CollectionRow | null> {
  const supabase = getSupabaseAdminClient();
  const { data, error } = await supabase
    .from('collections')
    .select('*')
    .eq('id', id)
    .maybeSingle<CollectionRow>();

  if (error) throw new AppError(error.message, 500, 'COLLECTION_QUERY_FAILED');
  return data;
}

export async function insertCollection(input: CreateCollectionInput): Promise<CollectionRow> {
  const supabase = getSupabaseAdminClient();
  const { data, error } = await supabase
    .from('collections')
    .insert(input)
    .select('*')
    .single<CollectionRow>();

  if (error) {
    if (error.code === '23505') {
      throw new AppError('Collection name or code already exists.', 409, 'DUPLICATE_COLLECTION');
    }
    throw new AppError(error.message, 500, 'COLLECTION_CREATE_FAILED');
  }
  return data;
}

export async function updateCollectionById(
  id: string,
  input: UpdateCollectionInput
): Promise<CollectionRow | null> {
  const supabase = getSupabaseAdminClient();
  const { data, error } = await supabase
    .from('collections')
    .update(input)
    .eq('id', id)
    .select('*')
    .maybeSingle<CollectionRow>();

  if (error) {
    if (error.code === '23505') {
      throw new AppError('Collection name or code already exists.', 409, 'DUPLICATE_COLLECTION');
    }
    throw new AppError(error.message, 500, 'COLLECTION_UPDATE_FAILED');
  }
  return data;
}

export async function countDesignsInCollection(collectionId: string): Promise<number> {
  const supabase = getSupabaseAdminClient();
  const { count, error } = await supabase
    .from('designs')
    .select('id', { count: 'exact', head: true })
    .eq('collection_id', collectionId);

  if (error) throw new AppError(error.message, 500, 'COLLECTION_DEPENDENCY_CHECK_FAILED');
  return count ?? 0;
}

export async function deleteCollectionById(id: string): Promise<void> {
  const supabase = getSupabaseAdminClient();
  const { error } = await supabase.from('collections').delete().eq('id', id);
  if (error) throw new AppError(error.message, 500, 'COLLECTION_DELETE_FAILED');
}
