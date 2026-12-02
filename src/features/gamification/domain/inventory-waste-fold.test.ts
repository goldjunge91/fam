import { foldInventoryWasteSources } from './inventory-waste-fold';

const householdId = 'household-1';

function row(
  id: string,
  overrides: Partial<{
    type: string;
    reason: string | null;
    undone: boolean;
    reversalOf: string | null;
    occurredAt: string;
    householdId: string;
  }> = {},
) {
  return {
    id,
    householdId,
    type: 'waste',
    reason: 'expired',
    occurredAt: '2026-11-24T12:00:00.000Z',
    ...overrides,
  };
}

describe('inventory waste fold', () => {
  it('counts expired, spoiled, and other waste and ignores other ledger rows', () => {
    const fold = foldInventoryWasteSources([
      row('waste-expired', { reason: 'expired', occurredAt: '2026-11-24T12:00:00.000Z' }),
      row('waste-spoiled', { reason: 'spoiled', occurredAt: '2026-11-24T13:00:00.000Z' }),
      row('waste-other', { reason: 'other', occurredAt: '2026-11-24T14:00:00.000Z' }),
      row('consume', { type: 'out', reason: 'consume' }),
      row('delete', { type: 'out', reason: 'delete' }),
      row('open', { type: 'open', reason: null }),
    ]);

    expect(fold.activeCount).toBe(3);
    expect(fold.reversedCount).toBe(0);
    expect(fold.emissions.map((emission) => emission.sourceCompletionId)).toEqual([
      'waste-expired',
      'waste-spoiled',
      'waste-other',
    ]);
    expect(fold.emissions.every((emission) => emission.sourceType === 'inventory_wasted')).toBe(
      true,
    );
  });

  it('marks a waste row reversed when it is undone or has a counter-entry', () => {
    const fold = foldInventoryWasteSources([
      row('waste-active', { reason: 'expired' }),
      row('waste-undone', { reason: 'spoiled', undone: true, occurredAt: '2026-11-24T13:00:00Z' }),
      row('waste-reversed', { reason: 'other', occurredAt: '2026-11-24T14:00:00.000Z' }),
      row('reversal', {
        type: 'in',
        reason: null,
        reversalOf: 'waste-reversed',
        occurredAt: '2026-11-24T15:00:00.000Z',
      }),
    ]);

    expect(fold.activeCount).toBe(1);
    expect(fold.reversedCount).toBe(2);
    expect(fold.emissions.map((emission) => [emission.sourceCompletionId, emission.state])).toEqual(
      [
        ['waste-active', 'active'],
        ['waste-undone', 'reversed'],
        ['waste-reversed', 'reversed'],
      ],
    );
  });

  it('drops malformed rows instead of failing the fold', () => {
    const fold = foldInventoryWasteSources([
      row('missing-reason', { reason: null }),
      row('unknown-reason', { reason: 'consume' }),
      row('bad-time', { occurredAt: 'gestern' }),
      row('', { reason: 'expired' }),
      row('fine', { reason: 'expired', occurredAt: '2026-11-24T12:00:00.123987Z' }),
    ]);

    expect(fold.activeCount).toBe(1);
    expect(fold.reversedCount).toBe(0);
    expect(fold.emissions).toEqual([
      expect.objectContaining({
        sourceCompletionId: 'fine',
        occurredAt: '2026-11-24T12:00:00.123Z',
        state: 'active',
      }),
    ]);
  });
});
