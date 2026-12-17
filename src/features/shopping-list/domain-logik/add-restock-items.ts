import { parseCategoryTagsJson } from '@/features/product-search/product-parsing';
import { enqueueMutationStepsInExclusiveTransaction } from '@/lib/db/outbox';
import {
  type AddShoppingItemInput,
  buildAddOrMergeShoppingItemMutation,
} from '@/lib/db/shopping-list-merge';
import type { SqlDatabase } from '@/lib/db/types';
import { resolveKnownUnit } from '@/lib/units';
import { restockId } from './restock-id';
import { type RestockProduct, restockProductKey } from './restock-products';

type Selection = Omit<AddShoppingItemInput, 'household_id'>;
type ProductRow = Omit<RestockProduct, 'off_category_tags'> & { off_category_tags: string | null };

// Gelöschte oder umbenannte Einträge behalten ihre ID.
async function nextItemId(db: SqlDatabase, householdId: string, key: string) {
  let generation = 0;
  for (;;) {
    const id = restockId('restock', householdId, key, generation);
    const previous = await db.getFirstAsync('select id from shopping_list_items where id = ?', [
      id,
    ]);
    if (!previous) return id;
    generation++;
  }
}

/** Übernimmt nur ausgewählte, noch ungeplante Gruppen. Gibt die neu angelegten Listen-IDs zurück. */
export async function addRestockItems(
  db: SqlDatabase,
  householdId: string,
  items: readonly Selection[],
): Promise<string[]> {
  if (!items.length) return [];
  const added: string[] = [];
  await enqueueMutationStepsInExclusiveTransaction(db, async (txn, append) => {
    const current = await txn.getAllAsync<Pick<Selection, 'name' | 'product_id'>>(
      'select product_id, name from shopping_list_items where household_id = ? and deleted_at is null',
      [householdId],
    );
    const ids = [
      ...new Set(
        [...current, ...items].flatMap(({ product_id }) => (product_id ? [product_id] : [])),
      ),
    ];
    const products = new Map<string, RestockProduct>();
    if (ids.length) {
      const rows = await txn.getAllAsync<ProductRow>(
        `select id, name, source, barcode, fat_g_per_100, sugar_g_per_100,
                off_category_tags, off_last_modified_at
           from products where _dirty = 0 and id in (${ids.map(() => '?').join(', ')})`,
        ids,
      );
      for (const row of rows) {
        products.set(row.id, {
          ...row,
          off_category_tags: parseCategoryTagsJson(row.off_category_tags),
        });
      }
    }

    const group = (item: Pick<Selection, 'name' | 'product_id'>) =>
      restockProductKey(item, item.product_id ? products.get(item.product_id) : null);
    const planned = new Set(current.map(group));
    for (const item of items) {
      const key = group(item);
      if (key && planned.has(key)) continue;
      if (
        !key ||
        !item.name.trim() ||
        !Number.isFinite(item.quantity) ||
        item.quantity <= 0 ||
        !resolveKnownUnit(item.unit) ||
        (item.package_size_unit != null && !resolveKnownUnit(item.package_size_unit))
      ) {
        throw new Error('Ungültiger Nachkaufartikel.');
      }
      const id = await nextItemId(txn, householdId, key);
      const mutation = await buildAddOrMergeShoppingItemMutation(txn, id, {
        ...item,
        household_id: householdId,
      });
      if (mutation.op !== 'insert') continue;
      // Nur in der lokalen Outbox. Bei konkurrierender Übernahme gilt die erste Bestätigung.
      await append({ ...mutation, payload: { ...mutation.payload, _restock: true } });
      planned.add(key);
      added.push(id);
    }
  });
  return added;
}
