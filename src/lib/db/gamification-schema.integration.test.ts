import {
  applyLocalSchema,
  createTestDatabase,
  type TestDatabase,
} from '../../../test/node-sqlite-adapter';

type ColumnInfo = { name: string };

async function columnNames(db: TestDatabase, table: string): Promise<string[]> {
  const columns = await db.getAllAsync<ColumnInfo>(`PRAGMA table_info(${table})`);
  return columns.map(({ name }) => name);
}

async function migrateFreshDatabase(): Promise<TestDatabase> {
  const db = createTestDatabase();
  await applyLocalSchema(db);
  return db;
}

const GAMIFICATION_TABLES = [
  'gamification_source_definitions',
  'gamification_xp_rules',
  'gamification_achievement_definitions',
  'gamification_private_challenge_definitions',
  'gamification_household_challenge_definitions',
  'gamification_command_results',
  'gamification_source_operations',
  'gamification_private_evidence',
  'gamification_private_source_outcomes',
  'gamification_personal_participation',
  'gamification_household_participation',
  'gamification_personal_intervals',
  'gamification_household_intervals',
  'gamification_account_timezone_versions',
  'gamification_household_timezone_versions',
  'gamification_personal_contributions',
  'gamification_xp_grants',
  'gamification_achievement_states',
  'gamification_private_challenge_instances',
  'gamification_private_challenge_inputs',
  'gamification_personal_active_days',
  'gamification_protection_days',
  'gamification_protection_grants',
  'gamification_personal_streaks',
  'gamification_legacy_migrations',
  'gamification_household_outcome_events',
  'gamification_household_progress_weeks',
  'gamification_household_challenge_instances',
  'gamification_household_challenge_inputs',
] as const;

const ACCOUNT_SCOPED_TABLES = [
  'gamification_command_results',
  'gamification_source_operations',
  'gamification_private_evidence',
  'gamification_personal_participation',
  'gamification_household_participation',
  'gamification_personal_intervals',
  'gamification_household_intervals',
  'gamification_account_timezone_versions',
  'gamification_personal_contributions',
  'gamification_xp_grants',
  'gamification_achievement_states',
  'gamification_private_challenge_instances',
  'gamification_private_challenge_inputs',
  'gamification_personal_active_days',
  'gamification_protection_days',
  'gamification_protection_grants',
  'gamification_personal_streaks',
  'gamification_legacy_migrations',
] as const;

const HOUSEHOLD_SCOPED_TABLES = [
  'gamification_household_participation',
  'gamification_household_intervals',
  'gamification_household_timezone_versions',
  'gamification_personal_contributions',
  'gamification_household_outcome_events',
  'gamification_household_progress_weeks',
  'gamification_household_challenge_instances',
  'gamification_household_challenge_inputs',
] as const;

describe('lokaler Gamification-Spiegel', () => {
  let db: TestDatabase;

  beforeEach(async () => {
    db = await migrateFreshDatabase();
  });

  afterEach(() => {
    db.close();
  });

  it('legt alle synchronisierten Entities mit Account- und Household-Scope an', async () => {
    const tables = await db.getAllAsync<{ name: string }>(
      "select name from sqlite_master where type = 'table' order by name",
    );
    const tableNames = tables.map(({ name }) => name);
    for (const table of GAMIFICATION_TABLES) {
      expect(tableNames).toContain(table);
    }

    for (const table of ACCOUNT_SCOPED_TABLES) {
      const columns = await columnNames(db, table);
      const scopeColumn = columns.includes('owner_account_id')
        ? 'owner_account_id'
        : 'actor_account_id';
      expect(columns).toContain(scopeColumn);
      expect(columns).toContain('id');
      expect(columns).toContain('sync_revision');
    }

    for (const table of HOUSEHOLD_SCOPED_TABLES) {
      expect(await columnNames(db, table)).toContain('household_id');
    }
  });

  it('speichert Definitionen append-only mit fachlicher Versionseindeutigkeit', async () => {
    await db.runAsync(
      `insert into gamification_source_definitions
        (id, source_type, scope_type, version, completion_id_kind, effective_at, sync_revision)
       values (?, ?, ?, ?, ?, ?, ?)`,
      ['def-1', 'private_meal_log_saved', 'account', 1, 'client_uuid', '2026-01-01T00:00:00Z', 1],
    );
    await expect(
      db.getFirstAsync<{ source_type: string }>(
        'select source_type from gamification_source_definitions where id = ?',
        ['def-1'],
      ),
    ).resolves.toEqual({ source_type: 'private_meal_log_saved' });

    // Scope-Vertrag: private Meal Logs gehören nie in einen Household-Scope.
    await expect(
      db.runAsync(
        `insert into gamification_source_definitions
          (id, source_type, scope_type, version, completion_id_kind, effective_at, sync_revision)
         values (?, ?, ?, ?, ?, ?, ?)`,
        [
          'def-invalid',
          'private_meal_log_saved',
          'household',
          1,
          'client_uuid',
          '2026-01-01T00:00:00Z',
          1,
        ],
      ),
    ).rejects.toThrow();

    // Fachliche Eindeutigkeit: Source Type plus Version.
    await expect(
      db.runAsync(
        `insert into gamification_source_definitions
          (id, source_type, scope_type, version, completion_id_kind, effective_at, sync_revision)
         values (?, ?, ?, ?, ?, ?, ?)`,
        [
          'def-duplicate',
          'private_meal_log_saved',
          'account',
          1,
          'client_uuid',
          '2026-01-01T00:00:00Z',
          2,
        ],
      ),
    ).rejects.toThrow();

    await db.runAsync(
      `insert into gamification_xp_rules
        (id, rule_id, rule_version, awarded_xp, allowed_source_types, effective_at, sync_revision)
       values (?, ?, ?, ?, ?, ?, ?)`,
      [
        'rule-1',
        'source-outcome-xp',
        1,
        10,
        '["private_meal_log_saved"]',
        '2026-01-01T00:00:00Z',
        1,
      ],
    );
    await expect(
      db.runAsync(
        `insert into gamification_xp_rules
          (id, rule_id, rule_version, awarded_xp, allowed_source_types, effective_at, sync_revision)
         values (?, ?, ?, ?, ?, ?, ?)`,
        ['rule-2', 'source-outcome-xp', 0, 10, '[]', '2026-01-01T00:00:00Z', 1],
      ),
    ).rejects.toThrow();
  });

  it('speichert Command Results und Source Operations mit Operation-Idempotenz', async () => {
    await db.runAsync(
      `insert into gamification_command_results
        (id, actor_account_id, operation_id, command_kind, payload_digest, result_code, accepted_at, sync_revision)
       values (?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        'cmd-1',
        'account-1',
        'op-1',
        'source_outcome.complete',
        'sha256:abc',
        'accepted',
        '2026-01-02T10:00:00Z',
        1,
      ],
    );
    // Dieselbe Operation ID desselben Actors darf nur einmal gespeichert werden.
    await expect(
      db.runAsync(
        `insert into gamification_command_results
          (id, actor_account_id, operation_id, command_kind, payload_digest, result_code, accepted_at, sync_revision)
         values (?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          'cmd-2',
          'account-1',
          'op-1',
          'source_outcome.complete',
          'sha256:abc',
          'accepted',
          '2026-01-02T10:00:00Z',
          2,
        ],
      ),
    ).rejects.toThrow();

    await db.runAsync(
      `insert into gamification_source_operations
        (id, actor_account_id, operation_id, scope_type, scope_id, source_type, source_definition_version,
         source_completion_id, action, occurred_at, domain_day, payload_digest, source_revision,
         result_state, logical_source_key, accepted_at, sync_revision)
       values (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        'sop-1',
        'account-1',
        'op-1',
        'account',
        'account-1',
        'private_meal_log_saved',
        1,
        'meal-log-1',
        'complete',
        '2026-01-02T10:00:00Z',
        '2026-01-02',
        'sha256:abc',
        1,
        'active',
        'account:account-1:private_meal_log_saved:meal-log-1',
        '2026-01-02T10:00:00Z',
        1,
      ],
    );
    await expect(
      db.getFirstAsync<{ result_state: string; source_revision: number }>(
        'select result_state, source_revision from gamification_source_operations where operation_id = ?',
        ['op-1'],
      ),
    ).resolves.toEqual({ result_state: 'active', source_revision: 1 });

    // Unerlaubte Aktion und falscher Scope werden lokal abgelehnt.
    await expect(
      db.runAsync(
        `insert into gamification_source_operations
          (id, actor_account_id, operation_id, scope_type, scope_id, source_type, source_definition_version,
           source_completion_id, action, occurred_at, domain_day, payload_digest, source_revision,
           result_state, logical_source_key, accepted_at, sync_revision)
         values (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          'sop-2',
          'account-1',
          'op-2',
          'account',
          'account-1',
          'private_meal_log_saved',
          1,
          'meal-log-1',
          'edit',
          '2026-01-02T10:00:00Z',
          '2026-01-02',
          'sha256:abc',
          2,
          'active',
          'account:account-1:private_meal_log_saved:meal-log-1',
          '2026-01-02T10:00:00Z',
          2,
        ],
      ),
    ).rejects.toThrow();
    await expect(
      db.runAsync(
        `insert into gamification_source_operations
          (id, actor_account_id, operation_id, scope_type, scope_id, source_type, source_definition_version,
           source_completion_id, action, occurred_at, domain_day, payload_digest, source_revision,
           result_state, logical_source_key, accepted_at, sync_revision)
         values (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          'sop-3',
          'account-1',
          'op-3',
          'household',
          'household-1',
          'private_meal_log_saved',
          1,
          'meal-log-1',
          'complete',
          '2026-01-02T10:00:00Z',
          '2026-01-02',
          'sha256:abc',
          2,
          'active',
          'household:household-1:private_meal_log_saved:meal-log-1',
          '2026-01-02T10:00:00Z',
          2,
        ],
      ),
    ).rejects.toThrow();
  });

  it('speichert Private Evidence und Private Source Outcomes mit Logical Source Key', async () => {
    await db.runAsync(
      `insert into gamification_private_evidence
        (id, owner_account_id, source_completion_id, operation_id, action, occurred_at, domain_day,
         projection_state, source_revision, timezone_revision, created_at, sync_revision)
       values (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        'ev-1',
        'account-1',
        'meal-log-1',
        'op-1',
        'complete',
        '2026-01-02T10:00:00Z',
        '2026-01-02',
        'projection_confirmed',
        1,
        1,
        '2026-01-02T10:00:00Z',
        1,
      ],
    );
    await expect(
      db.runAsync(
        `insert into gamification_private_evidence
          (id, owner_account_id, source_completion_id, operation_id, action, occurred_at, domain_day,
           projection_state, source_revision, timezone_revision, created_at, sync_revision)
         values (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          'ev-2',
          'account-1',
          'meal-log-1',
          'op-1',
          'complete',
          '2026-01-02T10:00:00Z',
          '2026-01-02',
          'projection_confirmed',
          1,
          1,
          '2026-01-02T10:00:00Z',
          2,
        ],
      ),
    ).rejects.toThrow();

    await db.runAsync(
      `insert into gamification_private_source_outcomes
        (id, scope_id, source_type, source_definition_version, source_completion_id, logical_source_key,
         occurred_at, domain_day, timezone_revision, state, source_revision,
         sync_revision, created_at, updated_at)
       values (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        'outcome-1',
        'account-1',
        'private_meal_log_saved',
        1,
        'meal-log-1',
        'account:account-1:private_meal_log_saved:meal-log-1',
        '2026-01-02T10:00:00Z',
        '2026-01-02',
        1,
        'active',
        1,
        1,
        '2026-01-02T10:00:00Z',
        '2026-01-02T10:00:00Z',
      ],
    );
    // Reversal aktualisiert dieselbe Zeile über denselben Logical Source Key.
    await db.runAsync(
      `update gamification_private_source_outcomes
          set state = ?, source_revision = ?, sync_revision = ?, updated_at = ?
        where logical_source_key = ?`,
      [
        'reversed',
        2,
        2,
        '2026-01-03T10:00:00Z',
        'account:account-1:private_meal_log_saved:meal-log-1',
      ],
    );
    await expect(
      db.getFirstAsync<{ state: string; source_revision: number }>(
        'select state, source_revision from gamification_private_source_outcomes where id = ?',
        ['outcome-1'],
      ),
    ).resolves.toEqual({ state: 'reversed', source_revision: 2 });

    // Ein zweiter Datensatz mit demselben Logical Source Key ist verboten.
    await expect(
      db.runAsync(
        `insert into gamification_private_source_outcomes
          (id, scope_id, source_type, source_definition_version, source_completion_id, logical_source_key,
           occurred_at, domain_day, timezone_revision, state, source_revision, sync_revision, created_at, updated_at)
         values (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          'outcome-2',
          'account-1',
          'private_meal_log_saved',
          1,
          'meal-log-1',
          'account:account-1:private_meal_log_saved:meal-log-1',
          '2026-01-02T10:00:00Z',
          '2026-01-02',
          1,
          'active',
          3,
          3,
          '2026-01-03T10:00:00Z',
          '2026-01-03T10:00:00Z',
        ],
      ),
    ).rejects.toThrow();

    // Household-Source-Types bleiben aus dem Account-Spiegel ausgeschlossen.
    await expect(
      db.runAsync(
        `insert into gamification_private_source_outcomes
          (id, scope_id, source_type, source_definition_version, source_completion_id, logical_source_key,
           occurred_at, domain_day, timezone_revision, state, source_revision, sync_revision, created_at, updated_at)
         values (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          'outcome-3',
          'account-1',
          'cooking_session_completed',
          1,
          'cooking-1',
          'account:account-1:cooking_session_completed:cooking-1',
          '2026-01-02T10:00:00Z',
          '2026-01-02',
          1,
          'active',
          1,
          1,
          '2026-01-02T10:00:00Z',
          '2026-01-02T10:00:00Z',
        ],
      ),
    ).rejects.toThrow();
  });

  it('speichert Participation, Intervalle und Timezone-Versionen mit Scope', async () => {
    await db.runAsync(
      `insert into gamification_personal_participation
        (id, owner_account_id, state, participation_revision, effective_at, sync_revision, created_at, updated_at)
       values (?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        'pp-1',
        'account-1',
        'enabled',
        1,
        '2026-01-02T10:00:00Z',
        1,
        '2026-01-02T10:00:00Z',
        '2026-01-02T10:00:00Z',
      ],
    );
    // Ein Account hat genau eine Personal-Participation-Zeile.
    await expect(
      db.runAsync(
        `insert into gamification_personal_participation
          (id, owner_account_id, state, participation_revision, effective_at, sync_revision, created_at, updated_at)
         values (?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          'pp-2',
          'account-1',
          'disabled',
          2,
          '2026-01-03T10:00:00Z',
          2,
          '2026-01-03T10:00:00Z',
          '2026-01-03T10:00:00Z',
        ],
      ),
    ).rejects.toThrow();

    await db.runAsync(
      `insert into gamification_household_participation
        (id, owner_account_id, household_id, state, participation_revision, effective_at, sync_revision, created_at, updated_at)
       values (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        'hp-1',
        'account-1',
        'household-1',
        'enabled',
        1,
        '2026-01-02T10:00:00Z',
        1,
        '2026-01-02T10:00:00Z',
        '2026-01-02T10:00:00Z',
      ],
    );
    // Das Account-Household-Paar ist eindeutig.
    await expect(
      db.runAsync(
        `insert into gamification_household_participation
          (id, owner_account_id, household_id, state, participation_revision, effective_at, sync_revision, created_at, updated_at)
         values (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          'hp-2',
          'account-1',
          'household-1',
          'disabled',
          2,
          '2026-01-03T10:00:00Z',
          2,
          '2026-01-03T10:00:00Z',
          '2026-01-03T10:00:00Z',
        ],
      ),
    ).rejects.toThrow();

    await db.runAsync(
      `insert into gamification_personal_intervals
        (id, owner_account_id, start_revision, started_at, timezone_revision, sync_revision)
       values (?, ?, ?, ?, ?, ?)`,
      ['pi-1', 'account-1', 1, '2026-01-02T10:00:00Z', 1, 1],
    );
    // Ein Intervall darf nicht vor seinem Start enden.
    await expect(
      db.runAsync(
        `insert into gamification_personal_intervals
          (id, owner_account_id, start_revision, started_at, ended_at, timezone_revision, sync_revision)
         values (?, ?, ?, ?, ?, ?, ?)`,
        ['pi-2', 'account-1', 2, '2026-01-03T10:00:00Z', '2026-01-02T10:00:00Z', 1, 2],
      ),
    ).rejects.toThrow();

    await db.runAsync(
      `insert into gamification_account_timezone_versions
        (id, owner_account_id, timezone_name, effective_at, timezone_revision, sync_revision, created_at)
       values (?, ?, ?, ?, ?, ?, ?)`,
      ['tz-1', 'account-1', 'Europe/Berlin', '2026-01-01T00:00:00Z', 1, 1, '2026-01-01T00:00:00Z'],
    );
    await db.runAsync(
      `insert into gamification_household_timezone_versions
        (id, household_id, timezone_name, effective_at, timezone_revision, sync_revision, created_at)
       values (?, ?, ?, ?, ?, ?, ?)`,
      [
        'tz-2',
        'household-1',
        'Europe/Berlin',
        '2026-01-01T00:00:00Z',
        1,
        1,
        '2026-01-01T00:00:00Z',
      ],
    );
    // Revisionen sind je Scope eindeutig und append-only geordnet.
    await expect(
      db.runAsync(
        `insert into gamification_account_timezone_versions
          (id, owner_account_id, timezone_name, effective_at, timezone_revision, sync_revision, created_at)
         values (?, ?, ?, ?, ?, ?, ?)`,
        ['tz-3', 'account-1', 'UTC', '2026-02-01T00:00:00Z', 1, 2, '2026-02-01T00:00:00Z'],
      ),
    ).rejects.toThrow();
  });

  it('speichert XP Grants, Contributions und Achievement States des Server-Folds', async () => {
    await db.runAsync(
      `insert into gamification_personal_contributions
        (id, owner_account_id, household_id, outcome_id, state, projection_revision, sync_revision, created_at, updated_at)
       values (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        'pc-1',
        'account-1',
        'household-1',
        'hh-outcome-1',
        'active',
        1,
        1,
        '2026-01-02T10:00:00Z',
        '2026-01-02T10:00:00Z',
      ],
    );
    // Ein Account erhält höchstens eine Contribution je Household Outcome.
    await expect(
      db.runAsync(
        `insert into gamification_personal_contributions
          (id, owner_account_id, household_id, outcome_id, state, projection_revision, sync_revision, created_at, updated_at)
         values (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          'pc-2',
          'account-1',
          'household-1',
          'hh-outcome-1',
          'active',
          2,
          2,
          '2026-01-02T10:00:00Z',
          '2026-01-02T10:00:00Z',
        ],
      ),
    ).rejects.toThrow();

    await db.runAsync(
      `insert into gamification_xp_grants
        (id, owner_account_id, rule_id, rule_version, awarded_xp, source_outcome_id, state, projection_revision, sync_revision, created_at, updated_at)
       values (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        'xp-1',
        'account-1',
        'source-outcome-xp',
        1,
        10,
        'outcome-1',
        'active',
        1,
        1,
        '2026-01-02T10:00:00Z',
        '2026-01-02T10:00:00Z',
      ],
    );
    // Ein Grant referenziert genau eine Quelle: Outcome oder Contribution.
    await expect(
      db.runAsync(
        `insert into gamification_xp_grants
          (id, owner_account_id, rule_id, rule_version, awarded_xp, source_outcome_id, contribution_id, state, projection_revision, sync_revision, created_at, updated_at)
         values (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          'xp-2',
          'account-1',
          'source-outcome-xp',
          1,
          10,
          'outcome-1',
          'pc-1',
          'active',
          2,
          2,
          '2026-01-02T10:00:00Z',
          '2026-01-02T10:00:00Z',
        ],
      ),
    ).rejects.toThrow();
    // Kein zweiter Grant für dieselbe Quelle, Regel und Version.
    await expect(
      db.runAsync(
        `insert into gamification_xp_grants
          (id, owner_account_id, rule_id, rule_version, awarded_xp, source_outcome_id, state, projection_revision, sync_revision, created_at, updated_at)
         values (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          'xp-3',
          'account-1',
          'source-outcome-xp',
          1,
          10,
          'outcome-1',
          'active',
          2,
          2,
          '2026-01-02T10:00:00Z',
          '2026-01-02T10:00:00Z',
        ],
      ),
    ).rejects.toThrow();

    // Reversal neutralisiert denselben Grant statt eine neue Zeile zu schreiben.
    await db.runAsync(
      `update gamification_xp_grants set state = ?, projection_revision = ? where id = ?`,
      ['neutralized', 2, 'xp-1'],
    );
    await expect(
      db.getFirstAsync<{ state: string }>('select state from gamification_xp_grants where id = ?', [
        'xp-1',
      ]),
    ).resolves.toEqual({ state: 'neutralized' });

    await db.runAsync(
      `insert into gamification_achievement_states
        (id, owner_account_id, definition_id, definition_version, state, projection_revision, sync_revision, created_at, updated_at)
       values (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        'ach-1',
        'account-1',
        'first-outcome',
        1,
        'locked',
        1,
        1,
        '2026-01-02T10:00:00Z',
        '2026-01-02T10:00:00Z',
      ],
    );
    await db.runAsync(
      `update gamification_achievement_states set state = ?, unlocked_at = ?, projection_revision = ? where id = ?`,
      ['unlocked', '2026-01-02T10:00:00Z', 2, 'ach-1'],
    );
    await expect(
      db.getFirstAsync<{ state: string; unlocked_at: string }>(
        'select state, unlocked_at from gamification_achievement_states where id = ?',
        ['ach-1'],
      ),
    ).resolves.toEqual({ state: 'unlocked', unlocked_at: '2026-01-02T10:00:00Z' });
  });

  it('speichert Active Days, Protection, Streaks und Legacy-Entscheid je Account', async () => {
    await db.runAsync(
      `insert into gamification_personal_active_days
        (id, owner_account_id, domain_day, state, projection_revision, sync_revision, created_at, updated_at)
       values (?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        'ad-1',
        'account-1',
        '2026-01-02',
        'active',
        1,
        1,
        '2026-01-02T10:00:00Z',
        '2026-01-02T10:00:00Z',
      ],
    );
    // Mehrere Outcomes an einem Tag bleiben ein Account-Tag.
    await expect(
      db.runAsync(
        `insert into gamification_personal_active_days
          (id, owner_account_id, domain_day, state, projection_revision, sync_revision, created_at, updated_at)
         values (?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          'ad-2',
          'account-1',
          '2026-01-02',
          'active',
          2,
          2,
          '2026-01-02T11:00:00Z',
          '2026-01-02T11:00:00Z',
        ],
      ),
    ).rejects.toThrow();

    await db.runAsync(
      `insert into gamification_protection_days
        (id, owner_account_id, domain_day, state, projection_revision, sync_revision, created_at, updated_at)
       values (?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        'pd-1',
        'account-1',
        '2026-01-03',
        'protected',
        1,
        1,
        '2026-01-03T10:00:00Z',
        '2026-01-03T10:00:00Z',
      ],
    );
    await expect(
      db.runAsync(
        `insert into gamification_protection_days
          (id, owner_account_id, domain_day, state, projection_revision, sync_revision, created_at, updated_at)
         values (?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          'pd-2',
          'account-1',
          '2026-01-03',
          'released',
          2,
          2,
          '2026-01-03T11:00:00Z',
          '2026-01-03T11:00:00Z',
        ],
      ),
    ).rejects.toThrow();

    await db.runAsync(
      `insert into gamification_personal_streaks
        (id, owner_account_id, current_streak, best_streak, fold_revision, projection_revision, sync_revision, created_at, updated_at)
       values (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      ['st-1', 'account-1', 3, 7, 4, 4, 1, '2026-01-02T10:00:00Z', '2026-01-02T10:00:00Z'],
    );
    // Current und Best sind eine Current Row je Account, keine Historie.
    await expect(
      db.runAsync(
        `insert into gamification_personal_streaks
          (id, owner_account_id, current_streak, best_streak, fold_revision, projection_revision, sync_revision, created_at, updated_at)
         values (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        ['st-2', 'account-1', 4, 7, 5, 5, 2, '2026-01-03T10:00:00Z', '2026-01-03T10:00:00Z'],
      ),
    ).rejects.toThrow();

    await db.runAsync(
      `insert into gamification_legacy_migrations
        (id, owner_account_id, decision, legacy_count, legacy_best, legacy_last_date, decided_at, sync_revision)
       values (?, ?, ?, ?, ?, ?, ?, ?)`,
      ['lm-1', 'account-1', 'import', 5, 9, '2026-01-01', '2026-01-02T10:00:00Z', 1],
    );
    // Höchstens eine Migration Decision je Account.
    await expect(
      db.runAsync(
        `insert into gamification_legacy_migrations
          (id, owner_account_id, decision, decided_at, sync_revision)
         values (?, ?, ?, ?, ?)`,
        ['lm-2', 'account-1', 'restart', '2026-01-03T10:00:00Z', 2],
      ),
    ).rejects.toThrow();
    await expect(
      db.runAsync(
        `insert into gamification_legacy_migrations
          (id, owner_account_id, decision, decided_at, sync_revision)
         values (?, ?, ?, ?, ?)`,
        ['lm-3', 'account-2', 'skip', '2026-01-03T10:00:00Z', 1],
      ),
    ).rejects.toThrow();
  });

  it('speichert Challenge Instances und Inputs mit Frozen-Snapshot-Vertrag', async () => {
    await db.runAsync(
      `insert into gamification_private_challenge_instances
        (id, owner_account_id, definition_id, definition_version, target, unit, start_at, end_at,
         timezone_name, state, progress, projection_revision, sync_revision, created_at, updated_at)
       values (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        'ci-1',
        'account-1',
        'week-logger',
        1,
        5,
        'active_meal_logs',
        '2026-01-05T00:00:00Z',
        '2026-01-12T00:00:00Z',
        'Europe/Berlin',
        'active',
        2,
        1,
        1,
        '2026-01-05T00:00:00Z',
        '2026-01-06T10:00:00Z',
      ],
    );
    await expect(
      db.runAsync(
        `insert into gamification_private_challenge_instances
          (id, owner_account_id, definition_id, definition_version, target, unit, start_at, end_at,
           timezone_name, state, progress, projection_revision, sync_revision, created_at, updated_at)
         values (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          'ci-2',
          'account-1',
          'week-logger',
          1,
          5,
          'active_meal_logs',
          '2026-01-05T00:00:00Z',
          '2026-01-12T00:00:00Z',
          'Europe/Berlin',
          'archived',
          0,
          1,
          2,
          '2026-01-05T00:00:00Z',
          '2026-01-06T10:00:00Z',
        ],
      ),
    ).rejects.toThrow();

    await db.runAsync(
      `insert into gamification_private_challenge_inputs
        (id, instance_id, owner_account_id, source_outcome_id, state, projection_revision, sync_revision, created_at, updated_at)
       values (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        'cii-1',
        'ci-1',
        'account-1',
        'outcome-1',
        'active',
        1,
        1,
        '2026-01-06T10:00:00Z',
        '2026-01-06T10:00:00Z',
      ],
    );
    // Dieselbe Quelle speist eine Instance nur einmal.
    await expect(
      db.runAsync(
        `insert into gamification_private_challenge_inputs
          (id, instance_id, owner_account_id, source_outcome_id, state, projection_revision, sync_revision, created_at, updated_at)
         values (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          'cii-2',
          'ci-1',
          'account-1',
          'outcome-1',
          'active',
          2,
          2,
          '2026-01-06T11:00:00Z',
          '2026-01-06T11:00:00Z',
        ],
      ),
    ).rejects.toThrow();

    // Freeze materialisiert Endzustand und Endprogress ohne weitere Progress-Änderung.
    await db.runAsync(
      `update gamification_private_challenge_instances
          set state = ?, progress = ?, frozen_at = ?, projection_revision = ?
        where id = ?`,
      ['expired', 2, '2026-01-12T00:00:00Z', 2, 'ci-1'],
    );
    await expect(
      db.getFirstAsync<{ state: string; progress: number; frozen_at: string }>(
        'select state, progress, frozen_at from gamification_private_challenge_instances where id = ?',
        ['ci-1'],
      ),
    ).resolves.toEqual({ state: 'expired', progress: 2, frozen_at: '2026-01-12T00:00:00Z' });
  });

  it('speichert Household-Aggregate ohne Member-Bezug', async () => {
    await db.runAsync(
      `insert into gamification_household_outcome_events
        (id, household_id, event_id, source_type, occurred_at, domain_day, state, sync_revision)
       values (?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        'ev-h1',
        'household-1',
        'opaque-1',
        'cooking_session_completed',
        '2026-01-02T10:00:00Z',
        '2026-01-02',
        'active',
        1,
      ],
    );
    // Private Meal Logs bleiben aus Household-Aggregaten ausgeschlossen.
    await expect(
      db.runAsync(
        `insert into gamification_household_outcome_events
          (id, household_id, event_id, source_type, occurred_at, domain_day, state, sync_revision)
         values (?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          'ev-h2',
          'household-1',
          'opaque-2',
          'private_meal_log_saved',
          '2026-01-02T10:00:00Z',
          '2026-01-02',
          'active',
          2,
        ],
      ),
    ).rejects.toThrow();

    await db.runAsync(
      `insert into gamification_household_progress_weeks
        (id, household_id, week_start, cooking_session_count, active_days, projection_revision, sync_revision, created_at, updated_at)
       values (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        'pw-1',
        'household-1',
        '2025-12-29',
        3,
        2,
        1,
        1,
        '2026-01-02T10:00:00Z',
        '2026-01-02T10:00:00Z',
      ],
    );
    // Eine Woche je Household bleibt eine Zeile; spätere Folds aktualisieren sie.
    await expect(
      db.runAsync(
        `insert into gamification_household_progress_weeks
          (id, household_id, week_start, cooking_session_count, active_days, projection_revision, sync_revision, created_at, updated_at)
         values (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          'pw-2',
          'household-1',
          '2025-12-29',
          4,
          3,
          2,
          2,
          '2026-01-03T10:00:00Z',
          '2026-01-03T10:00:00Z',
        ],
      ),
    ).rejects.toThrow();

    await db.runAsync(
      `insert into gamification_household_challenge_instances
        (id, household_id, definition_id, definition_version, target, unit, start_at, end_at,
         timezone_name, state, progress, projection_revision, sync_revision, created_at, updated_at)
       values (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        'hci-1',
        'household-1',
        'family-cook-week',
        1,
        10,
        'active_outcomes',
        '2026-01-05T00:00:00Z',
        '2026-01-12T00:00:00Z',
        'Europe/Berlin',
        'active',
        3,
        1,
        1,
        '2026-01-05T00:00:00Z',
        '2026-01-06T10:00:00Z',
      ],
    );
    await db.runAsync(
      `insert into gamification_household_challenge_inputs
        (id, instance_id, household_id, event_id, state, projection_revision, sync_revision, created_at, updated_at)
       values (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        'hcii-1',
        'hci-1',
        'household-1',
        'opaque-1',
        'active',
        1,
        1,
        '2026-01-06T10:00:00Z',
        '2026-01-06T10:00:00Z',
      ],
    );
    await expect(
      db.runAsync(
        `insert into gamification_household_challenge_inputs
          (id, instance_id, household_id, event_id, state, projection_revision, sync_revision, created_at, updated_at)
         values (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          'hcii-2',
          'hci-1',
          'household-1',
          'opaque-1',
          'active',
          2,
          2,
          '2026-01-06T11:00:00Z',
          '2026-01-06T11:00:00Z',
        ],
      ),
    ).rejects.toThrow();

    // Household-Flächen tragen keine Account-Spalte und keine Completion ID.
    for (const table of [
      'gamification_household_outcome_events',
      'gamification_household_progress_weeks',
      'gamification_household_challenge_instances',
      'gamification_household_challenge_inputs',
    ]) {
      const columns = await columnNames(db, table);
      expect(columns).not.toContain('owner_account_id');
      expect(columns).not.toContain('actor_account_id');
      expect(columns).not.toContain('source_completion_id');
    }
  });
});
