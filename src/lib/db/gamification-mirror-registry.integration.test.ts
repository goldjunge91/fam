import {
  GAMIFICATION_ENTITIES,
  GAMIFICATION_HOUSEHOLD_PULL_ENTITIES,
  type GamificationEntity,
  metaOf,
} from '@/lib/db/entities';
import localMigrations from '../../../drizzle/local/migrations';
import {
  applyLocalSchema,
  createTestDatabase,
  type TestDatabase,
} from '../../../test/node-sqlite-adapter';

/**
 * Tiefe Spiegel-Prüfung gegen die Migrationskette (Task 9.3): die generierte
 * Migration wendet von Grund auf sauber an, das migrierte Schema erzwingt die
 * fachliche Eindeutigkeit aus Design 12.2.1, Household-Projektionen tragen
 * keine Mitgliedspalten (Design 8.4) und lokale Account-Lesevorgaenge
 * isolieren zwei Accounts (Requirements 19.1–19.3, 19.12, 19.24–19.25).
 */

type ColumnInfo = { name: string };
type IndexListRow = { name: string; unique: number; origin: string; partial: number };

type UniqueIndex = {
  name: string;
  origin: string;
  partial: number;
  columns: string[];
};

async function columnNames(db: TestDatabase, table: string): Promise<string[]> {
  const columns = await db.getAllAsync<ColumnInfo>(`PRAGMA table_info(${table})`);
  return columns.map(({ name }) => name);
}

/** Alle Unique-Indizes einer Tabelle inklusive Primaerschluessel-Index. */
async function uniqueIndexesOf(db: TestDatabase, table: string): Promise<UniqueIndex[]> {
  const rows = await db.getAllAsync<IndexListRow>(`PRAGMA index_list(${table})`);
  const indexes: UniqueIndex[] = [];
  for (const row of rows) {
    if (row.unique !== 1) continue;
    const columns = await db.getAllAsync<ColumnInfo>(`PRAGMA index_info(${row.name})`);
    indexes.push({
      name: row.name,
      origin: row.origin,
      partial: row.partial,
      columns: columns.map(({ name }) => name),
    });
  }
  return indexes;
}

// food_entries hat noch keinen lokalen Spiegel (fam-4w37, P-3) und steht
// deshalb nicht in GAMIFICATION_ENTITIES. Alle registrierten Entities sind
// gespiegelt.
const MIRRORED_ENTITIES = [...GAMIFICATION_ENTITIES] as readonly GamificationEntity[];

/** Fachliche Eindeutigkeit nach Design 12.2.1 im migrierten Schema. */
const EXPECTED_UNIQUE_KEYS: Partial<Record<GamificationEntity, readonly string[]>> = {
  gamification_source_definitions: ['source_type', 'version'],
  gamification_xp_rules: ['rule_id', 'rule_version'],
  gamification_achievement_definitions: ['definition_id', 'definition_version'],
  gamification_private_challenge_definitions: ['definition_id', 'definition_version'],
  gamification_household_challenge_definitions: ['definition_id', 'definition_version'],
  gamification_command_results: ['actor_account_id', 'operation_id'],
  gamification_source_operations: ['actor_account_id', 'operation_id'],
  gamification_private_evidence: ['owner_account_id', 'operation_id'],
  gamification_private_source_outcomes: ['logical_source_key'],
  gamification_personal_participation: ['owner_account_id'],
  gamification_household_participation: ['owner_account_id', 'household_id'],
  gamification_personal_intervals: ['owner_account_id', 'start_revision'],
  gamification_household_intervals: ['owner_account_id', 'household_id', 'start_revision'],
  gamification_account_timezone_versions: ['owner_account_id', 'timezone_revision'],
  gamification_household_timezone_versions: ['household_id', 'timezone_revision'],
  gamification_personal_contributions: ['owner_account_id', 'outcome_id'],
  gamification_xp_grants: ['owner_account_id', 'rule_id', 'rule_version', 'source_outcome_id'],
  gamification_achievement_states: ['owner_account_id', 'definition_id', 'definition_version'],
  gamification_private_challenge_inputs: ['instance_id', 'source_outcome_id'],
  gamification_personal_active_days: ['owner_account_id', 'domain_day'],
  gamification_protection_days: ['owner_account_id', 'domain_day'],
  gamification_protection_grants: ['owner_account_id', 'source_type', 'source_key'],
  gamification_personal_streaks: ['owner_account_id'],
  gamification_legacy_migrations: ['owner_account_id'],
  gamification_household_outcome_events: ['household_id', 'event_id'],
  gamification_household_progress_weeks: ['household_id', 'week_start'],
  gamification_household_challenge_inputs: ['instance_id', 'event_id'],
};

/** Design 12.2.1: "Instance ID" beziehungsweise "Meal-Log-ID" als Primaerschluessel. */
const ID_KEYED_ENTITIES: readonly GamificationEntity[] = [
  'private_meal_logs',
  'gamification_private_challenge_instances',
  'gamification_household_challenge_instances',
];

/** Spalten, die eine Mitgliedzuordnung verraten wuerden (Design 8.4 Member-View). */
const MEMBER_ATTRIBUTION_COLUMNS = [
  'owner_account_id',
  'actor_account_id',
  'user_id',
  'actor',
  'created_by',
  'added_by',
  'checked_by',
] as const;

describe('Gamification-Spiegel gegen Migrationskette und Registry', () => {
  let db: TestDatabase;

  beforeEach(async () => {
    db = createTestDatabase();
    await applyLocalSchema(db);
  });

  afterEach(() => {
    db.close();
  });

  it('wendet die Migrationskette von Grund auf sauber an und erzeugt genau den Spiegel', async () => {
    // Die Kette muss jede gespiegelte Gamification-Tabelle genau einmal anlegen.
    const chain = Object.values(localMigrations.migrations).join('\n');
    for (const entity of MIRRORED_ENTITIES) {
      // Idempotente Migrationsform (fam-i7yf): CREATE TABLE IF NOT EXISTS.
      const creates = chain.split(`CREATE TABLE IF NOT EXISTS \`${entity}\``).length - 1;
      expect(creates).toBe(1);
    }

    // Das migrierte Schema enthaelt exakt die 29 Gamification-Tabellen; kein
    // verwaister gamification_-Tisch ausserhalb der Registry.
    const tables = await db.getAllAsync<{ name: string }>(
      "select name from sqlite_master where type = 'table' and name like 'gamification_%' order by name",
    );
    const gamificationTables = tables.map(({ name }) => name);
    expect(gamificationTables).toHaveLength(29);
    for (const table of gamificationTables) {
      expect(GAMIFICATION_ENTITIES).toContain(table);
    }

    // Integritaet und Fremdschluessel der kompletten Kette sind sauber.
    const quickCheck = await db.getFirstAsync<{ quick_check: string }>('PRAGMA quick_check');
    expect(quickCheck?.quick_check).toBe('ok');
    const foreignKeyViolations = await db.getAllAsync('PRAGMA foreign_key_check');
    expect(foreignKeyViolations).toEqual([]);
  });

  it.each(MIRRORED_ENTITIES)(
    'erzwingt die fachliche Eindeutigkeit von %s im migrierten Schema',
    async (entity) => {
      const meta = metaOf(entity);
      const indexes = await uniqueIndexesOf(db, meta.table);

      const expectedKey = EXPECTED_UNIQUE_KEYS[entity];
      if (expectedKey !== undefined) {
        expect(ID_KEYED_ENTITIES).not.toContain(entity);
        // Genau ein Unique-Index traegt den fachlichen Schluessel in Reihenfolge.
        const matches = indexes.filter(
          (index) =>
            index.origin !== 'pk' &&
            index.columns.length === expectedKey.length &&
            index.columns.every((column, position) => column === expectedKey[position]),
        );
        expect(matches).toHaveLength(1);
      } else {
        expect(ID_KEYED_ENTITIES).toContain(entity);
        // Der logische Schluessel ist der Primaerschluessel `id`.
        const primaryKey = indexes.filter((index) => index.origin === 'pk');
        expect(primaryKey).toHaveLength(1);
        expect(primaryKey[0]?.columns).toEqual(['id']);
      }
    },
  );

  it('erzwingt die partiellen XP-Grant-Schluessel im migrierten Schema', async () => {
    // Source-Grants nutzen Outcome oder Contribution. Household-Challenges
    // nutzen ihre Instanz-ID und können deshalb ohne XP-Regel referenzieren.
    const indexes = await uniqueIndexesOf(db, 'gamification_xp_grants');
    const partialKeys = indexes
      .filter((index) => index.partial === 1)
      .map((index) => index.columns);
    expect(partialKeys).toContainEqual([
      'owner_account_id',
      'rule_id',
      'rule_version',
      'source_outcome_id',
    ]);
    expect(partialKeys).toContainEqual([
      'owner_account_id',
      'rule_id',
      'rule_version',
      'contribution_id',
    ]);
    expect(partialKeys).toContainEqual(['owner_account_id', 'household_challenge_instance_id']);
  });

  it('speichert Household-Projektionen ohne Mitgliedspalten', async () => {
    // Design 8.4: Member-Views zeigen keine Namen oder Account-IDs. Der
    // lokale Spiegel darf solche Spalten gar nicht erst besitzen.
    for (const entity of GAMIFICATION_HOUSEHOLD_PULL_ENTITIES) {
      const columns = await columnNames(db, metaOf(entity).table);
      expect(columns).toContain('household_id');
      for (const column of MEMBER_ATTRIBUTION_COLUMNS) {
        expect(columns).not.toContain(column);
      }
    }
  });

  it('isoliert lokale Account-Lesevorgaenge zwischen zwei Accounts', async () => {
    const timestamp = '2026-01-02T10:00:00Z';

    await db.runAsync(
      `insert into gamification_personal_streaks
        (id, owner_account_id, current_streak, best_streak, fold_revision, projection_revision, sync_revision, created_at, updated_at)
       values (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      ['st-a1', 'account-1', 3, 7, 4, 4, 1, timestamp, timestamp],
    );
    await db.runAsync(
      `insert into gamification_personal_streaks
        (id, owner_account_id, current_streak, best_streak, fold_revision, projection_revision, sync_revision, created_at, updated_at)
       values (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      ['st-a2', 'account-2', 1, 2, 1, 1, 1, timestamp, timestamp],
    );

    await db.runAsync(
      `insert into gamification_xp_grants
        (id, owner_account_id, rule_id, rule_version, awarded_xp, source_outcome_id, state, projection_revision, sync_revision, created_at, updated_at)
       values (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        'xp-a1',
        'account-1',
        'source-outcome-xp',
        1,
        10,
        'outcome-a1',
        'active',
        1,
        1,
        timestamp,
        timestamp,
      ],
    );
    await db.runAsync(
      `insert into gamification_xp_grants
        (id, owner_account_id, rule_id, rule_version, awarded_xp, source_outcome_id, state, projection_revision, sync_revision, created_at, updated_at)
       values (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        'xp-a2',
        'account-2',
        'source-outcome-xp',
        1,
        10,
        'outcome-a2',
        'active',
        1,
        1,
        timestamp,
        timestamp,
      ],
    );

    await db.runAsync(
      `insert into gamification_private_evidence
        (id, owner_account_id, source_completion_id, operation_id, action, occurred_at, domain_day,
         projection_state, source_revision, timezone_revision, created_at, sync_revision)
       values (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        'ev-a1',
        'account-1',
        'ml-a1',
        'op-a1',
        'complete',
        timestamp,
        '2026-01-02',
        'projection_confirmed',
        1,
        1,
        timestamp,
        1,
      ],
    );
    await db.runAsync(
      `insert into gamification_private_evidence
        (id, owner_account_id, source_completion_id, operation_id, action, occurred_at, domain_day,
         projection_state, source_revision, timezone_revision, created_at, sync_revision)
       values (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        'ev-a2',
        'account-2',
        'ml-a2',
        'op-a2',
        'complete',
        timestamp,
        '2026-01-02',
        'projection_confirmed',
        1,
        1,
        timestamp,
        1,
      ],
    );

    await db.runAsync(
      `insert into gamification_private_source_outcomes
        (id, scope_id, source_type, source_definition_version, source_completion_id, logical_source_key,
         occurred_at, domain_day, timezone_revision, state, source_revision, sync_revision, created_at, updated_at)
       values (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        'out-a1',
        'account-1',
        'private_meal_log_saved',
        1,
        'ml-a1',
        'account:account-1:private_meal_log_saved:ml-a1',
        timestamp,
        '2026-01-02',
        1,
        'active',
        1,
        1,
        timestamp,
        timestamp,
      ],
    );
    await db.runAsync(
      `insert into gamification_private_source_outcomes
        (id, scope_id, source_type, source_definition_version, source_completion_id, logical_source_key,
         occurred_at, domain_day, timezone_revision, state, source_revision, sync_revision, created_at, updated_at)
       values (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        'out-a2',
        'account-2',
        'private_meal_log_saved',
        1,
        'ml-a2',
        'account:account-2:private_meal_log_saved:ml-a2',
        timestamp,
        '2026-01-02',
        1,
        'active',
        1,
        1,
        timestamp,
        timestamp,
      ],
    );

    // Unscoped enthielte die Daten beider Accounts; der Scope-Schluessel
    // trennt sie. Jede Lese fuer genau einen Account liefert nur eigene Zeilen.
    const scopedReads = [
      {
        table: 'gamification_personal_streaks',
        scopeColumn: 'owner_account_id',
        expectedIds: { 'account-1': 'st-a1', 'account-2': 'st-a2' },
      },
      {
        table: 'gamification_xp_grants',
        scopeColumn: 'owner_account_id',
        expectedIds: { 'account-1': 'xp-a1', 'account-2': 'xp-a2' },
      },
      {
        table: 'gamification_private_evidence',
        scopeColumn: 'owner_account_id',
        expectedIds: { 'account-1': 'ev-a1', 'account-2': 'ev-a2' },
      },
      {
        table: 'gamification_private_source_outcomes',
        scopeColumn: 'scope_id',
        expectedIds: { 'account-1': 'out-a1', 'account-2': 'out-a2' },
      },
    ] as const;

    for (const { table, scopeColumn, expectedIds } of scopedReads) {
      const allRows = await db.getAllAsync<{ id: string }>(`select id from ${table}`);
      expect(allRows).toHaveLength(2);

      for (const accountId of ['account-1', 'account-2'] as const) {
        const rows = await db.getAllAsync<{ id: string }>(
          `select id from ${table} where ${scopeColumn} = ?`,
          [accountId],
        );
        expect(rows).toEqual([{ id: expectedIds[accountId] }]);
      }

      // Ein fremder Account liest nichts.
      const foreignRows = await db.getAllAsync<{ id: string }>(
        `select id from ${table} where ${scopeColumn} = ?`,
        ['account-3'],
      );
      expect(foreignRows).toEqual([]);
    }
  });

  it('isoliert Household-Participation je Account-Household-Paar', async () => {
    const timestamp = '2026-01-02T10:00:00Z';
    const insertPair = (id: string, accountId: string, householdId: string) =>
      db.runAsync(
        `insert into gamification_household_participation
          (id, owner_account_id, household_id, state, participation_revision, effective_at, sync_revision, created_at, updated_at)
         values (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [id, accountId, householdId, 'enabled', 1, timestamp, 1, timestamp, timestamp],
      );

    await insertPair('hp-a1-h1', 'account-1', 'household-1');
    await insertPair('hp-a1-h2', 'account-1', 'household-2');
    await insertPair('hp-a2-h1', 'account-2', 'household-1');

    // Die Paar-Sicht liefert exakt die eigene Zeile, nie die eines anderen
    // Accounts oder eines anderen Households desselben Accounts.
    const pairRow = await db.getAllAsync<{ id: string }>(
      'select id from gamification_household_participation where owner_account_id = ? and household_id = ?',
      ['account-1', 'household-2'],
    );
    expect(pairRow).toEqual([{ id: 'hp-a1-h2' }]);

    const accountRows = await db.getAllAsync<{ id: string }>(
      'select id from gamification_household_participation where owner_account_id = ? order by id',
      ['account-1'],
    );
    expect(accountRows).toEqual([{ id: 'hp-a1-h1' }, { id: 'hp-a1-h2' }]);
  });
});
