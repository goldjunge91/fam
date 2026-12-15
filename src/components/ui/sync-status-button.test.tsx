import { onlineManager, QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react-native';

import { SyncStatusButton, SyncStatusProvider } from '@/components/ui/sync-status-button';
import * as outbox from '@/lib/db/outbox';
import {
  deleteOutboxEntries,
  enqueueMutation,
  loadDueOutboxEntries,
  recordOutboxOutcome,
} from '@/lib/db/outbox';
import type { SqlDatabase } from '@/lib/db/types';
import { MAX_ATTEMPTS } from '@/lib/sync/backoff';
import {
  applyLocalSchema,
  createTestDatabase,
  type TestDatabase,
} from '../../../test/node-sqlite-adapter';

const mockSync = jest.fn();
jest.mock('@/features/household/active-household-provider', () => ({
  useActiveHousehold: () => ({ activeHouseholdId: 'hh-1' }),
}));
jest.mock('@/lib/sync/sync-runner', () => ({
  triggerHouseholdSync: (...args: unknown[]) => mockSync(...args),
}));

let activeTestTrees: (() => Promise<void>)[] = [];

async function renderControl(
  options: { getDb: () => Promise<SqlDatabase>; enabled?: boolean },
  cachedCounts?: { pending: number; failed: number },
) {
  const queryClient = new QueryClient({
    defaultOptions: {
      queries: { retry: false, gcTime: Number.POSITIVE_INFINITY },
      mutations: { gcTime: Number.POSITIVE_INFINITY },
    },
  });
  if (cachedCounts) {
    queryClient.setQueryData(['sync-status', 'outbox-counts'], cachedCounts);
  }
  const result = await render(
    <QueryClientProvider client={queryClient}>
      <SyncStatusProvider {...options}>
        <SyncStatusButton />
      </SyncStatusProvider>
    </QueryClientProvider>,
  );
  activeTestTrees.push(async () => {
    await result.unmount();
    queryClient.clear();
  });
  return result;
}

async function createDb(): Promise<TestDatabase> {
  const db = createTestDatabase();
  await applyLocalSchema(db);

  return db;
}

async function insertStorageLocation(db: SqlDatabase, id: string) {
  await db.runAsync(
    'insert into storage_locations (id, household_id, name, kind, updated_at) values (?, ?, ?, ?, ?)',
    [id, 'hh-1', 'Kühlschrank', 'fridge', 1000],
  );
}

describe('SyncStatusButton', () => {
  let db: TestDatabase;

  beforeEach(async () => {
    mockSync.mockReset();
    db = await createDb();
  });

  afterEach(async () => {
    // Erst den Observer unmounten, dann den Query-Cache leeren. Andersherum
    // kann der noch aktive Observer seinen Refetch-Timer sofort neu anlegen.
    for (const dispose of activeTestTrees) {
      await dispose();
    }
    activeTestTrees = [];

    db.close();
    await act(() => {
      onlineManager.setOnline(true);
    });
  });

  it('rendert nichts, wenn online und nichts aussteht', async () => {
    await renderControl({ getDb: async () => db });

    expect(screen.queryByRole('button')).toBeNull();
    expect(screen.queryByRole('image')).toBeNull();
    expect(screen.queryByRole('progressbar')).toBeNull();
  });

  it('zeigt den Offline-Zustand, wenn der echte onlineManager offline meldet', async () => {
    await act(() => {
      onlineManager.setOnline(false);
    });

    await renderControl({ getDb: async () => db });

    expect(await screen.findByRole('image', { name: 'Offline' })).toBeOnTheScreen();
    expect(screen.queryByRole('button')).toBeNull();
    await act(() => onlineManager.setOnline(true));
    expect(screen.queryByRole('image')).toBeNull();
  });

  it('bleibt ohne Session auch offline verborgen und greift nicht auf die DB zu', async () => {
    await act(() => {
      onlineManager.setOnline(false);
    });
    const getDb = jest.fn(async () => db);

    await renderControl({ getDb, enabled: false }, { pending: 4, failed: 2 });

    expect(screen.queryByRole('image')).toBeNull();
    expect(screen.queryByRole('button')).toBeNull();
    expect(getDb).not.toHaveBeenCalled();
  });

  it('bleibt unsichtbar nach einem lokalen Schreibvorgang, solange online und nichts fehlschlaegt', async () => {
    // Local-First: ein Schreibvorgang, der (noch) nicht gepusht ist, aber
    // online passiert, ist fuer den Nutzer kein Grund zur Unterbrechung —
    // anders als vorher gibt es hier keine "Synchronisiere …"-Anzeige mehr
    // (siehe sync-status.ts).
    await renderControl({ getDb: async () => db });

    await act(async () => {
      await enqueueMutation(db, {
        entity: 'storage_locations',
        entityId: 'loc-1',
        op: 'insert',
        payload: { id: 'loc-1', household_id: 'hh-1', name: 'Kühlschrank', kind: 'fridge' },
        applyLocally: (txn) => insertStorageLocation(txn, 'loc-1'),
      });
    });

    expect(screen.queryByRole('button')).toBeNull();
    expect(screen.queryByRole('progressbar')).toBeNull();

    const due = await loadDueOutboxEntries(db, Date.now());
    expect(due).toHaveLength(1);
  });

  async function addFailedChange(id: string) {
    await enqueueMutation(db, {
      entity: 'storage_locations',
      entityId: id,
      op: 'insert',
      payload: { id, household_id: 'hh-1', name: 'Gefrierfach', kind: 'freezer' },
      applyLocally: (txn) => insertStorageLocation(txn, id),
    });
    const [entry] = await loadDueOutboxEntries(db, 0);
    await recordOutboxOutcome(db, [entry.id], {
      attempts: MAX_ATTEMPTS,
      lastError: 'RLS-Verstoss',
      kind: 'permanent',
      nextAttemptAtMs: Number.MAX_SAFE_INTEGER,
    });
    return entry.id;
  }

  it('startet den Versuch direkt und zeigt nur bis zum Abschluss den Ladeindikator', async () => {
    const id = await addFailedChange('loc-3');
    let finish!: () => void;
    const pending = new Promise<void>((resolve) => {
      finish = resolve;
    });
    mockSync.mockReturnValueOnce(pending);
    await renderControl({ getDb: async () => db });
    const retry = await screen.findByRole('button', {
      name: 'Eine Änderung erneut synchronisieren',
    });
    expect(mockSync).not.toHaveBeenCalled();
    await fireEvent.press(retry);
    expect(
      await screen.findByRole('progressbar', { name: 'Synchronisierung läuft' }),
    ).toBeOnTheScreen();
    expect(screen.queryByRole('button')).toBeNull();
    expect(mockSync).toHaveBeenCalledWith(['hh-1'], true, expect.any(QueryClient));
    expect(mockSync).toHaveBeenCalledTimes(1);

    await act(async () => {
      await deleteOutboxEntries(db, [id], 'pushed');
      finish();
    });
    await waitFor(() => expect(screen.queryByRole('progressbar')).toBeNull());
    expect(screen.queryByRole('button')).toBeNull();
  });

  it('bietet die Wolke nach einem fehlgeschlagenen Versuch erneut an', async () => {
    mockSync.mockRejectedValueOnce(new Error('offline'));
    await addFailedChange('loc-2');
    await addFailedChange('loc-3');
    await renderControl({ getDb: async () => db });
    const button = await screen.findByRole('button', {
      name: '2 Änderungen erneut synchronisieren',
    });
    await fireEvent.press(button);
    await waitFor(() => expect(mockSync).toHaveBeenCalledTimes(1));
    expect(
      await screen.findByRole('button', { name: '2 Änderungen erneut synchronisieren' }),
    ).toBeOnTheScreen();
  });

  it('registriert den Provider nur einmal am Outbox-Status', async () => {
    const onOutboxChanged = jest.spyOn(outbox, 'onOutboxChanged');

    await renderControl({ getDb: async () => db });

    expect(onOutboxChanged).toHaveBeenCalledTimes(1);
    onOutboxChanged.mockRestore();
  });
});
