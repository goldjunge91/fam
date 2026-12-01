/**
 * Tests fuer use-gamification-personal.ts.
 * Testet queryFn-Ergebnisse und disabled-Pfad.
 */
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { renderHook, waitFor } from '@testing-library/react-native';
import { createElement, type ReactNode } from 'react';
import { useGamificationPersonal } from './use-gamification-personal';

const ACCOUNT_ID = 'account-1';

const mockGetFirstAsync = jest.fn();
const mockGetAllAsync = jest.fn();

jest.mock('@/lib/db/local-client', () => ({
  getDatabase: jest.fn(async () => ({
    getFirstAsync: async <T>(...args: unknown[]) => (await mockGetFirstAsync(...args)) as T | null,
    getAllAsync: async <T>(...args: unknown[]) => (await mockGetAllAsync(...args)) as T[],
  })),
}));

const queryClient = new QueryClient({
  defaultOptions: {
    queries: { retry: false, gcTime: Number.POSITIVE_INFINITY },
    mutations: { retry: false },
  },
});

function wrapper({ children }: { children: ReactNode }) {
  return createElement(QueryClientProvider, { client: queryClient }, children);
}

describe('useGamificationPersonal', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    queryClient.clear();
  });

  it('ist disabled wenn accountId undefined', async () => {
    const { result } = await renderHook(() => useGamificationPersonal(undefined), { wrapper });
    expect(result.current.isLoading).toBe(false);
    expect(result.current.data).toBeUndefined();
  });

  it('liefert Defaults wenn keine Daten vorhanden', async () => {
    mockGetFirstAsync.mockResolvedValue(null);
    mockGetAllAsync.mockResolvedValue([]);

    const { result } = await renderHook(() => useGamificationPersonal(ACCOUNT_ID), { wrapper });

    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(result.current.data?.xp).toBe(0);
    expect(result.current.data?.currentStreak).toBe(0);
    expect(result.current.data?.bestStreak).toBe(0);
    expect(result.current.data?.protectionAvailable).toBe(2);
    expect(result.current.data?.achievements).toHaveLength(3);
    expect(result.current.data?.privateChallenges).toEqual([]);
  });

  it('mapped XP, Streak und Protection korrekt', async () => {
    mockGetFirstAsync.mockImplementation(async (sql: string) => {
      if (sql.includes('gamification_xp_grants')) return { xp: 150 };
      if (sql.includes('gamification_personal_streaks')) {
        return { current_streak: 7, best_streak: 21 };
      }
      if (sql.includes('gamification_account_timezone_versions')) {
        return { timezone_name: 'Europe/Berlin' };
      }
      if (sql.includes('gamification_protection_days')) return { used: 1 };
      if (sql.includes('gamification_private_source_outcomes') && sql.includes('meal_log')) {
        return { count: 4 };
      }
      if (sql.includes('gamification_private_source_outcomes')) return { count: 10 };
      if (sql.includes('gamification_personal_contributions')) return { count: 5 };
      if (sql.includes('date(')) return { month_start: '2026-11-01' };
      return null;
    });
    mockGetAllAsync.mockImplementation(async (sql: string) => {
      if (sql.includes('gamification_achievement_states')) {
        return [
          { definition_id: 'first-outcome', state: 'unlocked', threshold: 1 },
          { definition_id: 'household-helper-10', state: 'locked', threshold: 10 },
        ];
      }
      if (sql.includes('gamification_private_challenge_instances')) {
        return [
          {
            id: 'ch-1',
            definition_id: 'def-1',
            state: 'active',
            progress: 2,
            target: 5,
            frozen_at: null,
          },
        ];
      }
      return [];
    });

    const { result } = await renderHook(() => useGamificationPersonal(ACCOUNT_ID), { wrapper });

    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(result.current.data?.xp).toBe(150);
    expect(result.current.data?.currentStreak).toBe(7);
    expect(result.current.data?.bestStreak).toBe(21);
    // 2 Schutztage - 1 verwendet = 1
    expect(result.current.data?.protectionAvailable).toBe(1);
    expect(result.current.data?.achievements[0]?.state).toBe('unlocked');
    expect(result.current.data?.privateChallenges).toHaveLength(1);
  });

  it('mapped frozen_at != null als frozen = true', async () => {
    mockGetFirstAsync.mockResolvedValue(null);
    mockGetAllAsync.mockImplementation(async (sql: string) => {
      if (sql.includes('gamification_private_challenge_instances')) {
        return [
          {
            id: 'ch-frozen',
            definition_id: 'def-2',
            state: 'completed',
            progress: 5,
            target: 5,
            frozen_at: '2026-11-30T12:00:00Z',
          },
        ];
      }
      return [];
    });

    const { result } = await renderHook(() => useGamificationPersonal(ACCOUNT_ID), { wrapper });

    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(result.current.data?.privateChallenges[0]?.frozen).toBe(true);
  });
});
