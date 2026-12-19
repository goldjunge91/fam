import * as Crypto from 'expo-crypto';

import { useSession } from '@/features/auth/session-provider';
import type { EnqueueMutationInput } from '@/lib/db/outbox';
import { isPositiveIntegerThousandths } from '@/lib/inventory-quantity';
import { createInventoryMoveMutation } from '@/lib/sync/inventory-quantity';

export function useInventoryActor(): string | null {
  const { session } = useSession();
  return session?.user.id ?? null;
}

/** Konvention (fam-lem.27.10): input.quantity ist immer bereits Integer-Tausendstel. */
export function groupedMoveMutation(input: {
  itemId: string;
  householdId: string;
  productId: string | null;
  quantity: number;
  expectedLocationId: string | null;
  newLocationId: string | null;
  actor: string | null;
  createdAt: string;
  nowMs: number;
  reversalOf?: string | null;
  notes?: string | null;
}): EnqueueMutationInput {
  if (!isPositiveIntegerThousandths(input.quantity)) {
    throw new Error('Ledger-Buchungen benötigen eine positive Menge.');
  }

  const operationId = Crypto.randomUUID();
  const outTransactionId = Crypto.randomUUID();
  const inTransactionId = Crypto.randomUUID();
  const commonTransaction = {
    household_id: input.householdId,
    product_id: input.productId,
    actor: input.actor,
    quantity: input.quantity,
    reason: null,
    consume_operation_id: null,
    consume_action: null,
    previous_expiry_date: null,
    notes: input.notes ?? null,
    undone: false,
    created_at: input.createdAt,
    fridge_item_id: input.itemId,
    operation_id: operationId,
    reversal_of: input.reversalOf ?? null,
  } as const;

  return createInventoryMoveMutation({
    payload: {
      operation_id: operationId,
      item_id: input.itemId,
      household_id: input.householdId,
      expected_location_id: input.expectedLocationId,
      new_location_id: input.newLocationId,
      expected_quantity: input.quantity,
      out_transaction_id: outTransactionId,
      in_transaction_id: inTransactionId,
      created_at: input.createdAt,
      reversal_of: input.reversalOf ?? null,
      notes: input.notes ?? null,
    },
    outTransaction: {
      id: outTransactionId,
      ...commonTransaction,
      type: 'out',
      location_id: input.expectedLocationId,
    },
    inTransaction: {
      id: inTransactionId,
      ...commonTransaction,
      type: 'in',
      location_id: input.newLocationId,
    },
    nowMs: input.nowMs,
  });
}
