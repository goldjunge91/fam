import {
  createShoppingRunIdentity,
  createShoppingRunSourceCommand,
  isQualifyingShoppingRun,
} from './shopping-run';

describe('Shopping-Run-Domain', () => {
  const base = {
    householdId: 'household-1',
    shoppingRunId: 'run-1',
    operationId: 'operation-1',
    occurredAt: '2026-11-04T10:00:00.000Z',
    domainDay: '2026-11-04',
    evidenceIds: ['evidence-1'],
    transferLegIds: ['transaction-1'],
    inventoryItemIds: ['inventory-1'],
  } as const;

  it('creates the run identity before the first transfer attempt', () => {
    const identity = createShoppingRunIdentity(() => 'generated-id');

    expect(identity).toEqual({ shoppingRunId: 'generated-id', operationId: 'generated-id' });
  });

  it('creates one source command for a non-empty atomic transfer', () => {
    const command = createShoppingRunSourceCommand({
      ...base,
      action: 'complete',
      currentState: 'absent',
    });

    expect(command.source.sourceType).toBe('shopping_run_completed');
    expect(command.source.sourceCompletionId).toBe('run-1');
    expect(command.source.logicalSourceKey).toBe(
      'household:household-1:shopping_run_completed:run-1',
    );
    expect(command.payload).toEqual({
      evidenceIds: ['evidence-1'],
      inventoryItemIds: ['inventory-1'],
      shoppingRunId: 'run-1',
      transferLegIds: ['transaction-1'],
    });
  });

  it('keeps the same logical source across reversal and restoration', () => {
    const reversed = createShoppingRunSourceCommand({
      ...base,
      action: 'reverse',
      currentState: 'active',
      operationId: 'operation-2',
    });
    const restored = createShoppingRunSourceCommand({
      ...base,
      action: 'restore',
      currentState: 'reversed',
      operationId: 'operation-3',
    });

    expect(reversed.source.logicalSourceKey).toBe(restored.source.logicalSourceKey);
    expect(reversed.operationId).not.toBe(restored.operationId);
  });

  it('rejects duplicate transfer identifiers in one Source command', () => {
    expect(() =>
      createShoppingRunSourceCommand({
        ...base,
        action: 'complete',
        currentState: 'absent',
        evidenceIds: ['evidence-1', 'evidence-2'],
        transferLegIds: ['transaction-1', 'transaction-1'],
        inventoryItemIds: ['inventory-1', 'inventory-2'],
      }),
    ).toThrow('doppelten IDs');
  });

  it('rejects empty or item-less runs as non-completions', () => {
    expect(isQualifyingShoppingRun({ evidenceCount: 0, inventoryItemCount: 0 })).toBe(false);
    expect(isQualifyingShoppingRun({ evidenceCount: 1, inventoryItemCount: 0 })).toBe(false);
    expect(isQualifyingShoppingRun({ evidenceCount: 0, inventoryItemCount: 1 })).toBe(false);
    expect(isQualifyingShoppingRun({ evidenceCount: 1, inventoryItemCount: 1 })).toBe(true);
  });
});
