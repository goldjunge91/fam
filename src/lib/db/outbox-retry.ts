import { calculateDomainDayAtTimezone } from '@/features/gamification/domain/participation';
import { createShoppingRunSourceCommand } from '@/features/shopping-list/domain-logik/shopping-run';
import { deleteOutboxEntries } from '@/lib/db/outbox';
import type { SqlDatabase } from '@/lib/db/types';
import { MAX_ATTEMPTS } from '@/lib/sync/backoff';
import { throwIfSyncAborted } from '@/lib/sync/cancellation';
import { shoppingHistoryItemIds } from '@/lib/sync/shopping-history-conflict';

type FailedShoppingRunDayEntry = {
  id: number;
  entity_id: string;
  payload: string;
  last_error: string;
};

function objectRecord(value: unknown): Record<string, unknown> | null {
  return value !== null && typeof value === 'object' && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : null;
}

function stringArray(value: unknown): string[] | null {
  return Array.isArray(value) && value.every((item) => typeof item === 'string') ? value : null;
}

function sameStrings(left: readonly string[], right: readonly string[]): boolean {
  return left.length === right.length && left.every((value, index) => value === right[index]);
}

/** Repairs only a definitively rejected shopping-run command whose local source rows match it. */
async function repairShoppingRunDomainDayMismatch(
  db: SqlDatabase,
  entry: FailedShoppingRunDayEntry,
): Promise<boolean> {
  if (!entry.last_error.includes('gamification_domain_day_mismatch')) return false;

  let envelope: unknown;
  try {
    envelope = JSON.parse(entry.payload);
  } catch {
    return false;
  }
  const parsedEnvelope = objectRecord(envelope);
  const args = objectRecord(parsedEnvelope?.args);
  const sourcePayload = objectRecord(args?.p_payload);
  if (
    (parsedEnvelope?.rpc !== 'apply_shopping_run' &&
      parsedEnvelope?.rpc !== 'apply_shopping_run_with_history') ||
    !args ||
    !sourcePayload
  )
    return false;

  const operationId = args.p_operation_id;
  const householdId = args.p_household_id;
  const shoppingRunId = args.p_shopping_run_id;
  const occurredAt = args.p_occurred_at;
  const domainDay = args.p_domain_day;
  const timezoneRevision = args.p_timezone_revision;
  const evidenceIds = stringArray(sourcePayload.evidenceIds);
  const transferLegIds = stringArray(args.p_transfer_leg_ids);
  const inventoryItemIds = stringArray(args.p_inventory_item_ids);
  if (
    typeof operationId !== 'string' ||
    typeof householdId !== 'string' ||
    typeof shoppingRunId !== 'string' ||
    typeof occurredAt !== 'string' ||
    typeof domainDay !== 'string' ||
    typeof timezoneRevision !== 'number' ||
    !Number.isSafeInteger(timezoneRevision) ||
    args.p_action !== 'complete' ||
    entry.entity_id !== operationId ||
    sourcePayload.shoppingRunId !== shoppingRunId ||
    !evidenceIds ||
    !transferLegIds ||
    !inventoryItemIds ||
    !sameStrings(stringArray(sourcePayload.transferLegIds) ?? [], transferLegIds) ||
    !sameStrings(stringArray(sourcePayload.inventoryItemIds) ?? [], inventoryItemIds) ||
    evidenceIds.length === 0 ||
    evidenceIds.length !== transferLegIds.length ||
    evidenceIds.length !== inventoryItemIds.length
  ) {
    return false;
  }

  let repaired = false;
  await db.withExclusiveTransactionAsync(async (txn) => {
    const run = await txn.getFirstAsync<{
      id: string;
      household_id: string;
      completion_operation_id: string;
      state: string;
      occurred_at: string;
      domain_day: string;
    }>(
      `select id, household_id, completion_operation_id, state, occurred_at, domain_day
         from shopping_runs where id = ? and household_id = ?`,
      [shoppingRunId, householdId],
    );
    const operation = await txn.getFirstAsync<{
      id: string;
      shopping_run_id: string;
      household_id: string;
      action: string;
      logical_source_key: string;
      payload_digest: string;
      evidence_ids: string;
      occurred_at: string;
    }>(
      `select id, shopping_run_id, household_id, action, logical_source_key,
              payload_digest, evidence_ids, occurred_at
         from shopping_run_operations where id = ?`,
      [operationId],
    );
    const timezone = await txn.getFirstAsync<{
      timezone_name: string;
      timezone_revision: number;
    }>(
      `select timezone_name, timezone_revision
         from gamification_household_timezone_versions
        where household_id = ? and effective_at <= ?
        order by effective_at desc, timezone_revision desc
        limit 1`,
      [householdId, occurredAt],
    );
    const evidence = await txn.getAllAsync<{
      id: string;
      shopping_run_id: string;
      operation_id: string;
      transfer_leg_id: string;
      inventory_item_id: string;
      domain_day: string;
      payload_digest: string;
    }>(
      `select id, shopping_run_id, operation_id, transfer_leg_id,
              inventory_item_id, domain_day, payload_digest
         from shopping_run_evidence
        where shopping_run_id = ? and operation_id = ?`,
      [shoppingRunId, operationId],
    );

    if (
      !run ||
      !operation ||
      !timezone ||
      run.completion_operation_id !== operationId ||
      run.state !== 'active' ||
      run.occurred_at !== occurredAt ||
      run.domain_day !== domainDay ||
      operation.shopping_run_id !== shoppingRunId ||
      operation.household_id !== householdId ||
      operation.action !== 'complete' ||
      operation.occurred_at !== occurredAt ||
      timezone.timezone_revision !== timezoneRevision ||
      evidence.length !== evidenceIds.length
    ) {
      return;
    }

    let storedEvidenceIds: unknown;
    try {
      storedEvidenceIds = JSON.parse(operation.evidence_ids);
    } catch {
      return;
    }
    if (!sameStrings(stringArray(storedEvidenceIds) ?? [], evidenceIds)) return;

    const evidenceById = new Map(evidence.map((row) => [row.id, row]));
    if (
      evidenceIds.some((id, index) => {
        const row = evidenceById.get(id);
        return (
          !row ||
          row.shopping_run_id !== shoppingRunId ||
          row.operation_id !== operationId ||
          row.transfer_leg_id !== transferLegIds[index] ||
          row.inventory_item_id !== inventoryItemIds[index] ||
          row.domain_day !== domainDay ||
          row.payload_digest !== operation.payload_digest
        );
      })
    ) {
      return;
    }

    const originalCommand = createShoppingRunSourceCommand({
      action: 'complete',
      currentState: 'absent',
      householdId,
      shoppingRunId,
      operationId,
      occurredAt,
      domainDay,
      evidenceIds,
      transferLegIds,
      inventoryItemIds,
    });
    if (
      originalCommand.source.logicalSourceKey !== operation.logical_source_key ||
      originalCommand.payloadDigest !== operation.payload_digest
    ) {
      return;
    }

    const correctedDomainDay = calculateDomainDayAtTimezone(occurredAt, timezone.timezone_name);
    if (correctedDomainDay === domainDay) return;
    const correctedCommand = createShoppingRunSourceCommand({
      action: 'complete',
      currentState: 'absent',
      householdId,
      shoppingRunId,
      operationId,
      occurredAt,
      domainDay: correctedDomainDay,
      evidenceIds,
      transferLegIds,
      inventoryItemIds,
    });
    const correctedPayload = JSON.stringify({
      ...parsedEnvelope,
      args: { ...args, p_domain_day: correctedDomainDay },
    });

    const runUpdate = await txn.runAsync(
      `update shopping_runs set domain_day = ?
        where id = ? and household_id = ? and completion_operation_id = ? and domain_day = ?`,
      [correctedDomainDay, shoppingRunId, householdId, operationId, domainDay],
    );
    const evidenceUpdate = await txn.runAsync(
      `update shopping_run_evidence set domain_day = ?, payload_digest = ?
        where shopping_run_id = ? and operation_id = ? and domain_day = ? and payload_digest = ?`,
      [
        correctedDomainDay,
        correctedCommand.payloadDigest,
        shoppingRunId,
        operationId,
        domainDay,
        operation.payload_digest,
      ],
    );
    const operationUpdate = await txn.runAsync(
      `update shopping_run_operations set payload_digest = ?
        where id = ? and payload_digest = ?`,
      [correctedCommand.payloadDigest, operationId, operation.payload_digest],
    );
    const outboxUpdate = await txn.runAsync(
      `update outbox set payload = ?, last_error = null, last_error_kind = null
        where id = ? and payload = ? and attempts >= ?
          and last_error like '%gamification_domain_day_mismatch%'`,
      [correctedPayload, entry.id, entry.payload, MAX_ATTEMPTS],
    );
    if (
      runUpdate.changes !== 1 ||
      evidenceUpdate.changes !== evidenceIds.length ||
      operationUpdate.changes !== 1 ||
      outboxUpdate.changes !== 1
    ) {
      throw new Error('Der abgelehnte Shopping-Abschluss konnte nicht sicher repariert werden.');
    }
    repaired = true;
  });
  return repaired;
}

/**
 * Retry-Primitive fuer dauerhaft gescheiterte Outbox-Eintraege (#51).
 */

export async function retryFailedOutboxEntries(
  db: SqlDatabase,
  nowMs = Date.now(),
  signal?: AbortSignal,
): Promise<number> {
  throwIfSyncAborted(signal);
  // Reparatur von veralteten uppercase 'L' Einheiten im Outbox JSON payload
  const entries = await db.getAllAsync<{ id: number; payload: string }>(
    'select id, payload from outbox where payload like \'%"unit":"L"%\' or payload like \'%"unit":"LITER"%\'',
  );
  throwIfSyncAborted(signal);

  for (const entry of entries) {
    const fixedPayload = entry.payload
      .replace(/"unit":"L"/g, '"unit":"l"')
      .replace(/"unit":"LITER"/g, '"unit":"l"');
    throwIfSyncAborted(signal);
    await db.runAsync('update outbox set payload = ? where id = ?', [fixedPayload, entry.id]);
    throwIfSyncAborted(signal);
  }

  // Alte Inventar-Updates koennen die aus dem JOIN stammenden Felder
  // `location_kind` und `location_name` enthalten. Sie gehoeren zu
  // `storage_locations`, nicht zu `fridge_items`, und muessen vor dem
  // Wiederanlauf aus bereits terminalen Outbox-Eintraegen entfernt werden.
  const staleInventoryEntries = await db.getAllAsync<{ id: number; payload: string }>(
    `select id, payload
       from outbox
      where entity = 'fridge_items'
        and attempts >= ?
        and (payload like '%"location_kind"%' or payload like '%"location_name"%')`,
    [MAX_ATTEMPTS],
  );
  throwIfSyncAborted(signal);

  for (const entry of staleInventoryEntries) {
    let parsed: unknown;
    try {
      parsed = JSON.parse(entry.payload);
    } catch {
      continue;
    }

    if (parsed === null || typeof parsed !== 'object' || Array.isArray(parsed)) continue;

    const fixedPayload = JSON.stringify(
      Object.fromEntries(
        Object.entries(parsed).filter(
          ([key]) => key !== 'location_kind' && key !== 'location_name',
        ),
      ),
    );
    throwIfSyncAborted(signal);
    await db.runAsync('update outbox set payload = ? where id = ?', [fixedPayload, entry.id]);
    throwIfSyncAborted(signal);
  }

  const rejectedShoppingRuns = await db.getAllAsync<FailedShoppingRunDayEntry>(
    `select id, entity_id, payload, last_error
       from outbox
      where entity = 'gamification_source_operations'
        and op = 'gamification_command'
        and attempts >= ?
        and last_error like '%gamification_domain_day_mismatch%'`,
    [MAX_ATTEMPTS],
  );
  throwIfSyncAborted(signal);
  for (const entry of rejectedShoppingRuns) {
    await repairShoppingRunDomainDayMismatch(db, entry);
    throwIfSyncAborted(signal);
  }

  throwIfSyncAborted(signal);
  const result = await db.runAsync(
    `update outbox set attempts = 0, next_attempt_at = ?
      where (attempts >= ? or last_error like '%unit%')
        and coalesce(last_error, '') not like '%gamification_domain_day_mismatch%'`,
    [nowMs, MAX_ATTEMPTS],
  );
  throwIfSyncAborted(signal);

  return result.changes;
}

/** Closes persisted shopping-run conflicts that the server already confirmed. */
export async function resolveConfirmedShoppingRunConflicts(
  db: SqlDatabase,
  signal?: AbortSignal,
): Promise<number> {
  const reason = '23505: shopping_history_source_conflict';
  let resolved = 0;
  await db.withExclusiveTransactionAsync(
    async (txn) => {
      const entries = await txn.getAllAsync<{ id: number; entity_id: string; payload: string }>(
        `select id, entity_id, payload from outbox
          where entity = 'gamification_source_operations'
            and op = 'gamification_command'
            and last_error = ? and last_error_kind = 'permanent'
            and attempts >= ? and json_valid(payload)`,
        [reason, MAX_ATTEMPTS],
      );
      const ids: number[] = [];
      for (const entry of entries) {
        const command = objectRecord(JSON.parse(entry.payload));
        const args = objectRecord(command?.args);
        if (
          command?.rpc !== 'apply_shopping_run_with_history' ||
          command.operationId !== entry.entity_id ||
          args?.p_action !== 'complete' ||
          args.p_operation_id !== entry.entity_id ||
          typeof args.p_household_id !== 'string' ||
          typeof args.p_shopping_run_id !== 'string' ||
          !args.p_shopping_run_id
        ) {
          continue;
        }
        const items = shoppingHistoryItemIds(args.p_history);
        if (!items) continue;

        // Auch eine Umbenennung erzeugt 23505. Nur vollständig belegte Käufe abschließen.
        const proof = await txn.getFirstAsync<{ matched: number }>(
          `select count(distinct shopping_item_id) as matched from shopping_history
            where household_id = ? and shopping_run_id <> ? and run_state = 'active'
              and _dirty = 0 and sync_sequence is not null and deleted_at is null
              and shopping_item_id in (select value from json_each(?))
              and not exists (select 1 from shopping_history draft
                where draft.shopping_run_id = ? and draft._dirty = 1)`,
          [
            args.p_household_id,
            args.p_shopping_run_id,
            JSON.stringify(items),
            args.p_shopping_run_id,
          ],
        );
        if (proof?.matched === items.length) ids.push(entry.id);
      }
      await deleteOutboxEntries(txn, ids, 'discarded');
      resolved = ids.length;
    },
    { signal },
  );
  throwIfSyncAborted(signal);
  return resolved;
}

/** Makes the obsolete, already rejected cancel command due after its server handler became a no-op. */
export async function retryObsoleteHouseholdChallengeCancels(
  db: SqlDatabase,
  nowMs = Date.now(),
  signal?: AbortSignal,
): Promise<number> {
  throwIfSyncAborted(signal);
  const entries = await db.getAllAsync<{
    id: number;
    entity_id: string;
    payload: string;
  }>(
    `select id, entity_id, payload
       from outbox
      where entity = 'gamification_household_challenge_instances'
        and op = 'gamification_command'
        and attempts >= ?
        and last_error like '%gamification_challenge_invalid_transition%'`,
    [MAX_ATTEMPTS],
  );
  throwIfSyncAborted(signal);

  let changes = 0;
  for (const entry of entries) {
    let payload: unknown;
    try {
      payload = JSON.parse(entry.payload);
    } catch {
      continue;
    }
    if (!payload || typeof payload !== 'object' || Array.isArray(payload)) continue;
    const envelope = payload as Record<string, unknown>;
    const args = envelope.args;
    if (envelope.rpc !== 'apply_gamification_command' || !args || typeof args !== 'object')
      continue;
    const command = (args as Record<string, unknown>).p_command;
    if (!command || typeof command !== 'object' || Array.isArray(command)) continue;
    const fields = command as Record<string, unknown>;
    if (fields.kind !== 'household_challenge.cancel' || fields.instanceId !== entry.entity_id)
      continue;

    throwIfSyncAborted(signal);
    const result = await db.runAsync(
      'update outbox set attempts = 0, next_attempt_at = ? where id = ? and attempts >= ?',
      [nowMs, entry.id, MAX_ATTEMPTS],
    );
    changes += result.changes;
    throwIfSyncAborted(signal);
  }
  return changes;
}
