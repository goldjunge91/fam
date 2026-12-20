import type { TypedSupabaseClient } from '@/lib/backend/supabase/remote-client';
import { throwIfSyncAborted } from '@/lib/sync/cancellation';

export function shoppingHistoryItemIds(history: unknown): string[] | null {
  if (!Array.isArray(history) || history.length === 0) return null;

  const ids: string[] = [];
  for (const row of history) {
    if (row === null || typeof row !== 'object' || Array.isArray(row)) return null;
    const id = (row as Record<string, unknown>).shopping_item_id;
    if (typeof id !== 'string' || id.trim().length === 0) return null;
    ids.push(id);
  }

  return new Set(ids).size === ids.length ? ids : null;
}

/** Ein geänderter Listenartikel löst denselben Fehler aus wie ein zweiter Einkauf. */
export async function hasConfirmedPurchase(
  supabase: TypedSupabaseClient,
  args: Record<string, unknown>,
  signal?: AbortSignal,
) {
  const householdId = args.p_household_id;
  const itemIds = shoppingHistoryItemIds(args.p_history);
  if (!itemIds || typeof householdId !== 'string' || !householdId) return false;

  const request = supabase
    .from('shopping_history')
    .select('household_id, shopping_item_id, shopping_run_id, run_state')
    .eq('household_id', householdId)
    .in('shopping_item_id', itemIds)
    .eq('run_state', 'active');
  if (signal) request.abortSignal(signal);
  const { data, error } = await request;
  throwIfSyncAborted(signal);
  if (error || !data) return false;

  const confirmed = new Set(
    data
      .filter(
        (row) =>
          row.household_id === householdId &&
          row.run_state === 'active' &&
          row.shopping_run_id &&
          row.shopping_run_id !== args.p_shopping_run_id,
      )
      .map((row) => row.shopping_item_id),
  );
  return itemIds.every((id) => confirmed.has(id));
}
