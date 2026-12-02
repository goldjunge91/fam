import { useQuery } from '@tanstack/react-query';

import {
  gamificationHouseholdChallengesQueryKey,
  gamificationHouseholdProgressQueryKey,
} from '@/features/gamification/domain/query-keys';
import { getDatabase } from '@/lib/db/local-client';

/**
 * Household-Projektionen aus dem lokalen Spiegel (Hub-Variante):
 * aktuelle Woche (fuenf Counts + aktive Tage) und Household Challenges —
 * ausschliesslich Aggregate, niemals Mitgliedzuordnung oder private Details.
 */

export type HouseholdProgressWeekView = {
  readonly weekStart: string;
  readonly cooking: number;
  readonly shopping: number;
  readonly mealPlan: number;
  readonly consume: number;
  readonly recipes: number;
  readonly activeDays: number;
};

export type HouseholdChallengeView = {
  readonly id: string;
  readonly definitionId: string;
  readonly state: 'available' | 'active' | 'completed' | 'cancelled' | 'expired';
  readonly progress: number;
  readonly target: number;
  readonly frozen: boolean;
};

export type GamificationHouseholdView = {
  readonly week: HouseholdProgressWeekView | null;
  readonly challenges: readonly HouseholdChallengeView[];
};

const EMPTY_WEEK: HouseholdProgressWeekView = {
  weekStart: '',
  cooking: 0,
  shopping: 0,
  mealPlan: 0,
  consume: 0,
  recipes: 0,
  activeDays: 0,
};

export function useGamificationHousehold(
  accountId: string | undefined,
  householdId: string | undefined,
) {
  return useQuery({
    queryKey:
      householdId !== undefined
        ? gamificationHouseholdProgressQueryKey(householdId)
        : (['gamification', 'household-progress', 'none'] as const),
    enabled: accountId !== undefined && householdId !== undefined,
    networkMode: 'always',
    queryFn: async (): Promise<GamificationHouseholdView> => {
      const db = await getDatabase();

      const week = await db.getFirstAsync<{
        week_start: string;
        cooking_session_count: number;
        shopping_run_count: number;
        meal_plan_count: number;
        inventory_consume_count: number;
        recipe_contribution_count: number;
        active_days: number;
      }>(
        `select week_start, cooking_session_count, shopping_run_count,
                meal_plan_count, inventory_consume_count, recipe_contribution_count,
                active_days
           from gamification_household_progress_weeks
          where household_id = ?
          order by week_start desc limit 1`,
        [householdId as string],
      );

      const challengeRows = await db.getAllAsync<{
        id: string;
        definition_id: string;
        state: string;
        progress: number;
        target: number;
        frozen_at: string | null;
      }>(
        `select id, definition_id, state, progress, target, frozen_at
           from gamification_household_challenge_instances
          where household_id = ?
          order by created_at desc, id`,
        [householdId as string],
      );

      return {
        week:
          week === null
            ? null
            : ({
                weekStart: week.week_start,
                cooking: week.cooking_session_count,
                shopping: week.shopping_run_count,
                mealPlan: week.meal_plan_count,
                consume: week.inventory_consume_count,
                recipes: week.recipe_contribution_count,
                activeDays: week.active_days,
              } satisfies HouseholdProgressWeekView),
        challenges: challengeRows.map((row) => ({
          id: row.id,
          definitionId: row.definition_id,
          state: row.state as HouseholdChallengeView['state'],
          progress: row.progress,
          target: row.target,
          frozen: row.frozen_at !== null,
        })),
      };
    },
  });
}

export function useGamificationHouseholdChallenges(householdId: string | undefined) {
  return useQuery({
    queryKey:
      householdId !== undefined
        ? gamificationHouseholdChallengesQueryKey(householdId)
        : (['gamification', 'household-challenges', 'none'] as const),
    enabled: householdId !== undefined,
    networkMode: 'always',
    queryFn: async () => {
      const db = await getDatabase();
      return db.getAllAsync(
        `select id, definition_id, state, progress, target, frozen_at
           from gamification_household_challenge_instances
          where household_id = ?
          order by created_at desc, id`,
        [householdId as string],
      );
    },
  });
}

export { EMPTY_WEEK };
