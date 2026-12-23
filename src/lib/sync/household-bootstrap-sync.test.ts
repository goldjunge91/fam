const mockPullHousehold = jest.fn();
const mockGetDatabase = jest.fn();
const mockGetSupabase = jest.fn();
const mockServerNowMs = jest.fn(() => null);
const mockBeginAccountSyncRun = jest.fn();
const mockRegisterAccountSyncStopper = jest.fn();
const mockStartNetworkReconnectTrigger = jest.fn();
const mockPurgeAssistantThreads = jest.fn().mockResolvedValue(undefined);
const mockClearDiskCache = jest.fn().mockResolvedValue(true);
const mockClearMemoryCache = jest.fn().mockResolvedValue(true);

jest.mock('expo-image', () => ({
  Image: {
    clearDiskCache: () => mockClearDiskCache(),
    clearMemoryCache: () => mockClearMemoryCache(),
  },
}));

jest.mock('@/features/ai-assistant/data/assistant-storage', () => ({
  purgeAssistantThreadsForHouseholds: (...args: unknown[]) => mockPurgeAssistantThreads(...args),
}));

jest.mock('@/lib/sync/pull', () => ({
  pullHousehold: (...args: unknown[]) => mockPullHousehold(...args),
}));

jest.mock('@/lib/db/local-client', () => ({
  getDatabase: (...args: unknown[]) => mockGetDatabase(...args),
}));

jest.mock('@/lib/backend/supabase/remote-client', () => ({
  getSupabase: (...args: unknown[]) => mockGetSupabase(...args),
  serverClock: {
    serverNowMs: () => mockServerNowMs(),
  },
}));

// Dieser Unit-Test prueft den Haushalts-Pull, nicht das Sentry-SDK. Dessen
// Modulimport startet sonst einen dauerhaften Cleanup-Timer im Jest-Prozess.
jest.mock('@/lib/telemetry', () => ({
  reportError: jest.fn(),
}));

jest.mock('@/lib/sync/remote-sync-gate', () => ({
  beginAccountSyncRun: (...args: unknown[]) => mockBeginAccountSyncRun(...args),
  registerAccountSyncStopper: (...args: unknown[]) => mockRegisterAccountSyncStopper(...args),
}));

jest.mock('@/lib/sync/network-trigger', () => ({
  startNetworkReconnectTrigger: (...args: unknown[]) => mockStartNetworkReconnectTrigger(...args),
}));

jest.mock('@/features/household/query-keys', () => ({
  householdsQueryKey: (userId: string | undefined) => ['households', 'by-user', userId] as const,
}));

import { act, renderHook, waitFor } from '@testing-library/react-native';
import { AppState } from 'react-native';
import {
  triggerHouseholdsPull,
  useHouseholdsBootstrapSync,
} from '@/lib/sync/household-bootstrap-sync';
import type { PullOutcome } from '@/lib/sync/pull';

function fakeQueryClient() {
  return {
    invalidateQueries: jest.fn(),
    removeQueries: jest.fn(),
    setQueriesData: jest.fn(),
    cancelQueries: jest.fn(),
  };
}

describe('triggerHouseholdsPull', () => {
  beforeEach(() => {
    mockPullHousehold.mockReset();
    mockGetDatabase.mockResolvedValue({});
    mockGetSupabase.mockReturnValue({});
    mockServerNowMs.mockReturnValue(null);
    mockBeginAccountSyncRun.mockReturnValue(jest.fn());
    mockRegisterAccountSyncStopper.mockReturnValue(jest.fn());
    mockStartNetworkReconnectTrigger.mockReturnValue(jest.fn());
    mockPurgeAssistantThreads.mockClear();
    mockClearDiskCache.mockClear();
    mockClearMemoryCache.mockClear();
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  it('pullt ausschliesslich die Entity households, unabhaengig von einem Haushalt', async () => {
    mockPullHousehold.mockResolvedValue([
      { entity: 'households', pagesFetched: 1, rowsWritten: 1, rowsSkippedAsLocalWins: 0 },
    ]);

    await triggerHouseholdsPull('user-1');

    expect(mockPullHousehold).toHaveBeenCalledTimes(1);
    const call = mockPullHousehold.mock.calls[0][0];
    expect(call.entities).toEqual(['households']);
    expect(call.householdIds).toEqual([]);
    expect(mockClearDiskCache).not.toHaveBeenCalled();
    expect(mockClearMemoryCache).not.toHaveBeenCalled();
  });

  it('entfernt Chats, Bilder und Abfrageergebnisse bei Rechteverlust vor dem erneuten Abruf', async () => {
    const queryClient = fakeQueryClient();
    mockPullHousehold.mockImplementation(async (input) => {
      await input.onHouseholdAccessLost(['hh-a']);
      return [{ entity: 'households', pagesFetched: 1, rowsWritten: 0, rowsSkippedAsLocalWins: 0 }];
    });

    // biome-ignore lint/suspicious/noExplicitAny: Der Test-Double implementiert nur benutzte QueryClient-Methoden.
    await triggerHouseholdsPull('user-1', queryClient as any);

    expect(mockPurgeAssistantThreads).toHaveBeenCalledWith('user-1', ['hh-a']);
    expect(mockClearDiskCache).toHaveBeenCalledTimes(1);
    expect(mockClearMemoryCache).toHaveBeenCalledTimes(1);
    expect(queryClient.removeQueries).toHaveBeenCalledTimes(1);
    expect(queryClient.removeQueries.mock.invocationCallOrder[0]).toBeLessThan(
      queryClient.invalidateQueries.mock.invocationCallOrder[0],
    );
  });

  it('teilt denselben laufenden Pull mit parallelen Aufrufen desselben Nutzers', async () => {
    let resolvePull: (value: PullOutcome[]) => void = () => {};
    let signalPullStarted: () => void = () => {};
    const pullStarted = new Promise<void>((resolve) => {
      signalPullStarted = resolve;
    });
    const outcomes: PullOutcome[] = [
      { entity: 'households', pagesFetched: 1, rowsWritten: 0, rowsSkippedAsLocalWins: 0 },
    ];
    mockPullHousehold.mockReturnValue(
      new Promise((resolve) => {
        resolvePull = resolve;
        signalPullStarted();
      }),
    );

    const first = triggerHouseholdsPull('user-1');
    const second = triggerHouseholdsPull('user-1');

    await pullStarted;
    resolvePull(outcomes);

    await expect(first).resolves.toEqual(outcomes);
    await expect(second).resolves.toEqual(outcomes);

    expect(mockPullHousehold).toHaveBeenCalledTimes(1);
  });

  it('invalidiert bei Erfolg die nutzerscoped households-Query', async () => {
    mockPullHousehold.mockResolvedValue([
      { entity: 'households', pagesFetched: 1, rowsWritten: 1, rowsSkippedAsLocalWins: 0 },
    ]);
    const queryClient = fakeQueryClient();

    // biome-ignore lint/suspicious/noExplicitAny: Test-Double, keine echte QueryClient-Instanz noetig
    await triggerHouseholdsPull('user-1', queryClient as any);

    expect(queryClient.invalidateQueries).toHaveBeenCalledWith({
      queryKey: ['households', 'by-user', 'user-1'],
      refetchType: 'all',
    });
  });

  it('hält den Kontosync bis zum Abschluss der Haushaltsabfrage offen', async () => {
    let resolveInvalidation: () => void = () => {};
    const invalidationPending = new Promise<void>((resolve) => {
      resolveInvalidation = resolve;
    });
    const queryClient = fakeQueryClient();
    queryClient.invalidateQueries.mockReturnValue(invalidationPending);
    const finishAccountSyncRun = jest.fn();
    mockBeginAccountSyncRun.mockReturnValue(finishAccountSyncRun);
    mockPullHousehold.mockResolvedValue([
      { entity: 'households', pagesFetched: 1, rowsWritten: 0, rowsSkippedAsLocalWins: 0 },
    ]);

    // biome-ignore lint/suspicious/noExplicitAny: Test-Double, keine echte QueryClient-Instanz noetig
    const pull = triggerHouseholdsPull('user-1', queryClient as any);
    await waitFor(() => expect(queryClient.invalidateQueries).toHaveBeenCalled());

    expect(finishAccountSyncRun).not.toHaveBeenCalled();
    resolveInvalidation();
    await expect(pull).resolves.not.toBeNull();
    expect(finishAccountSyncRun).toHaveBeenCalledTimes(1);
  });

  it('startet nach einem abgeschlossenen Refetch einen neuen Server-Pull', async () => {
    let resolveInvalidation: () => void = () => {};
    const invalidationPending = new Promise<void>((resolve) => {
      resolveInvalidation = resolve;
    });
    const queryClient = fakeQueryClient();
    queryClient.invalidateQueries.mockReturnValueOnce(invalidationPending);
    const firstOutcomes: PullOutcome[] = [
      { entity: 'households', pagesFetched: 1, rowsWritten: 0, rowsSkippedAsLocalWins: 0 },
    ];
    const refreshedOutcomes: PullOutcome[] = [
      { entity: 'households', pagesFetched: 1, rowsWritten: 1, rowsSkippedAsLocalWins: 0 },
    ];
    mockPullHousehold.mockResolvedValueOnce(firstOutcomes).mockResolvedValueOnce(refreshedOutcomes);

    // biome-ignore lint/suspicious/noExplicitAny: Test-Double, keine echte QueryClient-Instanz noetig
    const first = triggerHouseholdsPull('user-1', queryClient as any);
    await waitFor(() => expect(queryClient.invalidateQueries).toHaveBeenCalled());
    const afterActivation = triggerHouseholdsPull('user-1');
    await Promise.resolve();
    expect(mockPullHousehold).toHaveBeenCalledTimes(1);

    resolveInvalidation();
    await expect(first).resolves.toEqual(firstOutcomes);
    await expect(afterActivation).resolves.toEqual(refreshedOutcomes);
    expect(mockPullHousehold).toHaveBeenCalledTimes(2);
  });

  it('ohne uebergebenen QueryClient bleibt das Verhalten unveraendert (kein Crash)', async () => {
    mockPullHousehold.mockResolvedValue([]);

    await expect(triggerHouseholdsPull('user-1')).resolves.not.toBeNull();
  });

  it('faengt einen fehlschlagenden Pull ab und gibt null zurueck', async () => {
    mockPullHousehold.mockRejectedValue(new Error('offline'));

    await expect(triggerHouseholdsPull('user-1')).resolves.toBeNull();
  });
});

describe('useHouseholdsBootstrapSync', () => {
  let appStateHandler: ((state: string) => void) | undefined;
  let currentStateDescriptor: PropertyDescriptor | undefined;

  beforeEach(() => {
    appStateHandler = undefined;
    mockPullHousehold.mockReset().mockResolvedValue([]);
    mockGetDatabase.mockResolvedValue({});
    mockGetSupabase.mockReturnValue({});
    mockBeginAccountSyncRun.mockReset().mockReturnValue(jest.fn());
    mockRegisterAccountSyncStopper.mockReset().mockReturnValue(jest.fn());
    mockStartNetworkReconnectTrigger.mockReset().mockReturnValue(jest.fn());
    currentStateDescriptor = Object.getOwnPropertyDescriptor(AppState, 'currentState');
    Object.defineProperty(AppState, 'currentState', {
      configurable: true,
      value: 'active',
    });
    jest.spyOn(AppState, 'addEventListener').mockImplementation((_event, handler) => {
      appStateHandler = handler as (state: string) => void;
      return { remove: jest.fn() } as ReturnType<typeof AppState.addEventListener>;
    });
  });

  afterEach(() => {
    jest.restoreAllMocks();
    if (currentStateDescriptor) {
      Object.defineProperty(AppState, 'currentState', currentStateDescriptor);
    } else {
      Reflect.deleteProperty(AppState, 'currentState');
    }
    jest.useRealTimers();
  });

  it('liefert ohne Nutzer den leeren Bootstrap-Zustand und startet keine Poller', async () => {
    const { result } = await renderHook(() => useHouseholdsBootstrapSync(undefined));

    expect(result.current).toEqual({
      isInitialSyncComplete: false,
      isInitialSyncError: false,
    });
    expect(mockPullHousehold).not.toHaveBeenCalled();
    expect(mockStartNetworkReconnectTrigger).not.toHaveBeenCalled();
  });

  it('pollt nur im Vordergrund und reagiert auf den Wechsel zur aktiven App', async () => {
    jest.useFakeTimers();
    mockPullHousehold.mockResolvedValue([
      { entity: 'households', pagesFetched: 1, rowsWritten: 1, rowsSkippedAsLocalWins: 0 },
    ]);
    const { unmount } = await renderHook(() => useHouseholdsBootstrapSync('user-1'));
    await act(async () => {
      await Promise.resolve();
    });
    expect(mockPullHousehold).toHaveBeenCalledTimes(1);

    mockPullHousehold.mockClear();
    await act(async () => {
      await jest.advanceTimersByTimeAsync(20_000);
    });
    expect(mockPullHousehold).toHaveBeenCalledTimes(1);

    mockPullHousehold.mockClear();
    Object.defineProperty(AppState, 'currentState', { configurable: true, value: 'background' });
    await act(async () => {
      await jest.advanceTimersByTimeAsync(20_000);
      appStateHandler?.('inactive');
    });
    expect(mockPullHousehold).not.toHaveBeenCalled();

    await act(async () => {
      appStateHandler?.('active');
      await Promise.resolve();
      await Promise.resolve();
    });
    expect(mockPullHousehold).toHaveBeenCalledTimes(1);

    await unmount();
  });

  it('meldet bei einem noch laufenden Pull nach 20 Sekunden keinen vorzeitigen Fehler', async () => {
    jest.useFakeTimers();
    let resolvePull!: (value: PullOutcome[]) => void;
    mockPullHousehold.mockImplementation(
      () =>
        new Promise((resolve) => {
          resolvePull = resolve;
        }),
    );

    const { result, unmount } = await renderHook(() => useHouseholdsBootstrapSync('user-1'));

    await act(async () => {
      await jest.advanceTimersByTimeAsync(20_000);
    });
    const showedPrematureError = result.current.isInitialSyncError;

    await act(async () => {
      resolvePull([
        {
          entity: 'households',
          pagesFetched: 1,
          rowsWritten: 0,
          rowsSkippedAsLocalWins: 0,
        },
      ]);
      await Promise.resolve();
      await Promise.resolve();
    });

    expect(mockPullHousehold).toHaveBeenCalledTimes(1);
    expect(showedPrematureError).toBe(false);
    expect(result.current).toMatchObject({
      isInitialSyncComplete: true,
      isInitialSyncError: false,
    });
    await unmount();
  });
});
