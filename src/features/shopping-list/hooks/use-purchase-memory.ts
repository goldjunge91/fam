import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import * as Crypto from 'expo-crypto';
import { useEffect } from 'react';
import { getDatabase } from '@/lib/db/local-client';
import { enqueueMutationStepsInExclusiveTransaction } from '@/lib/db/outbox';
import {
  type AddShoppingItemInput,
  buildAddOrMergeShoppingItemMutation,
} from '@/lib/db/shopping-list-merge';
import { triggerHouseholdSync } from '@/lib/sync/sync-runner';
import { addRestockItems } from '../domain-logik/add-restock-items';
import { readPurchaseMemory } from '../domain-logik/purchase-memory';
import { applyShoppingRunCounteraction } from '../domain-logik/shopping-run';
import { type SetRestockFeedbackInput, setRestockFeedback } from '../preferences/restock-feedback';

const affectsMemory = new Set([
  'shopping_list_items',
  'fridge_items',
  'restock_feedback',
  'transactions',
  'products',
  'gamification_household_timezone_versions',
]);

export function usePurchaseMemory(householdId: string | undefined) {
  const client = useQueryClient();
  useEffect(() => {
    if (!householdId) return;
    return client.getQueryCache().subscribe((event) => {
      if (event.type !== 'updated' || event.action.type !== 'invalidate') return;
      const [entity, scope] = event.query.queryKey;
      if (
        typeof entity === 'string' &&
        affectsMemory.has(entity) &&
        (scope === householdId ||
          entity === 'products' ||
          entity === 'gamification_household_timezone_versions')
      ) {
        void client.invalidateQueries({ queryKey: ['shopping_history', householdId] });
      }
    });
  }, [client, householdId]);
  return useQuery({
    queryKey: ['shopping_history', householdId],
    enabled: !!householdId,
    networkMode: 'always',
    queryFn: async () => {
      if (!householdId) throw new Error('Haushalt fehlt.');
      return readPurchaseMemory(await getDatabase(), householdId);
    },
    refetchInterval: ({ state }) => (state.data?.pending || !state.data?.ready ? 15000 : 60000),
  });
}

type Selection = Omit<AddShoppingItemInput, 'household_id'>;
type Action =
  | { kind: 'add'; items: (Selection & { key: string; lastRunId: string })[] }
  | { kind: 'repeat'; items: Selection[] }
  | { kind: 'feedback'; input: SetRestockFeedbackInput }
  | { kind: 'reverse' | 'restore'; runId: string }
  | { kind: 'retry' };

export function usePurchaseAction(householdId: string, userId: string | undefined) {
  const client = useQueryClient();
  return useMutation({
    networkMode: 'always',
    mutationFn: async (action: Action) => {
      const db = await getDatabase();
      if (action.kind === 'retry') {
        await triggerHouseholdSync([householdId], true, client);
      } else if (action.kind === 'add') {
        const current = await readPurchaseMemory(db, householdId);
        const items = action.items.filter((item) =>
          current.needs.some(
            (n) => n.key === item.key && n.lastRunId === item.lastRunId && n.kind !== 'useFirst',
          ),
        );
        if (!items.length) return 0;
        return (await addRestockItems(db, householdId, items)).length;
      } else if (action.kind === 'feedback') {
        await setRestockFeedback(db, { ...action.input, householdId });
      } else if (action.kind === 'repeat') {
        await enqueueMutationStepsInExclusiveTransaction(db, async (txn, append) => {
          for (const item of action.items) {
            await append(
              await buildAddOrMergeShoppingItemMutation(txn, Crypto.randomUUID(), {
                ...item,
                household_id: householdId,
              }),
            );
          }
        });
      } else {
        await applyShoppingRunCounteraction(db, {
          shoppingRunId: action.runId,
          householdId,
          action: action.kind,
          operationId: Crypto.randomUUID(),
          createdAt: new Date().toISOString(),
          actorAccountId: userId,
        });
      }
      return 1;
    },
    onSettled: async (_data, _error, action) => {
      await client.invalidateQueries({ queryKey: ['shopping_history', householdId] });
      if (action.kind === 'repeat' || action.kind === 'add')
        await client.invalidateQueries({ queryKey: ['shopping_list_items', householdId] });
    },
  });
}
