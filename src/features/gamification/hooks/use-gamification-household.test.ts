/**
 * Tests fuer use-gamification-household.ts (10% coverage → 70%+).
 * Schwerpunkt: queryFn-Verhalten und disabled-Pfade.
 */
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { renderHook, waitFor } from '@testing-library/react-native';
import { createElement, type ReactNode } from 'react';
import {
  useGamificationHousehold,
  useGamificationHouseholdChallenges,
} from './use-gamification-household';

const ACCOUNT_ID = 'account-1';
const HOUSEHOLD_ID = 'household-1';

// ----- Datenbank-Double --------------------------------------------------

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

// ----- useGamificationHousehold ------------------------------------------

describe('useGamificationHousehold', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    queryClient.clear();
  });

  it('ist disabled wenn accountId undefined', async () => {
    const { result } = await renderHook(() => useGamificationHousehold(undefined, HOUSEHOLD_ID), {
      wrapper,
    });
    expect(result.current.isLoading).toBe(false);
    expect(result.current.data).toBeUndefined();
  });

  it('ist disabled wenn householdId undefined', async () => {
    const { result } = await renderHook(() => useGamificationHousehold(ACCOUNT_ID, undefined), {
      wrapper,
    });
    expect(result.current.isLoading).toBe(false);
    expect(result.current.data).toBeUndefined();
  });

  it('liefert null week und leere challenges wenn keine Daten vorhanden', async () => {
    mockGetFirstAsync.mockResolvedValue(null);
    mockGetAllAsync.mockResolvedValue([]);

    const { result } = await renderHook(() => useGamificationHousehold(ACCOUNT_ID, HOUSEHOLD_ID), {
      wrapper,
    });

    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(result.current.data).toEqual({ week: null, challenges: [] });
  });

  it('mapped Wochendaten korrekt', async () => {
    mockGetFirstAsync.mockResolvedValue({
      week_start: '2026-11-25',
      cooking_session_count: 3,
      shopping_run_count: 1,
      meal_plan_count: 2,
      inventory_consume_count: 5,
      recipe_contribution_count: 0,
      active_days: 4,
    });
    mockGetAllAsync.mockResolvedValue([]);

    const { result } = await renderHook(() => useGamificationHousehold(ACCOUNT_ID, HOUSEHOLD_ID), {
      wrapper,
    });

    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(result.current.data?.week).toEqual({
      weekStart: '2026-11-25',
      cooking: 3,
      shopping: 1,
      mealPlan: 2,
      consume: 5,
      recipes: 0,
      activeDays: 4,
    });
    expect(result.current.data?.challenges).toEqual([]);
  });

  it('mapped Challenge-Zeilen korrekt', async () => {
    mockGetFirstAsync.mockResolvedValue(null);
    mockGetAllAsync.mockResolvedValue([
      {
        id: 'challenge-1',
        definition_id: 'def-a',
        state: 'active',
        progress: 2,
        target: 5,
        frozen_at: null,
      },
      {
        id: 'challenge-2',
        definition_id: 'def-b',
        state: 'completed',
        progress: 5,
        target: 5,
        frozen_at: '2026-11-30T00:00:00Z',
      },
    ]);

    const { result } = await renderHook(() => useGamificationHousehold(ACCOUNT_ID, HOUSEHOLD_ID), {
      wrapper,
    });

    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(result.current.data?.challenges).toEqual([
      {
        id: 'challenge-1',
        definitionId: 'def-a',
        state: 'active',
        progress: 2,
        target: 5,
        frozen: false,
      },
      {
        id: 'challenge-2',
        definitionId: 'def-b',
        state: 'completed',
        progress: 5,
        target: 5,
        frozen: true,
      },
    ]);
  });
});

// ----- useGamificationHouseholdChallenges --------------------------------

describe('useGamificationHouseholdChallenges', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    queryClient.clear();
  });

  it('ist disabled wenn householdId undefined', async () => {
    const { result } = await renderHook(() => useGamificationHouseholdChallenges(undefined), {
      wrapper,
    });
    expect(result.current.isLoading).toBe(false);
    expect(result.current.data).toBeUndefined();
  });

  it('liefert leere Liste wenn keine Challenges vorhanden', async () => {
    mockGetAllAsync.mockResolvedValue([]);

    const { result } = await renderHook(() => useGamificationHouseholdChallenges(HOUSEHOLD_ID), {
      wrapper,
    });

    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(result.current.data).toEqual([]);
  });
});
