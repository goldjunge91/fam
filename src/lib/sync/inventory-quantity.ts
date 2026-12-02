import type { Database } from '@/lib/database.types';
import type { EnqueueMutationInput } from '@/lib/db/outbox';
import {
  isNonNegativeIntegerThousandths,
  isPositiveIntegerThousandths,
  MAX_INVENTORY_QUANTITY_UNITS,
} from '@/lib/inventory-quantity';
import { applyLocalMirrorWrite } from '@/lib/sync/mirror-write';

export type InventoryQuantityAdjustmentPayload = {
  operation_id: string;
  transaction_id: string;
  item_id: string;
  household_id: string;
  delta: number;
  created_at: string;
  reason?: 'consume' | null;
  consume_operation_id?: string | null;
  consume_action?: 'consume' | 'redo' | null;
  expiry_date?: string | null;
};

export type InventoryQuantityDeletePayload = {
  operation_id: string;
  transaction_id: string;
  item_id: string;
  household_id: string;
  created_at: string;
};

export type InventoryQuantityRestorePayload = {
  operation_id: string;
  transaction_id: string;
  reversal_of: string;
  consume_operation_id: string;
  item_id: string;
  household_id: string;
  created_at: string;
};

export type InventoryQuantityCorrectionPayload = {
  operation_id: string;
  transaction_id: string;
  item_id: string;
  household_id: string;
  expected_quantity: number;
  new_quantity: number;
  created_at: string;
};

/** Gemeinsamer Payload-Validator aller lokalen Mengen-Befehle (contract.md Abschnitt 8). */
function requiredString(payload: Record<string, unknown>, key: string, context: string): string {
  const value = payload[key];
  if (typeof value !== 'string' || value.length === 0) {
    throw new Error(`${context} enthaelt kein gueltiges Feld ${key}.`);
  }
  return value;
}

/** Wie requiredString, aber fuer eine Integer-Tausendstel-Menge (contract.md Abschnitt 3). */
function requiredNonNegativeQuantityUnits(
  payload: Record<string, unknown>,
  key: string,
  context: string,
): number {
  const value = payload[key];
  if (!isNonNegativeIntegerThousandths(value)) {
    throw new Error(`${context} enthaelt keine gueltige Menge ${key}.`);
  }
  return value;
}

/** Wie requiredQuantityUnits, aber fuer ein vorzeichenbehaftetes Delta (Zu-/Abgang). */
function requiredSignedQuantityUnits(
  payload: Record<string, unknown>,
  key: string,
  context: string,
): number {
  const value = payload[key];
  if (
    typeof value !== 'number' ||
    !Number.isSafeInteger(value) ||
    value === 0 ||
    Math.abs(value) > MAX_INVENTORY_QUANTITY_UNITS
  ) {
    throw new Error(`${context} enthaelt kein gueltiges Delta ${key}.`);
  }
  return value;
}

function optionalInventoryNullableString(
  payload: Record<string, unknown>,
  key: string,
  context: string,
): string | null | undefined {
  const value = payload[key];
  if (value === undefined || value === null) return value;
  if (typeof value !== 'string' || value.length === 0) {
    throw new Error(`${context} enthaelt kein gueltiges Feld ${key}.`);
  }
  return value;
}

function parseConsumeAction(
  payload: Record<string, unknown>,
  context: string,
): 'consume' | 'redo' | null | undefined {
  const value = payload.consume_action;
  if (value === undefined || value === null) return value;
  if (value !== 'consume' && value !== 'redo') {
    throw new Error(`${context} enthaelt keine gueltige Consume-Aktion.`);
  }
  return value;
}

/** Fehlendes oder unbrauchbares MHD ist keine Rettung und kein Fehler. */
function optionalConsumeExpiryDate(payload: Record<string, unknown>): string | null | undefined {
  if (!Object.hasOwn(payload, 'expiry_date')) return undefined;
  const value = payload.expiry_date;
  if (typeof value !== 'string') return null;
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return null;
  const parsed = new Date(`${value}T00:00:00.000Z`);
  if (Number.isNaN(parsed.getTime()) || parsed.toISOString().slice(0, 10) !== value) return null;
  return value;
}

/** Validiert den persistierten Delta-Umschlag vor dem Netzwerkzugriff. */
export function parseInventoryQuantityPayload(
  payload: Record<string, unknown>,
): InventoryQuantityAdjustmentPayload {
  const context = 'Mengen-Payload';
  const reason = optionalInventoryNullableString(payload, 'reason', context);
  const consumeOperationId = optionalInventoryNullableString(
    payload,
    'consume_operation_id',
    context,
  );
  const consumeAction = parseConsumeAction(payload, context);
  if (reason !== undefined && reason !== null && reason !== 'consume') {
    throw new Error(`${context} enthaelt keinen gueltigen Reason.`);
  }
  if (
    (consumeOperationId === undefined || consumeOperationId === null) !==
    (consumeAction === undefined || consumeAction === null)
  ) {
    throw new Error(`${context} braucht Consume Operation ID und Aktion gemeinsam.`);
  }
  if (reason === 'consume' && (consumeOperationId === undefined || consumeAction === undefined)) {
    throw new Error(`${context} braucht Consume Operation ID und Aktion.`);
  }
  if (reason !== 'consume' && consumeOperationId !== undefined && consumeOperationId !== null) {
    throw new Error(`${context} darf Consume-Provenienz nur mit reason=consume tragen.`);
  }

  return {
    operation_id: requiredString(payload, 'operation_id', context),
    transaction_id: requiredString(payload, 'transaction_id', context),
    item_id: requiredString(payload, 'item_id', context),
    household_id: requiredString(payload, 'household_id', context),
    delta: requiredSignedQuantityUnits(payload, 'delta', context),
    created_at: requiredString(payload, 'created_at', context),
    ...(reason === undefined ? {} : { reason }),
    ...(consumeOperationId === undefined ? {} : { consume_operation_id: consumeOperationId }),
    ...(consumeAction === undefined ? {} : { consume_action: consumeAction }),
    ...(reason === 'consume' ? { expiry_date: optionalConsumeExpiryDate(payload) ?? null } : {}),
  };
}

export type InventoryQuantityReversalPayload = {
  reversal_transaction_id: string;
  reversal_of: string;
  item_id: string;
  household_id: string;
  created_at: string;
  notes: string;
};

/** Wie requiredString, aber fuer eine positive Integer-Tausendstel-Menge. */
function requiredQuantityUnits(
  payload: Record<string, unknown>,
  key: string,
  context: string,
): number {
  const value = payload[key];
  if (!isPositiveIntegerThousandths(value)) {
    throw new Error(`${context} enthaelt keine gueltige Menge ${key}.`);
  }
  return value;
}

function requiredBoolean(payload: Record<string, unknown>, key: string, context: string): boolean {
  const value = payload[key];
  if (typeof value === 'boolean') {
    return value;
  }
  if (value === 1 || value === 0) {
    return Boolean(value);
  }
  throw new Error(`${context} enthaelt kein gueltiges Feld ${key}.`);
}

export type InventorySplitPayload = {
  transaction_id: string;
  source_item_id: string;
  opened_item_id: string;
  household_id: string;
  expected_source_quantity: number;
  open_quantity: number;
  opened_at: string;
  new_expiry_date: string | null;
  expiry_user_set: boolean;
  created_at: string;
};

/** Validiert den Split-Compare-and-set-Umschlag vor dem Netzwerkzugriff (fam-lem.27.8). */
export function parseInventorySplitPayload(
  payload: Record<string, unknown>,
): InventorySplitPayload {
  const context = 'Split-Payload';
  const expectedSourceQuantity = requiredQuantityUnits(
    payload,
    'expected_source_quantity',
    context,
  );
  const openQuantity = requiredQuantityUnits(payload, 'open_quantity', context);
  if (openQuantity > expectedSourceQuantity) {
    throw new Error('Die Öffnungsmenge muss größer als 0 und höchstens die Ausgangsmenge sein.');
  }

  const newExpiryDateRaw = payload.new_expiry_date;
  if (newExpiryDateRaw !== null && typeof newExpiryDateRaw !== 'string') {
    throw new Error(`${context} enthaelt kein gueltiges Feld new_expiry_date.`);
  }

  const parsed: InventorySplitPayload = {
    transaction_id: requiredString(payload, 'transaction_id', context),
    source_item_id: requiredString(payload, 'source_item_id', context),
    opened_item_id: requiredString(payload, 'opened_item_id', context),
    household_id: requiredString(payload, 'household_id', context),
    expected_source_quantity: expectedSourceQuantity,
    open_quantity: openQuantity,
    opened_at: requiredString(payload, 'opened_at', context),
    new_expiry_date: newExpiryDateRaw,
    expiry_user_set: requiredBoolean(payload, 'expiry_user_set', context),
    created_at: requiredString(payload, 'created_at', context),
  };

  if (parsed.source_item_id === parsed.opened_item_id) {
    throw new Error(`${context} braucht zwei unterschiedliche Bestands-IDs.`);
  }
  return parsed;
}

/** Validiert den persistierten Reversal-Umschlag vor dem Netzwerkzugriff (fam-lem.27.7). */
export function parseInventoryQuantityReversalPayload(
  payload: Record<string, unknown>,
): InventoryQuantityReversalPayload {
  const context = 'Mengen-Undo-Payload';
  return {
    reversal_transaction_id: requiredString(payload, 'reversal_transaction_id', context),
    reversal_of: requiredString(payload, 'reversal_of', context),
    item_id: requiredString(payload, 'item_id', context),
    household_id: requiredString(payload, 'household_id', context),
    created_at: requiredString(payload, 'created_at', context),
    notes: requiredString(payload, 'notes', context),
  };
}

export function parseInventoryQuantityDeletePayload(
  payload: Record<string, unknown>,
): InventoryQuantityDeletePayload {
  const context = 'Delete-Payload';
  return {
    operation_id: requiredString(payload, 'operation_id', context),
    transaction_id: requiredString(payload, 'transaction_id', context),
    item_id: requiredString(payload, 'item_id', context),
    household_id: requiredString(payload, 'household_id', context),
    created_at: requiredString(payload, 'created_at', context),
  };
}

export function parseInventoryQuantityRestorePayload(
  payload: Record<string, unknown>,
): InventoryQuantityRestorePayload {
  const context = 'Consume-Redo-Payload';
  return {
    operation_id: requiredString(payload, 'operation_id', context),
    transaction_id: requiredString(payload, 'transaction_id', context),
    reversal_of: requiredString(payload, 'reversal_of', context),
    consume_operation_id: requiredString(payload, 'consume_operation_id', context),
    item_id: requiredString(payload, 'item_id', context),
    household_id: requiredString(payload, 'household_id', context),
    created_at: requiredString(payload, 'created_at', context),
  };
}

/** Validiert den Compare-and-set-Umschlag vor dem Netzwerkzugriff (fam-lem.27.6). */
export function parseInventoryQuantityCorrectionPayload(
  payload: Record<string, unknown>,
): InventoryQuantityCorrectionPayload {
  const context = 'Mengenkorrektur-Payload';
  const expectedQuantity = requiredNonNegativeQuantityUnits(payload, 'expected_quantity', context);
  const newQuantity = requiredNonNegativeQuantityUnits(payload, 'new_quantity', context);
  if (expectedQuantity === newQuantity) {
    throw new Error('Mengenkorrektur braucht zwei unterschiedliche Mengen.');
  }

  return {
    operation_id: requiredString(payload, 'operation_id', context),
    transaction_id: requiredString(payload, 'transaction_id', context),
    item_id: requiredString(payload, 'item_id', context),
    household_id: requiredString(payload, 'household_id', context),
    expected_quantity: expectedQuantity,
    new_quantity: newQuantity,
    created_at: requiredString(payload, 'created_at', context),
  };
}

/**
 * Erzeugt eine atomare lokale Mengenmutation: Bestand und Ledgerzeile werden
 * zusammen mit genau einem Outbox-Eintrag committed.
 */
export function createInventoryQuantityMutation(args: {
  payload: InventoryQuantityAdjustmentPayload;
  transaction: Record<string, unknown>;
  resultQuantity: number;
  nowMs: number;
}): EnqueueMutationInput {
  const adjustment = parseInventoryQuantityPayload(args.payload);
  const { transaction, resultQuantity, nowMs } = args;
  // Integer-nativ: resultQuantity ist der lokale Spiegelwert bereits in
  // Integer-Tausendstel, wie delta/Ledger in payload/transaction.
  if (!isNonNegativeIntegerThousandths(resultQuantity)) {
    throw new Error('Bestandsmengen muessen nicht negativ sein.');
  }
  const normalizedResultQuantity = resultQuantity;
  return {
    entity: 'fridge_items',
    entityId: adjustment.item_id,
    op: 'adjust_quantity',
    payload: { ...adjustment },
    applyLocally: async (txn) => {
      if (normalizedResultQuantity === 0) {
        await applyLocalMirrorWrite(
          txn,
          'fridge_items',
          'update',
          { id: adjustment.item_id, quantity: 0 },
          nowMs,
        );
        await applyLocalMirrorWrite(
          txn,
          'fridge_items',
          'delete',
          { id: adjustment.item_id },
          nowMs,
        );
      } else {
        await applyLocalMirrorWrite(
          txn,
          'fridge_items',
          'update',
          { id: adjustment.item_id, quantity: normalizedResultQuantity },
          nowMs,
        );
      }
      await applyLocalMirrorWrite(
        txn,
        'transactions',
        'insert',
        { reversal_of: null, ...transaction },
        nowMs,
      );
    },
  };
}

/** Schreibt einen expliziten Delete-Vorgang mit nicht qualifizierendem Reason. */
export function createInventoryQuantityDeleteMutation(args: {
  payload: InventoryQuantityDeletePayload;
  transaction: Record<string, unknown>;
  nowMs: number;
}): EnqueueMutationInput {
  const { payload, transaction, nowMs } = args;
  const deletion = parseInventoryQuantityDeletePayload(payload);
  return {
    entity: 'fridge_items',
    entityId: deletion.item_id,
    op: 'delete_quantity',
    payload: { ...deletion },
    applyLocally: async (txn) => {
      await applyLocalMirrorWrite(txn, 'fridge_items', 'delete', { id: deletion.item_id }, nowMs);
      await applyLocalMirrorWrite(
        txn,
        'transactions',
        'insert',
        { reversal_of: null, ...transaction },
        nowMs,
      );
    },
  };
}

/** Schreibt Consume-Redo als eigene Outbox-Operation mit derselben Quelle. */
export function createInventoryQuantityRestoreMutation(args: {
  payload: InventoryQuantityRestorePayload;
  transaction: Record<string, unknown>;
  resultQuantity: number;
  nowMs: number;
}): EnqueueMutationInput {
  const { payload, transaction, resultQuantity, nowMs } = args;
  const restoration = parseInventoryQuantityRestorePayload(payload);
  if (!isNonNegativeIntegerThousandths(resultQuantity)) {
    throw new Error('Bestandsmengen muessen nicht negativ sein.');
  }
  return {
    entity: 'fridge_items',
    entityId: restoration.item_id,
    op: 'restore_quantity',
    payload: { ...restoration },
    applyLocally: async (txn) => {
      await applyLocalMirrorWrite(
        txn,
        'fridge_items',
        'update',
        { id: restoration.item_id, quantity: resultQuantity },
        nowMs,
      );
      if (resultQuantity === 0) {
        await applyLocalMirrorWrite(
          txn,
          'fridge_items',
          'delete',
          { id: restoration.item_id },
          nowMs,
        );
      }
      await applyLocalMirrorWrite(
        txn,
        'transactions',
        'insert',
        { reversal_of: null, ...transaction },
        nowMs,
      );
    },
  };
}

/** Schreibt Consume-Undo mit eigener Operation ID und stabiler Quelle. */
export function createInventoryConsumeReversalMutation(args: {
  payload: InventoryQuantityReversalPayload & {
    operation_id: string;
    consume_operation_id: string;
  };
  transaction: Record<string, unknown>;
  resultQuantity: number;
  restore: boolean;
  nowMs: number;
}): EnqueueMutationInput {
  const { payload, transaction, restore, nowMs } = args;
  const reversal = parseInventoryQuantityReversalPayload(payload);
  if (!isNonNegativeIntegerThousandths(args.resultQuantity)) {
    throw new Error('Die Gegenbuchung würde eine negative Bestandsmenge erzeugen.');
  }
  return {
    entity: 'fridge_items',
    entityId: reversal.item_id,
    op: 'reverse_quantity',
    payload: { ...payload },
    applyLocally: async (txn) => {
      await applyLocalMirrorWrite(
        txn,
        'fridge_items',
        'update',
        { id: reversal.item_id, quantity: args.resultQuantity },
        nowMs,
      );
      if (restore) {
        await applyLocalMirrorWrite(
          txn,
          'fridge_items',
          'restore',
          { id: reversal.item_id },
          nowMs,
        );
      } else if (args.resultQuantity === 0) {
        await applyLocalMirrorWrite(txn, 'fridge_items', 'delete', { id: reversal.item_id }, nowMs);
      }
      await applyLocalMirrorWrite(
        txn,
        'transactions',
        'insert',
        { reversal_of: null, ...transaction },
        nowMs,
      );
    },
  };
}

/** Schreibt die optimistische Gegenbuchung samt Bestandszustand atomar lokal. */
export function createInventoryQuantityReversalMutation(args: {
  payload: InventoryQuantityReversalPayload;
  transaction: Record<string, unknown>;
  resultQuantity: number;
  restore: boolean;
  nowMs: number;
}): EnqueueMutationInput {
  const { payload, transaction, restore, nowMs } = args;
  const reversal = parseInventoryQuantityReversalPayload(payload);
  // Integer-nativ (fam-lem.27.7): der Aufrufer liefert bereits Integer-
  // Tausendstel, keine Dezimal-Rueckkonvertierung mehr vor dem Schreiben.
  if (!isNonNegativeIntegerThousandths(args.resultQuantity)) {
    throw new Error('Die Gegenbuchung würde eine negative Bestandsmenge erzeugen.');
  }
  const resultQuantity = args.resultQuantity;

  return {
    entity: 'fridge_items',
    entityId: reversal.item_id,
    op: 'reverse_quantity',
    payload: { ...reversal },
    applyLocally: async (txn) => {
      await applyLocalMirrorWrite(
        txn,
        'fridge_items',
        'update',
        { id: reversal.item_id, quantity: resultQuantity },
        nowMs,
      );
      if (restore) {
        await applyLocalMirrorWrite(
          txn,
          'fridge_items',
          'restore',
          { id: reversal.item_id },
          nowMs,
        );
      } else if (resultQuantity === 0) {
        await applyLocalMirrorWrite(txn, 'fridge_items', 'delete', { id: reversal.item_id }, nowMs);
      }
      await applyLocalMirrorWrite(
        txn,
        'transactions',
        'insert',
        { operation_id: null, ...transaction },
        nowMs,
      );
    },
  };
}

/** Schreibt Bestandskorrektur und ihre Ledgerzeile lokal atomar. */
export function createInventoryQuantityCorrectionMutation(args: {
  payload: InventoryQuantityCorrectionPayload;
  transaction: Record<string, unknown>;
  nowMs: number;
}): EnqueueMutationInput {
  const { payload, transaction, nowMs } = args;
  const correction = parseInventoryQuantityCorrectionPayload(payload);

  return {
    entity: 'fridge_items',
    entityId: correction.item_id,
    op: 'correct_quantity',
    payload: { ...correction },
    applyLocally: async (txn) => {
      await applyLocalMirrorWrite(
        txn,
        'fridge_items',
        'update',
        { id: correction.item_id, quantity: correction.new_quantity },
        nowMs,
      );
      if (correction.new_quantity === 0) {
        await applyLocalMirrorWrite(
          txn,
          'fridge_items',
          'delete',
          { id: correction.item_id },
          nowMs,
        );
      }
      await applyLocalMirrorWrite(
        txn,
        'transactions',
        'insert',
        { reversal_of: null, ...transaction },
        nowMs,
      );
    },
  };
}

/**
 * Schreibt Rest-Los und neues geoeffnetes Los lokal atomar in einer Outbox-
 * Operation. `transaction` ist optional: `open_inventory` (contract.md
 * Abschnitt 4/5.1) erzeugt fuer reines Oeffnen ohne Verbrauch keine
 * Ledgerzeile ("kein Ledger"); nur ein tatsaechlicher Verbrauchsanteil
 * schreibt eine Ledgerzeile mit.
 */
export function createInventorySplitMutation(args: {
  payload: InventorySplitPayload;
  openedItem: Record<string, unknown>;
  transaction?: Record<string, unknown>;
  nowMs: number;
}): EnqueueMutationInput {
  const { payload, openedItem, transaction, nowMs } = args;
  // Integer-nativ (fam-lem.27.8): payload traegt bereits Integer-Tausendstel,
  // keine Dezimal-Rueckkonvertierung mehr. Das neue Los erhaelt exakt die
  // validierte Oeffnungsmenge, nicht das (moeglicherweise noch dezimale)
  // quantity-Feld des gelieferten Lifecycle-Plans.
  const remainingQuantity = payload.expected_source_quantity - payload.open_quantity;

  return {
    entity: 'fridge_items',
    entityId: payload.source_item_id,
    op: 'split_open',
    payload: { ...payload },
    applyLocally: async (txn) => {
      if (remainingQuantity === 0) {
        await applyLocalMirrorWrite(
          txn,
          'fridge_items',
          'delete',
          { id: payload.source_item_id },
          nowMs,
        );
      } else {
        await applyLocalMirrorWrite(
          txn,
          'fridge_items',
          'update',
          { id: payload.source_item_id, quantity: remainingQuantity },
          nowMs,
        );
      }
      await applyLocalMirrorWrite(
        txn,
        'fridge_items',
        'insert',
        { ...openedItem, quantity: payload.open_quantity, created_at: payload.created_at },
        nowMs,
      );
      if (transaction) {
        await applyLocalMirrorWrite(
          txn,
          'transactions',
          'insert',
          { reversal_of: null, ...transaction },
          nowMs,
        );
      }
    },
  };
}

export type InventoryMergeUndoPayload = {
  reversal_transaction_id: string;
  reversal_of: string;
  household_id: string;
  created_at: string;
  notes: string;
  /**
   * Nicht Teil der RPC-Argumente (der Server leitet das geoeffnete Los aus
   * reversal_of ab). Haelt die Fussabdruck-Abhaengigkeit lokal fest, damit
   * push.ts Folgeoperationen auf diesem Los zurueckhaelt, solange der
   * Merge-Undo im selben Batch offen oder dauerhaft gescheitert ist
   * (fam-lem.20).
   */
  opened_item_id: string;
};

/** Validiert den Split-Merge-Compare-and-set-Umschlag vor dem ersten Netzwerkzugriff (fam-lem.27.9). */
export function parseInventoryMergeUndoPayload(
  payload: Record<string, unknown>,
): InventoryMergeUndoPayload {
  const context = 'Merge-Undo-Payload';
  return {
    reversal_transaction_id: requiredString(payload, 'reversal_transaction_id', context),
    reversal_of: requiredString(payload, 'reversal_of', context),
    household_id: requiredString(payload, 'household_id', context),
    created_at: requiredString(payload, 'created_at', context),
    notes: requiredString(payload, 'notes', context),
    opened_item_id: requiredString(payload, 'opened_item_id', context),
  };
}

/** Schreibt versiegeltes Los, geoeffnetes Los und Gegenbuchung lokal atomar in einer Outbox-Operation. */
export function createInventoryMergeUndoMutation(args: {
  payload: InventoryMergeUndoPayload;
  sealedItemId: string;
  sealedQuantityAfterMerge: number;
  openedItemId: string;
  transaction: Record<string, unknown>;
  nowMs: number;
}): EnqueueMutationInput {
  const { payload, sealedItemId, sealedQuantityAfterMerge, openedItemId, transaction, nowMs } =
    args;

  return {
    entity: 'fridge_items',
    entityId: sealedItemId,
    op: 'merge_undo_open',
    payload: { ...payload },
    applyLocally: async (txn) => {
      await applyLocalMirrorWrite(
        txn,
        'fridge_items',
        'update',
        { id: sealedItemId, quantity: sealedQuantityAfterMerge },
        nowMs,
      );
      await applyLocalMirrorWrite(txn, 'fridge_items', 'delete', { id: openedItemId }, nowMs);
      await applyLocalMirrorWrite(
        txn,
        'transactions',
        'insert',
        { origin_item_id: null, origin_quantity: null, ...transaction },
        nowMs,
      );
    },
  };
}

export type InventoryMoveTransaction = Omit<
  Database['public']['Tables']['transactions']['Row'],
  | 'operation_id'
  | 'reversal_of'
  | 'sync_sequence'
  | 'origin_item_id'
  | 'origin_quantity'
  | 'consume_expiry_date'
> & {
  operation_id: string | null;
  reversal_of?: string | null;
  origin_item_id?: string | null;
  origin_quantity?: number | null;
  consume_expiry_date?: string | null;
};

export type InventoryMovePayload = {
  operation_id: string;
  item_id: string;
  household_id: string;
  expected_location_id: string | null;
  new_location_id: string | null;
  expected_quantity: number;
  out_transaction_id: string;
  in_transaction_id: string;
  created_at: string;
  /** Original transaction id, or original move operation id for a grouped reversal. */
  reversal_of?: string | null;
  notes?: string | null;
};

function nullableString(
  payload: Record<string, unknown>,
  key: string,
  context: string,
): string | null {
  const value = payload[key];
  if (value === null) return null;
  if (typeof value !== 'string') {
    throw new Error(`${context} enthaelt kein gueltiges Feld ${key}.`);
  }
  return value;
}

function optionalNullableString(
  payload: Record<string, unknown>,
  key: string,
  context: string,
): string | null | undefined {
  const value = payload[key];
  if (value === undefined || value === null) return value;
  if (typeof value !== 'string') {
    throw new Error(`${context} enthaelt kein gueltiges Feld ${key}.`);
  }
  return value;
}

/** Validiert den persistierten Move-Umschlag vor dem Netzwerkzugriff (fam-lem.27.10). */
export function parseInventoryMovePayload(payload: Record<string, unknown>): InventoryMovePayload {
  const context = 'Move-Payload';
  const expectedQuantity = requiredQuantityUnits(payload, 'expected_quantity', context);

  const parsed: InventoryMovePayload = {
    operation_id: requiredString(payload, 'operation_id', context),
    item_id: requiredString(payload, 'item_id', context),
    household_id: requiredString(payload, 'household_id', context),
    expected_location_id: nullableString(payload, 'expected_location_id', context),
    new_location_id: nullableString(payload, 'new_location_id', context),
    expected_quantity: expectedQuantity,
    out_transaction_id: requiredString(payload, 'out_transaction_id', context),
    in_transaction_id: requiredString(payload, 'in_transaction_id', context),
    created_at: requiredString(payload, 'created_at', context),
    reversal_of: optionalNullableString(payload, 'reversal_of', context),
    notes: optionalNullableString(payload, 'notes', context),
  };

  if (parsed.out_transaction_id === parsed.in_transaction_id) {
    throw new Error(`${context} braucht zwei unterschiedliche Ledger-IDs.`);
  }
  return parsed;
}

export function createInventoryMoveMutation(args: {
  payload: InventoryMovePayload;
  outTransaction: InventoryMoveTransaction;
  inTransaction: InventoryMoveTransaction;
  nowMs: number;
}): EnqueueMutationInput {
  const { payload, outTransaction, inTransaction, nowMs } = args;
  return {
    entity: 'fridge_items',
    entityId: payload.item_id,
    op: 'move',
    payload: { ...payload },
    applyLocally: async (txn) => {
      await applyLocalMirrorWrite(
        txn,
        'fridge_items',
        'update',
        { id: payload.item_id, location_id: payload.new_location_id },
        nowMs,
      );
      await applyLocalMirrorWrite(
        txn,
        'transactions',
        'insert',
        { reversal_of: null, ...outTransaction },
        nowMs,
      );
      await applyLocalMirrorWrite(
        txn,
        'transactions',
        'insert',
        { reversal_of: null, ...inTransaction },
        nowMs,
      );
    },
  };
}
