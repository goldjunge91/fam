import { getDatabase } from '@/lib/db/local-client';
import { triggerHouseholdsPull } from '@/lib/sync/household-bootstrap-sync';
import type { PullOutcome } from '@/lib/sync/pull';
import { pollHouseholdUntilEntitlementActive } from './household-entitlement-sync';

jest.mock('@/lib/db/local-client', () => ({
  getDatabase: jest.fn(),
}));

jest.mock('@/lib/sync/household-bootstrap-sync', () => ({
  triggerHouseholdsPull: jest.fn(),
}));

describe('pollHouseholdUntilEntitlementActive', () => {
  let mockGetAllAsync: jest.Mock;
  const successfulPull: PullOutcome[] = [
    { entity: 'households', pagesFetched: 1, rowsWritten: 0, rowsSkippedAsLocalWins: 0 },
  ];

  beforeEach(() => {
    jest.clearAllMocks();
    mockGetAllAsync = jest.fn();
    (getDatabase as jest.Mock).mockResolvedValue({
      getAllAsync: mockGetAllAsync,
    });
    (triggerHouseholdsPull as jest.Mock).mockResolvedValue(successfulPull);
  });

  it('gibt null zurück, wenn keine userId angegeben ist', async () => {
    const result = await pollHouseholdUntilEntitlementActive({
      tier: 'plus',
      userId: '',
    });
    expect(result).toBeNull();
  });

  it('erkennt Plus-Aktivierung auf dem Zielhaushalt und beendet das Polling', async () => {
    mockGetAllAsync.mockResolvedValueOnce([{ id: 'hh-1', plus_active: 1, ai_active: 0 }]);

    const result = await pollHouseholdUntilEntitlementActive({
      tier: 'plus',
      userId: 'user-1',
      activeHouseholdId: 'hh-1',
      initialDelayMs: 0,
      maxWaitMs: 2000,
    });

    expect(result).toBe(true);
    expect(triggerHouseholdsPull).toHaveBeenCalledTimes(1);
  });

  it('erkennt KI-Aktivierung auf dem Zielhaushalt und beendet das Polling', async () => {
    mockGetAllAsync.mockResolvedValueOnce([{ id: 'hh-1', plus_active: 0, ai_active: 1 }]);

    const result = await pollHouseholdUntilEntitlementActive({
      tier: 'ai',
      userId: 'user-1',
      activeHouseholdId: 'hh-1',
      initialDelayMs: 0,
      maxWaitMs: 2000,
    });

    expect(result).toBe(true);
    expect(triggerHouseholdsPull).toHaveBeenCalledTimes(1);
  });

  it('wiederholt den Abgleich, wenn der Status zunächst inaktiv war, und liefert true sobald aktiv', async () => {
    mockGetAllAsync
      .mockResolvedValueOnce([{ id: 'hh-1', plus_active: 0, ai_active: 0 }])
      .mockResolvedValueOnce([{ id: 'hh-1', plus_active: 1, ai_active: 0 }]);

    const result = await pollHouseholdUntilEntitlementActive({
      tier: 'plus',
      userId: 'user-1',
      activeHouseholdId: 'hh-1',
      initialDelayMs: 0,
      pollIntervalMs: 10,
      maxWaitMs: 2000,
    });

    expect(result).toBe(true);
    expect(triggerHouseholdsPull).toHaveBeenCalledTimes(2);
  });

  it('bricht nach maxWaitMs ab und liefert false, wenn der Status inaktiv bleibt', async () => {
    mockGetAllAsync.mockResolvedValue([{ id: 'hh-1', plus_active: 0, ai_active: 0 }]);

    const result = await pollHouseholdUntilEntitlementActive({
      tier: 'plus',
      userId: 'user-1',
      activeHouseholdId: 'hh-1',
      initialDelayMs: 0,
      pollIntervalMs: 50,
      maxWaitMs: 120,
    });

    expect(result).toBe(false);
  });

  it('meldet bei fehlgeschlagenem Pull keinen veralteten inaktiven Stand', async () => {
    mockGetAllAsync.mockResolvedValue([{ id: 'hh-1', plus_active: 0, ai_active: 0 }]);
    (triggerHouseholdsPull as jest.Mock).mockResolvedValueOnce(null);

    const result = await pollHouseholdUntilEntitlementActive({
      tier: 'ai',
      userId: 'user-1',
      activeHouseholdId: 'hh-1',
      initialDelayMs: 0,
      pollIntervalMs: 50,
      maxWaitMs: 10,
    });

    expect(result).toBeNull();
    expect(mockGetAllAsync).not.toHaveBeenCalled();
  });

  it('meldet bei einem fehlerhaften Pull-Ergebnis den Status als ungeklärt', async () => {
    mockGetAllAsync.mockResolvedValue([{ id: 'hh-1', plus_active: 0, ai_active: 0 }]);
    (triggerHouseholdsPull as jest.Mock).mockResolvedValueOnce([
      {
        entity: 'households',
        pagesFetched: 1,
        rowsWritten: 0,
        rowsSkippedAsLocalWins: 0,
        error: 'database is locked',
      },
    ] satisfies PullOutcome[]);

    const result = await pollHouseholdUntilEntitlementActive({
      tier: 'ai',
      userId: 'user-1',
      activeHouseholdId: 'hh-1',
      initialDelayMs: 0,
      pollIntervalMs: 50,
      maxWaitMs: 10,
    });

    expect(result).toBeNull();
    expect(mockGetAllAsync).not.toHaveBeenCalled();
  });
});
