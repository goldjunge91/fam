import {
  GAMIFICATION_ACCOUNT_PULL_ENTITIES,
  GAMIFICATION_GLOBAL_PULL_ENTITIES,
  GAMIFICATION_HOUSEHOLD_PULL_ENTITIES,
  metaOf,
} from '@/lib/db/entities';
import type { Entity } from '@/lib/db/types';

/**
 * Sync-Metadaten der Gamification-Entities (Design 11 und 12).
 * Reine Metadaten ohne Engine-Aenderung: der Account-Engine-Pfad (Task 12)
 * liest Pull-Reihenfolge, Cursor-Scope und Realtime-Trennung von hier.
 */

/**
 * Pull-Reihenfolge eines Sync-Laufs: Push vor allen Pulls (Design 11.1),
 * dann globale Definitionen, Account-Scope und zuletzt jeder Household-Scope.
 */
export const GAMIFICATION_PULL_ORDER = [
  ...GAMIFICATION_GLOBAL_PULL_ENTITIES,
  ...GAMIFICATION_ACCOUNT_PULL_ENTITIES,
  ...GAMIFICATION_HOUSEHOLD_PULL_ENTITIES,
] as const;

export type GamificationPullEntity = (typeof GAMIFICATION_PULL_ORDER)[number];

/**
 * Aktuell serverseitig deployte Pull-Flaeche in Pull-Reihenfolge. Die Registry
 * oben beschreibt den Zielzustand; die Fold-Tasks (13 bis 16) erweitern diese
 * Liste zusammen mit ihrem Schema und ihren Safe-Pull-Views. Der Pull zieht
 * nur diese Teilmenge — ein noch fehlendes Backend bleibt hier sichtbar statt
 * als PGRST205 im Sync-Fehler.
 */
export const GAMIFICATION_DEPLOYED_PULL_ENTITIES: readonly Entity[] = [
  ...GAMIFICATION_GLOBAL_PULL_ENTITIES,
  'gamification_account_timezone_versions',
  'gamification_personal_participation',
  'gamification_household_participation',
  'gamification_personal_intervals',
  'gamification_household_intervals',
  'gamification_command_results',
  'gamification_source_operations',
  'private_meal_logs',
  // food_entries: kein lokaler Spiegel (fam-4w37, P-3) — nicht pullbar.
  'gamification_private_source_outcomes',
  // Persoenliche Projektionen (Task 13.1: Server-Fold, Owner-RLS).
  'gamification_personal_contributions',
  'gamification_xp_grants',
  'gamification_achievement_states',
  // Tages- und Streak-Projektionen (Task 14.1).
  'gamification_personal_active_days',
  'gamification_protection_days',
  'gamification_protection_grants',
  'gamification_personal_streaks',
  'gamification_legacy_migrations',
  // Private Challenges (Task 15.1).
  'gamification_private_challenge_instances',
  'gamification_private_challenge_inputs',
  'gamification_household_timezone_versions',
  // Household-Projektionen ohne Mitgliedzuordnung (Tasks 15.1/15.2).
  'gamification_household_outcome_events',
  'gamification_household_progress_weeks',
  'gamification_household_challenge_instances',
  'gamification_household_challenge_inputs',
] as const;

export type GamificationCursorScopeIds = {
  readonly accountId: string;
  readonly householdId?: string;
};

/**
 * Cursor-Scope nach Design 11.2: der Cursor-Schluessel ist
 * `(entity, scope_type, scope_id)`. Account, Membership und jedes Household
 * besitzen getrennte Cursor — ein fehlerhafter Household-Pull blockiert
 * weder den Account-Cursor noch andere Household-Cursor.
 * Globale Entities teilen den bestehenden 'default'-Scope.
 */
export function gamificationCursorScope(entity: Entity, ids: GamificationCursorScopeIds): string {
  const scope = metaOf(entity).scope;
  switch (scope) {
    case 'global':
      return 'default';
    case 'account':
    case 'account-household':
      // Account-eigene Zeilen (auch Paar-Zeilen) laufen ueber den Account-Pull.
      return `account:${ids.accountId}`;
    case 'household': {
      if (ids.householdId === undefined) {
        throw new Error(`${entity} braucht eine Household-ID fuer den Cursor-Scope.`);
      }
      return `household:${ids.householdId}`;
    }
  }
}

/**
 * Membership-Filter (Requirement 19.25): nur Household-scoped Entities werden
 * je autorisierter Mitgliedschaft ueber `household_id` gefiltert. Account- und
 * Pair-Zeilen bleiben account-eigen und kennen keinen Household-Filter.
 */
export function pullsWithHouseholdMembershipFilter(entity: Entity): boolean {
  return metaOf(entity).scope === 'household';
}

/**
 * Household-Realtime-Trennung (Requirement 19.24 und 19.26): nur Household-
 * Projektionen duerfen einen Realtime-Hinweis ausloesen, der einen scoped Pull
 * anstoesst. Private Account-Entities erscheinen niemals in Household-Kanaelen.
 */
export const GAMIFICATION_HOUSEHOLD_REALTIME_ENTITIES: readonly Entity[] =
  GAMIFICATION_HOUSEHOLD_PULL_ENTITIES.filter(
    (entity) => metaOf(entity).realtimeHint === 'household',
  );
