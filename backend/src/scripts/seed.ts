import { getSupabaseAdminClient } from '../config/supabase';
import {
  DEV_SAMPLE_DESIGNS,
  SEED_ADMIN_ROLES,
  SEED_COLLECTIONS,
  SEED_COLORS,
} from '../data/seedData';

export async function runSeed(): Promise<void> {
  const supabase = getSupabaseAdminClient();

  // 1. Seed admin roles (idempotent on unique name)
  const { error: rolesError } = await supabase
    .from('admin_roles')
    .upsert(SEED_ADMIN_ROLES, { onConflict: 'name' });
  if (rolesError) throw new Error(`Failed seeding admin_roles: ${rolesError.message}`);

  // 2. Seed 100 master colours (idempotent on unique name)
  const { error: colorsError } = await supabase
    .from('colors')
    .upsert(SEED_COLORS, { onConflict: 'name' });
  if (colorsError) throw new Error(`Failed seeding colors: ${colorsError.message}`);

  // 3. Seed 10 collections (idempotent on unique collection_code)
  const { data: seededCollections, error: collectionsError } = await supabase
    .from('collections')
    .upsert(SEED_COLLECTIONS, { onConflict: 'collection_code' })
    .select('id, collection_code');
  if (collectionsError) {
    throw new Error(`Failed seeding collections: ${collectionsError.message}`);
  }

  // 4. Seed development sample designs only if not already present (never overwrite prod edits)
  const collectionMap = new Map(
    (seededCollections ?? []).map((c: { id: string; collection_code: string }) => [
      c.collection_code,
      c.id,
    ])
  );

  const designRows = DEV_SAMPLE_DESIGNS.map((d) => {
    const collection_id = collectionMap.get(d.collection_code);
    if (!collection_id) {
      throw new Error(`Missing collection_id for code ${d.collection_code}`);
    }
    return {
      design_number: d.design_number,
      name: d.name,
      description: d.description,
      collection_id,
      main_image_url: d.main_image_url,
      fabric_mask_url: d.fabric_mask_url,
      embroidery_mask_url: d.embroidery_mask_url,
      minimum_work_duration: d.minimum_work_duration,
      price_inr: d.price_inr,
      availability_status: d.availability_status,
    };
  });

  const { error: designsError } = await supabase
    .from('designs')
    .upsert(designRows, { onConflict: 'design_number', ignoreDuplicates: true });
  if (designsError) throw new Error(`Failed seeding dev designs: ${designsError.message}`);

  console.log(
    `Seed complete: ${SEED_ADMIN_ROLES.length} roles, ${SEED_COLORS.length} master shades, ${SEED_COLLECTIONS.length} collections, ${designRows.length} dev sample designs.`
  );
}

if (require.main === module) {
  runSeed()
    .then(() => process.exit(0))
    .catch((err) => {
      console.error(err instanceof Error ? err.message : err);
      process.exit(1);
    });
}
