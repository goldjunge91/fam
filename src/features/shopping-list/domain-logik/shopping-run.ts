import {
  assertOperationId,
  assertSourceCompletionId,
  createGamificationOperation,
  type GamificationOperation,
  type GamificationSourceAction,
  type GamificationSourceState,
  type OperationId,
  type SourceCompletionId,
  stateAfterSourceAction,
} from '@/features/gamification/domain';
import type { SqlDatabase } from '@/lib/db/types';

export const SHOPPING_RUN_SOURCE_TYPE = 'shopping_run_completed' as const;

export type ShoppingRunState = Exclude<GamificationSourceState, 'absent'>;
export type ShoppingRunId = SourceCompletionId;

export type ShoppingRunIdentity = {
  readonly shoppingRunId: ShoppingRunId;
  readonly operationId: OperationId;
};

export type ShoppingRunSourceCommandInput = {
  readonly action: GamificationSourceAction;
  readonly currentState: GamificationSourceState;
  readonly householdId: string;
  readonly shoppingRunId: string;
  readonly operationId: string;
  readonly occurredAt: string;
  readonly domainDay: string;
  readonly evidenceIds: readonly string[];
  readonly transferLegIds: readonly string[];
  readonly inventoryItemIds: readonly string[];
  readonly actorAccountId?: string | null;
  readonly createdAt?: string;
};

export type ShoppingRunSourceCommand = GamificationOperation;

export type ShoppingRunEvidenceInput = {
  readonly evidenceId: string;
  readonly transferLegId: string;
  readonly shoppingItemId: string;
  readonly inventoryItemId: string;
  readonly transactionId: string;
  readonly quantity: number;
  readonly unit: string;
  readonly locationKind: string;
  readonly expiryDate: string | null;
};

export type ShoppingRunEvidence = ShoppingRunEvidenceInput & {
  readonly shoppingRunId: ShoppingRunId;
  readonly householdId: string;
  readonly operationId: OperationId;
  readonly logicalSourceKey: string;
  readonly payloadDigest: string;
  readonly occurredAt: string;
  readonly domainDay: string;
  readonly state: ShoppingRunState;
};

export type ShoppingRunRecord = {
  readonly shoppingRunId: ShoppingRunId;
  readonly householdId: string;
  readonly actorUserId: string | null;
  readonly state: ShoppingRunState;
  readonly transferLegCount: number;
  readonly inventoryItemCount: number;
  readonly occurredAt: string;
  readonly domainDay: string;
  readonly createdAt: string;
  readonly updatedAt: string;
};

export type ShoppingRunOperationRecord = {
  readonly operationId: OperationId;
  readonly shoppingRunId: ShoppingRunId;
  readonly householdId: string;
  readonly action: GamificationSourceAction;
  readonly resultingState: ShoppingRunState;
  readonly logicalSourceKey: string;
  readonly payloadDigest: string;
  readonly occurredAt: string;
  readonly createdAt: string;
  readonly evidenceIds: readonly string[];
  readonly transferLegCount: number;
  readonly inventoryItemCount: number;
};

export function createShoppingRunIdentity(idFactory: () => string): ShoppingRunIdentity {
  return Object.freeze({
    shoppingRunId: assertSourceCompletionId(idFactory()),
    operationId: assertOperationId(idFactory()),
  });
}

export function isQualifyingShoppingRun(input: {
  readonly evidenceCount: number;
  readonly inventoryItemCount: number;
}): boolean {
  return (
    Number.isSafeInteger(input.evidenceCount) &&
    input.evidenceCount > 0 &&
    Number.isSafeInteger(input.inventoryItemCount) &&
    input.inventoryItemCount > 0
  );
}

function assertRunEvidence(input: ShoppingRunSourceCommandInput): void {
  if (
    !isQualifyingShoppingRun({
      evidenceCount: input.evidenceIds.length,
      inventoryItemCount: input.inventoryItemIds.length,
    })
  ) {
    throw new Error('Ein Shopping Run benötigt mindestens einen Inventory Item-Transfer.');
  }

  if (
    input.evidenceIds.length !== input.transferLegIds.length ||
    input.evidenceIds.length !== input.inventoryItemIds.length
  ) {
    throw new Error('Shopping-Run-Evidence muss zu allen Transfer-Legs passen.');
  }

  if (
    new Set(input.evidenceIds).size !== input.evidenceIds.length ||
    new Set(input.transferLegIds).size !== input.transferLegIds.length ||
    new Set(input.inventoryItemIds).size !== input.inventoryItemIds.length
  ) {
    throw new Error('Shopping-Run-Evidence darf keine doppelten IDs enthalten.');
  }
}

export function createShoppingRunSourceCommand(
  input: ShoppingRunSourceCommandInput,
): ShoppingRunSourceCommand {
  assertRunEvidence(input);

  return createGamificationOperation({
    action: input.action,
    currentState: input.currentState,
    source: {
      scopeType: 'household',
      scopeId: input.householdId,
      ownerType: 'household',
      ownerId: input.householdId,
      sourceType: SHOPPING_RUN_SOURCE_TYPE,
      sourceCompletionId: input.shoppingRunId,
    },
    occurredAt: input.occurredAt,
    domainDay: input.domainDay,
    createdAt: input.createdAt,
    actorAccountId: input.actorAccountId ?? undefined,
    idFactory: () => input.operationId,
    payload: {
      evidenceIds: [...input.evidenceIds],
      inventoryItemIds: [...input.inventoryItemIds],
      shoppingRunId: input.shoppingRunId,
      transferLegIds: [...input.transferLegIds],
    },
  });
}

export function stateAfterShoppingRunAction(
  currentState: GamificationSourceState,
  action: GamificationSourceAction,
): ShoppingRunState {
  return stateAfterSourceAction(currentState, action);
}

export function createShoppingRunRecord(input: {
  readonly command: ShoppingRunSourceCommand;
  readonly actorUserId: string | null;
  readonly transferLegCount: number;
  readonly inventoryItemCount: number;
  readonly createdAt: string;
  readonly updatedAt: string;
}): ShoppingRunRecord {
  return Object.freeze({
    shoppingRunId: input.command.source.sourceCompletionId,
    householdId: input.command.source.scopeId,
    actorUserId: input.actorUserId,
    state: stateAfterShoppingRunAction('absent', 'complete'),
    transferLegCount: input.transferLegCount,
    inventoryItemCount: input.inventoryItemCount,
    occurredAt: input.command.occurredAt,
    domainDay: input.command.domainDay,
    createdAt: input.createdAt,
    updatedAt: input.updatedAt,
  });
}

export function createShoppingRunEvidenceRows(input: {
  readonly command: ShoppingRunSourceCommand;
  readonly evidence: readonly ShoppingRunEvidenceInput[];
}): readonly ShoppingRunEvidence[] {
  if (input.evidence.length === 0) {
    throw new Error('Ein Shopping Run benötigt persistente Transfer-Evidence.');
  }

  const evidenceIds = new Set(input.command.payload.evidenceIds as readonly string[]);
  const transferLegIds = new Set(input.command.payload.transferLegIds as readonly string[]);
  const inventoryItemIds = new Set(input.command.payload.inventoryItemIds as readonly string[]);
  if (
    input.evidence.length !== evidenceIds.size ||
    input.evidence.length !== transferLegIds.size ||
    input.evidence.length !== inventoryItemIds.size
  ) {
    throw new Error('Die Transfer-Evidence muss alle Command-IDs genau einmal abdecken.');
  }

  const seenEvidenceIds = new Set<string>();
  const seenTransferLegIds = new Set<string>();
  const seenInventoryItemIds = new Set<string>();
  return Object.freeze(
    input.evidence.map((row) => {
      if (
        !evidenceIds.has(row.evidenceId) ||
        !transferLegIds.has(row.transferLegId) ||
        !inventoryItemIds.has(row.inventoryItemId) ||
        seenEvidenceIds.has(row.evidenceId) ||
        seenTransferLegIds.has(row.transferLegId) ||
        seenInventoryItemIds.has(row.inventoryItemId)
      ) {
        throw new Error('Die Transfer-Evidence gehört nicht genau einmal zum Source Command.');
      }
      seenEvidenceIds.add(row.evidenceId);
      seenTransferLegIds.add(row.transferLegId);
      seenInventoryItemIds.add(row.inventoryItemId);
      return Object.freeze({
        ...row,
        shoppingRunId: input.command.source.sourceCompletionId,
        householdId: input.command.source.scopeId,
        operationId: input.command.operationId,
        logicalSourceKey: input.command.source.logicalSourceKey,
        payloadDigest: input.command.payloadDigest,
        occurredAt: input.command.occurredAt,
        domainDay: input.command.domainDay,
        state: stateAfterShoppingRunAction('absent', 'complete'),
      });
    }),
  );
}

export function createShoppingRunOperationRecord(input: {
  readonly command: ShoppingRunSourceCommand;
  readonly evidenceIds: readonly string[];
  readonly transferLegCount: number;
  readonly inventoryItemCount: number;
}): ShoppingRunOperationRecord {
  return Object.freeze({
    operationId: input.command.operationId,
    shoppingRunId: input.command.source.sourceCompletionId,
    householdId: input.command.source.scopeId,
    action: input.command.action,
    resultingState: stateAfterShoppingRunAction(
      input.command.action === 'complete'
        ? 'absent'
        : input.command.action === 'reverse'
          ? 'active'
          : 'reversed',
      input.command.action,
    ),
    logicalSourceKey: input.command.source.logicalSourceKey,
    payloadDigest: input.command.payloadDigest,
    occurredAt: input.command.occurredAt,
    createdAt: input.command.createdAt,
    evidenceIds: [...input.evidenceIds],
    transferLegCount: input.transferLegCount,
    inventoryItemCount: input.inventoryItemCount,
  });
}

export type PersistedShoppingRun = {
  readonly shoppingRunId: ShoppingRunId;
  readonly householdId: string;
  readonly actorUserId: string | null;
  readonly completionOperationId: OperationId;
  readonly lastOperationId: OperationId;
  readonly state: ShoppingRunState;
  readonly transferLegCount: number;
  readonly inventoryItemCount: number;
  readonly occurredAt: string;
  readonly domainDay: string;
  readonly createdAt: string;
  readonly updatedAt: string;
};

type PersistedShoppingRunEvidenceRow = {
  id: string;
  shopping_run_id: string;
  household_id: string;
  shopping_item_id: string;
  transfer_leg_id: string;
  inventory_item_id: string;
  transaction_id: string;
  quantity: number;
  unit: string;
  location_kind: string;
  expiry_date: string | null;
};

export async function findShoppingRunForItems(
  txn: SqlDatabase,
  householdId: string,
  shoppingItemIds: readonly string[],
): Promise<PersistedShoppingRun | null> {
  if (shoppingItemIds.length === 0) return null;

  const placeholders = shoppingItemIds.map(() => '?').join(', ');
  return txn.getFirstAsync<PersistedShoppingRun>(
    `select
       run.id as shoppingRunId,
       run.household_id as householdId,
       run.actor_user_id as actorUserId,
       run.completion_operation_id as completionOperationId,
       run.last_operation_id as lastOperationId,
       run.state,
       run.transfer_leg_count as transferLegCount,
       run.inventory_item_count as inventoryItemCount,
       run.occurred_at as occurredAt,
       run.domain_day as domainDay,
       run.created_at as createdAt,
       run.updated_at as updatedAt
     from shopping_runs run
     join shopping_run_evidence evidence on evidence.shopping_run_id = run.id
     where run.household_id = ?
       and evidence.household_id = ?
       and evidence.shopping_item_id in (${placeholders})
     group by run.id
     having count(distinct evidence.shopping_item_id) = ?
     order by run.updated_at desc, run.id desc
     limit 1`,
    [householdId, householdId, ...shoppingItemIds, shoppingItemIds.length],
  );
}

export async function loadShoppingRunEvidence(
  txn: SqlDatabase,
  runId: string,
): Promise<readonly PersistedShoppingRunEvidenceRow[]> {
  return txn.getAllAsync<PersistedShoppingRunEvidenceRow>(
    `select id, shopping_run_id, household_id, shopping_item_id,
            transfer_leg_id, inventory_item_id, transaction_id, quantity,
            unit, location_kind, expiry_date
       from shopping_run_evidence
      where shopping_run_id = ?
      order by id`,
    [runId],
  );
}

export async function persistShoppingRunCompletion(
  txn: SqlDatabase,
  input: {
    readonly record: ShoppingRunRecord;
    readonly command: ShoppingRunSourceCommand;
    readonly evidence: readonly ShoppingRunEvidence[];
    readonly operation: ShoppingRunOperationRecord;
  },
): Promise<void> {
  await txn.runAsync(
    `insert into shopping_runs
      (id, household_id, actor_user_id, source_type, completion_operation_id,
       last_operation_id, state, transfer_leg_count, inventory_item_count,
       occurred_at, domain_day, created_at, updated_at)
     values (?, ?, ?, 'shopping_run_completed', ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      input.record.shoppingRunId,
      input.record.householdId,
      input.record.actorUserId,
      input.command.operationId,
      input.command.operationId,
      input.record.state,
      input.record.transferLegCount,
      input.record.inventoryItemCount,
      input.record.occurredAt,
      input.record.domainDay,
      input.record.createdAt,
      input.record.updatedAt,
    ],
  );

  for (const evidence of input.evidence) {
    await txn.runAsync(
      `insert into shopping_run_evidence
        (id, shopping_run_id, household_id, shopping_item_id, transfer_leg_id,
         inventory_item_id, transaction_id, quantity, unit, location_kind,
         expiry_date, source_type, logical_source_key, payload_digest,
         operation_id, state, occurred_at, domain_day, created_at)
       values (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'shopping_run_completed', ?, ?, ?, ?, ?, ?, ?)`,
      [
        evidence.evidenceId,
        evidence.shoppingRunId,
        evidence.householdId,
        evidence.shoppingItemId,
        evidence.transferLegId,
        evidence.inventoryItemId,
        evidence.transactionId,
        evidence.quantity,
        evidence.unit,
        evidence.locationKind,
        evidence.expiryDate,
        evidence.logicalSourceKey,
        evidence.payloadDigest,
        evidence.operationId,
        evidence.state,
        evidence.occurredAt,
        evidence.domainDay,
        input.record.createdAt,
      ],
    );
  }

  await persistShoppingRunOperation(txn, input.operation);
}

async function persistShoppingRunOperation(
  txn: SqlDatabase,
  operation: ShoppingRunOperationRecord,
): Promise<void> {
  await txn.runAsync(
    `insert into shopping_run_operations
      (id, shopping_run_id, household_id, action, resulting_state,
       logical_source_key, payload_digest, evidence_ids, transfer_leg_count,
       inventory_item_count, occurred_at, created_at)
     values (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      operation.operationId,
      operation.shoppingRunId,
      operation.householdId,
      operation.action,
      operation.resultingState,
      operation.logicalSourceKey,
      operation.payloadDigest,
      JSON.stringify(operation.evidenceIds),
      operation.transferLegCount,
      operation.inventoryItemCount,
      operation.occurredAt,
      operation.createdAt,
    ],
  );
}

export async function applyShoppingRunCounteraction(
  db: SqlDatabase,
  input: {
    readonly shoppingRunId: string;
    readonly householdId: string;
    readonly action: Extract<GamificationSourceAction, 'reverse' | 'restore'>;
    readonly operationId: string;
    readonly createdAt: string;
    readonly actorAccountId?: string | null;
  },
): Promise<ShoppingRunSourceCommand> {
  let command: ShoppingRunSourceCommand | undefined;

  await db.withExclusiveTransactionAsync(async (txn) => {
    const run = await txn.getFirstAsync<{
      id: string;
      household_id: string;
      actor_user_id: string | null;
      state: ShoppingRunState;
      transfer_leg_count: number;
      inventory_item_count: number;
      occurred_at: string;
      domain_day: string;
    }>(
      `select id, household_id, actor_user_id, state, transfer_leg_count,
              inventory_item_count, occurred_at, domain_day
         from shopping_runs
        where id = ? and household_id = ?`,
      [input.shoppingRunId, input.householdId],
    );
    if (!run) throw new Error('Der Shopping Run für die Gegenaktion fehlt.');

    const evidenceRows = await loadShoppingRunEvidence(txn, run.id);
    const existingOperation = await txn.getFirstAsync<{
      shopping_run_id: string;
      household_id: string;
      action: GamificationSourceAction;
      evidence_ids: string;
      transfer_leg_count: number;
      inventory_item_count: number;
      occurred_at: string;
      created_at: string;
    }>(
      `select shopping_run_id, household_id, action, evidence_ids,
              transfer_leg_count, inventory_item_count, occurred_at, created_at
         from shopping_run_operations
        where id = ?`,
      [input.operationId],
    );
    if (existingOperation) {
      if (
        existingOperation.shopping_run_id !== run.id ||
        existingOperation.household_id !== run.household_id ||
        existingOperation.action !== input.action
      ) {
        throw new Error('Die Operation ID gehört zu einem anderen Shopping-Run-Befehl.');
      }

      const existingEvidenceIds = JSON.parse(existingOperation.evidence_ids) as unknown;
      if (
        !Array.isArray(existingEvidenceIds) ||
        existingEvidenceIds.some((evidenceId) => typeof evidenceId !== 'string')
      ) {
        throw new Error('Die gespeicherte Shopping-Run-Operation ist ungültig.');
      }
      const existingState: GamificationSourceState =
        input.action === 'reverse' ? 'active' : 'reversed';
      command = createShoppingRunSourceCommand({
        action: input.action,
        currentState: existingState,
        householdId: run.household_id,
        shoppingRunId: run.id,
        operationId: input.operationId,
        occurredAt: existingOperation.occurred_at,
        domainDay: run.domain_day,
        evidenceIds: existingEvidenceIds,
        transferLegIds: evidenceRows.map(({ transfer_leg_id: transferLegId }) => transferLegId),
        inventoryItemIds: evidenceRows.map(
          ({ inventory_item_id: inventoryItemId }) => inventoryItemId,
        ),
        actorAccountId: input.actorAccountId,
        createdAt: existingOperation.created_at,
      });
      return;
    }

    const currentState: GamificationSourceState = run.state;
    const evidenceIds = evidenceRows.map(({ id }) => id);
    const transferLegIds = evidenceRows.map(({ transfer_leg_id: transferLegId }) => transferLegId);
    const inventoryItemIds = evidenceRows.map(
      ({ inventory_item_id: inventoryItemId }) => inventoryItemId,
    );
    command = createShoppingRunSourceCommand({
      action: input.action,
      currentState,
      householdId: run.household_id,
      shoppingRunId: run.id,
      operationId: input.operationId,
      occurredAt: run.occurred_at,
      domainDay: run.domain_day,
      evidenceIds,
      transferLegIds,
      inventoryItemIds,
      actorAccountId: input.actorAccountId,
      createdAt: input.createdAt,
    });

    const resultingState = stateAfterShoppingRunAction(currentState, input.action);
    const operation = createShoppingRunOperationRecord({
      command,
      evidenceIds,
      transferLegCount: run.transfer_leg_count,
      inventoryItemCount: run.inventory_item_count,
    });

    await txn.runAsync(
      `update shopping_runs
          set state = ?, last_operation_id = ?, updated_at = ?
        where id = ? and household_id = ?`,
      [resultingState, command.operationId, input.createdAt, run.id, run.household_id],
    );
    await txn.runAsync(
      `update shopping_run_evidence
          set state = ?, operation_id = ?, payload_digest = ?
        where shopping_run_id = ? and household_id = ?`,
      [resultingState, command.operationId, command.payloadDigest, run.id, run.household_id],
    );
    await persistShoppingRunOperation(txn, operation);
  });

  if (!command) throw new Error('Die Gegenaktion des Shopping Runs wurde nicht erzeugt.');
  return command;
}
