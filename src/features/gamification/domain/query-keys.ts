/**
 * Verbindliche Gamification-Query-Praefixe (design.md Abschnitt 11.3).
 * Push-Antwort, Pull-Seitencommit und Realtime-Hinweis invalidieren ueber
 * dieselben Schluessel. Account-Praefixe brauchen keine Household-ID.
 *
 * Fremdbesitz: Private Meal Logs nutzen `privateMealLogsQueryKey`
 * (`src/features/calorie-tracking/api.ts`), Membership `householdsQueryKey`
 * (`src/features/household/query-keys.ts`), der Sync-Zustand `['sync-status']`
 * (`src/hooks/use-sync-status.ts`).
 */

export function gamificationDefinitionsQueryKey() {
  return ['gamification', 'definitions'] as const;
}

export function gamificationParticipationQueryKey(accountId: string) {
  return ['gamification', 'participation', accountId] as const;
}

export function gamificationPersonalQueryKey(accountId: string) {
  return ['gamification', 'personal', accountId] as const;
}

export function gamificationPrivateChallengesQueryKey(accountId: string) {
  return ['gamification', 'private-challenges', accountId] as const;
}

export function gamificationHouseholdParticipationQueryKey(accountId: string, householdId: string) {
  return ['gamification', 'household-participation', accountId, householdId] as const;
}

export function gamificationHouseholdProgressQueryKey(householdId: string) {
  return ['gamification', 'household-progress', householdId] as const;
}

export function gamificationHouseholdChallengesQueryKey(householdId: string) {
  return ['gamification', 'household-challenges', householdId] as const;
}
