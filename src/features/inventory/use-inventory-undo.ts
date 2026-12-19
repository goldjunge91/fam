import { useMutation, useQueryClient } from '@tanstack/react-query';
import * as Crypto from 'expo-crypto';

import { getDatabase } from '@/lib/db/local-client';
import { enqueueMutations, enqueueMutationsInExclusiveTransaction } from '@/lib/db/outbox';
import { toInventoryQuantityUnits } from '@/lib/inventory-quantity';
import {
  createInventoryConsumeReversalMutation,
  createInventoryQuantityRestoreMutation,
  createInventoryQuantityReversalMutation,
} from '@/lib/sync/inventory-quantity';
import {
  createInventoryConsumeEvidence,
  INVENTORY_CONSUME_REASON,
} from './domain/consume-contract';
import {
  inventoryUndoMode,
  inverseTransactionType,
  undoTransactionNotes,
} from './inventory-lifecycle';
import { groupedMoveMutation, useInventoryActor } from './inventory-mutation-helpers';
import { readFridgeItemRow } from './use-inventory-items';
import {
  isInventoryMoveTransaction,
  type LocalInventoryTransaction,
} from './use-inventory-transactions';

type MoveLedgerLeg = {
  id: string;
  type: 'in' | 'out';
  quantity: number;
  location_id: string | null;
  fridge_item_id: string | null;
  reversal_of: string | null;
};

async function enqueueConsumeReversal(
  db: Awaited<ReturnType<typeof getDatabase>>,
  transaction: LocalInventoryTransaction,
  actor: string | null,
): Promise<void> {
  const itemId = transaction.fridge_item_id;
  const consumeOperationId = transaction.consume_operation_id;
  if (!itemId || !consumeOperationId) {
    throw new Error('Die Consume-Provenienz ist unvollständig.');
  }

  const operationId = Crypto.randomUUID();
  const reversalTransactionId = Crypto.randomUUID();
  const now = new Date().toISOString();

  await enqueueMutationsInExclusiveTransaction(db, async (txn) => {
    // The history query exposes decimal UI quantities. Read the persisted
    // source row here so Undo always restores the exact integer quantity that
    // the committed Consume wrote, regardless of the device that opened it.
    const source = await txn.getFirstAsync<{
      id: string;
      operation_id: string | null;
      consume_operation_id: string | null;
      consume_action: string | null;
      household_id: string;
      fridge_item_id: string | null;
      product_id: string | null;
      quantity: number;
      location_id: string | null;
      reason: string | null;
      sync_sequence: number | null;
    }>(
      `select id, operation_id, consume_operation_id, consume_action,
              household_id, fridge_item_id, product_id, quantity, location_id, reason,
              sync_sequence
         from transactions
        where id = ? and household_id = ?
          and consume_operation_id = ? and consume_action = 'consume'
        limit 1`,
      [transaction.id, transaction.household_id, consumeOperationId],
    );
    if (!source) throw new Error('Die Consume-Provenienz ist unvollständig.');
    const sourceConsumeOperationId = source.consume_operation_id;
    const sourceItemId = source.fridge_item_id;
    if (
      source.operation_id === null ||
      typeof sourceConsumeOperationId !== 'string' ||
      typeof sourceItemId !== 'string' ||
      sourceItemId !== itemId ||
      source.reason !== INVENTORY_CONSUME_REASON ||
      source.quantity <= 0
    ) {
      throw new Error('Die Consume-Provenienz ist unvollständig.');
    }

    const existingUndo = await txn.getFirstAsync<{ id: string }>(
      `select id from transactions
        where household_id = ? and consume_operation_id = ? and consume_action = 'undo'
        limit 1`,
      [transaction.household_id, consumeOperationId],
    );
    if (existingUndo) throw new Error('Dieser Verbrauch wurde bereits rückgängig gemacht.');

    const item = await readFridgeItemRow(txn, {
      id: itemId,
      householdId: transaction.household_id,
    });
    if (!item) throw new Error('Der Bestand ist lokal nicht vorhanden.');

    const itemUnits = toInventoryQuantityUnits(item.quantity);
    if (item.deleted_at !== null) {
      if (itemUnits !== 0 || !Number.isSafeInteger(source.sync_sequence)) {
        throw new Error(
          'Der Consume-Undo ist nach einer zwischenzeitlichen Bestandsänderung nicht sicher.',
        );
      }
      // A deleted item needs a fully ordered ledger. An unsequenced local row
      // could precede or follow the source, so event time cannot prove safety.
      const interveningTransaction = await txn.getFirstAsync<{ id: string }>(
        `select id
           from transactions
          where household_id = ?
            and fridge_item_id = ?
            and id <> ?
            and (sync_sequence is null or sync_sequence > ?)
          limit 1`,
        [transaction.household_id, itemId, source.id, source.sync_sequence],
      );
      if (interveningTransaction) {
        throw new Error(
          'Der Consume-Undo ist nach einer zwischenzeitlichen Bestandsänderung nicht sicher.',
        );
      }
    }
    const resultUnits = item.deleted_at !== null ? source.quantity : itemUnits + source.quantity;
    return [
      createInventoryConsumeReversalMutation({
        payload: {
          operation_id: operationId,
          reversal_transaction_id: reversalTransactionId,
          reversal_of: source.id,
          consume_operation_id: sourceConsumeOperationId,
          item_id: sourceItemId,
          household_id: source.household_id,
          created_at: now,
          notes: '[Undone] Gegenbuchung',
        },
        transaction: {
          id: reversalTransactionId,
          operation_id: operationId,
          reversal_of: source.id,
          consume_operation_id: sourceConsumeOperationId,
          consume_action: 'undo',
          household_id: source.household_id,
          fridge_item_id: sourceItemId,
          product_id: source.product_id ?? item.product_id,
          actor,
          type: 'in',
          quantity: source.quantity,
          location_id: item.location_id ?? source.location_id,
          reason: null,
          previous_expiry_date: null,
          notes: '[Undone] Gegenbuchung',
          undone: false,
          created_at: now,
        },
        resultQuantity: resultUnits,
        restore: item.deleted_at !== null,
        nowMs: Date.now(),
      }),
    ];
  });
}

async function enqueueQuantityReversal(
  db: Awaited<ReturnType<typeof getDatabase>>,
  transaction: LocalInventoryTransaction,
  actor: string | null,
  mode: ReturnType<typeof inventoryUndoMode>,
): Promise<void> {
  if (!transaction.fridge_item_id) {
    throw new Error('Diese Buchung ist keinem Bestandslos zugeordnet.');
  }
  const fridgeItemId = transaction.fridge_item_id;

  const inverseType = inverseTransactionType(transaction.type);

  const now = new Date().toISOString();
  const nowMs = Date.now();
  await enqueueMutationsInExclusiveTransaction(db, async (txn) => {
    const item = await readFridgeItemRow(txn, {
      id: fridgeItemId,
      householdId: transaction.household_id,
    });
    if (!item) throw new Error('Der Bestand ist lokal nicht vorhanden.');

    const existingReversal = await txn.getFirstAsync<{ id: string }>(
      `select id from transactions where household_id = ? and reversal_of = ? limit 1`,
      [transaction.household_id, transaction.id],
    );
    if (existingReversal) throw new Error('Diese Buchung wurde bereits rückgängig gemacht.');

    // item kommt ueber readFridgeItemRow/mapFridgeItemRow (dezimal) und wird
    // hier konvertiert; transaction.quantity ist ein roher Ledger-Read und
    // bereits Integer-Tausendstel (keine zweite Konversion).
    const itemUnits = toInventoryQuantityUnits(item.quantity);
    const transactionUnits = transaction.quantity;
    let resultUnits: number;
    const restore = item.deleted_at !== null;

    if (restore) {
      const isFullyConsumedQuantityOperation =
        transaction.operation_id !== undefined &&
        transaction.operation_id !== null &&
        transaction.type === 'out' &&
        itemUnits === 0;
      if (
        transaction.type === 'in' ||
        (!isFullyConsumedQuantityOperation && itemUnits !== transactionUnits)
      ) {
        throw new Error('Der Bestand wurde zwischenzeitlich verändert.');
      }
      resultUnits = isFullyConsumedQuantityOperation ? transactionUnits : itemUnits;
    } else {
      resultUnits =
        inverseType === 'out' ? itemUnits - transactionUnits : itemUnits + transactionUnits;
      if (resultUnits < 0) {
        throw new Error('Die Gegenbuchung würde eine negative Bestandsmenge erzeugen.');
      }
    }

    const reversalTransactionId = Crypto.randomUUID();
    const notes = undoTransactionNotes(mode, transaction.type);
    return [
      createInventoryQuantityReversalMutation({
        payload: {
          reversal_transaction_id: reversalTransactionId,
          reversal_of: transaction.id,
          item_id: item.id,
          household_id: transaction.household_id,
          created_at: now,
          notes,
        },
        transaction: {
          id: reversalTransactionId,
          reversal_of: transaction.id,
          household_id: transaction.household_id,
          fridge_item_id: item.id,
          product_id: transaction.product_id ?? item.product_id,
          actor,
          type: inverseType,
          quantity: transactionUnits,
          location_id: item.location_id ?? transaction.location_id,
          reason: null,
          previous_expiry_date: null,
          notes,
          undone: false,
          created_at: now,
        },
        resultQuantity: resultUnits,
        restore,
        nowMs,
      }),
    ];
  });
}

async function enqueueMoveReversal(
  db: Awaited<ReturnType<typeof getDatabase>>,
  transaction: LocalInventoryTransaction,
  actor: string | null,
  mode: ReturnType<typeof inventoryUndoMode>,
): Promise<void> {
  if (!transaction.operation_id) throw new Error('Die Move-Provenienz ist unvollständig.');

  const legs = await db.getAllAsync<MoveLedgerLeg>(
    `select id, type, quantity, location_id, fridge_item_id, reversal_of
       from transactions
      where household_id = ? and operation_id = ?
      order by type`,
    [transaction.household_id, transaction.operation_id],
  );
  const outLeg = legs.find((leg) => leg.type === 'out');
  const inLeg = legs.find((leg) => leg.type === 'in');
  if (legs.length !== 2 || !outLeg || !inLeg || !outLeg.fridge_item_id) {
    throw new Error('Die Move-Provenienz ist unvollständig.');
  }
  if (outLeg.fridge_item_id !== inLeg.fridge_item_id) {
    throw new Error('Die Move-Legs gehören nicht zum selben Bestand.');
  }

  const existingReversal = await db.getFirstAsync<{ id: string }>(
    `select id from transactions where household_id = ? and reversal_of = ? limit 1`,
    [transaction.household_id, transaction.operation_id],
  );
  if (existingReversal) throw new Error('Diese Verschiebung wurde bereits rückgängig gemacht.');

  const item = await db.getFirstAsync<{
    id: string;
    household_id: string;
    location_id: string | null;
    quantity: number;
    deleted_at: number | null;
    product_id: string | null;
  }>(
    `select id, household_id, location_id, quantity, deleted_at, product_id
       from fridge_items
      where id = ? and household_id = ?`,
    [outLeg.fridge_item_id, transaction.household_id],
  );
  if (!item || item.deleted_at !== null) {
    throw new Error('Der Bestand wurde zwischenzeitlich verändert.');
  }
  if (item.location_id !== inLeg.location_id || item.quantity !== inLeg.quantity) {
    throw new Error('Der Bestand wurde zwischenzeitlich verändert.');
  }

  const now = new Date().toISOString();
  await enqueueMutations(db, [
    groupedMoveMutation({
      itemId: item.id,
      householdId: item.household_id,
      productId: item.product_id,
      quantity: item.quantity,
      expectedLocationId: inLeg.location_id,
      newLocationId: outLeg.location_id,
      actor,
      createdAt: now,
      nowMs: Date.now(),
      reversalOf: transaction.operation_id,
      notes: undoTransactionNotes(mode, transaction.type),
    }),
  ]);
}

async function isMoveTransaction(
  db: Awaited<ReturnType<typeof getDatabase>>,
  transaction: LocalInventoryTransaction,
): Promise<boolean> {
  if (transaction.operation_legs !== undefined) {
    return isInventoryMoveTransaction(transaction);
  }
  if (transaction.operation_id === undefined || transaction.operation_id === null) return false;

  const operation = await db.getFirstAsync<{ legs: number }>(
    `select count(*) as legs
       from transactions
      where household_id = ? and operation_id = ?`,
    [transaction.household_id, transaction.operation_id],
  );
  return operation?.legs === 2;
}

async function enqueueConsumeRestoration(
  db: Awaited<ReturnType<typeof getDatabase>>,
  transaction: LocalInventoryTransaction,
  actor: string | null,
): Promise<{
  householdId: string;
  sourceEvidence: NonNullable<ReturnType<typeof createInventoryConsumeEvidence>>;
}> {
  const itemId = transaction.fridge_item_id;
  const consumeOperationId = transaction.consume_operation_id;
  if (!itemId || !consumeOperationId || transaction.consume_action !== 'undo') {
    throw new Error('Diese Buchung ist kein Consume-Undo.');
  }

  const operationId = Crypto.randomUUID();
  const transactionId = Crypto.randomUUID();
  const now = new Date().toISOString();
  let sourceQuantity: number | undefined;
  let expiryDate: string | null = null;
  let originalOccurredAt: string | null = null;

  await enqueueMutationsInExclusiveTransaction(db, async (txn) => {
    const original = await txn.getFirstAsync<{
      id: string;
      quantity: number;
      product_id: string | null;
      location_id: string | null;
      fridge_item_id: string | null;
      created_at: string | null;
      consume_expiry_date: string | null;
    }>(
      `select id, quantity, product_id, location_id, fridge_item_id, created_at,
              consume_expiry_date
         from transactions
        where household_id = ?
          and consume_operation_id = ?
          and consume_action = 'consume'
        limit 1`,
      [transaction.household_id, consumeOperationId],
    );
    if (!original) throw new Error('Der ursprüngliche Consume wurde nicht gefunden.');
    const originalItemId = original.fridge_item_id;
    if (typeof originalItemId !== 'string' || originalItemId !== itemId) {
      throw new Error('Der ursprüngliche Consume wurde nicht gefunden.');
    }

    const undo = await txn.getFirstAsync<{
      id: string;
      reversal_of: string | null;
      consume_operation_id: string | null;
      consume_action: string | null;
      type: string;
      quantity: number;
    }>(
      `select id, reversal_of, consume_operation_id, consume_action, type, quantity
         from transactions
        where id = ? and household_id = ?
          and consume_operation_id = ? and consume_action = 'undo'
        limit 1`,
      [transaction.id, transaction.household_id, consumeOperationId],
    );
    if (
      !undo ||
      undo.reversal_of !== original.id ||
      undo.type !== 'in' ||
      undo.quantity !== original.quantity
    ) {
      throw new Error('Consume-Redo benötigt das bestätigte Consume-Undo.');
    }

    const existingRedo = await txn.getFirstAsync<{ id: string }>(
      `select id from transactions
        where household_id = ? and consume_operation_id = ? and consume_action = 'redo'
        limit 1`,
      [transaction.household_id, consumeOperationId],
    );
    if (existingRedo) throw new Error('Dieser Verbrauch wurde bereits erneut ausgeführt.');

    const item = await readFridgeItemRow(txn, {
      id: itemId,
      householdId: transaction.household_id,
    });
    if (!item || item.deleted_at !== null) {
      throw new Error('Der Bestand wurde zwischenzeitlich verändert.');
    }
    const itemUnits = toInventoryQuantityUnits(item.quantity);
    if (itemUnits < original.quantity) {
      throw new Error('Der Bestand erlaubt den exakten Consume-Redo nicht.');
    }

    sourceQuantity = original.quantity;
    expiryDate =
      typeof original.consume_expiry_date === 'string' ? original.consume_expiry_date : null;
    originalOccurredAt = typeof original.created_at === 'string' ? original.created_at : null;
    return [
      createInventoryQuantityRestoreMutation({
        payload: {
          operation_id: operationId,
          transaction_id: transactionId,
          reversal_of: undo.id,
          consume_operation_id: consumeOperationId,
          item_id: itemId,
          household_id: transaction.household_id,
          created_at: now,
        },
        transaction: {
          id: transactionId,
          operation_id: operationId,
          reversal_of: undo.id,
          consume_operation_id: consumeOperationId,
          consume_action: 'redo',
          household_id: transaction.household_id,
          fridge_item_id: itemId,
          product_id: original.product_id ?? item.product_id,
          actor,
          type: 'out',
          quantity: original.quantity,
          location_id: item.location_id ?? original.location_id,
          reason: INVENTORY_CONSUME_REASON,
          previous_expiry_date: null,
          notes: '[Redo] Erneuter Verbrauch',
          undone: false,
          created_at: now,
        },
        resultQuantity: itemUnits - original.quantity,
        nowMs: Date.now(),
      }),
    ];
  });

  if (sourceQuantity === undefined) {
    throw new Error('Consume-Redo-Evidence konnte nicht aktiviert werden.');
  }
  const sourceEvidence = createInventoryConsumeEvidence({
    operationId,
    consumeOperationId,
    itemId,
    householdId: transaction.household_id,
    type: 'out',
    reason: INVENTORY_CONSUME_REASON,
    quantity: sourceQuantity,
    consumeAction: 'redo',
    committed: true,
    expiryDate,
    occurredAt: originalOccurredAt,
  });
  if (!sourceEvidence) throw new Error('Consume-Redo-Evidence konnte nicht aktiviert werden.');

  return { householdId: transaction.household_id, sourceEvidence };
}

export function useUndoInventoryTransactionMutation() {
  const queryClient = useQueryClient();
  const actor = useInventoryActor();

  return useMutation({
    networkMode: 'always',
    mutationFn: async ({ transaction }: { transaction: LocalInventoryTransaction }) => {
      if (transaction.reversal_of !== undefined && transaction.reversal_of !== null) {
        throw new Error('Eine Gegenbuchung kann nicht erneut rückgängig gemacht werden.');
      }
      if (transaction.undone) {
        throw new Error('Diese Buchung wurde bereits rückgängig gemacht.');
      }

      const mode = inventoryUndoMode(transaction.created_at, new Date());
      const db = await getDatabase();
      if (
        transaction.consume_action === 'consume' &&
        transaction.reason === INVENTORY_CONSUME_REASON
      ) {
        await enqueueConsumeReversal(db, transaction, actor);
      } else if (await isMoveTransaction(db, transaction)) {
        await enqueueMoveReversal(db, transaction, actor, mode);
      } else {
        await enqueueQuantityReversal(db, transaction, actor, mode);
      }
      return transaction.household_id;
    },
    onSuccess: (householdId) => {
      queryClient.invalidateQueries({ queryKey: ['fridge_items', householdId] });
      queryClient.invalidateQueries({ queryKey: ['fridge_items_grouped', householdId] });
      queryClient.invalidateQueries({ queryKey: ['transactions', householdId] });
      queryClient.invalidateQueries({ queryKey: ['sync-status'] });
    },
  });
}

export function useRedoInventoryTransactionMutation() {
  const queryClient = useQueryClient();
  const actor = useInventoryActor();

  return useMutation({
    networkMode: 'always',
    mutationFn: async ({ transaction }: { transaction: LocalInventoryTransaction }) => {
      if (transaction.consume_action !== 'undo') {
        throw new Error('Nur ein Consume-Undo kann erneut ausgeführt werden.');
      }
      if (transaction.has_reversal === true || transaction.has_reversal === 1) {
        throw new Error('Dieser Verbrauch wurde bereits erneut ausgeführt.');
      }
      const db = await getDatabase();
      return enqueueConsumeRestoration(db, transaction, actor);
    },
    onSuccess: ({ householdId }) => {
      queryClient.invalidateQueries({ queryKey: ['fridge_items', householdId] });
      queryClient.invalidateQueries({ queryKey: ['fridge_items_grouped', householdId] });
      queryClient.invalidateQueries({ queryKey: ['transactions', householdId] });
      queryClient.invalidateQueries({ queryKey: ['sync-status'] });
    },
  });
}
