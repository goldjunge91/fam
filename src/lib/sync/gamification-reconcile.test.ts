/**
 * Review R2: ein Austritt behaelt owner-lesbare Contributions und Grants.
 * Eine Household-Loeschung raeumt sie mit ab.
 */
import { purgeGamificationHouseholdScopes } from '@/lib/sync/gamification-reconcile';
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
});
