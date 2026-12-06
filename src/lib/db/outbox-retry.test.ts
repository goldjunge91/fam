import { createShoppingRunSourceCommand } from '@/features/shopping-list/domain-logik/shopping-run';
import {
  retryFailedOutboxEntries,
  retryObsoleteHouseholdChallengeCancels,
} from '@/lib/db/outbox-retry';
import type { SqlDatabase } from '@/lib/db/types';
import { MAX_ATTEMPTS } from '@/lib/sync/backoff';

type PayloadEntry = { id: number; payload: string };

function createDatabaseFake({
  legacyUnitEntries = [],
  staleInventoryEntries = [],
  retryChanges = 0,
}: {
  legacyUnitEntries?: PayloadEntry[];
  staleInventoryEntries?: PayloadEntry[];
  retryChanges?: number;
} = {}) {
  const getAllAsync = jest
    .fn()
    .mockResolvedValueOnce(legacyUnitEntries)
    .mockResolvedValueOnce(staleInventoryEntries)
    .mockResolvedValueOnce([]);
  const runAsync = jest.fn().mockResolvedValue({ lastInsertRowId: 0, changes: retryChanges });

  return {
    db: { getAllAsync, runAsync } as unknown as SqlDatabase,
    getAllAsync,
    runAsync,
  };
}

describe('retryFailedOutboxEntries', () => {
  it('setzt terminale Eintraege mit nowMs wieder faellig', async () => {
    const { db, getAllAsync, runAsync } = createDatabaseFake({ retryChanges: 1 });

    await expect(retryFailedOutboxEntries(db, 1234)).resolves.toBe(1);

    expect(getAllAsync).toHaveBeenNthCalledWith(
      2,
      expect.stringContaining("entity = 'fridge_items'"),
      [MAX_ATTEMPTS],
    );
    expect(runAsync).toHaveBeenLastCalledWith(
      expect.stringContaining(
        "coalesce(last_error, '') not like '%gamification_domain_day_mismatch%'",
      ),
      [1234, MAX_ATTEMPTS],
    );
  });

  it('bricht vor dem ersten Reparatur-Write bei Lifecycle-Abbruch ab', async () => {
    const controller = new AbortController();
    const { db, runAsync, getAllAsync } = createDatabaseFake({
      legacyUnitEntries: [{ id: 1, payload: '{"unit":"L"}' }],
    });
    getAllAsync.mockReset().mockImplementationOnce(async () => {
      controller.abort();
      return [{ id: 1, payload: '{"unit":"L"}' }];
    });

    await expect(retryFailedOutboxEntries(db, 1234, controller.signal)).rejects.toMatchObject({
      name: 'AbortError',
    });
    expect(runAsync).not.toHaveBeenCalled();
  });

  it('laesst nicht-terminale Eintraege unveraendert', async () => {
    const { db, runAsync } = createDatabaseFake();

    await expect(retryFailedOutboxEntries(db, 1234)).resolves.toBe(0);

    expect(runAsync).toHaveBeenCalledTimes(1);
    expect(runAsync).toHaveBeenLastCalledWith(
      expect.stringContaining(
        "coalesce(last_error, '') not like '%gamification_domain_day_mismatch%'",
      ),
      [1234, MAX_ATTEMPTS],
    );
  });

  it('verwendet Date.now als Default fuer die neue Faelligkeit', async () => {
    const nowSpy = jest.spyOn(Date, 'now').mockReturnValue(5678);
    const { db, runAsync } = createDatabaseFake({ retryChanges: 1 });

    try {
      await expect(retryFailedOutboxEntries(db)).resolves.toBe(1);
    } finally {
      nowSpy.mockRestore();
    }

    expect(runAsync).toHaveBeenLastCalledWith(
      expect.stringContaining(
        "coalesce(last_error, '') not like '%gamification_domain_day_mismatch%'",
      ),
      [5678, MAX_ATTEMPTS],
    );
  });

  it.each([
    ['L', 1],
    ['LITER', 2],
  ] as const)('repariert die veraltete Einheit %s sicher', async (unit, id) => {
    const payload = JSON.stringify({ id: `item-${id}`, unit });
    const { db, runAsync } = createDatabaseFake({
      legacyUnitEntries: [{ id, payload }],
    });

    await retryFailedOutboxEntries(db, 1234);

    expect(runAsync).toHaveBeenNthCalledWith(1, 'update outbox set payload = ? where id = ?', [
      JSON.stringify({ id: `item-${id}`, unit: 'l' }),
      id,
    ]);
  });

  it('entfernt alte Inventar-JOIN-Felder aus einem validen Objekt-Payload', async () => {
    const { db, runAsync } = createDatabaseFake({
      staleInventoryEntries: [
        {
          id: 7,
          payload: JSON.stringify({
            id: 'item-7',
            household_id: 'hh-1',
            expiry_date: '2026-08-29',
            location_kind: 'fridge',
            location_name: 'Kuehlschrank',
          }),
        },
      ],
    });

    await retryFailedOutboxEntries(db, 1234);

    expect(runAsync).toHaveBeenNthCalledWith(1, 'update outbox set payload = ? where id = ?', [
      JSON.stringify({ id: 'item-7', household_id: 'hh-1', expiry_date: '2026-08-29' }),
      7,
    ]);
  });

  it('repairs a rejected shopping-run day before retrying its source operation', async () => {
    const householdId = 'c4017343-1370-49d5-b973-7d2cefb70814';
    const operationId = 'a691840e-9bb9-4da3-9f43-5ba1759c483d';
    const shoppingRunId = 'fa55c4c6-0e28-43b7-81b1-59c116892953';
    const evidenceId = '7e48ec6d-85c2-46c4-886f-90e3c4a26812';
    const transferLegId = 'b45fca8b-1402-470d-9072-9ca4f76ec219';
    const inventoryItemId = 'cd3f9244-3e12-4f46-8fbe-0a5c751bcfd7';
    const occurredAt = '2026-12-05T23:17:56.741Z';
    const sourcePayload = {
      evidenceIds: [evidenceId],
      inventoryItemIds: [inventoryItemId],
      shoppingRunId,
      transferLegIds: [transferLegId],
    };
    const oldCommand = createShoppingRunSourceCommand({
      action: 'complete',
      currentState: 'absent',
      householdId,
      shoppingRunId,
      operationId,
      occurredAt,
      domainDay: '2026-12-05',
      evidenceIds: [evidenceId],
      transferLegIds: [transferLegId],
      inventoryItemIds: [inventoryItemId],
      actorAccountId: '4ea29f87-5312-4c79-9ee5-88b6d84fb57d',
      createdAt: occurredAt,
    });
    const correctedCommand = createShoppingRunSourceCommand({
      action: 'complete',
      currentState: 'absent',
      householdId,
      shoppingRunId,
      operationId,
      occurredAt,
      domainDay: '2026-12-06',
      evidenceIds: [evidenceId],
      transferLegIds: [transferLegId],
      inventoryItemIds: [inventoryItemId],
      actorAccountId: '4ea29f87-5312-4c79-9ee5-88b6d84fb57d',
      createdAt: occurredAt,
    });
    const outbox = {
      id: 49,
      entity_id: operationId,
      attempts: MAX_ATTEMPTS,
      last_error: '22023: gamification_domain_day_mismatch',
      last_error_kind: 'permanent',
      payload: JSON.stringify({
        operationId,
        rpc: 'apply_shopping_run',
        args: {
          p_operation_id: operationId,
          p_household_id: householdId,
          p_shopping_run_id: shoppingRunId,
          p_action: 'complete',
          p_occurred_at: occurredAt,
          p_domain_day: '2026-12-05',
          p_timezone_revision: 1,
          p_transfer_leg_ids: [transferLegId],
          p_inventory_item_ids: [inventoryItemId],
          p_payload: sourcePayload,
        },
      }),
    };
    const run = {
      id: shoppingRunId,
      household_id: householdId,
      completion_operation_id: operationId,
      state: 'active',
      occurred_at: occurredAt,
      domain_day: '2026-12-05',
    };
    const operation: {
      id: string;
      shopping_run_id: string;
      household_id: string;
      action: string;
      logical_source_key: string;
      payload_digest: string;
      evidence_ids: string;
      occurred_at: string;
    } = {
      id: operationId,
      shopping_run_id: shoppingRunId,
      household_id: householdId,
      action: 'complete',
      logical_source_key: oldCommand.source.logicalSourceKey,
      payload_digest: oldCommand.payloadDigest,
      evidence_ids: JSON.stringify([evidenceId]),
      occurred_at: occurredAt,
    };
    const evidence: {
      id: string;
      shopping_run_id: string;
      operation_id: string;
      transfer_leg_id: string;
      inventory_item_id: string;
      domain_day: string;
      payload_digest: string;
    }[] = [
      {
        id: evidenceId,
        shopping_run_id: shoppingRunId,
        operation_id: operationId,
        transfer_leg_id: transferLegId,
        inventory_item_id: inventoryItemId,
        domain_day: '2026-12-05',
        payload_digest: oldCommand.payloadDigest,
      },
    ];
    const getAllAsync = jest.fn(async (sql: string) => {
      if (sql.includes("entity = 'gamification_source_operations'")) return [outbox];
      if (sql.includes('from shopping_run_evidence')) return evidence;
      return [];
    });
    const getFirstAsync = jest.fn(async (sql: string) => {
      if (sql.includes('from shopping_runs')) return run;
      if (sql.includes('from shopping_run_operations')) return operation;
      if (sql.includes('gamification_household_timezone_versions')) {
        return {
          timezone_name: 'Europe/Berlin',
          timezone_revision: 1,
          effective_at: '2026-08-20T00:00:00.000Z',
        };
      }
      return null;
    });
    const runAsync = jest.fn(async (sql: string, params: unknown[] = []) => {
      if (sql.includes('update shopping_runs')) run.domain_day = String(params[0]);
      if (sql.includes('update shopping_run_evidence')) {
        evidence[0].domain_day = String(params[0]);
        evidence[0].payload_digest = String(params[1]);
      }
      if (sql.includes('update shopping_run_operations')) {
        operation.payload_digest = String(params[0]);
      }
      if (sql.includes('update outbox set payload')) {
        outbox.payload = String(params[0]);
        outbox.attempts = 0;
        outbox.last_error = '';
        outbox.last_error_kind = '';
      }
      return { lastInsertRowId: 0, changes: 1 };
    });
    const db = {
      getAllAsync,
      getFirstAsync,
      runAsync,
      withExclusiveTransactionAsync: async (
        callback: (transaction: SqlDatabase) => Promise<void>,
      ) => callback(db as unknown as SqlDatabase),
    } as unknown as SqlDatabase;

    await expect(retryFailedOutboxEntries(db, 4321)).resolves.toBe(1);

    expect(JSON.parse(outbox.payload).args.p_domain_day).toBe('2026-12-06');
    expect(run.domain_day).toBe('2026-12-06');
    expect(operation.payload_digest).toBe(correctedCommand.payloadDigest);
    expect(evidence[0]).toMatchObject({
      domain_day: '2026-12-06',
      payload_digest: correctedCommand.payloadDigest,
    });
    expect(outbox).toMatchObject({ attempts: 0, last_error: '', last_error_kind: '' });
  });

  it('ignoriert ungueltige Payload-Formen ohne die Retry-Entscheidung zu veraendern', async () => {
    const { db, runAsync } = createDatabaseFake({
      staleInventoryEntries: [
        { id: 1, payload: 'null' },
        { id: 2, payload: '[]' },
        { id: 3, payload: '{"location_kind":"fridge"' },
      ],
      retryChanges: 1,
    });

    await expect(retryFailedOutboxEntries(db, 1234)).resolves.toBe(1);

    expect(runAsync).toHaveBeenCalledTimes(1);
    expect(runAsync).toHaveBeenLastCalledWith(
      expect.stringContaining(
        "coalesce(last_error, '') not like '%gamification_domain_day_mismatch%'",
      ),
      [1234, MAX_ATTEMPTS],
    );
  });
});

describe('retryObsoleteHouseholdChallengeCancels', () => {
  const instanceId = 'instance-1';
  const cancelPayload = JSON.stringify({
    rpc: 'apply_gamification_command',
    args: {
      p_command: { kind: 'household_challenge.cancel', instanceId },
    },
  });

  function fake(rows: { id: number; entity_id: string; payload: string }[]) {
    const getAllAsync = jest.fn().mockResolvedValue(rows);
    const runAsync = jest.fn().mockResolvedValue({ lastInsertRowId: 0, changes: 1 });
    return { db: { getAllAsync, runAsync } as unknown as SqlDatabase, getAllAsync, runAsync };
  }

  it('setzt ausschließlich passende terminale cancel Befehle fällig', async () => {
    const { db, getAllAsync, runAsync } = fake([
      { id: 1, entity_id: instanceId, payload: cancelPayload },
      {
        id: 2,
        entity_id: instanceId,
        payload: cancelPayload.replace('apply_gamification_command', 'other_rpc'),
      },
      { id: 3, entity_id: instanceId, payload: '{' },
      { id: 4, entity_id: instanceId, payload: 'null' },
      { id: 5, entity_id: instanceId, payload: '[]' },
      { id: 6, entity_id: 'different-instance', payload: cancelPayload },
      {
        id: 7,
        entity_id: instanceId,
        payload: cancelPayload.replace('household_challenge.cancel', 'household_challenge.reset'),
      },
      {
        id: 8,
        entity_id: instanceId,
        payload: JSON.stringify({ rpc: 'apply_gamification_command' }),
      },
      {
        id: 9,
        entity_id: instanceId,
        payload: JSON.stringify({
          rpc: 'apply_gamification_command',
          args: { p_command: null },
        }),
      },
    ]);

    await expect(retryObsoleteHouseholdChallengeCancels(db, 4321)).resolves.toBe(1);
    expect(getAllAsync).toHaveBeenCalledWith(
      expect.stringContaining("entity = 'gamification_household_challenge_instances'"),
      [MAX_ATTEMPTS],
    );
    expect(runAsync).toHaveBeenCalledWith(
      'update outbox set attempts = 0, next_attempt_at = ? where id = ? and attempts >= ?',
      [4321, 1, MAX_ATTEMPTS],
    );
  });

  it('bricht nach dem Lesen ab, bevor ein Outbox-Eintrag geändert wird', async () => {
    const controller = new AbortController();
    const { db, runAsync, getAllAsync } = fake([
      { id: 1, entity_id: instanceId, payload: cancelPayload },
    ]);
    getAllAsync.mockImplementationOnce(async () => {
      controller.abort();
      return [{ id: 1, entity_id: instanceId, payload: cancelPayload }];
    });

    await expect(
      retryObsoleteHouseholdChallengeCancels(db, 4321, controller.signal),
    ).rejects.toMatchObject({
      name: 'AbortError',
    });
    expect(runAsync).not.toHaveBeenCalled();
  });
});
