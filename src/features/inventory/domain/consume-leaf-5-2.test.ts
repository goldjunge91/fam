import {
  classifyInventoryTransaction,
  createInventoryConsumeEvidence,
  type InventoryConsumeCompletionInput,
  isInventoryConsumeCompletion,
} from './consume-contract';

const positiveConsume: InventoryConsumeCompletionInput = {
  type: 'out',
  reason: 'consume',
  quantity: 1_250,
  consumeOperationId: 'consume-source-1',
  consumeAction: 'consume',
  committed: true,
};

const evidenceInput = {
  ...positiveConsume,
  operationId: 'operation-1',
  itemId: 'item-1',
  householdId: 'household-1',
};

describe('Inventory Consume leaf 5.2 examples', () => {
  it('accepts a committed positive consume with persisted integer units', () => {
    expect(isInventoryConsumeCompletion(positiveConsume)).toBe(true);
    expect(createInventoryConsumeEvidence(evidenceInput)).toEqual(
      expect.objectContaining({
        sourceType: 'inventory_consumed',
        sourceCompletionId: 'consume-source-1',
        operationId: 'operation-1',
        quantity: 1_250,
        sourceAction: 'complete',
      }),
    );
  });

  it.each([
    ['failed commit', { committed: false }],
    ['zero persisted units', { quantity: 0 }],
    ['negative persisted units', { quantity: -1_250 }],
    ['fractional persisted units', { quantity: 1_250.5 }],
    ['Undo reversal', { type: 'in', reason: null, consumeAction: 'undo' }],
  ] as const)('rejects %s as a source completion', (_, override) => {
    const input = { ...positiveConsume, ...override };
    expect(isInventoryConsumeCompletion(input)).toBe(false);
    expect(createInventoryConsumeEvidence({ ...evidenceInput, ...override })).toBeNull();
  });

  it('keeps one source completion across Redo, retry, and another device', () => {
    const completed = createInventoryConsumeEvidence(evidenceInput);
    const restored = createInventoryConsumeEvidence({
      ...evidenceInput,
      operationId: 'operation-redo-1',
      consumeAction: 'redo',
    });
    const retry = createInventoryConsumeEvidence({ ...evidenceInput });
    const otherDevice = createInventoryConsumeEvidence({ ...evidenceInput });

    expect(restored).toEqual(
      expect.objectContaining({
        sourceCompletionId: 'consume-source-1',
        operationId: 'operation-redo-1',
        sourceAction: 'restore',
        quantity: 1_250,
      }),
    );
    expect(restored?.sourceCompletionId).toBe(completed?.sourceCompletionId);
    expect(restored?.operationId).not.toBe(completed?.operationId);
    expect(retry).toEqual(completed);
    expect(otherDevice).toEqual(completed);
  });

  it.each([
    ['generic out', { type: 'out', reason: null, operationId: null }, 'other'],
    ['Delete', { type: 'out', reason: 'delete', operationId: null }, 'delete'],
    ['Waste', { type: 'waste', reason: 'spoiled', operationId: null }, 'waste'],
    ['Move', { type: 'out', reason: null, operationId: 'move-1' }, 'move'],
    ['Open', { type: 'open', reason: null, operationId: null }, 'open'],
    ['Inbound', { type: 'in', reason: null, operationId: null }, 'inbound'],
    ['Correction', { type: 'out', reason: 'correction', operationId: null }, 'correction'],
    ['Move in-leg', { type: 'in', reason: null, operationId: 'move-1' }, 'move'],
  ] as const)('rejects %s as a qualifying source', (_, transaction, classification) => {
    expect(classifyInventoryTransaction(transaction)).toBe(classification);
    expect(
      createInventoryConsumeEvidence({
        ...evidenceInput,
        ...transaction,
        consumeOperationId: null,
        consumeAction: null,
      }),
    ).toBeNull();
  });

  // Persisted corrections from correct_fridge_item_quantity carry reason null
  // and a notes marker in both directions, so they share the Move-leg shape
  // at this seam and never qualify as a consume source.
  it.each([
    ['correction down', { type: 'out', reason: null, operationId: 'correction-operation-1' }],
    ['correction up', { type: 'in', reason: null, operationId: 'correction-operation-1' }],
  ] as const)('rejects the persisted manual %s shape', (_, transaction) => {
    const input = { ...positiveConsume, ...transaction, consumeOperationId: null };
    expect(isInventoryConsumeCompletion(input)).toBe(false);
    expect(
      createInventoryConsumeEvidence({
        ...evidenceInput,
        ...transaction,
        consumeOperationId: null,
        consumeAction: null,
      }),
    ).toBeNull();
  });
});
