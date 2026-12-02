import { useQuery } from '@tanstack/react-query';
import { parseJsonArray } from '@/lib/db/json-array';
import { getDatabase } from '@/lib/db/local-client';
import {
  categoryLabelForId,
  effectiveSortOrder,
  UNCATEGORIZED_LABEL,
} from '../domain-logik/shopping-categories';

export type LocalShoppingItem = {
  id: string;
  household_id: string;
  product_id: string | null;
  name: string;
  quantity: number;
  unit: string;
  package_size: number | null;
  package_size_unit: string | null;
  category_id: string | null;
  category_source:
    | 'user'
    | 'store_preference'
    | 'household_preference'
    | 'off_taxonomy'
    | 'name_fallback'
    | null;
  category_classifier_version: string | null;
  /** Abgeleitetes Anzeige-Label, nie in SQLite/Supabase gespeichert. */
  category: string | null;
  store_id: string | null;
  price_estimate: number | null;
  /** Titel der Gerichte, aus denen dieser Artikel stammt (leer bei manuellem Eintrag). */
  recipe_names: string[];
  checked_at: string | null;
  checked_by: string | null;
  sort_index: number;
  created_at: string;
  updated_at: string;
};

/** Rohzeile aus SQLite: `recipe_names` (Server-`text[]`) kommt lokal als JSON-Text an. */
type LocalShoppingItemRow = Omit<LocalShoppingItem, 'category' | 'recipe_names'> & {
  recipe_names: string;
};

function toShoppingItem(row: LocalShoppingItemRow): LocalShoppingItem {
  return {
    ...row,
    category: categoryLabelForId(row.category_id),
    recipe_names: parseJsonArray<string>(row.recipe_names),
  };
}

export type GroupedShoppingItems = {
  category: string;
  items: LocalShoppingItem[];
};

export function groupByCategory(
  items: LocalShoppingItem[],
  customOrderIds?: readonly string[] | null,
): GroupedShoppingItems[] {
  const groupMap = new Map<string, LocalShoppingItem[]>();
  for (const item of items) {
    const cat = item.category ?? UNCATEGORIZED_LABEL;
    if (!groupMap.has(cat)) {
      groupMap.set(cat, []);
    }
    groupMap.get(cat)?.push(item);
  }

  return Array.from(groupMap.entries())
    .map(([category, groupItems]) => ({ category, items: groupItems }))
    .sort(
      (a, b) =>
        effectiveSortOrder(a.category, customOrderIds) -
        effectiveSortOrder(b.category, customOrderIds),
    );
}

function syncShoppingListWidgetSnapshot(items: readonly LocalShoppingItem[]): void {
  const openItems = items.filter((item) => item.checked_at === null);
  try {
    const widgetModule =
      require('@/widgets/shopping-list-widget') as typeof import('@/widgets/shopping-list-widget');
    widgetModule.default.updateSnapshot({
      openCount: openItems.length,
      nextItem: openItems[0]?.name,
    });
  } catch {
    // Widget-Updates duerfen die Einkaufslisten-Abfrage nie blockieren.
  }
}

export function useShoppingList(householdId: string | undefined) {
  return useQuery({
    queryKey: ['shopping_list_items', householdId],
    queryFn: async (): Promise<GroupedShoppingItems[]> => {
      if (!householdId) return [];

      const db = await getDatabase();
      const rows = await db.getAllAsync<LocalShoppingItemRow>(
        `select id, household_id, product_id, name, quantity, unit,
                package_size, package_size_unit,
                category_id, category_source, category_classifier_version,
                store_id, price_estimate, recipe_names,
                checked_at, checked_by, sort_index, created_at, updated_at
         from shopping_list_items
         where household_id = ? and deleted_at is null
         order by
           case when checked_at is null then 0 else 1 end asc,
           sort_index asc,
           name asc`,
        [householdId],
      );
      const items = rows.map(toShoppingItem);
      syncShoppingListWidgetSnapshot(items);

      return groupByCategory(items);
    },
    enabled: !!householdId,
    networkMode: 'always',
  });
}

/** Alle gecheckte Artikel (fuer den Transfer-Sheet). */
export function useCheckedShoppingItems(householdId: string | undefined) {
  return useQuery({
    queryKey: ['shopping_list_items', householdId, 'checked'],
    queryFn: async (): Promise<LocalShoppingItem[]> => {
      if (!householdId) return [];

      const db = await getDatabase();
      const rows = await db.getAllAsync<LocalShoppingItemRow>(
        `select id, household_id, product_id, name, quantity, unit,
                package_size, package_size_unit,
                category_id, category_source, category_classifier_version,
                store_id, price_estimate, recipe_names,
                checked_at, checked_by, sort_index, created_at, updated_at
         from shopping_list_items
         where household_id = ? and deleted_at is null and checked_at is not null
         order by name asc`,
        [householdId],
      );
      return rows.map(toShoppingItem);
    },
    enabled: !!householdId,
    networkMode: 'always',
  });
}
