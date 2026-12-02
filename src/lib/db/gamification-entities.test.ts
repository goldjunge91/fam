import { getTableName, isTable } from 'drizzle-orm/table';

import {
  ALL_ENTITIES,
  ENTITIES,
  GAMIFICATION_ACCOUNT_PULL_ENTITIES,
  GAMIFICATION_ENTITIES,
  GAMIFICATION_GLOBAL_PULL_ENTITIES,
  GAMIFICATION_HOUSEHOLD_PULL_ENTITIES,
  type GamificationEntity,
  metaOf,
} from '@/lib/db/entities';
import { localDrizzleSchema } from '@/lib/db/schemas/index';
import type { EntityScope, RevisionColumn, SyncCursorColumn } from '@/lib/db/types';
import {
  GAMIFICATION_HOUSEHOLD_REALTIME_ENTITIES,
  GAMIFICATION_PULL_ORDER,
  gamificationCursorScope,
  pullsWithHouseholdMembershipFilter,
} from '@/lib/sync/gamification-sync-metadata';

/**
 * Registry- und Cursor-Smoke-Tests (Task 9.2): Entity-Union, Scope,
 * Cursor-Schluessel, Membership-Filter, Realtime-Trennung und Pull-Reihenfolge.
 * Tiefe Spiegel- und Isolation-Tests bleiben Task 9.3 vorbehalten.
 */

const EXPECTED_SCOPES: Record<GamificationEntity, EntityScope> = {
  gamification_source_definitions: 'global',
  gamification_xp_rules: 'global',
  gamification_achievement_definitions: 'global',
  gamification_private_challenge_definitions: 'global',
  gamification_household_challenge_definitions: 'global',
  gamification_command_results: 'account',
  gamification_source_operations: 'account',
  gamification_private_evidence: 'account',
  gamification_private_source_outcomes: 'account',
  gamification_personal_participation: 'account',
  gamification_household_participation: 'account-household',
  gamification_personal_intervals: 'account',
  gamification_household_intervals: 'account-household',
  gamification_account_timezone_versions: 'account',
  gamification_household_timezone_versions: 'household',
  gamification_personal_contributions: 'account',
  gamification_xp_grants: 'account',
  gamification_achievement_states: 'account',
  gamification_private_challenge_instances: 'account',
  gamification_private_challenge_inputs: 'account',
  gamification_personal_active_days: 'account',
  gamification_protection_days: 'account',
  gamification_protection_grants: 'account',
  gamification_personal_streaks: 'account',
  gamification_legacy_migrations: 'account',
  gamification_household_outcome_events: 'household',
  gamification_household_progress_weeks: 'household',
  gamification_household_challenge_instances: 'household',
  gamification_household_challenge_inputs: 'household',
  private_meal_logs: 'account',
};

const EXPECTED_CURSORS: Record<GamificationEntity, SyncCursorColumn> = {
  gamification_source_definitions: 'sync_revision',
  gamification_xp_rules: 'sync_revision',
  gamification_achievement_definitions: 'sync_revision',
  gamification_private_challenge_definitions: 'sync_revision',
  gamification_household_challenge_definitions: 'sync_revision',
  gamification_command_results: 'sync_revision',
  gamification_source_operations: 'sync_revision',
  gamification_private_evidence: 'sync_revision',
  gamification_private_source_outcomes: 'sync_revision',
  gamification_personal_participation: 'sync_revision',
  gamification_household_participation: 'sync_revision',
  gamification_personal_intervals: 'sync_revision',
  gamification_household_intervals: 'sync_revision',
  gamification_account_timezone_versions: 'sync_revision',
  gamification_household_timezone_versions: 'sync_revision',
  gamification_personal_contributions: 'sync_revision',
  gamification_xp_grants: 'sync_revision',
  gamification_achievement_states: 'sync_revision',
  gamification_private_challenge_instances: 'sync_revision',
  gamification_private_challenge_inputs: 'sync_revision',
  gamification_personal_active_days: 'sync_revision',
  gamification_protection_days: 'sync_revision',
  gamification_protection_grants: 'sync_revision',
  gamification_personal_streaks: 'sync_revision',
  gamification_legacy_migrations: 'sync_revision',
  gamification_household_outcome_events: 'sync_revision',
  gamification_household_progress_weeks: 'sync_revision',
  gamification_household_challenge_instances: 'sync_revision',
  gamification_household_challenge_inputs: 'sync_revision',
  private_meal_logs: 'sync_revision',
};

/** Revisionen des spezialisierten Apply-Pfads (Design 13); sonst `undefined`. */
const EXPECTED_REVISION_COLUMNS: Record<GamificationEntity, RevisionColumn | undefined> = {
  gamification_source_definitions: undefined,
  gamification_xp_rules: undefined,
  gamification_achievement_definitions: undefined,
  gamification_private_challenge_definitions: undefined,
  gamification_household_challenge_definitions: undefined,
  gamification_command_results: undefined,
  gamification_source_operations: undefined,
  gamification_private_evidence: undefined,
  gamification_private_source_outcomes: 'source_revision',
  gamification_personal_participation: 'participation_revision',
  gamification_household_participation: 'participation_revision',
  gamification_personal_intervals: undefined,
  gamification_household_intervals: undefined,
  gamification_account_timezone_versions: undefined,
  gamification_household_timezone_versions: undefined,
  gamification_personal_contributions: 'projection_revision',
  gamification_xp_grants: 'projection_revision',
  gamification_achievement_states: 'projection_revision',
  gamification_private_challenge_instances: 'projection_revision',
  gamification_private_challenge_inputs: 'projection_revision',
  gamification_personal_active_days: 'projection_revision',
  gamification_protection_days: 'projection_revision',
  gamification_protection_grants: 'projection_revision',
  gamification_personal_streaks: 'projection_revision',
  gamification_legacy_migrations: undefined,
  gamification_household_outcome_events: undefined,
  gamification_household_progress_weeks: 'projection_revision',
  gamification_household_challenge_instances: 'projection_revision',
  gamification_household_challenge_inputs: 'projection_revision',
  private_meal_logs: 'source_revision',
};

/** Entities, deren Pull eine minimierte Safe-Pull-View liest (Design 12.2.1). */
const EXPECTED_REMOTE_VIEWS: Partial<Record<GamificationEntity, string>> = {
  gamification_source_definitions: 'gamification_source_definitions_v',
  gamification_xp_rules: 'gamification_xp_rules_v',
  gamification_achievement_definitions: 'gamification_achievement_definitions_v',
  gamification_private_challenge_definitions: 'gamification_private_challenge_definitions_v',
  gamification_household_challenge_definitions: 'gamification_household_challenge_definitions_v',
  gamification_private_source_outcomes: 'gamification_private_source_outcomes_v',
  gamification_household_outcome_events: 'gamification_household_outcome_events_v',
  gamification_household_challenge_inputs: 'gamification_household_challenge_inputs_v',
};

const localTableNames = new Set(
  Object.values(localDrizzleSchema)
    .filter(isTable)
    .map((table) => getTableName(table)),
);

describe('Gamification-Entity-Registry', () => {
  it('registriert jede lokale Gamification-Tabelle in der Entity-Union und in ENTITIES', () => {
    const gamificationTables = [...localTableNames].filter(
      (name) => name.startsWith('gamification_') || name === 'private_meal_logs',
    );
    // Schutz gegen stille Registry-Luecken: 29 Tabellen plus private_meal_logs.
    expect(gamificationTables).toHaveLength(30);

    for (const table of gamificationTables) {
      expect(GAMIFICATION_ENTITIES).toContain(table);
      expect(Object.keys(ENTITIES)).toContain(table);
      expect(metaOf(table as GamificationEntity).table).toBe(table);
    }
  });

  it('laesst keinen Gamification-Datensatz ausserhalb der Registry', () => {
    // Umkehrschluss: jede registrierte Gamification-Entity hat einen lokalen
    // Spiegel. food_entries ist die einzige bekannte, dokumentierte Luecke —
    // der lokale Spiegel folgt mit der Food-Entry-Paritaet (fam-4w37).
    for (const entity of GAMIFICATION_ENTITIES) {
      expect(localTableNames).toContain(entity);
    }
    // food_entries hat noch keinen lokalen Spiegel (fam-4w37, P-3) und steht
    // deshalb nicht in GAMIFICATION_ENTITIES; registriert bleibt sie mit Scope.
    expect(localTableNames).not.toContain('food_entries');
    expect(metaOf('food_entries').scope).toBe('account');
  });

  it('weist jeder Gamification-Entity den verbindlichen Scope zu', () => {
    for (const entity of GAMIFICATION_ENTITIES) {
      expect(metaOf(entity).scope).toBe(EXPECTED_SCOPES[entity]);
    }
  });

  it('haelt private Account-Daten aus Household-Kanaelen heraus', () => {
    for (const entity of GAMIFICATION_ENTITIES) {
      const meta = metaOf(entity);
      if (meta.scope === 'account' || meta.scope === 'account-household') {
        expect(meta.realtimeHint).toBeUndefined();
      }
      if (meta.scope === 'household') {
        // Membership-Filter: Household-Zeilen tragen immer household_id.
        expect(meta.columns).toContain('household_id');
        expect(pullsWithHouseholdMembershipFilter(entity)).toBe(true);
      } else {
        expect(pullsWithHouseholdMembershipFilter(entity)).toBe(false);
      }
      if (meta.scope === 'account') {
        // Private Zeilen tragen eine Account-Spalte statt eines Household-Filter.
        const accountColumns = ['owner_account_id', 'actor_account_id', 'scope_id', 'user_id'];
        expect(meta.columns.some((column) => accountColumns.includes(column))).toBe(true);
      }
    }
  });

  it('definiert Cursor-Schluessel und Revisionen je Entity-Klasse', () => {
    for (const entity of GAMIFICATION_ENTITIES) {
      const meta = metaOf(entity);
      expect(meta.syncCursorColumn).toBe(EXPECTED_CURSORS[entity]);
      expect(meta.revisionColumn).toBe(EXPECTED_REVISION_COLUMNS[entity]);
      expect(meta.columns[0]).toBe('id');
      expect(meta.columns).toContain(meta.syncCursorColumn as string);
      if (meta.revisionColumn !== undefined) {
        expect(meta.columns).toContain(meta.revisionColumn);
      }
    }
  });

  it('liest minimierte Projektionen nur ueber ihre Safe-Pull-Views', () => {
    for (const entity of GAMIFICATION_ENTITIES) {
      expect(metaOf(entity).remoteTable).toBe(EXPECTED_REMOTE_VIEWS[entity]);
    }
  });

  it('haelt Gamification aus dem bestehenden Household-Engine-Pull heraus', () => {
    for (const entity of GAMIFICATION_ENTITIES) {
      expect(ALL_ENTITIES).not.toContain(entity);
    }
  });

  it('ordnet den Pull: Definitionen, Account-Scope, dann Household-Scope', () => {
    expect(GAMIFICATION_PULL_ORDER).toEqual([
      ...GAMIFICATION_GLOBAL_PULL_ENTITIES,
      ...GAMIFICATION_ACCOUNT_PULL_ENTITIES,
      ...GAMIFICATION_HOUSEHOLD_PULL_ENTITIES,
    ]);

    // Jede pullbare Gamification-Entity kommt genau einmal vor; Push-only-Evidence nie.
    expect(new Set(GAMIFICATION_PULL_ORDER).size).toBe(GAMIFICATION_PULL_ORDER.length);
    for (const entity of GAMIFICATION_ENTITIES) {
      if (entity === 'gamification_private_evidence') {
        expect(GAMIFICATION_PULL_ORDER).not.toContain(entity);
      } else {
        expect(GAMIFICATION_PULL_ORDER).toContain(entity);
      }
    }

    for (const entity of GAMIFICATION_GLOBAL_PULL_ENTITIES) {
      expect(metaOf(entity).scope).toBe('global');
    }
    for (const entity of GAMIFICATION_ACCOUNT_PULL_ENTITIES) {
      expect(['account', 'account-household']).toContain(metaOf(entity).scope);
    }
    for (const entity of GAMIFICATION_HOUSEHOLD_PULL_ENTITIES) {
      expect(metaOf(entity).scope).toBe('household');
    }

    // Ordnungsinvarianz: Participation und Zeitzone vor Evidence, Outcomes vor Projektionen.
    const position = (entity: (typeof GAMIFICATION_PULL_ORDER)[number]) =>
      GAMIFICATION_PULL_ORDER.indexOf(entity);
    expect(position('gamification_source_definitions')).toBeLessThan(
      position('gamification_source_operations'),
    );
    expect(position('gamification_personal_participation')).toBeLessThan(
      position('gamification_private_source_outcomes'),
    );
    expect(position('gamification_private_source_outcomes')).toBeLessThan(
      position('gamification_personal_contributions'),
    );
    expect(position('gamification_personal_contributions')).toBeLessThan(
      position('gamification_xp_grants'),
    );
    expect(position('gamification_household_outcome_events')).toBeLessThan(
      position('gamification_household_progress_weeks'),
    );
  });

  it('trennt den Cursor-Scope nach Account, Household und Global', () => {
    const accountId = 'account-1';
    const householdId = 'household-1';

    expect(gamificationCursorScope('gamification_source_definitions', { accountId })).toBe(
      'default',
    );
    expect(gamificationCursorScope('gamification_personal_streaks', { accountId })).toBe(
      `account:${accountId}`,
    );
    expect(
      gamificationCursorScope('gamification_household_participation', {
        accountId,
        householdId,
      }),
    ).toBe(`account:${accountId}`);
    expect(
      gamificationCursorScope('gamification_household_progress_weeks', {
        accountId,
        householdId,
      }),
    ).toBe(`household:${householdId}`);
    expect(() =>
      gamificationCursorScope('gamification_household_progress_weeks', { accountId }),
    ).toThrow();
  });

  it('begrenzt Realtime-Hinweise auf die vier Household-Projektionen', () => {
    expect(GAMIFICATION_HOUSEHOLD_REALTIME_ENTITIES).toEqual([
      'gamification_household_outcome_events',
      'gamification_household_progress_weeks',
      'gamification_household_challenge_instances',
      'gamification_household_challenge_inputs',
    ]);
    for (const entity of GAMIFICATION_HOUSEHOLD_REALTIME_ENTITIES) {
      expect(metaOf(entity as GamificationEntity).scope).toBe('household');
    }
    // Private Account-Entities duerfen niemals in Household-Kanaelen erscheinen.
    expect(GAMIFICATION_HOUSEHOLD_REALTIME_ENTITIES).not.toContain('private_meal_logs');
    expect(GAMIFICATION_HOUSEHOLD_REALTIME_ENTITIES).not.toContain('food_entries');
    expect(GAMIFICATION_HOUSEHOLD_REALTIME_ENTITIES).not.toContain('gamification_private_evidence');
  });
});
