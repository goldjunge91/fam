import { QueryClient } from '@tanstack/react-query';
import type { Household } from '@/features/household/api';
import { householdsQueryKey } from '@/features/household/query-keys';
import { getActiveDatabaseAccount, getDatabase } from '@/lib/db/local-client';
import { triggerHouseholdsPull } from '@/lib/sync/household-bootstrap-sync';
import type { PullOutcome } from '@/lib/sync/pull';
import { pollHouseholdUntilEntitlementActive } from './household-entitlement-sync';

jest.mock('@/lib/db/local-client', () => ({
  getActiveDatabaseAccount: jest.fn(),
  getDatabase: jest.fn(),
}));

const mockRead = jest.fn();
const mockFilter = jest.fn().mockReturnThis();
jest.mock('@/lib/backend/supabase/remote-client', () => ({
  getSupabase: () => ({
    from: () => ({
      select: jest.fn().mockReturnThis(),
      eq: mockFilter,
      setHeader: jest.fn().mockReturnThis(),
      abortSignal: jest.fn().mockReturnThis(),
      maybeSingle: mockRead,
    }),
  }),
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
    jest.mocked(getActiveDatabaseAccount).mockReturnValue({ userId: 'user-1', generation: 1 });
    mockGetAllAsync = jest.fn();
    (getDatabase as jest.Mock).mockResolvedValue({
      getAllAsync: mockGetAllAsync,
    });
    (triggerHouseholdsPull as jest.Mock).mockResolvedValue(successfulPull);
  });

  describe('verspätete Haushaltsfreigabe nach dem Store-Dialog', () => {
    const household: Household = {
      id: 'hh-1',
      name: 'Test',
      created_by: 'user-1',
      created_at: null,
      plus_active: false,
      plus_expires_at: null,
      plus_updated_at: null,
      ai_active: false,
      ai_expires_at: null,
      ai_updated_at: null,
      ai_subscriber_id: null,
    };
    const other = { ...household, id: 'hh-2' };
    const key = householdsQueryKey('user-1');
    const queryClient = new QueryClient({ defaultOptions: { queries: { gcTime: Infinity } } });
    const options = {
      userId: 'user-1',
      activeHouseholdId: household.id,
      queryClient,
      initialDelayMs: 0,
      maxWaitMs: 100,
      pollIntervalMs: 200,
    };
    beforeEach(() => {
      mockRead.mockReset();
      queryClient.clear();
      queryClient.setQueryData(key, [other, household]);
      mockGetAllAsync.mockResolvedValue([{ id: 'hh-1', plus_active: 0, ai_active: 0 }]);
    });

    it.each(['plus', 'ai'] as const)(
      'zeigt %s trotz veraltetem Spiegel direkt im richtigen Haushalt',
      async (tier) => {
        const active =
          tier === 'plus'
            ? { plus_active: true, plus_expires_at: '2099-01-01T00:00:00Z' }
            : { ai_active: true, ai_subscriber_id: 'user-1' };
        mockRead.mockResolvedValueOnce({
          data: {
            ...household,
            ...active,
            name: 'Server',
            [tier === 'plus' ? 'ai_active' : 'plus_active']: true,
          },
          error: null,
        });
        await expect(pollHouseholdUntilEntitlementActive({ ...options, tier })).resolves.toBe(true);
        expect(mockFilter).toHaveBeenCalledWith('id', 'hh-1');
        expect(queryClient.getQueryData(key)).toEqual([other, { ...household, ...active }]);
      },
    );

    it('bestätigt beim erneuten Versuch erst die neue Serverfreigabe', async () => {
      jest.mocked(triggerHouseholdsPull).mockResolvedValue(null);
      mockRead
        .mockResolvedValueOnce({ data: household, error: null })
        .mockResolvedValueOnce({ data: { ...household, plus_active: true }, error: null });
      const retry = () => pollHouseholdUntilEntitlementActive({ ...options, tier: 'plus' });
      await expect(retry()).resolves.toBe(false);
      await expect(retry()).resolves.toBe(true);
      expect(queryClient.getQueryData(key)).toEqual([other, { ...household, plus_active: true }]);
    });

    it.each([
      { data: null, error: { message: 'unavailable' } },
      { data: null, error: null },
      { data: { ...other, plus_active: true }, error: null },
      {
        data: { ...household, plus_active: true, plus_expires_at: '2020-01-01T00:00:00Z' },
        error: null,
      },
    ])('übernimmt keine fremde, fehlende oder abgelaufene Freigabe %#', async (response) => {
      mockRead.mockResolvedValueOnce(response);
      await expect(pollHouseholdUntilEntitlementActive({ ...options, tier: 'plus' })).resolves.toBe(
        false,
      );
      expect(queryClient.getQueryData(key)).toEqual([other, household]);
    });

    it('bestätigt keinen neuen Kauf anhand eines abgelaufenen lokalen Rechts', async () => {
      mockGetAllAsync.mockResolvedValueOnce([
        { id: household.id, plus_active: 1, plus_expires_at: '2020-01-01T00:00:00Z' },
      ]);
      mockRead.mockResolvedValueOnce({ data: household, error: null });
      await expect(pollHouseholdUntilEntitlementActive({ ...options, tier: 'plus' })).resolves.toBe(
        false,
      );
      expect(mockRead).toHaveBeenCalledTimes(1);
    });

    it('verwirft das lokale Ergebnis nach erneutem Anmelden desselben Kontos', async () => {
      mockGetAllAsync.mockImplementationOnce(async () => {
        jest.mocked(getActiveDatabaseAccount).mockReturnValue({ userId: 'user-1', generation: 2 });
        return [{ id: household.id, ai_active: 1, ai_expires_at: null }];
      });
      await expect(
        pollHouseholdUntilEntitlementActive({ ...options, tier: 'ai' }),
      ).resolves.toBeNull();
      expect(mockRead).not.toHaveBeenCalled();
    });

    it('ignoriert die Antwort nach einem Kontowechsel', async () => {
      mockRead.mockImplementationOnce(async () => {
        jest.mocked(getActiveDatabaseAccount).mockReturnValue({ userId: 'user-2', generation: 2 });
        return { data: { ...household, plus_active: true }, error: null };
      });
      await expect(pollHouseholdUntilEntitlementActive({ ...options, tier: 'plus' })).resolves.toBe(
        false,
      );
      expect(queryClient.getQueryData(key)).toEqual([other, household]);
    });

    it('überschreibt keinen neueren Entzug', async () => {
      const revoked = { ...household, plus_updated_at: '2026-12-26T05:00:00Z' };
      queryClient.setQueryData(key, [revoked]);
      mockRead.mockResolvedValueOnce({
        data: { ...household, plus_active: true, plus_updated_at: '2026-12-26T04:00:00Z' },
        error: null,
      });
      await expect(pollHouseholdUntilEntitlementActive({ ...options, tier: 'plus' })).resolves.toBe(
        false,
      );
      expect(queryClient.getQueryData(key)).toEqual([revoked]);
    });

    it('stellt einen während der Abfrage entfernten Haushalt nicht wieder her', async () => {
      mockRead.mockImplementationOnce(async () => {
        queryClient.setQueryData(key, [other]);
        return { data: { ...household, plus_active: true }, error: null };
      });
      await expect(pollHouseholdUntilEntitlementActive({ ...options, tier: 'plus' })).resolves.toBe(
        false,
      );
      expect(queryClient.getQueryData(key)).toEqual([other]);
    });

    it('meldet bei fehlendem Spiegel und Netzfehler keinen Erfolg', async () => {
      jest.mocked(triggerHouseholdsPull).mockResolvedValue(null);
      mockRead.mockRejectedValueOnce(new Error('offline'));
      await expect(
        pollHouseholdUntilEntitlementActive({ ...options, tier: 'ai' }),
      ).resolves.toBeNull();
      expect(queryClient.getQueryData(key)).toEqual([other, household]);
    });

    it('wählt bei fehlendem Ziel keinen anderen Haushalt aus', async () => {
      mockGetAllAsync.mockResolvedValue([{ id: 'hh-2', plus_active: 1 }]);
      await expect(
        pollHouseholdUntilEntitlementActive({ ...options, tier: 'plus', activeHouseholdId: null }),
      ).resolves.toBeNull();
      expect(mockRead).not.toHaveBeenCalled();
    });
  });

  it('gibt null zurück, wenn keine userId angegeben ist', async () => {
    const result = await pollHouseholdUntilEntitlementActive({
      tier: 'plus',
      userId: '',
    });
    expect(result).toBeNull();
  });

  it('erkennt Plus-Aktivierung auf dem Zielhaushalt und beendet das Polling', async () => {
    mockGetAllAsync.mockResolvedValueOnce([
      { id: 'hh-1', plus_expires_at: null, ai_expires_at: null, plus_active: 1, ai_active: 0 },
    ]);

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
    mockGetAllAsync.mockResolvedValueOnce([
      { id: 'hh-1', plus_expires_at: null, ai_expires_at: null, plus_active: 0, ai_active: 1 },
    ]);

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
      .mockResolvedValueOnce([
        { id: 'hh-1', plus_expires_at: null, ai_expires_at: null, plus_active: 1, ai_active: 0 },
      ]);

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
