/**
 * Issue 5: die Zeitzone geht vor dem Participation-Enable in die Outbox.
 * Keine provisorische Timezone-Zeile. Ein zweiter Opt-in wiederholt den
 * offenen Command nicht.
 */
import type { TypedSupabaseClient } from '@/lib/backend/supabase/remote-client';
import { enqueueMutation } from '@/lib/db/outbox';
import type { CoalescedEntry } from '@/lib/sync/coalesce';
import {
  enqueueGamificationParticipation,
  enqueueGamificationTimezoneIfNeeded,
} from '@/lib/sync/gamification-outbox';
import { applyGamificationPush } from '@/lib/sync/gamification-push';
import {
  applyLocalSchema,
  createTestDatabase,
  type TestDatabase,
} from '../../../test/node-sqlite-adapter';

const ACCOUNT_ID = 'account-1';
const HOUSEHOLD_ID = 'household-1';
const NOW = '2026-11-28T12:00:00.000Z';

type OutboxRow = { id: number; op: string; payload: string };

async function outboxRows(db: TestDatabase): Promise<OutboxRow[]> {
  return db.getAllAsync<OutboxRow>('select id, op, payload from outbox order by id asc');
}

function rpcOf(row: OutboxRow): string {
  const payload = JSON.parse(row.payload) as { rpc?: string };
  return payload.rpc ?? '';
}

describe('enqueueGamificationTimezoneIfNeeded', () => {
  let db: TestDatabase;

  beforeEach(async () => {
    db = createTestDatabase();
    await applyLocalSchema(db);
  });

  afterEach(() => {
    db.close();
  });

  it('legt den Timezone-Command vor die provisorische Participation', async () => {
    await enqueueGamificationTimezoneIfNeeded(db, {
      scopeType: 'household',
      scopeId: HOUSEHOLD_ID,
      timezoneName: 'UTC',
      operationId: 'tz-1',
    });
    await enqueueGamificationParticipation(db, {
      accountId: ACCOUNT_ID,
      scope: { householdId: HOUSEHOLD_ID },
      action: 'enable',
      operationId: 'op-enable',
      occurredAt: NOW,
      idFactory: () => 'participation-1',
    });

    const rows = await outboxRows(db);
    expect(rows.map((row) => row.op)).toEqual([
      'gamification_command',
      'gamification_participation',
    ]);
    expect(rows.map(rpcOf)).toEqual(['set_gamification_timezone', 'apply_gamification_command']);
    expect(rows[0]?.id).toBeLessThan(rows[1]?.id ?? 0);

    const participation = await db.getFirstAsync<{
      state: string;
      participation_revision: number;
    }>(
      `select state, participation_revision
         from gamification_household_participation
        where owner_account_id = ? and household_id = ?`,
      [ACCOUNT_ID, HOUSEHOLD_ID],
    );
    expect(participation).toEqual({ state: 'enabled', participation_revision: 0 });

    const versions = await db.getFirstAsync<{ n: number }>(
      'select count(*) as n from gamification_household_timezone_versions',
    );
    expect(versions?.n).toBe(0);
  });

  it('enqueued dieselbe Scope-Id kein zweites Mal', async () => {
    await enqueueGamificationTimezoneIfNeeded(db, {
      scopeType: 'household',
      scopeId: HOUSEHOLD_ID,
      timezoneName: 'UTC',
      operationId: 'tz-1',
    });
    await enqueueGamificationTimezoneIfNeeded(db, {
      scopeType: 'household',
      scopeId: HOUSEHOLD_ID,
      timezoneName: 'UTC',
      operationId: 'tz-2',
    });

    const rows = await outboxRows(db);
    expect(rows).toHaveLength(1);
    expect(rpcOf(rows[0] as OutboxRow)).toBe('set_gamification_timezone');
    expect(JSON.parse((rows[0] as OutboxRow).payload).operationId).toBe('tz-1');
  });

  it('enqueued keine Zeitzone, wenn die Account-Version schon lokal steht', async () => {
    await db.runAsync(
      `insert into gamification_account_timezone_versions
        (id, owner_account_id, timezone_name, effective_at, timezone_revision, sync_revision, created_at)
       values (?, ?, ?, ?, ?, ?, ?)`,
      ['tz-row', ACCOUNT_ID, 'UTC', NOW, 1, 1, NOW],
    );

    await enqueueGamificationTimezoneIfNeeded(db, {
      scopeType: 'account',
      scopeId: ACCOUNT_ID,
      timezoneName: 'UTC',
      operationId: 'tz-1',
    });

    expect(await outboxRows(db)).toEqual([]);
  });

  it('enqueued keine Zeitzone, wenn die Household-Version schon lokal steht', async () => {
    await db.runAsync(
      `insert into gamification_household_timezone_versions
        (id, household_id, timezone_name, effective_at, timezone_revision, sync_revision, created_at)
       values (?, ?, ?, ?, ?, ?, ?)`,
      ['tz-row', HOUSEHOLD_ID, 'UTC', NOW, 1, 1, NOW],
    );

    await enqueueGamificationTimezoneIfNeeded(db, {
      scopeType: 'household',
      scopeId: HOUSEHOLD_ID,
      timezoneName: 'UTC',
      operationId: 'tz-1',
    });

    expect(await outboxRows(db)).toEqual([]);
  });

  it('wirft bei leerem Namen, bevor ein Outbox-Eintrag entsteht', async () => {
    await expect(
      enqueueGamificationTimezoneIfNeeded(db, {
        scopeType: 'account',
        scopeId: ACCOUNT_ID,
        timezoneName: '',
        operationId: 'tz-1',
      }),
    ).rejects.toThrow('Keine Zeitzone verfügbar.');
    expect(await outboxRows(db)).toEqual([]);
  });
});

describe('applyGamificationPush Zeitzonen-Ablehnung', () => {
  let db: TestDatabase;

  beforeEach(async () => {
    db = createTestDatabase();
    await applyLocalSchema(db);
  });

  afterEach(() => {
    db.close();
  });

  async function entry(input: {
    entity: CoalescedEntry['entity'];
    entityId: string;
    op: CoalescedEntry['op'];
    payload: Record<string, unknown>;
  }): Promise<CoalescedEntry> {
    await enqueueMutation(db, { ...input, now: 1, applyLocally: async () => undefined });
    const row = await db.getFirstAsync<{ id: number }>(
      'select id from outbox order by id desc limit 1',
    );
    if (!row) throw new Error('Outbox-Eintrag wurde nicht angelegt.');
    return { ...input, sourceIds: [row.id], sequence: row.id };
  }

  function rejectingClient(): TypedSupabaseClient {
    return {
      rpc: async () => ({
        data: null,
        error: { code: '22023', message: 'gamification_timezone_invalid' },
        status: 400,
      }),
    } as unknown as TypedSupabaseClient;
  }

  it('stoppt den Flush, wenn die Zeitzonen-RPC dauerhaft abgelehnt wird', async () => {
    const timezone = await entry({
      entity: 'gamification_household_timezone_versions',
      entityId: HOUSEHOLD_ID,
      op: 'gamification_command',
      payload: {
        operationId: 'tz-1',
        rpc: 'set_gamification_timezone',
        args: {
          p_scope_type: 'household',
          p_scope_id: HOUSEHOLD_ID,
          p_timezone_name: 'Not/AZone',
        },
      },
    });

    const result = await applyGamificationPush(db, rejectingClient(), timezone, 100, 0);

    expect(result).toMatchObject({ outcome: { kind: 'failed-permanent' }, stop: true });
  });

  it('laesst andere RPCs nach einer dauerhaften Ablehnung weiterlaufen', async () => {
    const participation = await entry({
      entity: 'gamification_household_participation',
      entityId: 'participation-1',
      op: 'gamification_participation',
      payload: {
        operationId: 'op-1',
        rpc: 'apply_gamification_command',
        args: {
          p_operation_id: 'op-1',
          p_command: { kind: 'household_participation.enable', householdId: HOUSEHOLD_ID },
        },
      },
    });

    const result = await applyGamificationPush(db, rejectingClient(), participation, 100, 0);

    expect(result).toMatchObject({ outcome: { kind: 'failed-permanent' }, stop: false });
  });
});
