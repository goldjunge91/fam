import { useQuery } from '@tanstack/react-query';

import { gamificationPersonalQueryKey } from '@/features/gamification/domain/query-keys';
import { getDatabase } from '@/lib/db/local-client';

/**
 * Persoenliche Projektionen aus dem lokalen Spiegel (Hub-Variante):
 * XP-Summe, Streak, Schutztage des laufenden Monats, Achievements und
 * Private Challenges. Nur lesen — Writes bleiben der Server-Fold.
 */

export type GamificationAchievementView = {
  readonly definitionId: string;
  readonly state: 'locked' | 'unlocked';
  readonly threshold: number;
  readonly current: number;
};

export type GamificationPrivateChallengeView = {
  readonly id: string;
  readonly definitionId: string;
  readonly state: 'available' | 'active' | 'completed' | 'left' | 'expired';
  readonly progress: number;
  readonly target: number;
  readonly frozen: boolean;
};

export type GamificationPersonalView = {
  readonly xp: number;
  readonly currentStreak: number;
  readonly bestStreak: number;
  readonly protectionAvailable: number;
  readonly achievements: readonly GamificationAchievementView[];
  readonly privateChallenges: readonly GamificationPrivateChallengeView[];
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

      const timezone = await db.getFirstAsync<{ timezone_name: string }>(
        `select timezone_name from gamification_account_timezone_versions
          where owner_account_id = ?
          order by effective_at desc, timezone_revision desc limit 1`,
        [accountId as string],
      );
      const monthStart = timezone
        ? await db.getFirstAsync<{ month_start: string }>(
            `select date('now', 'start of month') as month_start`,
          )
        : null;
      void monthStart;
      const protectionRow = await db.getFirstAsync<{ used: number }>(
        `select count(*) as used from gamification_protection_days
          where owner_account_id = ? and state = 'protected'
            and domain_day >= date('now', 'start of month')`,
        [accountId as string],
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

      const challengeRows = await db.getAllAsync<{
        id: string;
        definition_id: string;
        state: string;
        progress: number;
        target: number;
        frozen_at: string | null;
      }>(
        `select id, definition_id, state, progress, target, frozen_at
           from gamification_private_challenge_instances
          where owner_account_id = ?
          order by created_at desc, id`,
        [accountId as string],
      );

      return {
        xp: xpRow?.xp ?? 0,
        currentStreak: streak?.current_streak ?? 0,
        bestStreak: streak?.best_streak ?? 0,
        protectionAvailable: Math.max(0, 2 - (protectionRow?.used ?? 0)),
        achievements,
        privateChallenges: challengeRows.map((row) => ({
          id: row.id,
          definitionId: row.definition_id,
          state: row.state as GamificationPrivateChallengeView['state'],
          progress: row.progress,
          target: row.target,
          frozen: row.frozen_at !== null,
        })),
      };
    },
  });
}
