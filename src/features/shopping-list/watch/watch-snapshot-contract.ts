import { type AppLanguage, DEFAULT_LANGUAGE, i18n, resolveLanguage } from '@/i18n';
import { formatAmount } from '@/lib/format/package-size';
import {
  colorForCategory,
  localizedCategoryLabel,
  UNCATEGORIZED_LABEL,
} from '../domain-logik/shopping-categories';
import type { LocalShoppingItem } from '../hooks/use-shopping-list';

export const WATCH_SNAPSHOT_KEY = 'fam.shopping.snapshot';

export type WatchShoppingItem = {
  id: string;
  name: string;
  quantityLabel: string;
  category: string;
  categoryColor: string | null;
  isChecked: boolean;
};

export type WatchShoppingStore = {
  id: string;
  name: string;
  items: WatchShoppingItem[];
};

export type WatchShoppingSnapshot = {
  language: AppLanguage;
  householdId: string | null;
  storeName: string | null;
  updatedAt: string;
  items: WatchShoppingItem[];
  stores: WatchShoppingStore[];
};

export function createWatchShoppingSnapshot(
  items: readonly LocalShoppingItem[],
  storeName: string | null,
  stores: readonly { id: string; name: string }[] = [],
  householdId: string | null = null,
  locale: string = i18n.language,
): WatchShoppingSnapshot {
  const language = resolveLanguage(locale) ?? DEFAULT_LANGUAGE;
  const t = i18n.getFixedT(language);
  const byStore = new Map<string | null, WatchShoppingItem[]>();
  const watchItems = items.map((item) => {
    const category = item.category ?? UNCATEGORIZED_LABEL;
    const row = {
      id: item.id,
      name: item.name,
      quantityLabel: formatAmount(item.quantity, item.unit, t, language),
      category: localizedCategoryLabel(category, t),
      categoryColor: colorForCategory(category),
      isChecked: item.checked_at !== null,
    };
    const group = byStore.get(item.store_id);
    if (group) group.push(row);
    else byStore.set(item.store_id, [row]);
    return row;
  });
  const watchStores = stores
    .map((store) => ({
      id: store.id,
      name: store.name,
      items: byStore.get(store.id) ?? [],
    }))
    .filter((store) => store.items.length > 0);
  const unassignedItems = byStore.get(null);

  if (unassignedItems) {
    watchStores.push({
      id: 'unassigned',
      name: t('shoppingList.screen.unassignedStore'),
      items: unassignedItems,
    });
  }

  return {
    language,
    householdId,
    storeName,
    updatedAt: new Date().toISOString(),
    items: watchItems,
    stores: watchStores,
  };
}
