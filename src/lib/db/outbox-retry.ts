import type { SqlDatabase } from '@/lib/db/types';
import { MAX_ATTEMPTS } from '@/lib/sync/backoff';
import { throwIfSyncAborted } from '@/lib/sync/cancellation';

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

  throwIfSyncAborted(signal);
  const result = await db.runAsync(
    "update outbox set attempts = 0, next_attempt_at = ? where attempts >= ? or last_error like '%unit%'",
    [nowMs, MAX_ATTEMPTS],
  );
  throwIfSyncAborted(signal);

  return result.changes;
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
