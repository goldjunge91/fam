import { enqueueMutation, loadDueOutboxEntries, recordOutboxOutcome } from '@/lib/db/outbox';
import {
  resolveConfirmedShoppingRunConflicts,
  retryFailedOutboxEntries,
  retryObsoleteHouseholdChallengeCancels,
} from '@/lib/db/outbox-retry';
import type { SqlDatabase } from '@/lib/db/types';
import { MAX_ATTEMPTS } from '@/lib/sync/backoff';
import {
  applyLocalSchema,
  createTestDatabase,
  type TestDatabase,
} from '../../../test/node-sqlite-adapter';

/**
 * `retryFailedOutboxEntries` (#51) gegen eine echte SQLite-Engine — kein Mock.
 */

async function insertStorageLocation(db: SqlDatabase, id: string) {
  await db.runAsync(
    'insert into storage_locations (id, household_id, name, kind, updated_at) values (?, ?, ?, ?, ?)',
    [id, 'hh-1', 'Kühlschrank', 'fridge', 1000],
  );
}

describe('retryFailedOutboxEntries', () => {
  let db: TestDatabase;

  beforeEach(async () => {
    db = createTestDatabase();
    await applyLocalSchema(db);
  });

  afterEach(() => {
    db.close();
  });

  it('macht einen terminal gescheiterten Eintrag wieder faellig', async () => {
    await enqueueMutation(db, {
      entity: 'storage_locations',
      entityId: 'loc-1',
      op: 'insert',
      payload: { id: 'loc-1', household_id: 'hh-1', name: 'Kühlschrank', kind: 'fridge' },
      applyLocally: (txn) => insertStorageLocation(txn, 'loc-1'),
    });

    const [entry] = await loadDueOutboxEntries(db, 0);
    await recordOutboxOutcome(db, [entry.id], {
      attempts: MAX_ATTEMPTS,
      lastError: 'RLS-Verstoss',
      kind: 'permanent',
      nextAttemptAtMs: Number.MAX_SAFE_INTEGER,
    });

    // Terminal: taucht in der faelligen Liste nicht mehr auf, egal wie weit
    // `nowMs` in der Zukunft liegt.
    expect(await loadDueOutboxEntries(db, Date.now() + 1_000_000)).toHaveLength(0);

    const changed = await retryFailedOutboxEntries(db, 500);

    expect(changed).toBe(1);
    const due = await loadDueOutboxEntries(db, 500);
    expect(due).toHaveLength(1);
    expect(due[0].id).toBe(entry.id);
    expect(due[0].attempts).toBe(0);
    // last_error bleibt erhalten, bis ein neuer Versuch ihn ersetzt oder loescht.
    expect(due[0].last_error).toBe('RLS-Verstoss');
  });

  it('laesst noch nicht terminal gescheiterte Eintraege unangetastet', async () => {
    await enqueueMutation(db, {
      entity: 'storage_locations',
      entityId: 'loc-2',
      op: 'insert',
      payload: { id: 'loc-2', household_id: 'hh-1', name: 'Vorrat', kind: 'pantry' },
      applyLocally: (txn) => insertStorageLocation(txn, 'loc-2'),
    });

    const [entry] = await loadDueOutboxEntries(db, 0);
    await recordOutboxOutcome(db, [entry.id], {
      attempts: 2,
      lastError: 'timeout',
      kind: 'transient',
      nextAttemptAtMs: 999_999,
    });

    const changed = await retryFailedOutboxEntries(db, 500);

    expect(changed).toBe(0);
    const row = await db.getFirstAsync<{ attempts: number; next_attempt_at: number }>(
      'select attempts, next_attempt_at from outbox where id = ?',
      [entry.id],
    );
    expect(row?.attempts).toBe(2);
    expect(row?.next_attempt_at).toBe(999_999);
  });

  it('entfernt veraltete JOIN-Felder aus gescheiterten Inventar-Updates', async () => {
    await enqueueMutation(db, {
      entity: 'fridge_items',
      entityId: 'item-1',
      op: 'update',
      payload: {
        id: 'item-1',
        household_id: 'hh-1',
        expiry_date: '2026-08-29',
        location_kind: 'fridge',
        location_name: 'Kühlschrank',
      },
      applyLocally: async () => {},
    });

    const [entry] = await loadDueOutboxEntries(db, 0);
    await recordOutboxOutcome(db, [entry.id], {
      attempts: MAX_ATTEMPTS,
      lastError: "Could not find the 'location_kind' column",
      kind: 'permanent',
      nextAttemptAtMs: Number.MAX_SAFE_INTEGER,
    });

    const changed = await retryFailedOutboxEntries(db, 500);

    expect(changed).toBe(1);
    const [due] = await loadDueOutboxEntries(db, 500);
    expect(JSON.parse(due.payload)).toEqual({
      id: 'item-1',
      household_id: 'hh-1',
      expiry_date: '2026-08-29',
    });
  });

  it('gibt 0 zurueck, wenn keine Eintraege terminal gescheitert sind', async () => {
    expect(await retryFailedOutboxEntries(db)).toBe(0);
  });

  it('schließt alte Einkaufskonflikte erst nach Bestätigung aller Positionen im Haushalt', async () => {
    const reason = '23505: shopping_history_source_conflict';
    const conflictPayload = {
      operationId: 'operation-conflict',
      rpc: 'apply_shopping_run_with_history',
      args: {
        p_operation_id: 'operation-conflict',
        p_household_id: 'hh-1',
        p_shopping_run_id: 'run-conflict',
        p_action: 'complete',
        p_history: [{ shopping_item_id: 'flour' }, { shopping_item_id: 'rice' }],
      },
    };
    const unrelatedPayload = {
      ...conflictPayload,
      operationId: 'operation-unrelated',
      rpc: 'apply_shopping_run',
      args: { ...conflictPayload.args, p_operation_id: 'operation-unrelated' },
    };
    for (const [entityId, payload] of [
      ['operation-conflict', conflictPayload],
      ['operation-unrelated', unrelatedPayload],
    ] as const) {
      await enqueueMutation(db, {
        entity: 'gamification_source_operations',
        entityId,
        op: 'gamification_command',
        payload,
        applyLocally: async () => {},
      });
      const [entry] = await loadDueOutboxEntries(db, Date.now());
      await recordOutboxOutcome(db, [entry.id], {
        attempts: MAX_ATTEMPTS,
        lastError: reason,
        kind: 'permanent',
        nextAttemptAtMs: Number.MAX_SAFE_INTEGER,
      });
    }
    await expect(resolveConfirmedShoppingRunConflicts(db)).resolves.toBe(0);
    await db.runAsync(
      `insert into shopping_history
        (id,household_id,completed_at,item_name,quantity,unit,shopping_run_id,created_at,
         shopping_item_id,run_state,sync_sequence)
       values ('confirmed-purchase','hh-1','2026-12-19','Mehl',1,'package','winner','2026-12-19','flour','active',1),
              ('rice-other','hh-2','2026-12-19','Reis',1,'package','other','2026-12-19','rice','active',2),
              ('rice-local','hh-1','2026-12-19','Reis',1,'package','winner','2026-12-19','rice','active',null)`,
    );
    await expect(resolveConfirmedShoppingRunConflicts(db)).resolves.toBe(0);
    await db.runAsync("update shopping_history set sync_sequence = 3 where id = 'rice-local'");
    await db.runAsync("update shopping_history set _dirty = 1 where id = 'rice-local'");
    await expect(resolveConfirmedShoppingRunConflicts(db)).resolves.toBe(0);
    await db.runAsync("update shopping_history set _dirty = 0 where id = 'rice-local'");
    await expect(resolveConfirmedShoppingRunConflicts(db)).resolves.toBe(1);

    expect(await db.getAllAsync<{ entity_id: string }>('select entity_id from outbox')).toEqual([
      { entity_id: 'operation-unrelated' },
    ]);
    expect(
      await db.getFirstAsync<{
        status: string;
        last_error: string;
        last_error_kind: string | null;
      }>(
        `select status,last_error,last_error_kind from outbox_history where entity_id='operation-conflict'`,
      ),
    ).toEqual({ status: 'discarded', last_error: reason, last_error_kind: 'permanent' });
    expect(
      await db.getFirstAsync<{ id: string; shopping_run_id: string }>(
        `select id,shopping_run_id from shopping_history where id='confirmed-purchase'`,
      ),
    ).toEqual({ id: 'confirmed-purchase', shopping_run_id: 'winner' });
    await expect(resolveConfirmedShoppingRunConflicts(db)).resolves.toBe(0);
  });

  it('setzt nur bekannte abgelehnte Challenge-Abbruchbefehle automatisch wieder faellig', async () => {
    const instanceId = '72cedd06-0c6d-4446-a8a3-3974147067d2';
    const payload = JSON.stringify({
      operationId: '02077a06-867a-4a24-826c-2d7667f35b9d',
      rpc: 'apply_gamification_command',
      args: {
        p_operation_id: '02077a06-867a-4a24-826c-2d7667f35b9d',
        p_command: { kind: 'household_challenge.cancel', instanceId },
      },
    });
    await db.runAsync(
      `insert into outbox (entity, entity_id, op, payload, created_at, attempts, last_error, next_attempt_at)
       values (?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        'gamification_household_challenge_instances',
        instanceId,
        'gamification_command',
        payload,
        1,
        MAX_ATTEMPTS,
        '22023: gamification_challenge_invalid_transition',
        Number.MAX_SAFE_INTEGER,
      ],
    );
    await db.runAsync(
      `insert into outbox (entity, entity_id, op, payload, created_at, attempts, last_error, next_attempt_at)
       values (?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        'gamification_household_challenge_instances',
        instanceId,
        'gamification_command',
        payload.replace('household_challenge.cancel', 'household_challenge.reset'),
        2,
        MAX_ATTEMPTS,
        '22023: gamification_challenge_invalid_transition',
        Number.MAX_SAFE_INTEGER,
      ],
    );

    expect(await retryObsoleteHouseholdChallengeCancels(db, 500)).toBe(1);
    const rows = await db.getAllAsync<{
      entity_id: string;
      attempts: number;
      next_attempt_at: number;
    }>('select entity_id, attempts, next_attempt_at from outbox order by id');
    expect(rows).toEqual([
      { entity_id: instanceId, attempts: 0, next_attempt_at: 500 },
      {
        entity_id: instanceId,
        attempts: MAX_ATTEMPTS,
        next_attempt_at: Number.MAX_SAFE_INTEGER,
      },
    ]);
  });
});
