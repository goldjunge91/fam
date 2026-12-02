import {
  classifyInventoryTransaction,
  createInventoryConsumeEvidence,
  createInventoryConsumeIds,
  isInventoryConsumeCompletion,
} from './consume-contract';

describe('Inventory-Consume-Vertrag', () => {
  it('erzeugt die beiden stabilen IDs vor dem fachlichen Commit', () => {
    const generated: string[] = [];
    const ids = createInventoryConsumeIds(() => {
      const id = `id-${generated.length + 1}`;
      generated.push(id);
      return id;
    });

    expect(ids).toEqual({ operationId: 'id-1', consumeOperationId: 'id-2' });
    expect(generated).toEqual(['id-1', 'id-2']);
  });

  it('aktiviert nur einen positiven, committeden Consume oder dessen Redo', () => {
    const base = {
      type: 'out',
      reason: 'consume',
      quantity: 1_000,
      consumeOperationId: 'consume-1',
      committed: true,
    } as const;

    expect(isInventoryConsumeCompletion({ ...base, consumeAction: 'consume' })).toBe(true);
    expect(isInventoryConsumeCompletion({ ...base, consumeAction: 'redo' })).toBe(true);
    expect(isInventoryConsumeCompletion({ ...base, quantity: 0 })).toBe(false);
    expect(isInventoryConsumeCompletion({ ...base, committed: false })).toBe(false);
    expect(isInventoryConsumeCompletion({ ...base, reason: null })).toBe(false);
    expect(isInventoryConsumeCompletion({ ...base, consumeAction: 'undo', type: 'in' })).toBe(
      false,
    );
  });

  it.each([
    ['delete', { type: 'out', reason: 'delete', quantity: 1_000 }],
    ['waste', { type: 'waste', reason: 'spoiled', quantity: 1_000 }],
    ['move-out', { type: 'out', reason: null, quantity: 1_000, operationId: 'move-1' }],
    ['open', { type: 'open', reason: null, quantity: 1_000 }],
    ['inbound', { type: 'in', reason: null, quantity: 1_000 }],
    ['correction', { type: 'out', reason: 'correction', quantity: 1_000 }],
    ['generic-out', { type: 'out', reason: null, quantity: 1_000 }],
  ] as const)('klassifiziert %s als Nichtabschluss', (_, input) => {
    expect(isInventoryConsumeCompletion({ ...input, committed: true })).toBe(false);
  });

  it('bewahrt die Consume-Quelle für Consume und Redo, aber nicht für Undo', () => {
    const consumed = createInventoryConsumeEvidence({
      operationId: 'operation-1',
      consumeOperationId: 'consume-1',
      itemId: 'item-1',
      householdId: 'household-1',
      type: 'out',
      reason: 'consume',
      quantity: 1_000,
      consumeAction: 'consume',
      committed: true,
    });
    const restored = createInventoryConsumeEvidence({
      operationId: 'operation-3',
      consumeOperationId: 'consume-1',
      itemId: 'item-1',
      householdId: 'household-1',
      type: 'out',
      reason: 'consume',
      quantity: 1_000,
      consumeAction: 'redo',
      committed: true,
    });
    const undone = createInventoryConsumeEvidence({
      operationId: 'operation-2',
      consumeOperationId: 'consume-1',
      itemId: 'item-1',
      householdId: 'household-1',
      type: 'in',
      reason: null,
      quantity: 1_000,
      consumeAction: 'undo',
      committed: true,
    });

    expect(consumed).toEqual(
      expect.objectContaining({
        sourceType: 'inventory_consumed',
        sourceCompletionId: 'consume-1',
        sourceAction: 'complete',
      }),
    );
    expect(restored).toEqual(expect.objectContaining({ sourceAction: 'restore' }));
    expect(undone).toBeNull();
    expect(restored?.sourceCompletionId).toBe(consumed?.sourceCompletionId);
    expect(restored?.operationId).not.toBe(consumed?.operationId);
  });

  it('ordnet Delete, Waste, Move, Open, Inbound und Korrektur getrennt ein', () => {
    expect(classifyInventoryTransaction({ type: 'out', reason: 'delete' })).toBe('delete');
    expect(classifyInventoryTransaction({ type: 'waste', reason: 'spoiled' })).toBe('waste');
    expect(classifyInventoryTransaction({ type: 'out', reason: null, operationId: 'move-1' })).toBe(
      'move',
    );
    expect(classifyInventoryTransaction({ type: 'open', reason: null })).toBe('open');
    expect(classifyInventoryTransaction({ type: 'in', reason: null })).toBe('inbound');
    expect(classifyInventoryTransaction({ type: 'out', reason: 'correction' })).toBe('correction');
  });

  it('bewahrt Consume- und Operation-ID bei Retries und geräteübergreifender Wiederholung', () => {
    const generated = ['operation-retry-1', 'consume-retry-1'];
    let index = 0;
    const ids = createInventoryConsumeIds(() => generated[index++]);
    const completion = {
      operationId: ids.operationId,
      consumeOperationId: ids.consumeOperationId,
      itemId: 'item-1',
      householdId: 'household-1',
      type: 'out',
      reason: 'consume',
      quantity: 1_000,
      consumeAction: 'consume' as const,
      committed: true,
    };

    const first = createInventoryConsumeEvidence(completion);
    const retry = createInventoryConsumeEvidence({ ...completion });
    const concurrentDevice = createInventoryConsumeEvidence({ ...completion });

    expect(retry).toEqual(first);
    expect(concurrentDevice).toEqual(first);
    expect(first).toEqual(
      expect.objectContaining({
        sourceType: 'inventory_consumed',
        sourceCompletionId: ids.consumeOperationId,
        operationId: ids.operationId,
      }),
    );
  });

  it('verwirft Consume-Evidence mit gleichen oder leeren IDs', () => {
    const base = {
      operationId: 'operation-1',
      consumeOperationId: 'consume-1',
      itemId: 'item-1',
      householdId: 'household-1',
      type: 'out',
      reason: 'consume',
      quantity: 1_000,
      consumeAction: 'consume' as const,
      committed: true,
    };

    expect(
      createInventoryConsumeEvidence({
        ...base,
        operationId: 'same-id',
        consumeOperationId: 'same-id',
      }),
    ).toBeNull();
    expect(createInventoryConsumeEvidence({ ...base, consumeOperationId: '   ' })).toBeNull();
  });

  it('traegt expiry_date im Payload und qualifiziert rescued nur bis 3 Tage vor Ablauf', () => {
    const base = {
      operationId: 'operation-1',
      consumeOperationId: 'consume-1',
      itemId: 'item-1',
      householdId: 'household-1',
      type: 'out',
      reason: 'consume',
      quantity: 1_000,
      consumeAction: 'consume' as const,
      committed: true,
      occurredAt: '2026-11-27T00:00:00.000Z',
    };

    expect(createInventoryConsumeEvidence({ ...base, expiryDate: '2026-11-30' })).toEqual(
      expect.objectContaining({
        payload: { expiry_date: '2026-11-30' },
        rescued: true,
      }),
    );
    expect(createInventoryConsumeEvidence({ ...base, expiryDate: '2026-12-04' })).toEqual(
      expect.objectContaining({
        payload: { expiry_date: '2026-12-04' },
        rescued: false,
      }),
    );
    expect(createInventoryConsumeEvidence(base)).toEqual(
      expect.objectContaining({
        payload: {},
        rescued: false,
      }),
    );
    expect(createInventoryConsumeEvidence({ ...base, expiryDate: null })).toEqual(
      expect.objectContaining({
        payload: {},
        rescued: false,
      }),
    );
  });
});
