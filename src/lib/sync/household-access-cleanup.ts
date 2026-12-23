import type { QueryClient } from '@tanstack/react-query';
import { HOUSEHOLDS_QUERY_KEY } from '@/features/household/query-keys';
import { ALL_ENTITIES, metaOf } from '@/lib/db/entities';
import type { SqlDatabase } from '@/lib/db/types';
import { throwIfSyncAborted } from '@/lib/sync/cancellation';

const HOUSEHOLD_TABLES = [
  ...new Set(
    ALL_ENTITIES.filter((entity) => metaOf(entity).scope === 'household').map(
      (entity) => metaOf(entity).table,
    ),
  ),
  'shopping_runs',
  'shopping_run_evidence',
  'shopping_run_operations',
  'recipe_publications',
  'recipe_publication_evidence',
  'recipe_publication_operations',
  'applied_assistant_shopping_proposals',
] as const;

function belongsToHousehold(payload: string, householdIds: ReadonlySet<string>): boolean {
  try {
    const value: unknown = JSON.parse(payload);
    const visit = (item: unknown): boolean => {
      if (typeof item !== 'object' || item === null) return false;
      if (Array.isArray(item)) return item.some(visit);
      const record = item as Record<string, unknown>;
      if (
        ['household_id', 'householdId', 'p_household_id', 'scopeId'].some((key) =>
          householdIds.has(String(record[key] ?? '')),
        )
      )
        return true;
      return Object.values(record).some(visit);
    };
    return visit(value);
  } catch {
    return false;
  }
}

/** Lädt die nativen Speicher erst bei bestätigtem Rechteverlust. */
export async function purgeLostHouseholdCaches(
  accountId: string,
  householdIds: readonly string[],
): Promise<void> {
  const { purgeAssistantThreadsForHouseholds } =
    require('@/features/ai-assistant/data/assistant-storage') as typeof import('@/features/ai-assistant/data/assistant-storage');
  const { Image } = require('expo-image') as typeof import('expo-image');
  await purgeAssistantThreadsForHouseholds(accountId, householdIds);
  // Ein Fehler im Bildcache darf die Bereinigung der übrigen Haushaltsdaten nicht blockieren.
  await Promise.allSettled([
    Promise.resolve().then(() => Image.clearDiskCache()),
    Promise.resolve().then(() => Image.clearMemoryCache()),
  ]);
}

/** Entfernt nur gemeinsam sichtbare Spiegel und ihre wartenden Schreibbefehle. */
export async function purgeLostHouseholdContent(
  db: SqlDatabase,
  householdIds: readonly string[],
  signal?: AbortSignal,
): Promise<void> {
  if (householdIds.length === 0) return;
  throwIfSyncAborted(signal);
  const removed = new Set(householdIds);
  const placeholders = householdIds.map(() => '?').join(', ');

  await db.withExclusiveTransactionAsync(
    async (txn) => {
      await txn.execAsync('PRAGMA defer_foreign_keys = ON');
      const entityIds = new Map<string, Set<string>>();
      for (const entity of ALL_ENTITIES.filter((item) => metaOf(item).scope === 'household')) {
        const rows = await txn.getAllAsync<{ id: string }>(
          `select id from ${metaOf(entity).table} where household_id in (${placeholders})`,
          householdIds,
        );
        entityIds.set(entity, new Set(rows.map((row) => row.id)));
      }

      for (const table of ['outbox', 'outbox_history'] as const) {
        const rows = await txn.getAllAsync<{
          id: number;
          entity: string;
          entity_id: string;
          payload: string;
        }>(`select id, entity, entity_id, payload from ${table}`);
        const ids = rows
          .filter(
            (row) =>
              removed.has(row.entity_id) ||
              entityIds.get(row.entity)?.has(row.entity_id) ||
              belongsToHousehold(row.payload, removed),
          )
          .map((row) => row.id);
        if (ids.length > 0) {
          await txn.runAsync(
            `delete from ${table} where id in (${ids.map(() => '?').join(', ')})`,
            ids,
          );
        }
      }

      for (const table of HOUSEHOLD_TABLES) {
        throwIfSyncAborted(signal);
        await txn.runAsync(
          `delete from ${table} where household_id in (${placeholders})`,
          householdIds,
        );
      }

      await txn.runAsync(
        `delete from product_usage where household_id in (${placeholders}) and feature <> 'diary'`,
        householdIds,
      );

      await txn.runAsync(`delete from households where id in (${placeholders})`, householdIds);
      for (const householdId of householdIds) {
        await txn.runAsync('delete from sync_state where scope = ?', [`household:${householdId}`]);
      }
    },
    { signal },
  );
}
/** Entfernt auch aktive Query-Caches, die sonst alte Inhalte anzeigen koennten. */
export function removeLostHouseholdQueries(
  queryClient: QueryClient,
  householdIds: readonly string[],
): void {
  const removed = new Set(householdIds);
  // Die aktive Liste muss ihre Beobachter behalten. Sonst sieht der Router den Rechteverlust erst nach einem Neustart.
  const lists = { queryKey: HOUSEHOLDS_QUERY_KEY };
  void queryClient.cancelQueries(lists);
  queryClient.setQueriesData<{ id: string }[]>(lists, (rows) =>
    rows?.filter((row) => !removed.has(row.id)),
  );
  const unscopedHouseholdRoots = new Set([
    'recipe-detail',
    'meal-plan-entries',
    'meal-plan-shopping-needs',
    'assistant-recipe-cover-path',
    'product_usage',
  ]);
  const containsRemovedId = (value: unknown): boolean => {
    if (typeof value === 'string') return removed.has(value);
    if (Array.isArray(value)) return value.some(containsRemovedId);
    if (typeof value === 'object' && value !== null) {
      return Object.values(value).some(containsRemovedId);
    }
    return false;
  };
  queryClient.removeQueries({
    predicate: ({ queryKey }) => {
      const [root, path] = queryKey;
      if (root === 'households' && path === 'by-user') return false;
      if ((root === 'RecipeCover' || root === 'RecipeStepImage') && typeof path === 'string') {
        return removed.has(path.split('/')[0]);
      }
      return unscopedHouseholdRoots.has(String(root)) || containsRemovedId(queryKey);
    },
  });
}
