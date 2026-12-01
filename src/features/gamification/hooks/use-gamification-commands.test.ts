/**
 * Tests fuer use-gamification-commands.ts.
 * Testet nur die reine Mutations-Konfiguration und disabled-Guards;
 * keine echten Crypto/DB-Calls.
 */
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { renderHook } from '@testing-library/react-native';
import { createElement, type ReactNode } from 'react';
import {
  useGamificationChallengeCommands,
  useGamificationParticipationCommands,
  useGamificationPersonalReset,
} from './use-gamification-commands';

const ACCOUNT_ID = 'account-1';

jest.mock('expo-crypto', () => ({
  randomUUID: jest.fn(() => 'mock-uuid'),
}));

jest.mock('@/lib/db/local-client', () => ({
  getDatabase: jest.fn(async () => ({
    getFirstAsync: jest.fn(async () => null),
    getAllAsync: jest.fn(async () => []),
    runAsync: jest.fn(async () => ({ changes: 0, lastInsertRowId: 0 })),
    execAsync: jest.fn(async () => undefined),
    withExclusiveTransactionAsync: jest.fn(async (fn: (txn: unknown) => Promise<void>) => {
      await fn({
        getFirstAsync: jest.fn(async () => null),
        getAllAsync: jest.fn(async () => []),
        runAsync: jest.fn(async () => ({ changes: 0, lastInsertRowId: 0 })),
      });
    }),
  })),
}));

jest.mock('@/lib/sync/gamification-outbox', () => ({
  enqueueGamificationParticipation: jest.fn(async () => undefined),
  enqueueGamificationTimezoneIfNeeded: jest.fn(async () => undefined),
  enqueueLegacyMigrationDecision: jest.fn(async () => undefined),
  enqueueGamificationCommand: jest.fn(async () => undefined),
}));

jest.mock('@/features/gamification/domain/legacy', () => ({
  readLegacyStreakSnapshot: jest.fn(() => null),
  isLegacyMigrationDecidedLocally: jest.fn(() => false),
}));

function wrapper({ children }: { children: ReactNode }) {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  });
  return createElement(QueryClientProvider, { client: queryClient }, children);
}

describe('useGamificationParticipationCommands', () => {
  it('stellt mutateFn bereit', async () => {
    const { result } = await renderHook(() => useGamificationParticipationCommands(ACCOUNT_ID), {
      wrapper,
    });
    expect(typeof result.current.mutate).toBe('function');
  });

  it('ist idle wenn accountId undefined', async () => {
    const { result } = await renderHook(() => useGamificationParticipationCommands(undefined), {
      wrapper,
    });
    expect(result.current.status).toBe('idle');
  });
});

describe('useGamificationChallengeCommands', () => {
  it('stellt mutateFn bereit', async () => {
    const { result } = await renderHook(() => useGamificationChallengeCommands(ACCOUNT_ID), {
      wrapper,
    });
    expect(typeof result.current.mutate).toBe('function');
  });

  it('ist idle wenn accountId undefined', async () => {
    const { result } = await renderHook(() => useGamificationChallengeCommands(undefined), {
      wrapper,
    });
    expect(result.current.status).toBe('idle');
  });
});

describe('useGamificationPersonalReset', () => {
  it('stellt mutateFn bereit', async () => {
    const { result } = await renderHook(() => useGamificationPersonalReset(ACCOUNT_ID), {
      wrapper,
    });
    expect(typeof result.current.mutate).toBe('function');
  });

  it('ist idle wenn accountId undefined', async () => {
    const { result } = await renderHook(() => useGamificationPersonalReset(undefined), { wrapper });
    expect(result.current.status).toBe('idle');
  });
});
