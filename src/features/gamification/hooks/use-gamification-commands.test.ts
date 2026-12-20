import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, renderHook, waitFor } from '@testing-library/react-native';
import { createElement, type ReactNode } from 'react';
import {
  useGamificationChallengeCommands,
  useGamificationParticipationCommands,
  useGamificationPersonalReset,
} from './use-gamification-commands';

const mockDbGetFirst = jest.fn(async (..._args: unknown[]) => null as { id: string } | null);
const mockEnqueueParticipation = jest.fn(async (..._args: unknown[]) => undefined);
const mockEnqueueTimezone = jest.fn(async (..._args: unknown[]) => undefined);
const mockEnqueueLegacy = jest.fn(async (..._args: unknown[]) => undefined);
const mockEnqueueCommand = jest.fn(async (..._args: unknown[]) => undefined);
const mockLegacyDecided = jest.fn(() => false);
const mockReadLegacy = jest.fn<{ count: number; best: number; lastDate: string } | null, []>(
  () => null,
);
const queryClients = new Set<QueryClient>();

jest.mock('expo-crypto', () => ({ randomUUID: jest.fn(() => 'mock-uuid') }));

jest.mock('@/lib/db/local-client', () => ({
  getDatabase: jest.fn(async () => ({
    getFirstAsync: (...args: unknown[]) => mockDbGetFirst(...args),
    getAllAsync: jest.fn(async () => []),
    runAsync: jest.fn(async () => ({ changes: 0, lastInsertRowId: 0 })),
    execAsync: jest.fn(async () => undefined),
    withExclusiveTransactionAsync: jest.fn(),
  })),
}));

jest.mock('@/lib/sync/gamification-outbox', () => ({
  enqueueGamificationParticipation: (...args: unknown[]) => mockEnqueueParticipation(...args),
  enqueueGamificationTimezoneIfNeeded: (...args: unknown[]) => mockEnqueueTimezone(...args),
  enqueueLegacyMigrationDecision: (...args: unknown[]) => mockEnqueueLegacy(...args),
  enqueueGamificationCommand: (...args: unknown[]) => mockEnqueueCommand(...args),
}));

jest.mock('@/features/gamification/domain/legacy', () => ({
  readLegacyStreakSnapshot: () => mockReadLegacy(),
  isLegacyMigrationDecidedLocally: () => mockLegacyDecided(),
}));

function createWrapper(queryClient = createQueryClient()) {
  return function Wrapper({ children }: { children: ReactNode }) {
    return createElement(QueryClientProvider, { client: queryClient }, children);
  };
}

function createQueryClient() {
  const queryClient = new QueryClient({
    defaultOptions: {
      queries: { retry: false, gcTime: 0 },
      mutations: { retry: false, gcTime: 0 },
    },
  });
  queryClients.add(queryClient);
  return queryClient;
}

describe('Gamification commands', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockDbGetFirst.mockResolvedValue(null);
    mockLegacyDecided.mockReturnValue(false);
    mockReadLegacy.mockReturnValue(null);
  });

  afterEach(() => {
    for (const queryClient of queryClients) queryClient.clear();
    queryClients.clear();
  });

  it('aktiviert persönliche Teilnahme mit Zeitzone und einmaliger Legacy-Entscheidung', async () => {
    const { result } = await renderHook(() => useGamificationParticipationCommands('account-1'), {
      wrapper: createWrapper(),
    });

    await result.current.mutateAsync({ action: 'enable', target: { scope: 'personal' } });

    expect(mockEnqueueTimezone).toHaveBeenCalledWith(
      expect.anything(),
      expect.objectContaining({
        scopeType: 'account',
        scopeId: 'account-1',
        timezoneName: expect.any(String),
        operationId: 'mock-uuid',
      }),
    );
    expect(mockEnqueueParticipation).toHaveBeenCalledWith(
      expect.anything(),
      expect.objectContaining({
        accountId: 'account-1',
        scope: 'personal',
        action: 'enable',
        operationId: 'mock-uuid',
      }),
    );
    expect(mockEnqueueLegacy).toHaveBeenCalledWith(expect.anything(), {
      operationId: 'mock-uuid',
      decision: 'restart',
    });
  });

  it('importiert einen Legacy-Snapshot und überspringt vorhandene Entscheidungen', async () => {
    mockReadLegacy.mockReturnValue({ count: 4, best: 7, lastDate: '2026-11-30' });
    const first = await renderHook(() => useGamificationParticipationCommands('account-1'), {
      wrapper: createWrapper(),
    });
    await first.result.current.mutateAsync({ action: 'enable', target: { scope: 'personal' } });
    expect(mockEnqueueLegacy).toHaveBeenCalledWith(
      expect.anything(),
      expect.objectContaining({
        decision: 'import',
        snapshot: { count: 4, best: 7, lastDate: '2026-11-30' },
      }),
    );

    jest.clearAllMocks();
    mockDbGetFirst.mockResolvedValueOnce({ id: 'existing' });
    const second = await renderHook(() => useGamificationParticipationCommands('account-1'), {
      wrapper: createWrapper(),
    });
    await second.result.current.mutateAsync({ action: 'enable', target: { scope: 'personal' } });
    expect(mockEnqueueLegacy).not.toHaveBeenCalled();
  });

  it('schaltet Haushaltsteilnahme ohne persönliche Migration aus', async () => {
    const { result } = await renderHook(() => useGamificationParticipationCommands('account-1'), {
      wrapper: createWrapper(),
    });

    await result.current.mutateAsync({
      action: 'disable',
      target: { scope: 'household', householdId: 'home-1' },
    });

    expect(mockEnqueueTimezone).not.toHaveBeenCalled();
    expect(mockEnqueueLegacy).not.toHaveBeenCalled();
    expect(mockEnqueueParticipation).toHaveBeenCalledWith(
      expect.anything(),
      expect.objectContaining({
        scope: { householdId: 'home-1' },
        action: 'disable',
      }),
    );
  });

  it('reiht die Haushaltszeitzone nur nach Admin-Freigabe ein', async () => {
    const { result } = await renderHook(() => useGamificationParticipationCommands('account-1'), {
      wrapper: createWrapper(),
    });

    await act(async () => {
      await result.current.mutateAsync({
        action: 'enable',
        target: {
          scope: 'household',
          householdId: 'home-1',
          initializeTimezone: false,
        },
      });
    });
    expect(mockEnqueueTimezone).not.toHaveBeenCalled();
    expect(mockEnqueueParticipation).toHaveBeenCalledWith(
      expect.anything(),
      expect.objectContaining({ scope: { householdId: 'home-1' }, action: 'enable' }),
    );

    jest.clearAllMocks();
    await act(async () => {
      await result.current.mutateAsync({
        action: 'enable',
        target: {
          scope: 'household',
          householdId: 'home-1',
          initializeTimezone: true,
        },
      });
    });

    expect(mockEnqueueTimezone).toHaveBeenCalledWith(
      expect.anything(),
      expect.objectContaining({ scopeType: 'household', scopeId: 'home-1' }),
    );
    expect(mockEnqueueParticipation).toHaveBeenCalledWith(
      expect.anything(),
      expect.objectContaining({ scope: { householdId: 'home-1' }, action: 'enable' }),
    );
  });

  it('reiht Household-Challenges sowie den persönlichen Reset ein', async () => {
    const { result: challenges } = await renderHook(
      () => useGamificationChallengeCommands('account-1'),
      { wrapper: createWrapper() },
    );
    await challenges.current.mutateAsync({
      kind: 'household_challenge.cancel',
      instanceId: 'house-1',
      householdId: 'home-1',
    });

    const { result: reset } = await renderHook(() => useGamificationPersonalReset('account-1'), {
      wrapper: createWrapper(),
    });
    await reset.current.mutateAsync();

    expect(mockEnqueueCommand).toHaveBeenNthCalledWith(
      1,
      expect.anything(),
      expect.objectContaining({
        entity: 'gamification_household_challenge_instances',
        entityId: 'house-1',
      }),
    );
    expect(mockEnqueueCommand).toHaveBeenNthCalledWith(
      2,
      expect.anything(),
      expect.objectContaining({
        entity: 'gamification_personal_participation',
        args: expect.objectContaining({ p_command: { kind: 'personal_progress.reset' } }),
      }),
    );
  });

  it('meldet fehlende Accounts als Mutationsfehler', async () => {
    const { result } = await renderHook(() => useGamificationPersonalReset(undefined), {
      wrapper: createWrapper(),
    });
    const mutation = result.current.mutateAsync();

    await expect(mutation).rejects.toThrow('Kein aktiver Account.');
    await waitFor(() => expect(result.current.isError).toBe(true));
  });
});
