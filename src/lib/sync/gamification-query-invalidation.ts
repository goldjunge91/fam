import {
  gamificationDefinitionsQueryKey,
  gamificationHouseholdChallengesQueryKey,
  gamificationHouseholdParticipationQueryKey,
  gamificationHouseholdProgressQueryKey,
  gamificationParticipationQueryKey,
  gamificationPersonalQueryKey,
} from '@/features/gamification/domain/query-keys';
import type { GamificationEntity } from '@/lib/db/entities';

/**
 * Query-Invalidierung der Gamification-Projektionen (design.md Abschnitt 11.3,
 * Requirement 19.23). Push-Antwort, Pull-Seitencommit und Realtime-Hinweis
 * nutzen alle dieselbe Mapping-Funktion.
 *
 * Scope-Trennung: Account-Entities invalidieren ausschliesslich
 * Account-Praefixe, Household-Entities ausschliesslich Household-Praefixe.
 */

/** Besitzer: `useSyncStatus` (`src/hooks/use-sync-status.ts`). */
const SYNC_STATUS_QUERY_KEY = ['sync-status'] as const;

/** Besitzer: `privateMealLogsQueryKey` (`src/features/calorie-tracking/api.ts`). */
function mealLogsQueryKey(accountId: string) {
  return ['meal-logs', accountId] as const;
}

export type GamificationInvalidationScope = {
  readonly accountId: string;
  readonly householdId?: string;
};

function requireHouseholdId(
  entity: GamificationEntity,
  scope: GamificationInvalidationScope,
): string {
  if (scope.householdId === undefined) {
    throw new Error(`${entity} braucht eine Household-ID fuer die Query-Invalidierung.`);
  }
  return scope.householdId;
}

/**
 * Liefert die Query-Praefixe, die eine Aenderung der Entity invalidiert.
 * Total ueber alle registrierten Gamification-Entities: kein Datensatz bleibt
 * ohne Invalidierung (Requirement 19.23).
 */
export function gamificationInvalidationQueryKeys(
  entity: GamificationEntity,
  scope: GamificationInvalidationScope,
): readonly (readonly unknown[])[] {
  switch (entity) {
    // Definitionen (global)
    case 'gamification_source_definitions':
    case 'gamification_xp_rules':
    case 'gamification_achievement_definitions':
    case 'gamification_private_challenge_definitions':
    case 'gamification_household_challenge_definitions':
      return [gamificationDefinitionsQueryKey()];

    // Command- und Operations-Ledger spiegeln sich im Sync-Zustand.
    case 'gamification_command_results':
    case 'gamification_source_operations':
    // Legacy-Spiegel ohne aktive Challenge-Ansicht.
    case 'gamification_private_challenge_instances':
    case 'gamification_private_challenge_inputs':
      return [SYNC_STATUS_QUERY_KEY];

    // Private Meal Logs (Besitzer: calorie-tracking); Entries reisen darin
    // als Whole-Log-Payload mit (fam-4w37, P-3).
    case 'private_meal_logs':
    case 'gamification_private_evidence':
      return [mealLogsQueryKey(scope.accountId)];

    // Personal Participation inklusive Intervalle.
    case 'gamification_personal_participation':
    case 'gamification_personal_intervals':
      return [gamificationParticipationQueryKey(scope.accountId)];

    // Persoenliche Projektionen und Zeitzone-Versionen des Accounts.
    case 'gamification_account_timezone_versions':
    case 'gamification_private_source_outcomes':
    case 'gamification_personal_contributions':
    case 'gamification_xp_grants':
    case 'gamification_achievement_states':
    case 'gamification_personal_active_days':
    case 'gamification_protection_days':
    case 'gamification_protection_grants':
    case 'gamification_personal_streaks':
    case 'gamification_legacy_migrations':
      return [gamificationPersonalQueryKey(scope.accountId)];

    // Household Participation je Account-Household-Paar.
    case 'gamification_household_participation':
    case 'gamification_household_intervals':
      return [
        gamificationHouseholdParticipationQueryKey(
          scope.accountId,
          requireHouseholdId(entity, scope),
        ),
      ];

    // Household Progress inklusive der Tage bestimmenden Zeitzone-Versionen.
    case 'gamification_household_outcome_events':
    case 'gamification_household_progress_weeks':
      return [gamificationHouseholdProgressQueryKey(requireHouseholdId(entity, scope))];

    // Household Challenges.
    case 'gamification_household_challenge_instances':
    case 'gamification_household_challenge_inputs': {
      const householdId = requireHouseholdId(entity, scope);
      return [
        gamificationHouseholdProgressQueryKey(householdId),
        gamificationHouseholdChallengesQueryKey(householdId),
      ];
    }

    // Household-Zeitzonen speisen Domain Days beider Household-Projektionen.
    case 'gamification_household_timezone_versions': {
      const householdId = requireHouseholdId(entity, scope);
      return [
        gamificationHouseholdParticipationQueryKey(scope.accountId, householdId),
        gamificationHouseholdProgressQueryKey(householdId),
        gamificationHouseholdChallengesQueryKey(householdId),
      ];
    }
  }
}
