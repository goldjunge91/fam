import { act, renderHook } from '@testing-library/react-native';

const mockStorage = {
  getString: jest.fn((_key: string): string | undefined => undefined),
  set: jest.fn((_key: string, _value: string): void => undefined),
  remove: jest.fn((_key: string): void => undefined),
  addOnValueChangedListener: jest.fn((_listener: (key: string) => void) => ({ remove: jest.fn() })),
};

jest.mock('@/lib/storage/local-device-storage', () => ({
  getDeviceStorage: () => mockStorage,
}));

import { clearLegacyStreakMarker, LEGACY_STREAK_KEY } from './domain/legacy';
import { getStreak, recordActivity, useStreak } from './streak';

jest.mock('@/lib/db/outbox', () => ({
  enqueueMutationsInExclusiveTransaction: jest.fn(async (_db: unknown, task: () => unknown) =>
    task(),
  ),
}));

describe('streak', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockStorage.getString.mockReturnValue(undefined);
    jest.useFakeTimers();
    jest.setSystemTime(new Date('2026-09-04T12:00:00+02:00'));
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  it('starts empty when no activity has been recorded', () => {
    expect(getStreak()).toEqual({ count: 0, best: 0, activeToday: false });
  });

  it('records the first activity and persists the streak', () => {
    expect(recordActivity()).toEqual({ count: 1, increased: true, milestone: false });
    expect(mockStorage.set).toHaveBeenCalledWith(
      'srf:cook-streak',
      JSON.stringify({ count: 1, lastDate: '2026-09-04', best: 1 }),
    );
  });

  it('does not count multiple activities on the same day twice', () => {
    mockStorage.getString.mockReturnValue(
      JSON.stringify({ count: 3, lastDate: '2026-09-04', best: 3 }),
    );

    expect(recordActivity()).toEqual({ count: 3, increased: false, milestone: false });
    expect(mockStorage.set).not.toHaveBeenCalled();
  });

  it('continues on the next day and recognizes milestones', () => {
    mockStorage.getString.mockReturnValue(
      JSON.stringify({ count: 2, lastDate: '2026-09-03', best: 2 }),
    );

    expect(recordActivity()).toEqual({ count: 3, increased: true, milestone: true });
  });

  it('resets after a gap while preserving the best streak', () => {
    mockStorage.getString.mockReturnValue(
      JSON.stringify({ count: 7, lastDate: '2026-09-01', best: 7 }),
    );

    expect(recordActivity()).toEqual({ count: 1, increased: true, milestone: false });
    expect(mockStorage.set).toHaveBeenCalledWith(
      'srf:cook-streak',
      JSON.stringify({ count: 1, lastDate: '2026-09-04', best: 7 }),
    );
  });

  it('does not treat a future-dated activity as an active streak', () => {
    mockStorage.getString.mockReturnValue(
      JSON.stringify({ count: 4, lastDate: '2026-09-05', best: 4 }),
    );

    expect(getStreak()).toEqual({ count: 0, best: 4, activeToday: false });
  });

  it('uses the reactive storage listener and seals its view after migration', async () => {
    let stored = JSON.stringify({ count: 2, lastDate: '2026-09-04', best: 4 });
    let onValueChanged: (key: string) => void = () => undefined;
    const remove = jest.fn();
    mockStorage.getString.mockImplementation((key: string) =>
      key === 'srf:cook-streak-decided' ? undefined : stored,
    );
    mockStorage.addOnValueChangedListener.mockImplementation((listener: (key: string) => void) => {
      onValueChanged = listener;
      return { remove };
    });

    const hook = await renderHook(() => useStreak());
    expect(hook.result.current).toEqual({ count: 2, best: 4, activeToday: true });

    stored = JSON.stringify({ count: 1, lastDate: '2026-09-03', best: 4 });
    await act(async () => onValueChanged('srf:cook-streak'));
    expect(hook.result.current).toEqual({ count: 1, best: 4, activeToday: false });

    mockStorage.getString.mockImplementation((key: string) =>
      key === 'srf:cook-streak-decided' ? '1' : stored,
    );
    await act(async () => onValueChanged('srf:cook-streak-decided'));
    expect(hook.result.current).toEqual({ count: 0, best: 0, activeToday: false });
    hook.unmount();
    expect(remove).toHaveBeenCalled();
  });

  it('ignores malformed storage and storage read or write failures', () => {
    mockStorage.getString.mockReturnValue('{malformed');
    expect(getStreak()).toEqual({ count: 0, best: 0, activeToday: false });

    mockStorage.getString.mockImplementation(() => {
      throw new Error('device storage unavailable');
    });
    expect(getStreak()).toEqual({ count: 0, best: 0, activeToday: false });

    mockStorage.getString.mockReturnValue(undefined);
    mockStorage.set.mockImplementation(() => {
      throw new Error('device storage unavailable');
    });
    expect(recordActivity()).toEqual({ count: 1, increased: true, milestone: false });
  });

  it('versiegelt Lese- und Schreibpfad nach der Migration Decision', () => {
    mockStorage.getString.mockImplementation((key: string) =>
      key === 'srf:cook-streak-decided'
        ? '1'
        : JSON.stringify({ count: 5, lastDate: '2026-09-04', best: 5 }),
    );

    expect(getStreak()).toEqual({ count: 0, best: 0, activeToday: false });
    expect(recordActivity()).toEqual({ count: 0, increased: false, milestone: false });
    expect(mockStorage.set).not.toHaveBeenCalled();
  });

  it('markiert die Entscheidung beim Enqueue und behaelt die Versiegelung nach dem Confirm-Clear', async () => {
    const { enqueueLegacyMigrationDecision } =
      require('@/lib/sync/gamification-outbox') as typeof import('@/lib/sync/gamification-outbox');
    const stored = new Map<string, string>();
    stored.set(LEGACY_STREAK_KEY, JSON.stringify({ count: 5, lastDate: '2026-09-04', best: 5 }));
    mockStorage.getString.mockImplementation((key: string) => stored.get(key));
    mockStorage.set.mockImplementation((key: string, value: string) => {
      stored.set(key, value);
    });
    mockStorage.remove = jest.fn((key: string) => {
      stored.delete(key);
    });

    // Vor der Entscheidung liest das Dashboard den Legacy-Wert.
    expect(getStreak()).toEqual({ count: 5, best: 5, activeToday: true });

    await enqueueLegacyMigrationDecision({} as never, {
      operationId: 'op-1',
      decision: 'import',
      snapshot: { count: 5, best: 5, lastDate: '2026-09-03' },
    });

    // Ab der Entscheidung ist der Legacy-Pfad versiegelt (Grok-Review #6).
    expect(stored.get('srf:cook-streak-decided')).toBe('1');
    expect(getStreak()).toEqual({ count: 0, best: 0, activeToday: false });
    expect(recordActivity()).toEqual({ count: 0, increased: false, milestone: false });

    // Der Confirm-Clear loescht nur den Wert — die Versiegelung bleibt.
    clearLegacyStreakMarker();
    expect(stored.has(LEGACY_STREAK_KEY)).toBe(false);
    expect(stored.get('srf:cook-streak-decided')).toBe('1');
    expect(getStreak()).toEqual({ count: 0, best: 0, activeToday: false });
  });
});
