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
    .mockResolvedValueOnce(staleInventoryEntries);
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
      "update outbox set attempts = 0, next_attempt_at = ? where attempts >= ? or last_error like '%unit%'",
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
      "update outbox set attempts = 0, next_attempt_at = ? where attempts >= ? or last_error like '%unit%'",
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
      "update outbox set attempts = 0, next_attempt_at = ? where attempts >= ? or last_error like '%unit%'",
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
      "update outbox set attempts = 0, next_attempt_at = ? where attempts >= ? or last_error like '%unit%'",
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
