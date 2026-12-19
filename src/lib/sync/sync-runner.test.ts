const mockSyncHousehold = jest.fn();
const mockGetDatabase = jest.fn();
const mockGetSupabase = jest.fn();
const mockRetryFailedOutboxEntries = jest.fn();
const mockResolveConfirmedShoppingRunConflicts = jest.fn();
const mockDebugWarn = jest.fn();
const mockSubscribeHouseholdRealtime = jest.fn();

jest.mock('@/lib/sync/realtime', () => ({
  subscribeHouseholdRealtime: (...args: unknown[]) => mockSubscribeHouseholdRealtime(...args),
}));

jest.mock('@/lib/sync/network-trigger', () => ({
  startNetworkReconnectTrigger: () => jest.fn(),
}));

jest.mock('@/lib/sync/remote-sync-engine', () => ({
  syncHousehold: (...args: unknown[]) => mockSyncHousehold(...args),
}));

jest.mock('@/lib/db/local-client', () => ({
  getDatabase: (...args: unknown[]) => mockGetDatabase(...args),
}));

jest.mock('@/lib/backend/supabase/remote-client', () => ({
  getSupabase: (...args: unknown[]) => mockGetSupabase(...args),
}));

jest.mock('@/lib/db/outbox-retry', () => ({
  resolveConfirmedShoppingRunConflicts: (...args: unknown[]) =>
    mockResolveConfirmedShoppingRunConflicts(...args),
  retryFailedOutboxEntries: (...args: unknown[]) => mockRetryFailedOutboxEntries(...args),
}));

jest.mock('@/lib/observability/debug-log', () => ({
  debugWarn: (...args: unknown[]) => mockDebugWarn(...args),
}));

jest.mock('@/lib/telemetry', () => ({
  addDiagnosticStep: jest.fn(),
  reportError: jest.fn(),
  trackEvent: jest.fn(),
}));

// Eigenstaendiger Listener-Satz im Mock (nicht die echte Implementierung aus
// `lib/db/outbox.ts`) — der Test loest Schreibvorgaenge direkt ueber
// `__triggerOutboxChanged` aus, ohne eine echte SQLite-Transaktion zu
// brauchen. Im Factory-Scope statt als Modul-Variable, damit babel-jests
// Hoisting von `jest.mock` keine TDZ-Falle aufmacht.
jest.mock('@/lib/db/outbox', () => {
  const listeners = new Set<() => void>();
  return {
    onOutboxChanged: (listener: () => void) => {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    __triggerOutboxChanged: () => {
      for (const listener of listeners) listener();
    },
  };
});

import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, renderHook } from '@testing-library/react-native';
import { createElement, type ReactNode } from 'react';
import { AppState } from 'react-native';
import { registerActiveAccountResolver } from '@/lib/sync/active-account';
import type { RealtimeRowEvent, RealtimeSubscribeState } from '@/lib/sync/realtime';
import type { SyncRunResult } from '@/lib/sync/remote-sync-engine';
import {
  getActiveSyncEngineIntervalCount,
  getLastRealtimeStatus,
  getLastSyncInfo,
  getRealtimeDiagnostics,
  getRealtimeLatencySamples,
  getRealtimeLatencySampleVersion,
  resumeForegroundSync,
  suspendForegroundSync,
  syncRunHasErrors,
  triggerHouseholdSync,
  triggerHouseholdSyncAfterOutboxMutation,
  useRealtimeSync,
  useSyncEngine,
} from '@/lib/sync/sync-runner';

// `jest.requireMock` statt eines statischen `import`: Der reale
// `lib/db/outbox`-Typ kennt `__triggerOutboxChanged` nicht (existiert nur im
// Mock oben) — ein `import` wuerde `tsc` zu Recht als Fehler melden.
const { __triggerOutboxChanged } = jest.requireMock('@/lib/db/outbox') as {
  __triggerOutboxChanged: () => void;
};

afterEach(() => {
  resumeForegroundSync();
});

function fakeQueryClient() {
  return { invalidateQueries: jest.fn() };
}

describe('triggerHouseholdSync — Query-Invalidierung (#115-Befund)', () => {
  beforeEach(() => {
    mockGetDatabase.mockResolvedValue({});
    mockGetSupabase.mockReturnValue({});
  });

  it('schließt bestätigte alte Einkaufskonflikte auch ohne Retry vor dem Sync', async () => {
    mockResolveConfirmedShoppingRunConflicts.mockClear();
    mockResolveConfirmedShoppingRunConflicts.mockResolvedValueOnce(1);
    mockRetryFailedOutboxEntries.mockClear();
    mockSyncHousehold.mockResolvedValue({
      push: { outcomes: [], stoppedEarly: false },
      pull: [],
    });
    const queryClient = fakeQueryClient();

    await triggerHouseholdSync(['household-1'], false, queryClient as never);

    expect(mockResolveConfirmedShoppingRunConflicts).toHaveBeenCalledWith(
      {},
      expect.any(AbortSignal),
    );
    expect(mockRetryFailedOutboxEntries).not.toHaveBeenCalled();
    expect(queryClient.invalidateQueries).toHaveBeenCalledWith({
      queryKey: ['shopping_history', 'household-1'],
    });
  });

  it('invalidiert die Query fuer jede Entity mit gepullten Zeilen', async () => {
    mockSyncHousehold.mockResolvedValue({
      push: { outcomes: [], stoppedEarly: false },
      pull: [
        { entity: 'shopping_list_items', cursor: null, rowsWritten: 2 },
        { entity: 'fridge_items', cursor: null, rowsWritten: 0 },
      ],
    });
    const queryClient = fakeQueryClient();

    // biome-ignore lint/suspicious/noExplicitAny: Test-Double, keine echte QueryClient-Instanz noetig
    await triggerHouseholdSync(['household-1'], false, queryClient as any);

    expect(queryClient.invalidateQueries).toHaveBeenCalledWith({
      queryKey: ['shopping_list_items', 'household-1'],
    });
    // rowsWritten: 0 -> keine Aenderung, keine Invalidierung fuer fridge_items
    expect(queryClient.invalidateQueries).not.toHaveBeenCalledWith({
      queryKey: ['fridge_items', 'household-1'],
    });
  });

  it('invalidiert bei fridge_items zusaetzlich die gruppierte Ansicht', async () => {
    mockSyncHousehold.mockResolvedValue({
      push: { outcomes: [], stoppedEarly: false },
      pull: [{ entity: 'fridge_items', cursor: null, rowsWritten: 1 }],
    });
    const queryClient = fakeQueryClient();

    // biome-ignore lint/suspicious/noExplicitAny: Test-Double, keine echte QueryClient-Instanz noetig
    await triggerHouseholdSync(['household-1'], false, queryClient as any);
    expect(queryClient.invalidateQueries).toHaveBeenCalledWith({
      queryKey: ['fridge_items', 'household-1'],
    });
    expect(queryClient.invalidateQueries).toHaveBeenCalledWith({
      queryKey: ['fridge_items_grouped', 'household-1'],
    });
  });

  it('invalidiert auch fuer erfolgreich gepushte Entities (eigene Aenderung, andere Query-Beobachter)', async () => {
    mockSyncHousehold.mockResolvedValue({
      push: {
        outcomes: [{ kind: 'pushed', entity: 'stores', entityId: 'x', sourceIds: [1] }],
        stoppedEarly: false,
      },
      pull: [],
    });
    const queryClient = fakeQueryClient();

    // biome-ignore lint/suspicious/noExplicitAny: Test-Double, keine echte QueryClient-Instanz noetig
    await triggerHouseholdSync(['household-1'], false, queryClient as any);

    expect(queryClient.invalidateQueries).toHaveBeenCalledWith({
      queryKey: ['stores', 'household-1'],
    });
  });

  it('invalidiert die GLP-1-Query-Praefixe nach Push und Pull', async () => {
    mockSyncHousehold.mockResolvedValue({
      push: {
        outcomes: [
          { kind: 'pushed', entity: 'symptom_logs', entityId: 'symptom-1', sourceIds: [1] },
        ],
        stoppedEarly: false,
      },
      pull: [{ entity: 'medication_logs', cursor: null, rowsWritten: 1 }],
    });
    const queryClient = fakeQueryClient();

    // biome-ignore lint/suspicious/noExplicitAny: Test-Double, keine echte QueryClient-Instanz noetig
    await triggerHouseholdSync(['household-1'], false, queryClient as any);

    expect(queryClient.invalidateQueries).toHaveBeenCalledWith({
      queryKey: ['glp1', 'medications'],
    });
    expect(queryClient.invalidateQueries).toHaveBeenCalledWith({
      queryKey: ['glp1', 'correlation'],
    });
    expect(queryClient.invalidateQueries).toHaveBeenCalledWith({
      queryKey: ['glp1', 'symptoms'],
    });
  });

  it('ohne uebergebenen QueryClient bleibt das Verhalten unveraendert (kein Crash)', async () => {
    mockSyncHousehold.mockResolvedValue({
      push: { outcomes: [], stoppedEarly: false },
      pull: [{ entity: 'fridge_items', cursor: null, rowsWritten: 3 }],
    });

    await expect(triggerHouseholdSync(['household-1'])).resolves.not.toBeNull();
  });

  it('awaits an already running sync instead of returning before its parent push finishes', async () => {
    let releaseSync!: (result: { push: { outcomes: []; stoppedEarly: false }; pull: [] }) => void;
    const syncResult = new Promise<{
      push: { outcomes: []; stoppedEarly: false };
      pull: [];
    }>((resolve) => {
      releaseSync = resolve;
    });
    mockSyncHousehold.mockClear();
    mockSyncHousehold.mockReturnValueOnce(syncResult);

    const firstRun = triggerHouseholdSync(['household-1']);
    for (let attempt = 0; attempt < 10 && mockSyncHousehold.mock.calls.length === 0; attempt++) {
      await Promise.resolve();
    }
    const secondRun = triggerHouseholdSync(['household-1']);

    expect(mockSyncHousehold).toHaveBeenCalledTimes(1);
    releaseSync({ push: { outcomes: [], stoppedEarly: false }, pull: [] });

    await expect(secondRun).resolves.toEqual({
      push: { outcomes: [], stoppedEarly: false },
      pull: [],
    });
    await firstRun;
  });

  it('runs a trailing sync when an outbox mutation arrives during the active push', async () => {
    mockSyncHousehold.mockClear();
    let releaseFirstRun!: () => void;
    const firstRun = new Promise<void>((resolve) => {
      releaseFirstRun = resolve;
    });
    mockSyncHousehold
      .mockReturnValueOnce(
        firstRun.then(() => ({ push: { outcomes: [], stoppedEarly: false }, pull: [] })),
      )
      .mockResolvedValueOnce({ push: { outcomes: [], stoppedEarly: false }, pull: [] });

    const firstCall = triggerHouseholdSync(['household-1']);
    for (let attempt = 0; attempt < 10 && mockSyncHousehold.mock.calls.length === 0; attempt += 1) {
      await Promise.resolve();
    }
    const mutationCall = triggerHouseholdSyncAfterOutboxMutation(
      ['household-1'],
      new QueryClient(),
    );

    expect(mockSyncHousehold).toHaveBeenCalledTimes(1);
    releaseFirstRun();

    await expect(mutationCall).resolves.toEqual({
      push: { outcomes: [], stoppedEarly: false },
      pull: [],
    });
    await expect(firstCall).resolves.toEqual({
      push: { outcomes: [], stoppedEarly: false },
      pull: [],
    });
    expect(mockSyncHousehold).toHaveBeenCalledTimes(2);
  });

  it('markiert einen Pull-Fehler im Gesamtergebnis statt den Lauf als erfolgreich zu melden', async () => {
    mockSyncHousehold.mockResolvedValue({
      push: { outcomes: [], stoppedEarly: false },
      pull: [
        {
          entity: 'households',
          pagesFetched: 0,
          rowsWritten: 0,
          rowsSkippedAsLocalWins: 0,
          error: 'JWT liegt in der Zukunft',
          errorCode: 'jwt_issued_in_future',
        },
      ],
    });

    await triggerHouseholdSync(['household-1']);

    expect(getLastSyncInfo()).toEqual(
      expect.objectContaining({
        hasErrors: true,
        lastError: 'JWT liegt in der Zukunft',
      }),
    );
  });

  it('schreibt die konkrete Pull-Ursache ins Dev-Terminal', async () => {
    mockDebugWarn.mockClear();
    mockSyncHousehold.mockResolvedValue({
      push: { outcomes: [], stoppedEarly: false },
      pull: [
        {
          entity: 'storage_locations',
          pagesFetched: 0,
          rowsWritten: 0,
          rowsSkippedAsLocalWins: 0,
          error: 'JWT liegt in der Zukunft',
          errorCode: 'jwt_issued_in_future',
        },
      ],
    });

    await triggerHouseholdSync(['household-1']);

    expect(mockDebugWarn).toHaveBeenCalledWith('[SyncRunner] sync.run.failed details', {
      source: 'pull',
      entity: 'storage_locations',
      error_code: 'jwt_issued_in_future',
      error: 'JWT liegt in der Zukunft',
    });
  });

  it('überspringt leere Haushalte und einen parallelen Sync mit anderem Scope', async () => {
    expect(await triggerHouseholdSync([])).toBeNull();

    let releaseSync!: (result: SyncRunResult) => void;
    const pendingResult = new Promise<SyncRunResult>((resolve) => {
      releaseSync = resolve;
    });
    mockSyncHousehold.mockReset().mockReturnValueOnce(pendingResult);

    const firstRun = triggerHouseholdSync(['household-1']);
    await Promise.resolve();
    await expect(triggerHouseholdSync(['household-2'])).resolves.toBeNull();
    expect(mockSyncHousehold).toHaveBeenCalledTimes(1);

    const result: SyncRunResult = { push: { outcomes: [], stoppedEarly: false }, pull: [] };
    releaseSync(result);
    await expect(firstRun).resolves.toEqual(result);
  });

  it('aborts an active foreground sync when suspension begins', async () => {
    let receivedSignal: AbortSignal | undefined;
    let releaseSync!: (result: SyncRunResult) => void;
    const pendingResult = new Promise<SyncRunResult>((resolve) => {
      releaseSync = resolve;
    });
    mockSyncHousehold.mockReset().mockImplementation(({ signal }: { signal: AbortSignal }) => {
      receivedSignal = signal;
      return pendingResult;
    });

    const running = triggerHouseholdSync(['household-1']);
    for (let attempt = 0; attempt < 10 && !receivedSignal; attempt += 1) {
      await Promise.resolve();
    }

    suspendForegroundSync();
    expect(receivedSignal?.aborted).toBe(true);

    releaseSync({ push: { outcomes: [], stoppedEarly: false }, pull: [] });
    await expect(running).resolves.toEqual({
      push: { outcomes: [], stoppedEarly: false },
      pull: [],
    });
  });

  it('does not start or queue foreground sync while suspended', async () => {
    let releaseSync: ((result: SyncRunResult) => void) | undefined;
    const pendingResult = new Promise<SyncRunResult>((resolve) => {
      releaseSync = resolve;
    });
    mockSyncHousehold.mockReset().mockReturnValueOnce(pendingResult);

    const running = triggerHouseholdSync(['household-1']);
    for (let attempt = 0; attempt < 10 && mockSyncHousehold.mock.calls.length === 0; attempt += 1) {
      await Promise.resolve();
    }
    expect(mockSyncHousehold).toHaveBeenCalledTimes(1);

    suspendForegroundSync();
    await expect(triggerHouseholdSyncAfterOutboxMutation(['household-1'])).resolves.toBeNull();

    mockSyncHousehold.mockResolvedValueOnce({
      push: { outcomes: [], stoppedEarly: false },
      pull: [],
    });
    resumeForegroundSync();
    releaseSync?.({ push: { outcomes: [], stoppedEarly: false }, pull: [] });

    await expect(running).resolves.not.toBeNull();
    expect(mockSyncHousehold).toHaveBeenCalledTimes(2);
  });

  it('retries due outbox rows and reports only permanent push failures', async () => {
    const reportError = jest.requireMock('@/lib/telemetry').reportError as jest.Mock;
    reportError.mockClear();
    mockRetryFailedOutboxEntries.mockClear();
    mockSyncHousehold.mockResolvedValue({
      push: {
        outcomes: [
          {
            kind: 'failed-permanent',
            entity: 'fridge_items',
            entityId: 'item-1',
            sourceIds: [1],
            error: 'compare-and-set rejected',
          },
          {
            kind: 'failed-transient',
            entity: 'fridge_items',
            entityId: 'item-2',
            sourceIds: [2],
            error: 'network timeout',
          },
        ],
        stoppedEarly: false,
      },
      pull: [],
    });

    await triggerHouseholdSync(['household-1'], true);

    expect(mockRetryFailedOutboxEntries).toHaveBeenCalledTimes(1);
    expect(reportError).toHaveBeenCalledTimes(1);
    expect(reportError).toHaveBeenCalledWith(new Error('compare-and-set rejected'), {
      operation: 'sync.push',
      entity: 'fridge_items',
      error_code: 'sync_push_permanent',
      outbox_count: 1,
    });
    expect(getLastSyncInfo()).toMatchObject({
      hasErrors: true,
      lastError: 'compare-and-set rejected',
    });
  });

  it('returns null and reports a local database failure', async () => {
    const reportError = jest.requireMock('@/lib/telemetry').reportError as jest.Mock;
    reportError.mockClear();
    mockGetDatabase.mockRejectedValueOnce(new Error('local database unavailable'));

    await expect(triggerHouseholdSync(['household-1'])).resolves.toBeNull();

    expect(reportError).toHaveBeenCalledWith(new Error('local database unavailable'), {
      operation: 'sync.run',
      error_code: 'sync_run_failed',
    });
    expect(mockDebugWarn).toHaveBeenCalledWith(
      '[SyncRunner] Sync fehlgeschlagen:',
      expect.any(Error),
    );
  });

  it('classifies null, successful and push-error sync results', () => {
    const success: SyncRunResult = { push: { outcomes: [], stoppedEarly: false }, pull: [] };
    const pushFailure: SyncRunResult = {
      push: {
        outcomes: [
          {
            kind: 'failed-transient',
            entity: 'fridge_items',
            entityId: 'item-1',
            sourceIds: [1],
            error: 'network timeout',
          },
        ],
        stoppedEarly: false,
      },
      pull: [],
    };

    expect(syncRunHasErrors(null)).toBe(true);
    expect(syncRunHasErrors(success)).toBe(false);
    expect(syncRunHasErrors(pushFailure)).toBe(true);
  });
});

describe('useSyncEngine — Sync-Ausloeser bei lokalem Schreibvorgang', () => {
  function wrapper({ children }: { children: ReactNode }) {
    const queryClient = new QueryClient({
      defaultOptions: { queries: { retry: false, gcTime: Number.POSITIVE_INFINITY } },
    });
    return createElement(QueryClientProvider, { client: queryClient }, children);
  }

  beforeEach(() => {
    jest.useFakeTimers();
    mockGetDatabase.mockResolvedValue({});
    mockGetSupabase.mockReturnValue({});
    mockRetryFailedOutboxEntries.mockResolvedValue(undefined);
    mockSyncHousehold.mockReset();
    mockSyncHousehold.mockResolvedValue({ push: { outcomes: [], stoppedEarly: false }, pull: [] });
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  it('loest fuer einen einzelnen Schreibvorgang SOFORT einen Sync aus (#70 AC1: unter einer Sekunde)', async () => {
    const { unmount } = await renderHook(() => useSyncEngine('household-1'), { wrapper });
    await jest.advanceTimersByTimeAsync(0);
    mockSyncHousehold.mockClear(); // Initialer Mount-Sync zaehlt hier nicht.

    await act(async () => {
      __triggerOutboxChanged();
      await jest.advanceTimersByTimeAsync(0);
    });

    // Kein Timer-Vorlauf noetig: der erste Schreibvorgang eines Schwungs
    // loest den Aufruf synchron aus, nicht erst nach OUTBOX_DEBOUNCE_MS.
    expect(mockSyncHousehold).toHaveBeenCalledTimes(1);

    await unmount();
  });

  it('bleibt ohne Household inaktiv und registriert keinen Polling-Timer', async () => {
    const before = getActiveSyncEngineIntervalCount();
    const { unmount } = await renderHook(() => useSyncEngine(undefined), { wrapper });

    expect(getActiveSyncEngineIntervalCount()).toBe(before);
    expect(mockSyncHousehold).not.toHaveBeenCalled();

    await unmount();
  });

  it('buendelt einen Schwung von Schreibvorgaengen ab dem zweiten in einen einzigen Trailing-Sync', async () => {
    const { unmount } = await renderHook(() => useSyncEngine('household-1'), { wrapper });
    await jest.advanceTimersByTimeAsync(0);
    mockSyncHousehold.mockClear();

    await act(async () => {
      __triggerOutboxChanged(); // 1. Schreibvorgang: sofortiger Sync
      await jest.advanceTimersByTimeAsync(0);
    });
    expect(mockSyncHousehold).toHaveBeenCalledTimes(1);

    await act(async () => {
      __triggerOutboxChanged(); // 2. und 3. Schreibvorgang kurz danach: gebuendelt
      __triggerOutboxChanged();
      await jest.advanceTimersByTimeAsync(0);
    });
    // Noch kein weiterer Sync, solange die Ruhezeit nicht abgelaufen ist.
    expect(mockSyncHousehold).toHaveBeenCalledTimes(1);

    await act(async () => {
      await jest.advanceTimersByTimeAsync(800);
    });
    // Genau EIN zusaetzlicher Trailing-Sync fuer den ganzen Rest des Schwungs.
    expect(mockSyncHousehold).toHaveBeenCalledTimes(2);

    await unmount();
  });

  it('erzwingt einen Sync spaetestens nach OUTBOX_MAX_WAIT_MS, auch bei andauerndem Schreibstrom', async () => {
    const { unmount } = await renderHook(() => useSyncEngine('household-1'), { wrapper });
    await jest.advanceTimersByTimeAsync(0);
    mockSyncHousehold.mockClear();

    await act(async () => {
      __triggerOutboxChanged(); // 1. Schreibvorgang: sofortiger Sync
      await jest.advanceTimersByTimeAsync(0);
    });
    expect(mockSyncHousehold).toHaveBeenCalledTimes(1);

    // Ununterbrochener Schreibstrom, jeder Schreibvorgang erneuert eigentlich
    // den Trailing-Timer (500ms < OUTBOX_DEBOUNCE_MS von 800ms) — nach 9
    // Schreibvorgaengen a 500ms (4000ms seit Schwungbeginn, beim 9. Trigger
    // selbst erreicht) greift der Deckel WAEHREND des Stroms, nicht erst in
    // einer nie eintretenden Ruhephase.
    for (let i = 0; i < 9; i++) {
      await act(async () => {
        __triggerOutboxChanged();
        await jest.advanceTimersByTimeAsync(500);
      });
    }

    expect(mockSyncHousehold.mock.calls.length).toBeGreaterThanOrEqual(2);

    await unmount();
  });
});

describe('useRealtimeSync — App-Lifecycle', () => {
  let appStateHandler: ((state: string) => void) | undefined;
  let unsubscribeRealtime: jest.Mock;
  let currentStateDescriptor: PropertyDescriptor | undefined;

  function wrapper({ children }: { children: ReactNode }) {
    const queryClient = new QueryClient({
      defaultOptions: { queries: { retry: false, gcTime: Number.POSITIVE_INFINITY } },
    });
    return createElement(QueryClientProvider, { client: queryClient }, children);
  }

  beforeEach(() => {
    mockGetDatabase.mockResolvedValue({});
    mockGetSupabase.mockReturnValue({});
    mockSyncHousehold.mockReset();
    mockSyncHousehold.mockResolvedValue({ push: { outcomes: [], stoppedEarly: false }, pull: [] });
    appStateHandler = undefined;
    unsubscribeRealtime = jest.fn().mockResolvedValue(undefined);
    mockSubscribeHouseholdRealtime.mockReset().mockReturnValue(unsubscribeRealtime);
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
  });

  it('trennt Realtime im Hintergrund und synchronisiert nach dem Wiederverbinden', async () => {
    const { unmount } = await renderHook(() => useRealtimeSync('household-1'), { wrapper });

    await act(async () => {
      await Promise.resolve();
    });
    expect(mockSubscribeHouseholdRealtime).toHaveBeenCalledTimes(1);

    await act(async () => {
      appStateHandler?.('inactive');
      await Promise.resolve();
      await Promise.resolve();
    });
    expect(unsubscribeRealtime).not.toHaveBeenCalled();

    await act(async () => {
      appStateHandler?.('background');
      await Promise.resolve();
      await Promise.resolve();
    });
    expect(unsubscribeRealtime).toHaveBeenCalledTimes(1);

    mockSyncHousehold.mockClear();
    await act(async () => {
      appStateHandler?.('active');
      await Promise.resolve();
      await Promise.resolve();
      await Promise.resolve();
    });

    expect(mockSubscribeHouseholdRealtime).toHaveBeenCalledTimes(2);
    expect(mockSyncHousehold).toHaveBeenCalledTimes(1);

    await unmount();
  });

  it('veröffentlicht Status, Realtime-Latenz und Reconnect-Diagnostik', async () => {
    const diagnosticsBefore = getRealtimeDiagnostics();
    const latencyVersionBefore = getRealtimeLatencySampleVersion();
    const sampleCountBefore = getRealtimeLatencySamples().length;
    const { unmount } = await renderHook(() => useRealtimeSync('household-1'), { wrapper });

    await act(async () => {
      await Promise.resolve();
    });
    const options = mockSubscribeHouseholdRealtime.mock.calls[0]?.[0] as {
      onStatusChange: (householdId: string, status: RealtimeSubscribeState) => void;
      onRowApplied: (event: RealtimeRowEvent) => void;
      onReconnectResyncNeeded: () => Promise<void>;
    };

    await act(async () => {
      options.onStatusChange('household-1', 'SUBSCRIBED');
      options.onStatusChange('household-1', 'CHANNEL_ERROR');
      options.onStatusChange('household-1', 'TIMED_OUT');
      options.onRowApplied({
        entity: 'fridge_items',
        op: 'update',
        id: 'item-1',
        latencyMs: 25,
      });
      await options.onReconnectResyncNeeded();
    });

    expect(getLastRealtimeStatus()).toBe('TIMED_OUT');
    expect(getRealtimeDiagnostics()).toEqual({
      statusChangeCount: diagnosticsBefore.statusChangeCount + 3,
      reconnectCount: diagnosticsBefore.reconnectCount + 1,
    });
    expect(getRealtimeLatencySampleVersion()).toBe(latencyVersionBefore + 1);
    expect(getRealtimeLatencySamples()).toHaveLength(Math.min(sampleCountBefore + 1, 20));
    expect(getRealtimeLatencySamples().at(-1)).toMatchObject({
      entity: 'fridge_items',
      op: 'update',
      latencyMs: 25,
    });
    expect(mockSyncHousehold).toHaveBeenCalledTimes(1);

    await unmount();
  });

  it('baut den Gamification-Channel nach einem normalen Sync neu', async () => {
    let participation: { state: string; participation_revision: number } | null = null;
    mockGetDatabase.mockResolvedValue({
      getFirstAsync: async () => participation,
    });
    registerActiveAccountResolver(() => null);

    const { unmount } = await renderHook(() => useRealtimeSync('household-1'), { wrapper });
    await act(async () => {
      await Promise.resolve();
    });
    expect(mockSubscribeHouseholdRealtime).toHaveBeenCalledTimes(1);

    participation = { state: 'enabled', participation_revision: 1 };
    registerActiveAccountResolver(() => 'account-1');
    await act(async () => {
      await triggerHouseholdSync(['household-1']);
      for (let step = 0; step < 8; step += 1) await Promise.resolve();
    });

    expect(mockSubscribeHouseholdRealtime).toHaveBeenCalledTimes(2);
    expect(mockSubscribeHouseholdRealtime.mock.calls[1]?.[0]).toMatchObject({
      gamificationHouseholdIds: ['household-1'],
    });

    registerActiveAccountResolver(() => null);
    await unmount();
  });
});
