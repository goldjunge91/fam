import { useMutation, useQueryClient } from '@tanstack/react-query';
import * as Crypto from 'expo-crypto';

import { useSession } from '@/features/auth/session-provider';
import { trackAnalyticsEvent } from '@/lib/analytics';
import { getSupabase } from '@/lib/backend/supabase/remote-client';
import type { Database } from '@/lib/database.types';
import { getDatabase } from '@/lib/db/local-client';
import {
  type EnqueueMutationInput,
  enqueueMutations,
  enqueueMutationsInExclusiveTransaction,
} from '@/lib/db/outbox';
import type { FridgeItemConflict } from '@/lib/db/outbox-conflicts';
import { isPositiveIntegerThousandths, toInventoryQuantityUnits } from '@/lib/inventory-quantity';
import {
  createInventoryConsumeReversalMutation,
  createInventoryMoveMutation,
  createInventoryQuantityCorrectionMutation,
  createInventoryQuantityDeleteMutation,
  createInventoryQuantityMutation,
  createInventoryQuantityRestoreMutation,
  createInventoryQuantityReversalMutation,
  createInventorySplitMutation,
} from '@/lib/sync/inventory-quantity';
import { applyLocalMirrorWrite } from '@/lib/sync/mirror-write';
import {
  discardInventoryConflict,
  reconfirmInventoryQuantityCorrection,
} from '@/lib/sync/resolve-inventory-conflict';
import { normalizeUnit } from '@/lib/units';
import type { WasteReason } from './components/waste-inventory-item-sheet';
import {
  createInventoryConsumeEvidence,
  createInventoryConsumeIds,
  INVENTORY_CONSUME_REASON,
} from './domain/consume-contract';
import {
  inventoryUndoMode,
  inverseTransactionType,
  type LifecycleItem,
  planOpenInventoryItem,
  undoTransactionNotes,
} from './inventory-lifecycle';
import type { LocalInventoryItem } from './use-inventory-items';
import { readFridgeItemRow } from './use-inventory-items';
import {
  isInventoryMoveTransaction,
  type LocalInventoryTransaction,
} from './use-inventory-transactions';

export type FridgeItem = {
  id: string;
  household_id: string;
  location_id: string | null;
  product_id: string | null;
  name: string;
  quantity: number;
  unit: string;
  package_size: number | null;
  package_size_unit: string | null;
  expiry_date: string | null;
  opened_at?: string | null;
  vacuum_sealed?: boolean;
  expiry_user_set?: boolean;
};

type TransactionPayload = Omit<
  Database['public']['Tables']['transactions']['Row'],
  | 'operation_id'
  | 'reversal_of'
  | 'consume_operation_id'
  | 'consume_action'
  | 'consume_expiry_date'
  | 'sync_sequence'
  | 'origin_item_id'
  | 'origin_quantity'
> & {
  operation_id: string | null;
  reversal_of: string | null;
  consume_operation_id?: string | null;
  consume_action?: 'consume' | 'undo' | 'redo' | null;
  consume_expiry_date?: string | null;
  origin_item_id?: string | null;
  origin_quantity?: number | null;
};
type TransactionDraft = Omit<TransactionPayload, 'operation_id' | 'reversal_of'> & {
  operation_id?: string | null;
  reversal_of?: string | null;
};

/**
 * Konvention (fam-lem.27.10): `payload.quantity` ist immer bereits Integer-
 * Tausendstel. Aufrufer konvertieren Dezimalwerte (UI, LifecycleItem-Plan)
 * an ihrer eigenen Grenze, bevor sie diese Funktion aufrufen.
 */
function transactionMutation(payload: TransactionDraft, nowMs: number): EnqueueMutationInput {
  if (!isPositiveIntegerThousandths(payload.quantity)) {
    throw new Error('Ledger-Buchungen benötigen eine positive Menge.');
  }

  const normalizedPayload: TransactionPayload = {
    operation_id: null,
    reversal_of: null,
    ...payload,
  };
  return {
    entity: 'transactions',
    entityId: normalizedPayload.id,
    op: 'insert',
    payload: normalizedPayload,
    applyLocally: (txn) =>
      applyLocalMirrorWrite(txn, 'transactions', 'insert', normalizedPayload, nowMs),
  };
}

function assertValidInventoryQuantity(quantity: number): void {
  if (!Number.isFinite(quantity) || quantity < 0) {
    throw new Error('Bestandsmengen müssen endlich und nicht negativ sein.');
  }
  toInventoryQuantityUnits(quantity);
}

/** Konvention (fam-lem.27.10): input.quantity ist immer bereits Integer-Tausendstel. */
function groupedMoveMutation(input: {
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

function lifecycleItemFromLocal(item: LocalInventoryItem) {
  return {
    id: item.id,
    householdId: item.household_id,
    locationId: item.location_id,
    productId: item.product_id,
    name: item.name,
    quantity: item.quantity,
    unit: item.unit,
    expiryDate: item.expiry_date,
    openedAt: item.opened_at ?? null,
    vacuumSealed: Boolean(item.vacuum_sealed),
    expiryUserSet: Boolean(item.expiry_user_set),
    packageSize: item.package_size,
    packageSizeUnit: item.package_size_unit,
    addedBy: item.added_by,
    locationKind: item.location_kind ?? null,
    updatedAt: item.updated_at ?? null,
  } as const;
}

function lifecycleItemPayload(item: LifecycleItem) {
  return {
    id: item.id,
    household_id: item.householdId,
    location_id: item.locationId,
    product_id: item.productId,
    name: item.name,
    quantity: item.quantity,
    unit: item.unit,
    package_size:
      item.packageSize !== null && item.packageSize !== undefined
        ? toInventoryQuantityUnits(item.packageSize)
        : null,
    package_size_unit: item.packageSizeUnit,
    expiry_date: item.expiryDate,
    added_by: item.addedBy,
    opened_at: item.openedAt,
    vacuum_sealed: item.vacuumSealed,
    expiry_user_set: item.expiryUserSet,
  };
}

function lifecyclePatchPayload(patch: Partial<LifecycleItem>) {
  return {
    ...(patch.quantity !== undefined ? { quantity: patch.quantity } : {}),
    ...(patch.expiryDate !== undefined ? { expiry_date: patch.expiryDate } : {}),
    ...(patch.openedAt !== undefined ? { opened_at: patch.openedAt } : {}),
    ...(patch.vacuumSealed !== undefined ? { vacuum_sealed: patch.vacuumSealed } : {}),
    ...(patch.expiryUserSet !== undefined ? { expiry_user_set: patch.expiryUserSet } : {}),
  };
}

function useInventoryActor(): string | null {
  const { session } = useSession();
  return session?.user.id ?? null;
}

export function useAddFridgeItemMutation() {
  const queryClient = useQueryClient();
  const actor = useInventoryActor();

  return useMutation({
    networkMode: 'always',
    mutationFn: async (item: Omit<FridgeItem, 'id'>) => {
      const db = await getDatabase();
      const id = Crypto.randomUUID();
      const now = new Date().toISOString();
      const nowMs = Date.now();
      const normUnit = normalizeUnit(item.unit);
      const normPackageUnit = item.package_size_unit ? normalizeUnit(item.package_size_unit) : null;
      // Persistenzgrenze (contract.md Abschnitt 3, fam-lem.27.10): item.quantity/
      // package_size sind Dezimal-UI-Eingabe, die Spalten sind Integer-Tausendstel.
      const row = {
        id,
        ...item,
        quantity: toInventoryQuantityUnits(item.quantity),
        package_size:
          item.package_size !== null && item.package_size !== undefined
            ? toInventoryQuantityUnits(item.package_size)
            : null,
        unit: normUnit,
        package_size_unit: normPackageUnit,
        opened_at: item.opened_at ?? null,
        vacuum_sealed: item.vacuum_sealed ?? false,
        expiry_user_set: item.expiry_user_set ?? item.expiry_date !== null,
      };
      const transactionId = Crypto.randomUUID();
      const transaction: TransactionDraft = {
        id: transactionId,
        household_id: item.household_id,
        fridge_item_id: id,
        product_id: item.product_id,
        actor,
        type: 'in',
        quantity: row.quantity,
        location_id: item.location_id,
        reason: null,
        previous_expiry_date: null,
        notes: null,
        undone: false,
        created_at: now,
      };

      await enqueueMutations(db, [
        {
          entity: 'fridge_items',
          entityId: id,
          op: 'insert',
          payload: { ...row, created_at: now, updated_at: now },
          applyLocally: (txn) =>
            applyLocalMirrorWrite(
              txn,
              'fridge_items',
              'insert',
              { ...row, created_at: now },
              nowMs,
            ),
        },
        transactionMutation(transaction, nowMs),
      ]);

      return id;
    },
    onSuccess: (_, variables) => {
      trackAnalyticsEvent('inventory_item.create.completed');
      queryClient.invalidateQueries({ queryKey: ['fridge_items', variables.household_id] });
      queryClient.invalidateQueries({ queryKey: ['fridge_items_grouped', variables.household_id] });
      queryClient.invalidateQueries({ queryKey: ['transactions', variables.household_id] });
      queryClient.invalidateQueries({ queryKey: ['sync-status'] });
    },
  });
}

export function useUpdateInventoryItemQuantityMutation() {
  const queryClient = useQueryClient();
  const actor = useInventoryActor();

  return useMutation({
    networkMode: 'always',
    mutationFn: async ({
      id,
      household_id,
      delta,
    }: {
      id: string;
      household_id: string;
      delta: number;
    }) => {
      if (!Number.isFinite(delta)) {
        throw new Error('Mengenänderungen benötigen eine endliche Zahl.');
      }

      const db = await getDatabase();
      const now = new Date().toISOString();
      const nowMs = Date.now();
      let result: { id: string; newQuantityUnits: number } | undefined;

      await enqueueMutationsInExclusiveTransaction(db, async (txn) => {
        // fridge_items.quantity ist seit dem Integer-Cutover (fam-lem.30.2/
        // .30.6) bereits Integer-Tausendstel; nur `delta` ist ein Dezimal-
        // UI-Wert und wird an dieser Grenze konvertiert.
        const existing = await txn.getFirstAsync<{
          quantity: number;
          product_id: string | null;
          location_id: string | null;
        }>('select quantity, product_id, location_id from fridge_items where id = ?', [id]);
        if (!existing) return [];

        const currentUnits = existing.quantity;
        const requestedDeltaUnits = toInventoryQuantityUnits(delta);
        const newQuantityUnits = Math.max(0, currentUnits + requestedDeltaUnits);
        const effectiveDeltaUnits = newQuantityUnits - currentUnits;
        result = { id, newQuantityUnits };
        if (effectiveDeltaUnits === 0) return [];

        const transactionId = Crypto.randomUUID();
        const operationId = Crypto.randomUUID();
        const transaction: TransactionDraft = {
          id: transactionId,
          operation_id: operationId,
          household_id,
          fridge_item_id: id,
          product_id: existing.product_id,
          actor,
          type: effectiveDeltaUnits < 0 ? 'out' : 'in',
          quantity: Math.abs(effectiveDeltaUnits),
          location_id: existing.location_id,
          reason: null,
          previous_expiry_date: null,
          notes: null,
          undone: false,
          created_at: now,
        };

        return [
          createInventoryQuantityMutation({
            payload: {
              operation_id: operationId,
              transaction_id: transactionId,
              item_id: id,
              household_id,
              delta: effectiveDeltaUnits,
              created_at: now,
            },
            transaction,
            // Integer-nativ: der lokale Spiegel erhaelt die berechneten
            // Einheiten direkt, keine Rueckkonvertierung auf Dezimal.
            resultQuantity: newQuantityUnits,
            nowMs,
          }),
        ];
      });

      return result;
    },
    onSuccess: (result, variables) => {
      if (result && variables.delta >= 0) {
        trackAnalyticsEvent('inventory_item.update.completed');
      }
      queryClient.invalidateQueries({ queryKey: ['fridge_items', variables.household_id] });
      queryClient.invalidateQueries({ queryKey: ['fridge_items_grouped', variables.household_id] });
      queryClient.invalidateQueries({ queryKey: ['transactions', variables.household_id] });
      queryClient.invalidateQueries({ queryKey: ['sync-status'] });
    },
  });
}

export type InventoryConsumeMutationResult = {
  readonly id: string;
  readonly newQuantityUnits: number;
  readonly operationId: string;
  readonly consumeOperationId: string;
  readonly sourceEvidence: NonNullable<ReturnType<typeof createInventoryConsumeEvidence>>;
};

/** Verbraucht ein Los ausdrücklich und erzeugt erst nach dem lokalen Commit Evidence. */
export function useConsumeInventoryItemMutation() {
  const queryClient = useQueryClient();
  const actor = useInventoryActor();

  return useMutation({
    networkMode: 'always',
    mutationFn: async ({
      id,
      household_id,
      quantity,
    }: {
      id: string;
      household_id: string;
      quantity?: number;
    }): Promise<InventoryConsumeMutationResult> => {
      if (quantity !== undefined && (!Number.isFinite(quantity) || quantity <= 0)) {
        throw new Error('Verbrauchsmengen müssen positiv und endlich sein.');
      }
      const ids = createInventoryConsumeIds(Crypto.randomUUID);
      const db = await getDatabase();
      const now = new Date().toISOString();
      const nowMs = Date.now();
      let committed: {
        id: string;
        quantityUnits: number;
        newQuantityUnits: number;
        transactionId: string;
        expiryDate: string | null;
      } | null = null;

      await enqueueMutationsInExclusiveTransaction(db, async (txn) => {
        const existing = await txn.getFirstAsync<{
          quantity: number;
          product_id: string | null;
          location_id: string | null;
          deleted_at: number | null;
          expiry_date: string | null;
        }>(
          'select quantity, product_id, location_id, deleted_at, expiry_date from fridge_items where id = ? and household_id = ?',
          [id, household_id],
        );
        if (!existing || existing.deleted_at !== null || existing.quantity <= 0) return [];

        const requestedQuantityUnits =
          quantity === undefined ? existing.quantity : toInventoryQuantityUnits(quantity);
        const consumedQuantityUnits = Math.min(existing.quantity, requestedQuantityUnits);
        if (consumedQuantityUnits <= 0) return [];
        const transactionId = Crypto.randomUUID();
        const delta = -consumedQuantityUnits;
        committed = {
          id,
          quantityUnits: consumedQuantityUnits,
          newQuantityUnits: existing.quantity - consumedQuantityUnits,
          transactionId,
          expiryDate: typeof existing.expiry_date === 'string' ? existing.expiry_date : null,
        };
        return [
          createInventoryQuantityMutation({
            payload: {
              operation_id: ids.operationId,
              consume_operation_id: ids.consumeOperationId,
              consume_action: 'consume',
              transaction_id: transactionId,
              item_id: id,
              household_id,
              delta,
              reason: INVENTORY_CONSUME_REASON,
              created_at: now,
              expiry_date: typeof existing.expiry_date === 'string' ? existing.expiry_date : null,
            },
            transaction: {
              id: transactionId,
              operation_id: ids.operationId,
              consume_operation_id: ids.consumeOperationId,
              consume_action: 'consume',
              household_id,
              fridge_item_id: id,
              product_id: existing.product_id,
              actor,
              type: 'out',
              quantity: consumedQuantityUnits,
              location_id: existing.location_id,
              reason: INVENTORY_CONSUME_REASON,
              previous_expiry_date: null,
              consume_expiry_date:
                typeof existing.expiry_date === 'string' ? existing.expiry_date : null,
              notes: null,
              undone: false,
              created_at: now,
            },
            resultQuantity: existing.quantity - consumedQuantityUnits,
            nowMs,
          }),
        ];
      });

      if (!committed) throw new Error('Der Bestand ist lokal nicht vorhanden oder leer.');
      const committedResult = committed as {
        id: string;
        quantityUnits: number;
        newQuantityUnits: number;
        transactionId: string;
        expiryDate: string | null;
      };
      const sourceEvidence = createInventoryConsumeEvidence({
        operationId: ids.operationId,
        consumeOperationId: ids.consumeOperationId,
        itemId: committedResult.id,
        householdId: household_id,
        type: 'out',
        reason: INVENTORY_CONSUME_REASON,
        quantity: committedResult.quantityUnits,
        consumeAction: 'consume',
        committed: true,
        expiryDate: committedResult.expiryDate,
        occurredAt: now,
      });
      if (!sourceEvidence) throw new Error('Consume-Evidence konnte nicht aktiviert werden.');

      return {
        id: committedResult.id,
        newQuantityUnits: committedResult.newQuantityUnits,
        operationId: ids.operationId,
        consumeOperationId: ids.consumeOperationId,
        sourceEvidence,
      };
    },
    onSuccess: (result, variables) => {
      trackAnalyticsEvent('inventory_item.consume.completed', {
        depleted: result.newQuantityUnits === 0,
      });
      queryClient.invalidateQueries({ queryKey: ['fridge_items', variables.household_id] });
      queryClient.invalidateQueries({ queryKey: ['fridge_items_grouped', variables.household_id] });
      queryClient.invalidateQueries({ queryKey: ['transactions', variables.household_id] });
      queryClient.invalidateQueries({ queryKey: ['sync-status'] });
    },
  });
}

/** Löscht ein Los ausdrücklich. Delete erzeugt keinen Consume-Outcome. */
export function useDeleteInventoryItemMutation() {
  const queryClient = useQueryClient();
  const actor = useInventoryActor();

  return useMutation({
    networkMode: 'always',
    mutationFn: async ({ item }: { item: LocalInventoryItem }) => {
      const operationId = Crypto.randomUUID();
      const db = await getDatabase();
      const now = new Date().toISOString();
      const nowMs = Date.now();
      let deleted = false;

      await enqueueMutationsInExclusiveTransaction(db, async (txn) => {
        const existing = await txn.getFirstAsync<{
          quantity: number;
          product_id: string | null;
          location_id: string | null;
          deleted_at: number | null;
        }>(
          'select quantity, product_id, location_id, deleted_at from fridge_items where id = ? and household_id = ?',
          [item.id, item.household_id],
        );
        if (!existing || existing.deleted_at !== null || existing.quantity <= 0) return [];

        const transactionId = Crypto.randomUUID();
        deleted = true;
        return [
          createInventoryQuantityDeleteMutation({
            payload: {
              operation_id: operationId,
              transaction_id: transactionId,
              item_id: item.id,
              household_id: item.household_id,
              created_at: now,
            },
            transaction: {
              id: transactionId,
              operation_id: operationId,
              consume_operation_id: null,
              consume_action: null,
              household_id: item.household_id,
              fridge_item_id: item.id,
              product_id: existing.product_id,
              actor,
              type: 'out',
              quantity: existing.quantity,
              location_id: existing.location_id,
              reason: 'delete',
              previous_expiry_date: null,
              notes: '[Delete] Bestand entfernt',
              undone: false,
              created_at: now,
            },
            nowMs,
          }),
        ];
      });

      if (!deleted) throw new Error('Der Bestand ist lokal nicht vorhanden oder leer.');
      return item.id;
    },
    onSuccess: (_, variables) => {
      trackAnalyticsEvent('inventory_item.delete.completed');
      queryClient.invalidateQueries({ queryKey: ['fridge_items', variables.item.household_id] });
      queryClient.invalidateQueries({
        queryKey: ['fridge_items_grouped', variables.item.household_id],
      });
      queryClient.invalidateQueries({ queryKey: ['transactions', variables.item.household_id] });
      queryClient.invalidateQueries({ queryKey: ['sync-status'] });
    },
  });
}

/** Compare-and-set-Wunsch für eine bewusste Mengenkorrektur im Bearbeiten-Dialog. */
export type FridgeItemQuantityCorrection = {
  expectedQuantity: number;
  newQuantity: number;
};

export type FridgeItemMetadataPatch = Partial<
  Pick<
    FridgeItem,
    | 'product_id'
    | 'name'
    | 'unit'
    | 'package_size'
    | 'package_size_unit'
    | 'location_id'
    | 'expiry_date'
    | 'opened_at'
    | 'vacuum_sealed'
    | 'expiry_user_set'
  >
>;

/**
 * Eingabe für die manuelle Bearbeitung. `quantity` ist bewusst kein Feld hier:
 * eine reine Metadatenänderung darf nie implizit eine Menge mitschicken. Eine
 * gewollte Mengenkorrektur wird explizit über `quantityCorrection` übergeben,
 * mit der beim Öffnen des Dialogs geladenen Menge als `expectedQuantity`.
 */
export type UpdateFridgeItemInput = Pick<FridgeItem, 'id' | 'household_id'> & {
  patch: FridgeItemMetadataPatch;
  quantityCorrection?: FridgeItemQuantityCorrection;
};

export function useUpdateFridgeItemMutation() {
  const queryClient = useQueryClient();
  const actor = useInventoryActor();

  return useMutation({
    networkMode: 'always',
    mutationFn: async (item: UpdateFridgeItemInput) => {
      if (item.quantityCorrection) {
        assertValidInventoryQuantity(item.quantityCorrection.expectedQuantity);
        assertValidInventoryQuantity(item.quantityCorrection.newQuantity);
      }
      const db = await getDatabase();
      const now = new Date().toISOString();
      const nowMs = Date.now();
      let resultPayload: Record<string, unknown> = { id: item.id, household_id: item.household_id };

      await enqueueMutationsInExclusiveTransaction(db, async (txn) => {
        const existing = await txn.getFirstAsync<
          Partial<FridgeItem> & {
            quantity: number;
            location_id: string | null;
            vacuum_sealed?: boolean | number;
            expiry_user_set?: boolean | number;
          }
        >('select * from fridge_items where id = ?', [item.id]);
        if (!existing) {
          throw new Error('Der Bestand ist lokal nicht vorhanden.');
        }

        const metadataPatch: Record<string, unknown> = { id: item.id };
        if (item.patch.product_id !== undefined && item.patch.product_id !== existing.product_id) {
          metadataPatch.product_id = item.patch.product_id;
        }
        if (item.patch.name !== undefined && item.patch.name !== existing.name) {
          metadataPatch.name = item.patch.name;
        }
        if (
          item.patch.unit !== undefined &&
          normalizeUnit(item.patch.unit) !==
            (existing.unit === undefined ? undefined : normalizeUnit(existing.unit))
        ) {
          const unit = normalizeUnit(item.patch.unit);
          metadataPatch.unit = unit;
        }
        const nextPackageSizeUnits =
          item.patch.package_size === undefined
            ? undefined
            : item.patch.package_size === null
              ? null
              : toInventoryQuantityUnits(item.patch.package_size);
        if (nextPackageSizeUnits !== undefined && nextPackageSizeUnits !== existing.package_size) {
          metadataPatch.package_size = nextPackageSizeUnits;
        }
        if (
          item.patch.package_size_unit !== undefined &&
          (item.patch.package_size_unit ? normalizeUnit(item.patch.package_size_unit) : null) !==
            (existing.package_size_unit ? normalizeUnit(existing.package_size_unit) : null)
        ) {
          metadataPatch.package_size_unit = item.patch.package_size_unit
            ? normalizeUnit(item.patch.package_size_unit)
            : null;
        }
        if (
          item.patch.expiry_date !== undefined &&
          item.patch.expiry_date !== existing.expiry_date
        ) {
          metadataPatch.expiry_date = item.patch.expiry_date;
        }
        if (item.patch.opened_at !== undefined && item.patch.opened_at !== existing.opened_at) {
          metadataPatch.opened_at = item.patch.opened_at;
        }
        if (
          item.patch.vacuum_sealed !== undefined &&
          item.patch.vacuum_sealed !== Boolean(existing.vacuum_sealed)
        ) {
          metadataPatch.vacuum_sealed = item.patch.vacuum_sealed;
        }
        if (
          item.patch.expiry_user_set !== undefined &&
          item.patch.expiry_user_set !== Boolean(existing.expiry_user_set)
        ) {
          metadataPatch.expiry_user_set = item.patch.expiry_user_set;
        }

        // existing.quantity ist seit dem Integer-Cutover (fam-lem.30.2/.30.6)
        // bereits Integer-Tausendstel (roher SELECT, nicht ueber mapFridgeItemRow).
        const existingQuantityUnits = existing.quantity;
        const mutations: EnqueueMutationInput[] = [];

        if (Object.keys(metadataPatch).length > 1) {
          const payload = {
            ...metadataPatch,
            household_id: item.household_id,
          };
          resultPayload = payload;
          mutations.push({
            entity: 'fridge_items',
            entityId: item.id,
            op: 'update',
            payload,
            applyLocally: (innerTxn) =>
              applyLocalMirrorWrite(innerTxn, 'fridge_items', 'update', metadataPatch, nowMs),
          });
        }

        // Effektive Menge nach dieser Bearbeitung: nur eine explizite
        // Korrektur ändert sie, ein reiner Metadaten-Patch lässt sie unberührt.
        let effectiveQuantityUnits = existingQuantityUnits;

        if (item.quantityCorrection) {
          const expectedUnits = toInventoryQuantityUnits(item.quantityCorrection.expectedQuantity);
          const newUnits = toInventoryQuantityUnits(item.quantityCorrection.newQuantity);
          if (newUnits !== expectedUnits) {
            const operationId = Crypto.randomUUID();
            const transactionId = Crypto.randomUUID();
            // createInventoryQuantityCorrectionMutation ist integer-nativ
            // (fam-lem.27.6): keine Rueckkonvertierung auf Dezimal, die
            // Einheiten werden direkt geschrieben und ueber die Wire-Payload
            // an den (ebenfalls bigint-nativen) Server-RPC gereicht.
            const correctionQuantityUnits = Math.abs(newUnits - expectedUnits);
            const correctionType = newUnits > expectedUnits ? 'in' : 'out';
            mutations.push(
              createInventoryQuantityCorrectionMutation({
                payload: {
                  operation_id: operationId,
                  transaction_id: transactionId,
                  item_id: item.id,
                  household_id: item.household_id,
                  // Erwartungsmenge stammt aus dem beim Dialog-Öffnen geladenen
                  // Zustand, nicht aus dem lokalen Spiegel zum Zeitpunkt des
                  // Speicherns — sonst maskiert ein zwischenzeitlicher Verbrauch
                  // den Konflikt statt ihn dem Server zur Prüfung zu melden.
                  expected_quantity: expectedUnits,
                  new_quantity: newUnits,
                  created_at: now,
                },
                transaction: {
                  id: transactionId,
                  operation_id: operationId,
                  household_id: item.household_id,
                  fridge_item_id: item.id,
                  product_id:
                    item.patch.product_id !== undefined
                      ? item.patch.product_id
                      : (existing.product_id ?? null),
                  actor,
                  type: correctionType,
                  quantity: correctionQuantityUnits,
                  location_id: existing.location_id,
                  reason: null,
                  previous_expiry_date: null,
                  notes: '[Manual correction]',
                  undone: false,
                  created_at: now,
                },
                nowMs,
              }),
            );
            effectiveQuantityUnits = newUnits;
          }
        }

        const locationChanged =
          effectiveQuantityUnits > 0 &&
          item.patch.location_id !== undefined &&
          item.patch.location_id !== existing.location_id;
        if (locationChanged) {
          mutations.push(
            groupedMoveMutation({
              itemId: item.id,
              householdId: item.household_id,
              productId:
                item.patch.product_id !== undefined
                  ? item.patch.product_id
                  : (existing.product_id ?? null),
              quantity: effectiveQuantityUnits,
              expectedLocationId: existing.location_id,
              newLocationId: item.patch.location_id ?? null,
              actor,
              createdAt: now,
              nowMs,
            }),
          );
        }

        return mutations;
      });
      return resultPayload;
    },
    onSuccess: (_, variables) => {
      trackAnalyticsEvent('inventory_item.update.completed');
      queryClient.invalidateQueries({ queryKey: ['fridge_items', variables.household_id] });
      queryClient.invalidateQueries({ queryKey: ['fridge_items_grouped', variables.household_id] });
      queryClient.invalidateQueries({ queryKey: ['fridge_item', variables.id] });
      queryClient.invalidateQueries({ queryKey: ['transactions', variables.household_id] });
      queryClient.invalidateQueries({ queryKey: ['sync-status'] });
    },
  });
}

export function useOpenInventoryItemMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    networkMode: 'always',
    mutationFn: async ({ item, quantity }: { item: LocalInventoryItem; quantity: number }) => {
      const db = await getDatabase();
      const now = new Date();
      const nowIso = now.toISOString();
      const nowMs = now.getTime();
      const openedItemId = Crypto.randomUUID();
      const transactionId = Crypto.randomUUID();
      let result: { itemId: string; openedItemId: string } | undefined;

      // Lesen, Planen und Enqueue laufen in derselben exklusiven Transaktion:
      // der `item`-Parameter ist nur der Anker (id/household_id), die Menge
      // fuer die Planung kommt aus dem frisch gelesenen lokalen Stand, nicht
      // aus einem moeglicherweise veralteten UI-Snapshot.
      await enqueueMutationsInExclusiveTransaction(db, async (txn) => {
        const current = await readFridgeItemRow(txn, {
          id: item.id,
          householdId: item.household_id,
          excludeDeleted: true,
        });
        if (!current) throw new Error('Der Bestand ist lokal nicht vorhanden.');

        const plan = planOpenInventoryItem(
          lifecycleItemFromLocal(current),
          quantity,
          now,
          openedItemId,
        );
        result = { itemId: current.id, openedItemId: plan.openedItem?.id ?? current.id };

        if (!plan.openedItem) {
          // In-place-Öffnung: ein einzelnes Los, keine Mengenänderung. Reines
          // Öffnen erzeugt keine Ledgerzeile (contract.md Abschnitt 4/5.1,
          // "open_inventory ... kein Ledger").
          const originalPatch = lifecyclePatchPayload(plan.originalPatch);
          const originalPayload = {
            id: current.id,
            household_id: current.household_id,
            ...originalPatch,
          };
          return [
            {
              entity: 'fridge_items',
              entityId: current.id,
              op: 'update',
              payload: { ...originalPayload, updated_at: nowIso },
              applyLocally: (innerTxn) =>
                applyLocalMirrorWrite(
                  innerTxn,
                  'fridge_items',
                  'update',
                  { id: current.id, ...originalPatch },
                  nowMs,
                ),
            },
          ];
        }

        // Split: Rest-Los, neues geöffnetes Los und Ledger laufen als eine
        // atomare Server-Operation mit Compare-and-set gegen die frisch
        // gelesene Ausgangsmenge — kein absolutes Update aus einem
        // zwischenzeitlich veralteten Snapshot (fam-n46.1).
        return [
          createInventorySplitMutation({
            payload: {
              transaction_id: transactionId,
              source_item_id: current.id,
              opened_item_id: openedItemId,
              household_id: current.household_id,
              // createInventorySplitMutation ist integer-nativ (fam-lem.27.8):
              // Konversion Dezimal->Einheiten passiert genau hier, an der
              // Grenze zwischen dem dezimalen Lifecycle-Plan und dem Owner
              // des lokalen Commits.
              expected_source_quantity: toInventoryQuantityUnits(current.quantity),
              open_quantity: toInventoryQuantityUnits(quantity),
              opened_at: nowIso,
              new_expiry_date: plan.openedItem.expiryDate,
              expiry_user_set: plan.openedItem.expiryUserSet,
              created_at: nowIso,
            },
            openedItem: lifecycleItemPayload(plan.openedItem),
            // Kein Ledger: reines Oeffnen (auch mit Struktur-Split) erzeugt
            // keine Ledgerzeile (contract.md Abschnitt 4/5.1).
            nowMs,
          }),
        ];
      });

      if (!result) throw new Error('Der Bestand ist lokal nicht vorhanden.');
      return result;
    },
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ['fridge_items', variables.item.household_id] });
      queryClient.invalidateQueries({
        queryKey: ['fridge_items_grouped', variables.item.household_id],
      });
      queryClient.invalidateQueries({ queryKey: ['transactions', variables.item.household_id] });
      queryClient.invalidateQueries({ queryKey: ['sync-status'] });
    },
  });
}

export function useWasteInventoryItemMutation() {
  const queryClient = useQueryClient();
  const actor = useInventoryActor();

  return useMutation({
    networkMode: 'always',
    mutationFn: async ({ item, reason }: { item: LocalInventoryItem; reason: WasteReason }) => {
      const db = await getDatabase();
      const now = new Date().toISOString();
      const nowMs = Date.now();
      const transaction = transactionMutation(
        {
          id: Crypto.randomUUID(),
          household_id: item.household_id,
          fridge_item_id: item.id,
          product_id: item.product_id,
          actor,
          type: 'waste',
          quantity: toInventoryQuantityUnits(item.quantity),
          location_id: item.location_id,
          reason,
          previous_expiry_date: null,
          notes: null,
          undone: false,
          created_at: now,
        },
        nowMs,
      );
      await enqueueMutations(db, [
        {
          entity: 'fridge_items',
          entityId: item.id,
          op: 'delete',
          payload: {
            id: item.id,
            household_id: item.household_id,
            deleted_at: now,
            updated_at: now,
          },
          applyLocally: (txn) =>
            applyLocalMirrorWrite(txn, 'fridge_items', 'delete', { id: item.id }, nowMs),
        },
        transaction,
      ]);
      return item.id;
    },
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ['fridge_items', variables.item.household_id] });
      queryClient.invalidateQueries({
        queryKey: ['fridge_items_grouped', variables.item.household_id],
      });
      queryClient.invalidateQueries({ queryKey: ['transactions', variables.item.household_id] });
      queryClient.invalidateQueries({ queryKey: ['sync-status'] });
    },
  });
}

export function useMoveInventoryItemMutation() {
  const queryClient = useQueryClient();
  const actor = useInventoryActor();

  return useMutation({
    networkMode: 'always',
    mutationFn: async ({
      item,
      locationId,
    }: {
      item: LocalInventoryItem;
      locationId: string | null;
    }) => {
      if (item.location_id === locationId) return item.id;
      const db = await getDatabase();
      const now = new Date().toISOString();
      const nowMs = Date.now();
      await enqueueMutations(db, [
        groupedMoveMutation({
          itemId: item.id,
          householdId: item.household_id,
          productId: item.product_id,
          quantity: toInventoryQuantityUnits(item.quantity),
          expectedLocationId: item.location_id,
          newLocationId: locationId,
          actor,
          createdAt: now,
          nowMs,
        }),
      ]);
      return item.id;
    },
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ['fridge_items', variables.item.household_id] });
      queryClient.invalidateQueries({
        queryKey: ['fridge_items_grouped', variables.item.household_id],
      });
      queryClient.invalidateQueries({ queryKey: ['transactions', variables.item.household_id] });
      queryClient.invalidateQueries({ queryKey: ['sync-status'] });
    },
  });
}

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

function invalidateAfterConflictResolution(queryClient: ReturnType<typeof useQueryClient>) {
  queryClient.invalidateQueries({ queryKey: ['inventory-conflicts'] });
  queryClient.invalidateQueries({ queryKey: ['fridge_items'] });
  queryClient.invalidateQueries({ queryKey: ['fridge_items_grouped'] });
  queryClient.invalidateQueries({ queryKey: ['sync-status'] });
}

/** Verwirft einen dauerhaft gescheiterten Mengen-Konflikt. */
export function useDiscardInventoryConflictMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (conflict: FridgeItemConflict) => {
      const db = await getDatabase();
      await discardInventoryConflict(db, getSupabase(), conflict);
    },
    onSuccess: () => invalidateAfterConflictResolution(queryClient),
  });
}

/** Bestaetigt eine abgelehnte manuelle Korrektur mit dem aktuellen Bestand neu. */
export function useReconfirmInventoryConflictMutation() {
  const queryClient = useQueryClient();
  const actor = useInventoryActor();

  return useMutation({
    mutationFn: async (conflict: FridgeItemConflict) => {
      const db = await getDatabase();
      return reconfirmInventoryQuantityCorrection(db, getSupabase(), conflict, {
        actor: actor ?? 'unknown',
        operationId: Crypto.randomUUID(),
        transactionId: Crypto.randomUUID(),
      });
    },
    onSuccess: () => invalidateAfterConflictResolution(queryClient),
  });
}
