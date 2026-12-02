import { useQuery } from '@tanstack/react-query';

import { gamificationPersonalQueryKey } from '@/features/gamification/domain/query-keys';
import { getDatabase } from '@/lib/db/local-client';

/**
 * Persoenliche Projektionen aus dem lokalen Spiegel (Hub-Variante):
 * XP-Summe, Streak, verfuegbare Schutz-Tage und Achievements.
 * Nur lesen — Writes bleiben der Server-Fold.
 */

export type GamificationAchievementView = {
  readonly definitionId: string;
  readonly state: 'locked' | 'unlocked';
  readonly threshold: number;
  readonly current: number;
};

export type GamificationPersonalView = {
  readonly xp: number;
  readonly currentStreak: number;
  readonly bestStreak: number;
  readonly protectionAvailable: number;
  readonly achievements: readonly GamificationAchievementView[];
};

const ACHIEVEMENT_ORDER = ['first-outcome', 'household-helper-10', 'meal-logger-7'] as const;

export function useGamificationPersonal(accountId: string | undefined) {
  return useQuery({
    queryKey: accountId
      ? gamificationPersonalQueryKey(accountId)
      : (['gamification', 'personal', 'none'] as const),
    enabled: accountId !== undefined,
    networkMode: 'always',
    queryFn: async (): Promise<GamificationPersonalView> => {
      const db = await getDatabase();

      const xpRow = await db.getFirstAsync<{ xp: number | null }>(
        `select coalesce(sum(awarded_xp), 0) as xp
           from gamification_xp_grants
          where owner_account_id = ? and state = 'active'`,
        [accountId as string],
      );

      const streak = await db.getFirstAsync<{
        current_streak: number;
        best_streak: number;
      }>(
        `select current_streak, best_streak
           from gamification_personal_streaks where owner_account_id = ?`,
        [accountId as string],
      );

      const protectionRow = await db.getFirstAsync<{ granted: number; used: number }>(
        `select
           (select count(*) from gamification_protection_grants
             where owner_account_id = ? and state = 'active') as granted,
           (select count(*) from gamification_protection_days
             where owner_account_id = ? and state = 'protected') as used`,
        [accountId as string, accountId as string],
      );

      const achievementRows = await db.getAllAsync<{
        definition_id: string;
        state: string;
        threshold: number;
      }>(
        `select s.definition_id, s.state, d.threshold
           from gamification_achievement_states s
           join gamification_achievement_definitions d
             on d.definition_id = s.definition_id and d.definition_version = s.definition_version
          where s.owner_account_id = ?`,
        [accountId as string],
      );
      const achievementById = new Map(achievementRows.map((row) => [row.definition_id, row]));
      const achievements: GamificationAchievementView[] = ACHIEVEMENT_ORDER.map((definitionId) => {
        const row = achievementById.get(definitionId);
        return {
          definitionId,
          state: row?.state === 'unlocked' ? 'unlocked' : 'locked',
          threshold: row?.threshold ?? 0,
          current: 0,
        };
      });
      // Aktuellen Zaehlerstand je Definition aus den aktiven Quellen lesen.
      const activeOutcomes = await db.getFirstAsync<{ count: number }>(
        `select count(*) as count from gamification_private_source_outcomes
          where scope_id = ? and state = 'active'`,
        [accountId as string],
      );
      const activeContributions = await db.getFirstAsync<{ count: number }>(
        `select count(*) as count from gamification_personal_contributions
          where owner_account_id = ? and state = 'active'`,
        [accountId as string],
      );
      const activeMealLogs = await db.getFirstAsync<{ count: number }>(
        `select count(*) as count from gamification_private_source_outcomes
          where scope_id = ? and state = 'active' and source_type = 'private_meal_log_saved'`,
        [accountId as string],
      );
      const currentById: Record<string, number> = {
        'first-outcome': (activeOutcomes?.count ?? 0) + (activeContributions?.count ?? 0),
        'household-helper-10': activeContributions?.count ?? 0,
        'meal-logger-7': activeMealLogs?.count ?? 0,
      };
      for (const achievement of achievements) {
        (achievement as { current: number }).current = currentById[achievement.definitionId] ?? 0;
      }

      return {
        xp: xpRow?.xp ?? 0,
        currentStreak: streak?.current_streak ?? 0,
        bestStreak: streak?.best_streak ?? 0,
        protectionAvailable: Math.max(
          0,
          Math.min(5, (protectionRow?.granted ?? 0) - (protectionRow?.used ?? 0)),
        ),
        achievements,
      };
    },
  });
}
