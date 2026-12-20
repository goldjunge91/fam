/**
 * Review R2: ein Austritt behaelt owner-lesbare Contributions und Grants.
 * Eine Household-Loeschung raeumt sie mit ab.
 * Die Participation-Zeile folgt nur der Server-Loeschung.
 */
import { loadOutboxHistory, recordOutboxOutcome } from '@/lib/db/outbox';
import { MAX_ATTEMPTS } from '@/lib/sync/backoff';
import {
  enqueueGamificationCommand,
  enqueueGamificationParticipation,
  enqueueGamificationTimezoneIfNeeded,
} from '@/lib/sync/gamification-outbox';
import {
  purgeDisabledHouseholdMirrors,
  purgeGamificationHouseholdScopes,
  reconcileGamificationProvisional,
} from '@/lib/sync/gamification-reconcile';
import {
  applyLocalSchema,
  createTestDatabase,
  type TestDatabase,
} from '../../../test/node-sqlite-adapter';

const HOUSEHOLD_ID = 'household-leave';
const NOW = '2026-11-28T12:00:00.000Z';

async function seed(db: TestDatabase) {
  await db.runAsync(
    `insert into gamification_personal_contributions
      (id, owner_account_id, household_id, outcome_id, state, projection_revision, sync_revision, created_at, updated_at)
     values (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    ['contribution-1', 'account-1', HOUSEHOLD_ID, 'outcome-1', 'active', 1, 4, NOW, NOW],
  );
  await db.runAsync(
    `insert into gamification_xp_grants
      (id, owner_account_id, rule_id, rule_version, awarded_xp, contribution_id, state, projection_revision, sync_revision, created_at, updated_at)
     values (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    ['grant-1', 'account-1', 'rule-1', 1, 10, 'contribution-1', 'active', 1, 4, NOW, NOW],
  );
  await db.runAsync(
    `insert into gamification_household_timezone_versions
      (id, household_id, timezone_name, effective_at, timezone_revision, sync_revision, created_at)
     values (?, ?, ?, ?, ?, ?, ?)`,
    ['tz-1', HOUSEHOLD_ID, 'UTC', NOW, 1, 2, NOW],
  );
  await db.runAsync(
    `insert into sync_state (entity, scope, last_synced_at, last_synced_id)
     values (?, ?, ?, ?)`,
    ['gamification_household_timezone_versions', `household:${HOUSEHOLD_ID}`, '2', 'tz-1'],
  );
  await db.runAsync(
    `insert into gamification_household_participation
      (id, owner_account_id, household_id, state, participation_revision, effective_at, sync_revision, created_at, updated_at)
     values (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    ['participation-1', 'account-1', HOUSEHOLD_ID, 'enabled', 1, NOW, 3, NOW, NOW],
  );
}

async function count(db: TestDatabase, table: string): Promise<number> {
  const row = await db.getFirstAsync<{ n: number }>(`select count(*) as n from ${table}`);
  return row?.n ?? 0;
}

describe('purgeGamificationHouseholdScopes', () => {
  let db: TestDatabase;

  beforeEach(async () => {
    db = createTestDatabase();
    await applyLocalSchema(db);
    await seed(db);
  });

  afterEach(() => {
    db.close();
  });

  it('behaelt Contributions und Grants beim Mitgliedschaftsverlust', async () => {
    await purgeGamificationHouseholdScopes(db, [HOUSEHOLD_ID]);

    expect(await count(db, 'gamification_personal_contributions')).toBe(1);
    expect(await count(db, 'gamification_xp_grants')).toBe(1);
    expect(await count(db, 'gamification_household_timezone_versions')).toBe(0);
    expect(
      await db.getFirstAsync(`select entity from sync_state where scope = ?`, [
        `household:${HOUSEHOLD_ID}`,
      ]),
    ).toBeNull();
  });

  it('loescht Contributions und Grants, wenn der Server den Haushalt geloescht hat', async () => {
    await purgeGamificationHouseholdScopes(db, [HOUSEHOLD_ID], undefined, [HOUSEHOLD_ID]);

    expect(await count(db, 'gamification_personal_contributions')).toBe(0);
    expect(await count(db, 'gamification_xp_grants')).toBe(0);
    expect(await count(db, 'gamification_household_timezone_versions')).toBe(0);
  });

  it('leave-keeps-row', async () => {
    await purgeGamificationHouseholdScopes(db, [HOUSEHOLD_ID]);

    expect(await count(db, 'gamification_household_participation')).toBe(1);
  });

  it('deletion-purges-row', async () => {
    await purgeGamificationHouseholdScopes(db, [HOUSEHOLD_ID], undefined, [HOUSEHOLD_ID]);

    expect(await count(db, 'gamification_household_participation')).toBe(0);
  });

  it('stoppt den Household-Timezone-Command und laesst den Account-Command bei attempts 0', async () => {
    await db.runAsync(
      `insert into outbox (entity, entity_id, op, payload, created_at)
       values (?, ?, ?, ?, ?)`,
      [
        'gamification_household_timezone_versions',
        HOUSEHOLD_ID,
        'gamification_command',
        JSON.stringify({
          operationId: 'tz-household',
          rpc: 'set_gamification_timezone',
          args: {
            p_scope_type: 'household',
            p_scope_id: HOUSEHOLD_ID,
            p_timezone_name: 'UTC',
          },
        }),
        1,
      ],
    );
    await db.runAsync(
      `insert into outbox (entity, entity_id, op, payload, created_at)
       values (?, ?, ?, ?, ?)`,
      [
        'gamification_account_timezone_versions',
        'account-1',
        'gamification_command',
        JSON.stringify({
          operationId: 'tz-account',
          rpc: 'set_gamification_timezone',
          args: {
            p_scope_type: 'account',
            p_scope_id: 'account-1',
            p_timezone_name: 'UTC',
          },
        }),
        2,
      ],
    );

    await purgeGamificationHouseholdScopes(db, [HOUSEHOLD_ID]);

    const rows = await db.getAllAsync<{
      entity: string;
      attempts: number;
      last_error: string | null;
    }>('select entity, attempts, last_error from outbox order by created_at');
    expect(rows).toEqual([
      {
        entity: 'gamification_household_timezone_versions',
        attempts: MAX_ATTEMPTS,
        last_error: 'membership_lost',
      },
      {
        entity: 'gamification_account_timezone_versions',
        attempts: 0,
        last_error: null,
      },
    ]);
  });
});

describe('purgeDisabledHouseholdMirrors', () => {
  let db: TestDatabase;

  beforeEach(async () => {
    db = createTestDatabase();
    await applyLocalSchema(db);
    await seed(db);
    await db.runAsync(
      `update gamification_household_participation set state = 'disabled' where id = ?`,
      ['participation-1'],
    );
    await db.runAsync(
      `insert into gamification_household_intervals
        (id, owner_account_id, household_id, start_revision, started_at, ended_at, timezone_revision, sync_revision)
       values (?, ?, ?, ?, ?, ?, ?, ?)`,
      ['interval-1', 'account-1', HOUSEHOLD_ID, 1, NOW, '2026-11-28T18:00:00.000Z', 1, 1],
    );
    await db.runAsync(
      `insert into outbox (entity, entity_id, op, payload, created_at)
       values (?, ?, ?, ?, ?)`,
      [
        'gamification_household_timezone_versions',
        'tz-1',
        'gamification_command',
        JSON.stringify({ args: { p_household_id: HOUSEHOLD_ID } }),
        1,
      ],
    );
  });

  afterEach(() => {
    db.close();
  });

  async function mirrorCount(): Promise<number> {
    return count(db, 'gamification_household_timezone_versions');
  }

  async function cursor() {
    return db.getFirstAsync(`select entity from sync_state where scope = ?`, [
      `household:${HOUSEHOLD_ID}`,
    ]);
  }

  it('entfernt bei Ausstieg Belohnungen des Haushalts und behält die gemeinsame Zeitzone', async () => {
    await db.runAsync(
      `insert into gamification_household_outcome_events
      (id,household_id,event_id,source_type,occurred_at,domain_day,state)
      values ('ev',?,'event','shopping_run_completed',?,'2026-11-28','active')`,
      [HOUSEHOLD_ID, NOW],
    );
    await purgeDisabledHouseholdMirrors(db);

    expect(await count(db, 'gamification_household_outcome_events')).toBe(0);
    expect(await mirrorCount()).toBe(1);
    expect(await cursor()).not.toBeNull();
    expect(await count(db, 'gamification_personal_contributions')).toBe(1);
    expect(await count(db, 'gamification_xp_grants')).toBe(1);
    expect(await count(db, 'gamification_household_participation')).toBe(1);
    expect(await count(db, 'gamification_household_intervals')).toBe(1);
    expect(
      await db.getFirstAsync<{ attempts: number; last_error: string | null }>(
        `select attempts, last_error from outbox`,
      ),
    ).toEqual({ attempts: 0, last_error: null });
  });

  it('re-enable mit hoeherem offenen Intervall laesst einen neuen Spiegel stehen', async () => {
    await db.runAsync(
      `update gamification_household_participation set state = 'enabled' where id = ?`,
      ['participation-1'],
    );
    await db.runAsync(
      `insert into gamification_household_intervals
        (id, owner_account_id, household_id, start_revision, started_at, ended_at, timezone_revision, sync_revision)
       values (?, ?, ?, ?, ?, ?, ?, ?)`,
      ['interval-2', 'account-1', HOUSEHOLD_ID, 2, '2026-11-29T08:00:00.000Z', null, 1, 2],
    );
    await db.runAsync(`delete from gamification_household_timezone_versions where id = ?`, [
      'tz-1',
    ]);
    await db.runAsync(`delete from sync_state where scope = ?`, [`household:${HOUSEHOLD_ID}`]);
    await db.runAsync(
      `insert into gamification_household_timezone_versions
        (id, household_id, timezone_name, effective_at, timezone_revision, sync_revision, created_at)
       values (?, ?, ?, ?, ?, ?, ?)`,
      [
        'tz-2',
        HOUSEHOLD_ID,
        'Europe/Berlin',
        '2026-11-29T08:00:00.000Z',
        2,
        6,
        '2026-11-29T08:00:00.000Z',
      ],
    );
    await db.runAsync(
      `insert into sync_state (entity, scope, last_synced_at, last_synced_id)
       values (?, ?, ?, ?)`,
      ['gamification_household_timezone_versions', `household:${HOUSEHOLD_ID}`, '6', 'tz-2'],
    );

    await purgeDisabledHouseholdMirrors(db);

    expect(await mirrorCount()).toBe(1);
    expect(await cursor()).not.toBeNull();
    expect(await count(db, 'gamification_household_intervals')).toBe(2);
  });

  it('zweiter Disable-Lauf ist idempotent', async () => {
    await purgeDisabledHouseholdMirrors(db);
    await purgeDisabledHouseholdMirrors(db);

    expect(await mirrorCount()).toBe(1);
    expect(await cursor()).not.toBeNull();
    expect(await count(db, 'gamification_personal_contributions')).toBe(1);
    expect(await count(db, 'gamification_xp_grants')).toBe(1);
    expect(await count(db, 'gamification_household_participation')).toBe(1);
    expect(await count(db, 'gamification_household_intervals')).toBe(1);
    expect(await count(db, 'outbox')).toBe(1);
  });
});

describe('reconcileGamificationProvisional rejected household timezone', () => {
  let db: TestDatabase;

  beforeEach(async () => {
    db = createTestDatabase();
    await applyLocalSchema(db);
  });

  afterEach(() => {
    db.close();
  });

  it('discards the denied timezone request and keeps participation plus unrelated failures', async () => {
    await enqueueGamificationTimezoneIfNeeded(db, {
      scopeType: 'household',
      scopeId: HOUSEHOLD_ID,
      timezoneName: 'Europe/Berlin',
      operationId: 'timezone-member',
    });
    const deniedRow = await db.getFirstAsync<{ id: number }>(
      'select id from outbox where entity_id = ? limit 1',
      [HOUSEHOLD_ID],
    );
    if (!deniedRow) throw new Error('Der Zeitzonenauftrag fehlt.');
    await recordOutboxOutcome(db, [deniedRow.id], {
      attempts: MAX_ATTEMPTS,
      lastError: '42501: gamification_household_admin_required',
      kind: 'permanent',
      nextAttemptAtMs: Number.MAX_SAFE_INTEGER,
    });

    await enqueueGamificationParticipation(db, {
      accountId: 'account-1',
      scope: { householdId: HOUSEHOLD_ID },
      action: 'enable',
      operationId: 'participation-enable',
      occurredAt: NOW,
      idFactory: () => 'participation-row',
    });
    await enqueueGamificationTimezoneIfNeeded(db, {
      scopeType: 'household',
      scopeId: 'household-other',
      timezoneName: 'Europe/Berlin',
      operationId: 'timezone-invalid',
    });
    const invalidRow = await db.getFirstAsync<{ id: number }>(
      'select id from outbox where entity_id = ? limit 1',
      ['household-other'],
    );
    if (!invalidRow) throw new Error('Der zweite Zeitzonenauftrag fehlt.');
    await recordOutboxOutcome(db, [invalidRow.id], {
      attempts: MAX_ATTEMPTS,
      lastError: '22023: gamification_timezone_invalid',
      kind: 'permanent',
      nextAttemptAtMs: Number.MAX_SAFE_INTEGER,
    });

    await reconcileGamificationProvisional(db);

    const pending = await db.getAllAsync<{ entity: string; entity_id: string }>(
      'select entity, entity_id from outbox order by id',
    );
    expect(pending).toEqual([
      { entity: 'gamification_household_participation', entity_id: 'participation-row' },
      { entity: 'gamification_household_timezone_versions', entity_id: 'household-other' },
    ]);
    expect(
      await db.getFirstAsync<{ state: string }>(
        'select state from gamification_household_participation where id = ?',
        ['participation-row'],
      ),
    ).toEqual({ state: 'enabled' });
    expect(
      await loadOutboxHistory(db).then((history) =>
        history.find((entry) => entry.outbox_id === deniedRow.id),
      ),
    ).toMatchObject({
      status: 'discarded',
      last_error: '42501: gamification_household_admin_required',
    });
  });
});

describe('reconcileGamificationProvisional rejected legacy decision', () => {
  let db: TestDatabase;

  beforeEach(async () => {
    db = createTestDatabase();
    await applyLocalSchema(db);
  });

  afterEach(() => {
    db.close();
  });

  it('discards the known duplicate while retaining the legacy snapshot error and other failures', async () => {
    for (const [operationId, count, best] of [
      ['legacy-duplicate', 4, 7],
      ['legacy-invalid', 8, 7],
    ] as const) {
      await enqueueGamificationCommand(db, {
        operationId,
        rpc: 'apply_gamification_command',
        args: {
          p_operation_id: operationId,
          p_command: { kind: 'legacy.import', payload: { count, best } },
        },
        entity: 'gamification_legacy_migrations',
        entityId: operationId,
        confirm: { type: 'legacy_migration' },
      });
    }
    const duplicate = await db.getFirstAsync<{ id: number }>(
      'select id from outbox where entity_id = ?',
      ['legacy-duplicate'],
    );
    const invalid = await db.getFirstAsync<{ id: number }>(
      'select id from outbox where entity_id = ?',
      ['legacy-invalid'],
    );
    if (!duplicate || !invalid) throw new Error('Die Legacy-Aufträge fehlen.');
    await recordOutboxOutcome(db, [duplicate.id], {
      attempts: MAX_ATTEMPTS,
      lastError: '22023: gamification_legacy_decision_exists',
      kind: 'permanent',
      nextAttemptAtMs: Number.MAX_SAFE_INTEGER,
    });
    await recordOutboxOutcome(db, [invalid.id], {
      attempts: MAX_ATTEMPTS,
      lastError: '22023: gamification_legacy_inconsistent',
      kind: 'permanent',
      nextAttemptAtMs: Number.MAX_SAFE_INTEGER,
    });

    await reconcileGamificationProvisional(db);

    expect(await db.getAllAsync<{ entity_id: string }>('select entity_id from outbox')).toEqual([
      { entity_id: 'legacy-invalid' },
    ]);
    expect(await loadOutboxHistory(db)).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          entity_id: 'legacy-duplicate',
          status: 'discarded',
          last_error: '22023: gamification_legacy_decision_exists',
        }),
        expect.objectContaining({
          entity_id: 'legacy-invalid',
          status: 'failed',
          last_error: '22023: gamification_legacy_inconsistent',
        }),
      ]),
    );
  });
});
