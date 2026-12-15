import type { CatalogProduct } from '@/features/product-search/types';
import { getSupabase } from '@/lib/backend/supabase/remote-client';
import { getDatabase } from '@/lib/db/local-client';
import { triggerOffEnrichment } from './trigger-off-enrichment';
import type { useAddProductMutation } from './use-product-mutations';

type AddProductMutation = ReturnType<typeof useAddProductMutation>;

export async function persistOffProductIfNeeded(
  product: CatalogProduct,
  userId: string | undefined,
  addProductMutation: AddProductMutation,
): Promise<string | null> {
  if (!userId) return null;

  const db = await getDatabase();
  if (product.productId) {
    const existingById = await db.getFirstAsync<{ id: string }>(
      'select id from products where id = ?',
      [product.productId],
    );
    if (existingById) return existingById.id;
  }

  if (!product.barcode) return null;

  const existing = await db.getFirstAsync<{ id: string; _dirty: number }>(
    'select id, _dirty from products where barcode = ?',
    [product.barcode],
  );
  if (existing) {
    if (existing._dirty === 0) triggerOffEnrichment(product.barcode, getSupabase);
    return existing.id;
  }

  const created = await addProductMutation.mutateAsync({
    barcode: product.barcode,
    name: product.name,
    brand: product.brand ?? undefined,
    kcal_per_100: product.caloriesPer100g ?? undefined,
    protein_g_per_100: product.proteinsPer100g ?? undefined,
    carbs_g_per_100: product.carbsPer100g ?? undefined,
    fat_g_per_100: product.fatPer100g ?? undefined,
    sugar_g_per_100: product.sugarsPer100g ?? undefined,
    salt_g_per_100: product.saltPer100g ?? undefined,
    off_category_tags: product.categoryTags,
    off_last_modified_at: product.offLastModifiedAt ?? undefined,
    source: 'off',
    created_by: userId,
  });
  return created.id;
}
