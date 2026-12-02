import {
  GAMIFICATION_ACCOUNT_PULL_ENTITIES,
  GAMIFICATION_ENTITIES,
  GAMIFICATION_HOUSEHOLD_PULL_ENTITIES,
  type GamificationEntity,
  metaOf,
} from '@/lib/db/entities';
import {
  GAMIFICATION_HOUSEHOLD_REALTIME_ENTITIES,
  GAMIFICATION_PULL_ORDER,
  pullsWithHouseholdMembershipFilter,
} from '@/lib/sync/gamification-sync-metadata';

/**
 * Tiefe Register-Prüfung gegen den verbindlichen Design-Vertrag (Task 9.3).
 * design.md Abschnitt 12.2.1 nennt 29 Pull-Entities; Abschnitt 8.2 die
 * Push-only-Evidence. Kein Datensatz darf fehlen und keiner darf dazukommen
 * (Requirements 19.1–19.3). Die Realtime- und Listen-Trennung belegt, dass
 * private Account-Daten niemals in Household-Kanaelen erscheinen
 * (Requirements 19.24–19.25, Design 8.4 und 12.2).
 */

/** Design 12.2.1: die 29 Pull-Entities; food_entries folgt mit dem lokalen
 * Spiegel (fam-4w37, P-3) und ist bis dahin nicht pullbar. */
const DESIGN_PULL_ENTITIES: readonly GamificationEntity[] = [
  // Globale Definitionen
  'gamification_source_definitions',
  'gamification_xp_rules',
  'gamification_achievement_definitions',
  'gamification_private_challenge_definitions',
  'gamification_household_challenge_definitions',
  // Operations und Evidence des Accounts
  'gamification_command_results',
  'gamification_source_operations',
  'gamification_private_source_outcomes',
  // Participation, Intervalle und Zeitzone-Versionen
  'gamification_personal_participation',
  'gamification_household_participation',
  'gamification_personal_intervals',
  'gamification_household_intervals',
  'gamification_account_timezone_versions',
  'gamification_household_timezone_versions',
  // Private Meal-Log-Quelle (Entries reisen als Whole-Log-Payload, P-3)
  'private_meal_logs',
  // Persoenliche Projektionen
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
  // Household-Projektionen ohne Mitgliedzuordnung
  'gamification_household_outcome_events',
  'gamification_household_progress_weeks',
  'gamification_household_challenge_instances',
  'gamification_household_challenge_inputs',
];

/**
 * Fachliche Eindeutigkeit nach Design 12.2.1 (Spalte "Fachliche Eindeutigkeit").
 * Entities mit Instance-ID- oder Meal-Log-ID-Schluessel stehen in
 * ID_KEYED_ENTITIES; ihr Schluessel ist der Primaerschluessel `id`.
 * XP Grants besitzen zwei partielle Schluessel (Outcome- oder Contribution-Weg).
 */
const LOGICAL_UNIQUE_KEYS: Partial<Record<GamificationEntity, readonly string[]>> = {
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

describe('Gamification-Register gegen den Design-Vertrag', () => {
  it('bildet die verbindliche Pull-Matrix aus Design 12.2.1 exakt ab', () => {
    expect(DESIGN_PULL_ENTITIES).toHaveLength(29);
    expect(new Set(DESIGN_PULL_ENTITIES).size).toBe(29);

    // Kein Datensatz der Pull-Matrix fehlt und keiner kommt dazu.
    expect(new Set(GAMIFICATION_PULL_ORDER)).toEqual(new Set(DESIGN_PULL_ENTITIES));
    expect(GAMIFICATION_PULL_ORDER).toHaveLength(DESIGN_PULL_ENTITIES.length);

    // Die Registry enthaelt zusaetzlich genau die Push-only-Evidence (Design 8.2).
    expect(new Set(GAMIFICATION_ENTITIES)).toEqual(
      new Set([...DESIGN_PULL_ENTITIES, 'gamification_private_evidence']),
    );
    expect(metaOf('gamification_private_evidence').pushOnly).toBe(true);
    expect(GAMIFICATION_PULL_ORDER).not.toContain('gamification_private_evidence');
  });

  it('haelt den Namensvertrag der lokalen und entfernten Tabellen ein', () => {
    for (const entity of GAMIFICATION_ENTITIES) {
      const meta = metaOf(entity);
      expect(meta.table).toBe(entity);
      // Safe-Pull-Views heissen wie ihre lokale Tabelle mit Suffix `_v`.
      if (meta.remoteTable !== undefined) {
        expect(meta.remoteTable).toBe(`${entity}_v`);
      }
    }
  });

  it('deckt jede gespiegelte Entity mit genau einer fachlichen Eindeutigkeit ab', () => {
    const mirroredEntities = [...GAMIFICATION_ENTITIES];

    // Kein Waisenkind in keine Richtung: Schluesselabbildung und ID-Schluessel
    // zusammen muessen exakt den gespiegelten Bestand bilden.
    const mapped = [...Object.keys(LOGICAL_UNIQUE_KEYS), ...ID_KEYED_ENTITIES].sort();
    expect(mapped).toEqual([...mirroredEntities].sort());

    // Jede Schluesselspalte existiert in der registrierten Spaltenliste.
    for (const entity of mirroredEntities) {
      const meta = metaOf(entity);
      const keyColumns = LOGICAL_UNIQUE_KEYS[entity];
      if (keyColumns === undefined) {
        expect(ID_KEYED_ENTITIES).toContain(entity);
        expect(meta.columns[0]).toBe('id');
      } else {
        expect(ID_KEYED_ENTITIES).not.toContain(entity);
        for (const column of keyColumns) {
          expect(meta.columns).toContain(column);
        }
      }
    }
  });
});

describe('Realtime- und Listen-Trennung', () => {
  it('registriert Realtime-Hinweise ausschliesslich fuer Household-Projektionen', () => {
    // Verbindliche Realtime-Menge nach Design 12.2 (Spalte "Realtime").
    expect(GAMIFICATION_HOUSEHOLD_REALTIME_ENTITIES).toEqual([
      'gamification_household_outcome_events',
      'gamification_household_progress_weeks',
      'gamification_household_challenge_instances',
      'gamification_household_challenge_inputs',
    ]);

    for (const entity of GAMIFICATION_HOUSEHOLD_REALTIME_ENTITIES) {
      // Ein Hinweis ohne Pull-Registrierung waere ein toter Kanal.
      expect(GAMIFICATION_HOUSEHOLD_PULL_ENTITIES).toContain(entity);
      expect(metaOf(entity as GamificationEntity).scope).toBe('household');
      expect(metaOf(entity as GamificationEntity).realtimeHint).toBe('household');
      expect(pullsWithHouseholdMembershipFilter(entity)).toBe(true);
    }

    // Household-Zeitzonen werden bewusst nur gepullt: der Hinweis ist nach
    // Design 12.2 optional und bleibt unregistriert.
    expect(GAMIFICATION_HOUSEHOLD_PULL_ENTITIES).toContain(
      'gamification_household_timezone_versions',
    );
    expect(metaOf('gamification_household_timezone_versions').realtimeHint).toBeUndefined();
    expect(GAMIFICATION_HOUSEHOLD_REALTIME_ENTITIES).not.toContain(
      'gamification_household_timezone_versions',
    );
  });

  it('haelt private Account-Entities aus jeder Household-Liste heraus', () => {
    // Pull-Listen der beiden Scopes sind disjunkt.
    for (const entity of GAMIFICATION_ACCOUNT_PULL_ENTITIES) {
      expect(GAMIFICATION_HOUSEHOLD_PULL_ENTITIES).not.toContain(entity);
    }

    // Weder Household-Pull noch Household-Realtime enthalten private Daten.
    const householdLists = [
      ...GAMIFICATION_HOUSEHOLD_PULL_ENTITIES,
      ...GAMIFICATION_HOUSEHOLD_REALTIME_ENTITIES,
    ];
    for (const entity of GAMIFICATION_ENTITIES) {
      const scope = metaOf(entity).scope;
      if (scope === 'account' || scope === 'account-household') {
        expect(householdLists).not.toContain(entity);
      }
    }

    // Explizite Pins fuer die privatsten Datensaetze.
    for (const entity of [
      'private_meal_logs',
      'food_entries',
      'gamification_private_evidence',
      'gamification_private_source_outcomes',
      'gamification_personal_streaks',
    ] as const) {
      expect(GAMIFICATION_HOUSEHOLD_PULL_ENTITIES).not.toContain(entity);
      expect(GAMIFICATION_HOUSEHOLD_REALTIME_ENTITIES).not.toContain(entity);
      expect(metaOf(entity).realtimeHint).toBeUndefined();
    }
  });

  it('registriert Household-Projektionen ohne Mitgliedspalten', () => {
    for (const entity of GAMIFICATION_HOUSEHOLD_PULL_ENTITIES) {
      const meta = metaOf(entity);
      expect(meta.scope).toBe('household');
      expect(meta.columns).toContain('household_id');
      for (const column of MEMBER_ATTRIBUTION_COLUMNS) {
        expect(meta.columns).not.toContain(column);
      }
    }
  });
});
