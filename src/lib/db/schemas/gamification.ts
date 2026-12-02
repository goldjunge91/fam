import { sql } from 'drizzle-orm';
import {
  check,
  index,
  integer,
  primaryKey,
  sqliteTable,
  text,
  uniqueIndex,
} from 'drizzle-orm/sqlite-core';

// Lokaler Spiegel der synchronisierten Gamification-Entities.
// Tabellennamen, Primärschlüssel und fachliche Eindeutigkeit folgen dem
// verbindlichen Register in .kiro/specs/gamification/design.md Abschnitt 12.2.1.
// Scope-Spalten: Account-Entities nutzen `owner_account_id` (Ledger: `actor_account_id`),
// Household-Entities nutzen `household_id`. Globale Definitionen haben keinen Scope.
// Raw Household Evidence und Projection Jobs bleiben serverintern; lokale
// Actor-Evidence bleibt in den Source-Tabellen (shopping.ts, recipes.ts, tracking.ts).

const ALL_SOURCE_TYPES = sql.raw(
  `'cooking_session_completed', 'shopping_run_completed', 'meal_plan_completed', 'inventory_consumed', 'inventory_wasted', 'recipe_contributed', 'private_meal_log_saved'`,
);
const HOUSEHOLD_SOURCE_TYPES = sql.raw(
  `'cooking_session_completed', 'shopping_run_completed', 'meal_plan_completed', 'inventory_consumed', 'inventory_wasted', 'recipe_contributed'`,
);
const ACHIEVEMENT_UNITS = sql.raw(
  `'active_outcomes', 'active_personal_contributions', 'active_meal_logs'`,
);

// ---------------------------------------------------------- Definitionen (global)

export const gamificationSourceDefinitions = sqliteTable(
  'gamification_source_definitions',
  {
    id: text('id').notNull(),
    sourceType: text('source_type').notNull(),
    scopeType: text('scope_type').notNull(),
    version: integer('version').notNull(),
    completionIdKind: text('completion_id_kind').notNull(),
    effectiveAt: text('effective_at').notNull(),
    syncRevision: integer('sync_revision').notNull().default(1),
  },
  (table) => [
    primaryKey({ columns: [table.id] }),
    check(
      'gamification_source_definitions_source_type_check',
      sql`${table.sourceType} in (${ALL_SOURCE_TYPES})`,
    ),
    check(
      'gamification_source_definitions_scope_type_check',
      sql`${table.scopeType} in ('household', 'account')`,
    ),
    check(
      'gamification_source_definitions_scope_contract',
      sql`(${table.sourceType} = 'private_meal_log_saved' and ${table.scopeType} = 'account') or (${table.sourceType} <> 'private_meal_log_saved' and ${table.scopeType} = 'household')`,
    ),
    check(
      'gamification_source_definitions_completion_id_kind_check',
      sql`${table.completionIdKind} in ('client_uuid', 'server_uuid')`,
    ),
    check('gamification_source_definitions_version_check', sql`${table.version} > 0`),
    check('gamification_source_definitions_sync_revision_check', sql`${table.syncRevision} > 0`),
    uniqueIndex('gamification_source_definitions_source_version_unique').on(
      table.sourceType,
      table.version,
    ),
    index('gamification_source_definitions_cursor_idx').on(table.syncRevision, table.id),
  ],
);

export const gamificationXpRules = sqliteTable(
  'gamification_xp_rules',
  {
    id: text('id').notNull(),
    ruleId: text('rule_id'),
    ruleVersion: integer('rule_version'),
    awardedXp: integer('awarded_xp').notNull(),
    allowedSourceTypes: text('allowed_source_types').notNull().default('[]'),
    effectiveAt: text('effective_at').notNull(),
    syncRevision: integer('sync_revision').notNull().default(1),
  },
  (table) => [
    primaryKey({ columns: [table.id] }),
    check('gamification_xp_rules_rule_version_check', sql`${table.ruleVersion} > 0`),
    check('gamification_xp_rules_awarded_xp_check', sql`${table.awardedXp} >= 0`),
    check('gamification_xp_rules_sync_revision_check', sql`${table.syncRevision} > 0`),
    uniqueIndex('gamification_xp_rules_rule_version_unique').on(table.ruleId, table.ruleVersion),
    index('gamification_xp_rules_cursor_idx').on(table.syncRevision, table.id),
  ],
);

export const gamificationAchievementDefinitions = sqliteTable(
  'gamification_achievement_definitions',
  {
    id: text('id').notNull(),
    definitionId: text('definition_id').notNull(),
    definitionVersion: integer('definition_version').notNull(),
    threshold: integer('threshold').notNull(),
    unit: text('unit').notNull(),
    allowedSourceTypes: text('allowed_source_types').notNull().default('[]'),
    effectiveAt: text('effective_at').notNull(),
    syncRevision: integer('sync_revision').notNull().default(1),
  },
  (table) => [
    primaryKey({ columns: [table.id] }),
    check(
      'gamification_achievement_definitions_version_check',
      sql`${table.definitionVersion} > 0`,
    ),
    check('gamification_achievement_definitions_threshold_check', sql`${table.threshold} > 0`),
    check(
      'gamification_achievement_definitions_unit_check',
      sql`${table.unit} in (${ACHIEVEMENT_UNITS})`,
    ),
    check(
      'gamification_achievement_definitions_sync_revision_check',
      sql`${table.syncRevision} > 0`,
    ),
    uniqueIndex('gamification_achievement_definitions_version_unique').on(
      table.definitionId,
      table.definitionVersion,
    ),
    index('gamification_achievement_definitions_cursor_idx').on(table.syncRevision, table.id),
  ],
);

export const gamificationPrivateChallengeDefinitions = sqliteTable(
  'gamification_private_challenge_definitions',
  {
    id: text('id').notNull(),
    definitionId: text('definition_id').notNull(),
    definitionVersion: integer('definition_version').notNull(),
    allowedSourceTypes: text('allowed_source_types').notNull().default('[]'),
    target: integer('target').notNull(),
    unit: text('unit').notNull(),
    startAt: text('start_at').notNull(),
    endAt: text('end_at').notNull(),
    timezoneBasis: text('timezone_basis').notNull().default('account'),
    rulePayload: text('rule_payload').notNull().default('{}'),
    effectiveAt: text('effective_at').notNull(),
    syncRevision: integer('sync_revision').notNull().default(1),
  },
  (table) => [
    primaryKey({ columns: [table.id] }),
    check(
      'gamification_private_challenge_definitions_version_check',
      sql`${table.definitionVersion} > 0`,
    ),
    check('gamification_private_challenge_definitions_target_check', sql`${table.target} > 0`),
    check(
      'gamification_private_challenge_definitions_unit_check',
      sql`${table.unit} in (${ACHIEVEMENT_UNITS})`,
    ),
    check(
      'gamification_private_challenge_definitions_timezone_basis_check',
      sql`${table.timezoneBasis} = 'account'`,
    ),
    check(
      'gamification_private_challenge_definitions_window_check',
      sql`${table.endAt} > ${table.startAt}`,
    ),
    check(
      'gamification_private_challenge_definitions_sync_revision_check',
      sql`${table.syncRevision} > 0`,
    ),
    uniqueIndex('gamification_private_challenge_definitions_version_unique').on(
      table.definitionId,
      table.definitionVersion,
    ),
    index('gamification_private_challenge_definitions_cursor_idx').on(table.syncRevision, table.id),
  ],
);

export const gamificationHouseholdChallengeDefinitions = sqliteTable(
  'gamification_household_challenge_definitions',
  {
    id: text('id').notNull(),
    definitionId: text('definition_id').notNull(),
    definitionVersion: integer('definition_version').notNull(),
    allowedSourceTypes: text('allowed_source_types').notNull().default('[]'),
    target: integer('target').notNull(),
    unit: text('unit').notNull(),
    startAt: text('start_at').notNull(),
    endAt: text('end_at').notNull(),
    timezoneBasis: text('timezone_basis').notNull().default('household'),
    rulePayload: text('rule_payload').notNull().default('{}'),
    effectiveAt: text('effective_at').notNull(),
    syncRevision: integer('sync_revision').notNull().default(1),
  },
  (table) => [
    primaryKey({ columns: [table.id] }),
    check(
      'gamification_household_challenge_definitions_version_check',
      sql`${table.definitionVersion} > 0`,
    ),
    check('gamification_household_challenge_definitions_target_check', sql`${table.target} > 0`),
    check(
      'gamification_household_challenge_definitions_unit_check',
      sql`${table.unit} in ('active_outcomes', 'active_household_days')`,
    ),
    check(
      'gamification_household_challenge_definitions_timezone_basis_check',
      sql`${table.timezoneBasis} = 'household'`,
    ),
    check(
      'gamification_household_challenge_definitions_window_check',
      sql`${table.endAt} > ${table.startAt}`,
    ),
    check(
      'gamification_household_challenge_definitions_sync_revision_check',
      sql`${table.syncRevision} > 0`,
    ),
    uniqueIndex('gamification_household_challenge_definitions_version_unique').on(
      table.definitionId,
      table.definitionVersion,
    ),
    index('gamification_household_challenge_definitions_cursor_idx').on(
      table.syncRevision,
      table.id,
    ),
  ],
);

// ---------------------------------------------------- Operations und Evidence (Account)

export const gamificationCommandResults = sqliteTable(
  'gamification_command_results',
  {
    id: text('id').notNull(),
    actorAccountId: text('actor_account_id').notNull(),
    operationId: text('operation_id').notNull(),
    commandKind: text('command_kind').notNull(),
    payloadDigest: text('payload_digest').notNull(),
    normalizedCommand: text('normalized_command').notNull().default('{}'),
    resultPayload: text('result_payload').notNull().default('{}'),
    resultCode: text('result_code').notNull().default('accepted'),
    acceptedAt: text('accepted_at').notNull(),
    syncRevision: integer('sync_revision').notNull().default(1),
  },
  (table) => [
    primaryKey({ columns: [table.id] }),
    check(
      'gamification_command_results_result_code_check',
      sql`${table.resultCode} in ('accepted', 'rejected', 'noop', 'projection_pending')`,
    ),
    check('gamification_command_results_sync_revision_check', sql`${table.syncRevision} > 0`),
    uniqueIndex('gamification_command_results_actor_operation_unique').on(
      table.actorAccountId,
      table.operationId,
    ),
    index('gamification_command_results_cursor_idx').on(
      table.actorAccountId,
      table.syncRevision,
      table.id,
    ),
  ],
);

export const gamificationSourceOperations = sqliteTable(
  'gamification_source_operations',
  {
    id: text('id').notNull(),
    actorAccountId: text('actor_account_id').notNull(),
    operationId: text('operation_id').notNull(),
    scopeType: text('scope_type').notNull(),
    scopeId: text('scope_id').notNull(),
    sourceType: text('source_type').notNull(),
    sourceDefinitionVersion: integer('source_definition_version').notNull(),
    sourceCompletionId: text('source_completion_id').notNull(),
    action: text('action').notNull(),
    occurredAt: text('occurred_at').notNull(),
    domainDay: text('domain_day').notNull(),
    payloadDigest: text('payload_digest').notNull(),
    sourceRevision: integer('source_revision').notNull(),
    resultState: text('result_state').notNull(),
    logicalSourceKey: text('logical_source_key').notNull(),
    acceptedAt: text('accepted_at').notNull(),
    syncRevision: integer('sync_revision').notNull().default(1),
  },
  (table) => [
    primaryKey({ columns: [table.id] }),
    check(
      'gamification_source_operations_scope_type_check',
      sql`${table.scopeType} in ('household', 'account')`,
    ),
    check(
      'gamification_source_operations_scope_contract',
      sql`(${table.sourceType} = 'private_meal_log_saved' and ${table.scopeType} = 'account') or (${table.sourceType} <> 'private_meal_log_saved' and ${table.scopeType} = 'household')`,
    ),
    check(
      'gamification_source_operations_action_check',
      sql`${table.action} in ('complete', 'reverse', 'restore')`,
    ),
    check(
      'gamification_source_operations_result_state_check',
      sql`${table.resultState} in ('active', 'reversed')`,
    ),
    check(
      'gamification_source_operations_source_definition_version_check',
      sql`${table.sourceDefinitionVersion} > 0`,
    ),
    check('gamification_source_operations_source_revision_check', sql`${table.sourceRevision} > 0`),
    check('gamification_source_operations_sync_revision_check', sql`${table.syncRevision} > 0`),
    uniqueIndex('gamification_source_operations_actor_operation_unique').on(
      table.actorAccountId,
      table.operationId,
    ),
    index('gamification_source_operations_logical_key_idx').on(
      table.logicalSourceKey,
      table.sourceRevision,
    ),
    index('gamification_source_operations_cursor_idx').on(
      table.actorAccountId,
      table.syncRevision,
      table.id,
    ),
  ],
);

// Owner-lesbare Evidence des privaten Meal-Log-Pfads (Design 12.2.2).
export const gamificationPrivateEvidence = sqliteTable(
  'gamification_private_evidence',
  {
    id: text('id').notNull(),
    ownerAccountId: text('owner_account_id').notNull(),
    sourceType: text('source_type').notNull().default('private_meal_log_saved'),
    sourceDefinitionVersion: integer('source_definition_version').notNull().default(1),
    sourceCompletionId: text('source_completion_id').notNull(),
    operationId: text('operation_id').notNull(),
    action: text('action').notNull(),
    occurredAt: text('occurred_at').notNull(),
    domainDay: text('domain_day').notNull(),
    payload: text('payload').notNull().default('{}'),
    projectionState: text('projection_state').notNull().default('projection_pending'),
    sourceRevision: integer('source_revision'),
    timezoneRevision: integer('timezone_revision').notNull().default(1),
    createdAt: text('created_at').notNull(),
    syncRevision: integer('sync_revision').notNull().default(1),
  },
  (table) => [
    primaryKey({ columns: [table.id] }),
    check(
      'gamification_private_evidence_source_type_check',
      sql`${table.sourceType} = 'private_meal_log_saved'`,
    ),
    check(
      'gamification_private_evidence_action_check',
      sql`${table.action} in ('complete', 'reverse', 'restore')`,
    ),
    check(
      'gamification_private_evidence_projection_state_check',
      sql`${table.projectionState} in ('projection_pending', 'projection_confirmed', 'projection_failed')`,
    ),
    check(
      'gamification_private_evidence_source_definition_version_check',
      sql`${table.sourceDefinitionVersion} > 0`,
    ),
    check(
      'gamification_private_evidence_source_revision_check',
      sql`${table.sourceRevision} is null or ${table.sourceRevision} > 0`,
    ),
    check(
      'gamification_private_evidence_timezone_revision_check',
      sql`${table.timezoneRevision} > 0`,
    ),
    check('gamification_private_evidence_sync_revision_check', sql`${table.syncRevision} > 0`),
    uniqueIndex('gamification_private_evidence_operation_unique').on(
      table.ownerAccountId,
      table.operationId,
    ),
    uniqueIndex('gamification_private_evidence_source_key_unique').on(
      table.ownerAccountId,
      table.sourceCompletionId,
      table.operationId,
    ),
    index('gamification_private_evidence_cursor_idx').on(
      table.ownerAccountId,
      table.syncRevision,
      table.id,
    ),
  ],
);

// Account-scoped Outcomes aus der Safe-Pull-Fläche `gamification_private_source_outcomes_v`.
export const gamificationPrivateSourceOutcomes = sqliteTable(
  'gamification_private_source_outcomes',
  {
    id: text('id').notNull(),
    scopeType: text('scope_type').notNull().default('account'),
    scopeId: text('scope_id').notNull(),
    sourceType: text('source_type').notNull(),
    sourceDefinitionVersion: integer('source_definition_version').notNull(),
    sourceCompletionId: text('source_completion_id').notNull(),
    logicalSourceKey: text('logical_source_key').notNull(),
    occurredAt: text('occurred_at').notNull(),
    domainDay: text('domain_day').notNull(),
    timezoneRevision: integer('timezone_revision').notNull(),
    state: text('state').notNull(),
    sourceRevision: integer('source_revision').notNull(),
    syncRevision: integer('sync_revision').notNull().default(1),
    createdAt: text('created_at').notNull(),
    updatedAt: text('updated_at').notNull(),
  },
  (table) => [
    primaryKey({ columns: [table.id] }),
    check(
      'gamification_private_source_outcomes_scope_contract',
      sql`${table.scopeType} = 'account' and ${table.sourceType} = 'private_meal_log_saved'`,
    ),
    check(
      'gamification_private_source_outcomes_state_check',
      sql`${table.state} in ('active', 'reversed')`,
    ),
    check(
      'gamification_private_source_outcomes_definition_version_check',
      sql`${table.sourceDefinitionVersion} > 0`,
    ),
    check(
      'gamification_private_source_outcomes_source_revision_check',
      sql`${table.sourceRevision} > 0`,
    ),
    check(
      'gamification_private_source_outcomes_timezone_revision_check',
      sql`${table.timezoneRevision} > 0`,
    ),
    check(
      'gamification_private_source_outcomes_sync_revision_check',
      sql`${table.syncRevision} > 0`,
    ),
    uniqueIndex('gamification_private_source_outcomes_logical_key_unique').on(
      table.logicalSourceKey,
    ),
    index('gamification_private_source_outcomes_cursor_idx').on(
      table.scopeId,
      table.syncRevision,
      table.id,
    ),
  ],
);

// ------------------------------------------------------- Participation und Intervalle

export const gamificationPersonalParticipation = sqliteTable(
  'gamification_personal_participation',
  {
    id: text('id').notNull(),
    ownerAccountId: text('owner_account_id').notNull(),
    state: text('state').notNull().default('disabled'),
    participationRevision: integer('participation_revision').notNull().default(0),
    lastOperationId: text('last_operation_id'),
    effectiveAt: text('effective_at').notNull(),
    personalResetRevision: integer('personal_reset_revision').notNull().default(0),
    syncRevision: integer('sync_revision').notNull().default(1),
    createdAt: text('created_at').notNull(),
    updatedAt: text('updated_at').notNull(),
  },
  (table) => [
    primaryKey({ columns: [table.id] }),
    check(
      'gamification_personal_participation_state_check',
      sql`${table.state} in ('enabled', 'disabled')`,
    ),
    check(
      'gamification_personal_participation_participation_revision_check',
      sql`${table.participationRevision} >= 0`,
    ),
    check(
      'gamification_personal_participation_personal_reset_revision_check',
      sql`${table.personalResetRevision} >= 0`,
    ),
    check(
      'gamification_personal_participation_sync_revision_check',
      sql`${table.syncRevision} > 0`,
    ),
    uniqueIndex('gamification_personal_participation_account_unique').on(table.ownerAccountId),
    index('gamification_personal_participation_revision_idx').on(
      table.ownerAccountId,
      table.participationRevision,
    ),
  ],
);

export const gamificationHouseholdParticipation = sqliteTable(
  'gamification_household_participation',
  {
    id: text('id').notNull(),
    ownerAccountId: text('owner_account_id').notNull(),
    householdId: text('household_id').notNull(),
    state: text('state').notNull().default('disabled'),
    participationRevision: integer('participation_revision').notNull().default(0),
    lastOperationId: text('last_operation_id'),
    effectiveAt: text('effective_at').notNull(),
    syncRevision: integer('sync_revision').notNull().default(1),
    createdAt: text('created_at').notNull(),
    updatedAt: text('updated_at').notNull(),
  },
  (table) => [
    primaryKey({ columns: [table.id] }),
    check(
      'gamification_household_participation_state_check',
      sql`${table.state} in ('enabled', 'disabled')`,
    ),
    check(
      'gamification_household_participation_participation_revision_check',
      sql`${table.participationRevision} >= 0`,
    ),
    check(
      'gamification_household_participation_sync_revision_check',
      sql`${table.syncRevision} > 0`,
    ),
    uniqueIndex('gamification_household_participation_pair_unique').on(
      table.ownerAccountId,
      table.householdId,
    ),
    index('gamification_household_participation_revision_idx').on(
      table.ownerAccountId,
      table.householdId,
      table.participationRevision,
    ),
    index('gamification_household_participation_cursor_idx').on(
      table.ownerAccountId,
      table.syncRevision,
      table.id,
    ),
  ],
);

export const gamificationPersonalIntervals = sqliteTable(
  'gamification_personal_intervals',
  {
    id: text('id').notNull(),
    ownerAccountId: text('owner_account_id').notNull(),
    startRevision: integer('start_revision').notNull(),
    startedAt: text('started_at').notNull(),
    endedAt: text('ended_at'),
    timezoneRevision: integer('timezone_revision').notNull(),
    syncRevision: integer('sync_revision').notNull().default(1),
  },
  (table) => [
    primaryKey({ columns: [table.id] }),
    check('gamification_personal_intervals_start_revision_check', sql`${table.startRevision} > 0`),
    check(
      'gamification_personal_intervals_timezone_revision_check',
      sql`${table.timezoneRevision} > 0`,
    ),
    check('gamification_personal_intervals_sync_revision_check', sql`${table.syncRevision} > 0`),
    check(
      'gamification_personal_intervals_window_check',
      sql`${table.endedAt} is null or ${table.endedAt} >= ${table.startedAt}`,
    ),
    uniqueIndex('gamification_personal_intervals_revision_unique').on(
      table.ownerAccountId,
      table.startRevision,
    ),
    index('gamification_personal_intervals_active_idx')
      .on(table.ownerAccountId, table.startedAt)
      .where(sql`${table.endedAt} is null`),
    index('gamification_personal_intervals_cursor_idx').on(
      table.ownerAccountId,
      table.syncRevision,
      table.id,
    ),
  ],
);

export const gamificationHouseholdIntervals = sqliteTable(
  'gamification_household_intervals',
  {
    id: text('id').notNull(),
    ownerAccountId: text('owner_account_id').notNull(),
    householdId: text('household_id').notNull(),
    startRevision: integer('start_revision').notNull(),
    startedAt: text('started_at').notNull(),
    endedAt: text('ended_at'),
    timezoneRevision: integer('timezone_revision').notNull(),
    syncRevision: integer('sync_revision').notNull().default(1),
  },
  (table) => [
    primaryKey({ columns: [table.id] }),
    check('gamification_household_intervals_start_revision_check', sql`${table.startRevision} > 0`),
    check(
      'gamification_household_intervals_timezone_revision_check',
      sql`${table.timezoneRevision} > 0`,
    ),
    check('gamification_household_intervals_sync_revision_check', sql`${table.syncRevision} > 0`),
    check(
      'gamification_household_intervals_window_check',
      sql`${table.endedAt} is null or ${table.endedAt} >= ${table.startedAt}`,
    ),
    uniqueIndex('gamification_household_intervals_revision_unique').on(
      table.ownerAccountId,
      table.householdId,
      table.startRevision,
    ),
    index('gamification_household_intervals_active_idx')
      .on(table.ownerAccountId, table.householdId, table.startedAt)
      .where(sql`${table.endedAt} is null`),
    index('gamification_household_intervals_cursor_idx').on(
      table.ownerAccountId,
      table.syncRevision,
      table.id,
    ),
  ],
);

// ------------------------------------------------------------- Zeitzone-Versionen

export const gamificationAccountTimezoneVersions = sqliteTable(
  'gamification_account_timezone_versions',
  {
    id: text('id').notNull(),
    ownerAccountId: text('owner_account_id').notNull(),
    timezoneName: text('timezone_name').notNull(),
    effectiveAt: text('effective_at').notNull(),
    timezoneRevision: integer('timezone_revision').notNull(),
    syncRevision: integer('sync_revision').notNull().default(1),
    createdAt: text('created_at').notNull(),
  },
  (table) => [
    primaryKey({ columns: [table.id] }),
    check(
      'gamification_account_timezone_versions_timezone_revision_check',
      sql`${table.timezoneRevision} > 0`,
    ),
    check(
      'gamification_account_timezone_versions_sync_revision_check',
      sql`${table.syncRevision} > 0`,
    ),
    uniqueIndex('gamification_account_timezone_versions_revision_unique').on(
      table.ownerAccountId,
      table.timezoneRevision,
    ),
    uniqueIndex('gamification_account_timezone_versions_effective_unique').on(
      table.ownerAccountId,
      table.effectiveAt,
    ),
    index('gamification_account_timezone_effective_idx').on(
      table.ownerAccountId,
      table.effectiveAt,
    ),
    index('gamification_account_timezone_versions_cursor_idx').on(
      table.ownerAccountId,
      table.syncRevision,
      table.id,
    ),
  ],
);

export const gamificationHouseholdTimezoneVersions = sqliteTable(
  'gamification_household_timezone_versions',
  {
    id: text('id').notNull(),
    householdId: text('household_id').notNull(),
    timezoneName: text('timezone_name').notNull(),
    effectiveAt: text('effective_at').notNull(),
    timezoneRevision: integer('timezone_revision').notNull(),
    syncRevision: integer('sync_revision').notNull().default(1),
    createdAt: text('created_at').notNull(),
  },
  (table) => [
    primaryKey({ columns: [table.id] }),
    check(
      'gamification_household_timezone_version_timezone_revision_check',
      sql`${table.timezoneRevision} > 0`,
    ),
    check(
      'gamification_household_timezone_versions_sync_revision_check',
      sql`${table.syncRevision} > 0`,
    ),
    uniqueIndex('gamification_household_timezone_versions_revision_unique').on(
      table.householdId,
      table.timezoneRevision,
    ),
    uniqueIndex('gamification_household_timezone_versions_effective_unique').on(
      table.householdId,
      table.effectiveAt,
    ),
    index('gamification_household_timezone_effective_idx').on(table.householdId, table.effectiveAt),
    index('gamification_household_timezone_versions_cursor_idx').on(
      table.householdId,
      table.syncRevision,
      table.id,
    ),
  ],
);

// ---------------------------------------------- Persönliche Projektionen (Server-Fold)

export const gamificationPersonalContributions = sqliteTable(
  'gamification_personal_contributions',
  {
    id: text('id').notNull(),
    ownerAccountId: text('owner_account_id').notNull(),
    householdId: text('household_id').notNull(),
    outcomeId: text('outcome_id').notNull(),
    state: text('state').notNull(),
    projectionRevision: integer('projection_revision').notNull().default(0),
    syncRevision: integer('sync_revision').notNull().default(1),
    createdAt: text('created_at').notNull(),
    updatedAt: text('updated_at').notNull(),
  },
  (table) => [
    primaryKey({ columns: [table.id] }),
    check(
      'gamification_personal_contributions_state_check',
      sql`${table.state} in ('active', 'reversed')`,
    ),
    check(
      'gamification_personal_contributions_projection_revision_check',
      sql`${table.projectionRevision} >= 0`,
    ),
    check(
      'gamification_personal_contributions_sync_revision_check',
      sql`${table.syncRevision} > 0`,
    ),
    uniqueIndex('gamification_personal_contributions_outcome_unique').on(
      table.ownerAccountId,
      table.outcomeId,
    ),
    index('gamification_personal_contributions_cursor_idx').on(
      table.ownerAccountId,
      table.projectionRevision,
      table.id,
    ),
  ],
);

export const gamificationXpGrants = sqliteTable(
  'gamification_xp_grants',
  {
    id: text('id').notNull(),
    ownerAccountId: text('owner_account_id').notNull(),
    ruleId: text('rule_id').notNull(),
    ruleVersion: integer('rule_version').notNull(),
    awardedXp: integer('awarded_xp').notNull(),
    sourceOutcomeId: text('source_outcome_id'),
    contributionId: text('contribution_id'),
    householdChallengeInstanceId: text('household_challenge_instance_id'),
    state: text('state').notNull(),
    projectionRevision: integer('projection_revision').notNull().default(0),
    syncRevision: integer('sync_revision').notNull().default(1),
    createdAt: text('created_at').notNull(),
    updatedAt: text('updated_at').notNull(),
  },
  (table) => [
    primaryKey({ columns: [table.id] }),
    check('gamification_xp_grants_rule_version_check', sql`${table.ruleVersion} > 0`),
    check('gamification_xp_grants_awarded_xp_check', sql`${table.awardedXp} >= 0`),
    check('gamification_xp_grants_state_check', sql`${table.state} in ('active', 'neutralized')`),
    check(
      'gamification_xp_grants_source_reference_check',
      sql`(${table.sourceOutcomeId} is not null) + (${table.contributionId} is not null) + (${table.householdChallengeInstanceId} is not null) = 1`,
    ),
    check(
      'gamification_xp_grants_rule_reference_check',
      sql`(${table.ruleId} is null) = (${table.ruleVersion} is null)`,
    ),
    check(
      'gamification_xp_grants_projection_revision_check',
      sql`${table.projectionRevision} >= 0`,
    ),
    check('gamification_xp_grants_sync_revision_check', sql`${table.syncRevision} > 0`),
    uniqueIndex('gamification_xp_grants_outcome_unique')
      .on(table.ownerAccountId, table.ruleId, table.ruleVersion, table.sourceOutcomeId)
      .where(sql`${table.sourceOutcomeId} is not null`),
    uniqueIndex('gamification_xp_grants_contribution_unique')
      .on(table.ownerAccountId, table.ruleId, table.ruleVersion, table.contributionId)
      .where(sql`${table.contributionId} is not null`),
    uniqueIndex('gamification_xp_grants_household_challenge_unique')
      .on(table.ownerAccountId, table.householdChallengeInstanceId)
      .where(sql`${table.householdChallengeInstanceId} is not null`),
    index('gamification_xp_grants_cursor_idx').on(
      table.ownerAccountId,
      table.projectionRevision,
      table.id,
    ),
  ],
);

export const gamificationAchievementStates = sqliteTable(
  'gamification_achievement_states',
  {
    id: text('id').notNull(),
    ownerAccountId: text('owner_account_id').notNull(),
    definitionId: text('definition_id').notNull(),
    definitionVersion: integer('definition_version').notNull(),
    state: text('state').notNull(),
    unlockedAt: text('unlocked_at'),
    projectionRevision: integer('projection_revision').notNull().default(0),
    syncRevision: integer('sync_revision').notNull().default(1),
    createdAt: text('created_at').notNull(),
    updatedAt: text('updated_at').notNull(),
  },
  (table) => [
    primaryKey({ columns: [table.id] }),
    check('gamification_achievement_states_version_check', sql`${table.definitionVersion} > 0`),
    check(
      'gamification_achievement_states_state_check',
      sql`${table.state} in ('locked', 'unlocked')`,
    ),
    check(
      'gamification_achievement_states_projection_revision_check',
      sql`${table.projectionRevision} >= 0`,
    ),
    check('gamification_achievement_states_sync_revision_check', sql`${table.syncRevision} > 0`),
    uniqueIndex('gamification_achievement_states_definition_unique').on(
      table.ownerAccountId,
      table.definitionId,
      table.definitionVersion,
    ),
    index('gamification_achievement_states_cursor_idx').on(
      table.ownerAccountId,
      table.projectionRevision,
      table.id,
    ),
  ],
);

export const gamificationPersonalActiveDays = sqliteTable(
  'gamification_personal_active_days',
  {
    id: text('id').notNull(),
    ownerAccountId: text('owner_account_id').notNull(),
    domainDay: text('domain_day').notNull(),
    state: text('state').notNull(),
    projectionRevision: integer('projection_revision').notNull().default(0),
    syncRevision: integer('sync_revision').notNull().default(1),
    createdAt: text('created_at').notNull(),
    updatedAt: text('updated_at').notNull(),
  },
  (table) => [
    primaryKey({ columns: [table.id] }),
    check(
      'gamification_personal_active_days_state_check',
      sql`${table.state} in ('active', 'inactive')`,
    ),
    check(
      'gamification_personal_active_days_projection_revision_check',
      sql`${table.projectionRevision} >= 0`,
    ),
    check('gamification_personal_active_days_sync_revision_check', sql`${table.syncRevision} > 0`),
    uniqueIndex('gamification_personal_active_days_day_unique').on(
      table.ownerAccountId,
      table.domainDay,
    ),
    index('gamification_personal_active_days_cursor_idx').on(
      table.ownerAccountId,
      table.projectionRevision,
      table.id,
    ),
  ],
);

export const gamificationProtectionDays = sqliteTable(
  'gamification_protection_days',
  {
    id: text('id').notNull(),
    ownerAccountId: text('owner_account_id').notNull(),
    domainDay: text('domain_day').notNull(),
    state: text('state').notNull(),
    projectionRevision: integer('projection_revision').notNull().default(0),
    syncRevision: integer('sync_revision').notNull().default(1),
    createdAt: text('created_at').notNull(),
    updatedAt: text('updated_at').notNull(),
  },
  (table) => [
    primaryKey({ columns: [table.id] }),
    check(
      'gamification_protection_days_state_check',
      sql`${table.state} in ('protected', 'released')`,
    ),
    check(
      'gamification_protection_days_projection_revision_check',
      sql`${table.projectionRevision} >= 0`,
    ),
    check('gamification_protection_days_sync_revision_check', sql`${table.syncRevision} > 0`),
    uniqueIndex('gamification_protection_days_day_unique').on(
      table.ownerAccountId,
      table.domainDay,
    ),
    index('gamification_protection_days_cursor_idx').on(
      table.ownerAccountId,
      table.projectionRevision,
      table.id,
    ),
  ],
);

export const gamificationProtectionGrants = sqliteTable(
  'gamification_protection_grants',
  {
    id: text('id').notNull(),
    ownerAccountId: text('owner_account_id').notNull(),
    householdId: text('household_id'),
    sourceType: text('source_type').notNull(),
    sourceKey: text('source_key').notNull(),
    sourceDate: text('source_date'),
    state: text('state').notNull(),
    projectionRevision: integer('projection_revision').notNull().default(0),
    syncRevision: integer('sync_revision').notNull().default(1),
    createdAt: text('created_at').notNull(),
    updatedAt: text('updated_at').notNull(),
  },
  (table) => [
    primaryKey({ columns: [table.id] }),
    check(
      'gamification_protection_grants_source_type_check',
      sql`${table.sourceType} in ('streak_milestone', 'perfect_household_weeks', 'legacy_protection')`,
    ),
    check(
      'gamification_protection_grants_state_check',
      sql`${table.state} in ('active', 'revoked')`,
    ),
    check(
      'gamification_protection_grants_source_shape_check',
      sql`(${table.sourceType} = 'streak_milestone' and ${table.householdId} is null and ${table.sourceDate} is null) or (${table.sourceType} = 'perfect_household_weeks' and ${table.householdId} is not null and ${table.sourceDate} is not null) or (${table.sourceType} = 'legacy_protection' and ${table.householdId} is null and ${table.sourceDate} is not null)`,
    ),
    check(
      'gamification_protection_grants_projection_revision_check',
      sql`${table.projectionRevision} >= 0`,
    ),
    check('gamification_protection_grants_sync_revision_check', sql`${table.syncRevision} > 0`),
    uniqueIndex('gamification_protection_grants_source_unique').on(
      table.ownerAccountId,
      table.sourceType,
      table.sourceKey,
    ),
    index('gamification_protection_grants_cursor_idx').on(
      table.ownerAccountId,
      table.projectionRevision,
      table.id,
    ),
  ],
);

export const gamificationPersonalStreaks = sqliteTable(
  'gamification_personal_streaks',
  {
    id: text('id').notNull(),
    ownerAccountId: text('owner_account_id').notNull(),
    currentStreak: integer('current_streak').notNull().default(0),
    bestStreak: integer('best_streak').notNull().default(0),
    foldRevision: integer('fold_revision').notNull().default(0),
    projectionRevision: integer('projection_revision').notNull().default(0),
    syncRevision: integer('sync_revision').notNull().default(1),
    createdAt: text('created_at').notNull(),
    updatedAt: text('updated_at').notNull(),
  },
  (table) => [
    primaryKey({ columns: [table.id] }),
    check('gamification_personal_streaks_current_streak_check', sql`${table.currentStreak} >= 0`),
    check('gamification_personal_streaks_best_streak_check', sql`${table.bestStreak} >= 0`),
    check('gamification_personal_streaks_fold_revision_check', sql`${table.foldRevision} >= 0`),
    check(
      'gamification_personal_streaks_projection_revision_check',
      sql`${table.projectionRevision} >= 0`,
    ),
    check('gamification_personal_streaks_sync_revision_check', sql`${table.syncRevision} > 0`),
    uniqueIndex('gamification_personal_streaks_account_unique').on(table.ownerAccountId),
  ],
);

export const gamificationLegacyMigrations = sqliteTable(
  'gamification_legacy_migrations',
  {
    id: text('id').notNull(),
    ownerAccountId: text('owner_account_id').notNull(),
    decision: text('decision').notNull(),
    legacyCount: integer('legacy_count'),
    legacyBest: integer('legacy_best'),
    legacyLastDate: text('legacy_last_date'),
    decidedAt: text('decided_at').notNull(),
    syncRevision: integer('sync_revision').notNull().default(1),
  },
  (table) => [
    primaryKey({ columns: [table.id] }),
    check(
      'gamification_legacy_migrations_decision_check',
      sql`${table.decision} in ('import', 'restart')`,
    ),
    check(
      'gamification_legacy_migrations_count_check',
      sql`${table.legacyCount} is null or ${table.legacyCount} >= 0`,
    ),
    check(
      'gamification_legacy_migrations_best_check',
      sql`${table.legacyBest} is null or ${table.legacyBest} >= 0`,
    ),
    check('gamification_legacy_migrations_sync_revision_check', sql`${table.syncRevision} > 0`),
    uniqueIndex('gamification_legacy_migrations_account_unique').on(table.ownerAccountId),
    index('gamification_legacy_migrations_cursor_idx').on(
      table.ownerAccountId,
      table.syncRevision,
      table.id,
    ),
  ],
);

// ------------------------------------------------------------- Private Challenges

export const gamificationPrivateChallengeInstances = sqliteTable(
  'gamification_private_challenge_instances',
  {
    id: text('id').notNull(),
    ownerAccountId: text('owner_account_id').notNull(),
    definitionId: text('definition_id').notNull(),
    definitionVersion: integer('definition_version').notNull(),
    allowedSourceTypes: text('allowed_source_types').notNull().default('[]'),
    target: integer('target').notNull(),
    unit: text('unit').notNull(),
    startAt: text('start_at').notNull(),
    endAt: text('end_at').notNull(),
    timezoneBasis: text('timezone_basis').notNull().default('account'),
    timezoneName: text('timezone_name').notNull(),
    rulePayload: text('rule_payload').notNull().default('{}'),
    state: text('state').notNull().default('available'),
    progress: integer('progress').notNull().default(0),
    frozenAt: text('frozen_at'),
    lastOperationId: text('last_operation_id'),
    projectionRevision: integer('projection_revision').notNull().default(0),
    syncRevision: integer('sync_revision').notNull().default(1),
    createdAt: text('created_at').notNull(),
    updatedAt: text('updated_at').notNull(),
  },
  (table) => [
    primaryKey({ columns: [table.id] }),
    check(
      'gamification_private_challenge_instances_version_check',
      sql`${table.definitionVersion} > 0`,
    ),
    check('gamification_private_challenge_instances_target_check', sql`${table.target} > 0`),
    check('gamification_private_challenge_instances_progress_check', sql`${table.progress} >= 0`),
    check(
      'gamification_private_challenge_instances_unit_check',
      sql`${table.unit} in (${ACHIEVEMENT_UNITS})`,
    ),
    check(
      'gamification_private_challenge_instances_timezone_basis_check',
      sql`${table.timezoneBasis} = 'account'`,
    ),
    check(
      'gamification_private_challenge_instances_state_check',
      sql`${table.state} in ('available', 'active', 'completed', 'left', 'expired')`,
    ),
    check(
      'gamification_private_challenge_instances_window_check',
      sql`${table.endAt} > ${table.startAt}`,
    ),
    check(
      'gamification_private_challenge_instances_projection_revision_check',
      sql`${table.projectionRevision} >= 0`,
    ),
    check(
      'gamification_private_challenge_instances_sync_revision_check',
      sql`${table.syncRevision} > 0`,
    ),
    index('gamification_private_challenge_instances_cursor_idx').on(
      table.ownerAccountId,
      table.projectionRevision,
      table.id,
    ),
    index('gamification_private_challenge_instances_state_idx').on(
      table.ownerAccountId,
      table.state,
    ),
  ],
);

export const gamificationPrivateChallengeInputs = sqliteTable(
  'gamification_private_challenge_inputs',
  {
    id: text('id').notNull(),
    instanceId: text('instance_id').notNull(),
    ownerAccountId: text('owner_account_id').notNull(),
    sourceOutcomeId: text('source_outcome_id').notNull(),
    state: text('state').notNull(),
    projectionRevision: integer('projection_revision').notNull().default(0),
    syncRevision: integer('sync_revision').notNull().default(1),
    createdAt: text('created_at').notNull(),
    updatedAt: text('updated_at').notNull(),
  },
  (table) => [
    primaryKey({ columns: [table.id] }),
    check(
      'gamification_private_challenge_inputs_state_check',
      sql`${table.state} in ('active', 'excluded')`,
    ),
    check(
      'gamification_private_challenge_inputs_projection_revision_check',
      sql`${table.projectionRevision} >= 0`,
    ),
    check(
      'gamification_private_challenge_inputs_sync_revision_check',
      sql`${table.syncRevision} > 0`,
    ),
    uniqueIndex('gamification_private_challenge_inputs_source_unique').on(
      table.instanceId,
      table.sourceOutcomeId,
    ),
    index('gamification_private_challenge_inputs_cursor_idx').on(
      table.ownerAccountId,
      table.projectionRevision,
      table.id,
    ),
  ],
);

// ------------------------------------------- Household-Projektionen (ohne Member-Bezug)

// Opaque Events aus der Safe-Pull-Fläche `gamification_household_outcome_events_v`.
// Ohne Actor, ohne Source Completion ID (Design 8.4).
export const gamificationHouseholdOutcomeEvents = sqliteTable(
  'gamification_household_outcome_events',
  {
    id: text('id').notNull(),
    householdId: text('household_id').notNull(),
    eventId: text('event_id').notNull(),
    sourceType: text('source_type').notNull(),
    occurredAt: text('occurred_at').notNull(),
    domainDay: text('domain_day').notNull(),
    state: text('state').notNull(),
    syncRevision: integer('sync_revision').notNull().default(1),
  },
  (table) => [
    primaryKey({ columns: [table.id] }),
    check(
      'gamification_household_outcome_events_source_type_check',
      sql`${table.sourceType} in (${HOUSEHOLD_SOURCE_TYPES})`,
    ),
    check(
      'gamification_household_outcome_events_state_check',
      sql`${table.state} in ('active', 'reversed')`,
    ),
    check(
      'gamification_household_outcome_events_sync_revision_check',
      sql`${table.syncRevision} > 0`,
    ),
    uniqueIndex('gamification_household_outcome_events_event_unique').on(
      table.householdId,
      table.eventId,
    ),
    index('gamification_household_outcome_events_cursor_idx').on(
      table.householdId,
      table.syncRevision,
      table.id,
    ),
  ],
);

export const gamificationHouseholdProgressWeeks = sqliteTable(
  'gamification_household_progress_weeks',
  {
    id: text('id').notNull(),
    householdId: text('household_id').notNull(),
    weekStart: text('week_start').notNull(),
    cookingSessionCount: integer('cooking_session_count').notNull().default(0),
    shoppingRunCount: integer('shopping_run_count').notNull().default(0),
    mealPlanCount: integer('meal_plan_count').notNull().default(0),
    inventoryConsumeCount: integer('inventory_consume_count').notNull().default(0),
    recipeContributionCount: integer('recipe_contribution_count').notNull().default(0),
    activeDays: integer('active_days').notNull().default(0),
    projectionRevision: integer('projection_revision').notNull().default(0),
    syncRevision: integer('sync_revision').notNull().default(1),
    createdAt: text('created_at').notNull(),
    updatedAt: text('updated_at').notNull(),
  },
  (table) => [
    primaryKey({ columns: [table.id] }),
    check(
      'gamification_household_progress_weeks_counts_check',
      sql`${table.cookingSessionCount} >= 0 and ${table.shoppingRunCount} >= 0 and ${table.mealPlanCount} >= 0 and ${table.inventoryConsumeCount} >= 0 and ${table.recipeContributionCount} >= 0 and ${table.activeDays} >= 0`,
    ),
    check(
      'gamification_household_progress_weeks_projection_revision_check',
      sql`${table.projectionRevision} >= 0`,
    ),
    check(
      'gamification_household_progress_weeks_sync_revision_check',
      sql`${table.syncRevision} > 0`,
    ),
    uniqueIndex('gamification_household_progress_weeks_week_unique').on(
      table.householdId,
      table.weekStart,
    ),
    index('gamification_household_progress_weeks_cursor_idx').on(
      table.householdId,
      table.projectionRevision,
      table.id,
    ),
  ],
);

export const gamificationHouseholdChallengeInstances = sqliteTable(
  'gamification_household_challenge_instances',
  {
    id: text('id').notNull(),
    householdId: text('household_id').notNull(),
    definitionId: text('definition_id').notNull(),
    definitionVersion: integer('definition_version').notNull(),
    allowedSourceTypes: text('allowed_source_types').notNull().default('[]'),
    target: integer('target').notNull(),
    unit: text('unit').notNull(),
    startAt: text('start_at').notNull(),
    endAt: text('end_at').notNull(),
    timezoneBasis: text('timezone_basis').notNull().default('household'),
    timezoneName: text('timezone_name').notNull(),
    rulePayload: text('rule_payload').notNull().default('{}'),
    state: text('state').notNull().default('available'),
    progress: integer('progress').notNull().default(0),
    frozenAt: text('frozen_at'),
    lastOperationId: text('last_operation_id'),
    projectionRevision: integer('projection_revision').notNull().default(0),
    syncRevision: integer('sync_revision').notNull().default(1),
    createdAt: text('created_at').notNull(),
    updatedAt: text('updated_at').notNull(),
  },
  (table) => [
    primaryKey({ columns: [table.id] }),
    check(
      'gamification_household_challenge_instances_version_check',
      sql`${table.definitionVersion} > 0`,
    ),
    check('gamification_household_challenge_instances_target_check', sql`${table.target} > 0`),
    check('gamification_household_challenge_instances_progress_check', sql`${table.progress} >= 0`),
    check(
      'gamification_household_challenge_instances_unit_check',
      sql`${table.unit} in ('active_outcomes', 'active_household_days')`,
    ),
    check(
      'gamification_household_challenge_instances_timezone_basis_check',
      sql`${table.timezoneBasis} = 'household'`,
    ),
    check(
      'gamification_household_challenge_instances_state_check',
      sql`${table.state} in ('available', 'active', 'completed', 'cancelled', 'expired')`,
    ),
    check(
      'gamification_household_challenge_instances_window_check',
      sql`${table.endAt} > ${table.startAt}`,
    ),
    check(
      'gamification_household_challenge_instances_projection_revision_check',
      sql`${table.projectionRevision} >= 0`,
    ),
    check(
      'gamification_household_challenge_instances_sync_revision_check',
      sql`${table.syncRevision} > 0`,
    ),
    index('gamification_household_challenge_instances_cursor_idx').on(
      table.householdId,
      table.projectionRevision,
      table.id,
    ),
    index('gamification_household_challenge_instances_state_idx').on(
      table.householdId,
      table.state,
    ),
  ],
);

// Inputs aus der Safe-Pull-Fläche `gamification_household_challenge_inputs_v`.
// Ohne Actor, ohne Source Completion ID (Design 8.4).
export const gamificationHouseholdChallengeInputs = sqliteTable(
  'gamification_household_challenge_inputs',
  {
    id: text('id').notNull(),
    instanceId: text('instance_id').notNull(),
    householdId: text('household_id').notNull(),
    eventId: text('event_id').notNull(),
    state: text('state').notNull(),
    projectionRevision: integer('projection_revision').notNull().default(0),
    syncRevision: integer('sync_revision').notNull().default(1),
    createdAt: text('created_at').notNull(),
    updatedAt: text('updated_at').notNull(),
  },
  (table) => [
    primaryKey({ columns: [table.id] }),
    check(
      'gamification_household_challenge_inputs_state_check',
      sql`${table.state} in ('active', 'excluded')`,
    ),
    check(
      'gamification_household_challenge_inputs_projection_revision_check',
      sql`${table.projectionRevision} >= 0`,
    ),
    check(
      'gamification_household_challenge_inputs_sync_revision_check',
      sql`${table.syncRevision} > 0`,
    ),
    uniqueIndex('gamification_household_challenge_inputs_event_unique').on(
      table.instanceId,
      table.eventId,
    ),
    index('gamification_household_challenge_inputs_cursor_idx').on(
      table.householdId,
      table.projectionRevision,
      table.id,
    ),
  ],
);
