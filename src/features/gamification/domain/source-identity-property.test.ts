import {
  assertAllowedSourceAction,
  createAcceptedOutcome,
  createGamificationOperation,
  createLogicalSourceKey,
  createSourceReference,
  GAMIFICATION_SOURCE_SCOPE_MATRIX,
  GAMIFICATION_SOURCE_TYPES,
  type GamificationOperation,
  type GamificationSourceAction,
  type GamificationSourceReferenceInput,
  type GamificationSourceState,
  type GamificationSourceType,
  retryGamificationOperation,
} from './source-contract';

const ITERATION_COUNT = 100;

function sourceInputFor(
  sourceType: GamificationSourceType,
  iteration: number,
  completionSuffix = 'primary',
): GamificationSourceReferenceInput {
  const contract = GAMIFICATION_SOURCE_SCOPE_MATRIX[sourceType];
  const idPrefix = contract.scopeType === 'household' ? 'household' : 'account';
  const scopeId = `${idPrefix}-${iteration}`;

  return {
    scopeType: contract.scopeType,
    scopeId,
    ownerType: contract.ownerType,
    ownerId: scopeId,
    sourceType,
    sourceCompletionId: `${sourceType}-completion-${iteration}-${completionSuffix}`,
  };
}

function timestampFor(iteration: number, seconds = 0): string {
  return new Date(Date.UTC(2026, 0, 1 + iteration, 10, 0, seconds)).toISOString();
}

function payloadFor(
  sourceType: GamificationSourceType,
  iteration: number,
  payloadSuffix = 'stable',
): Record<string, unknown> {
  return {
    evidenceId: `${sourceType}-evidence-${iteration}-${payloadSuffix}`,
    amount: (iteration % 5) + 1,
    details: {
      sourceType,
      iteration,
    },
  };
}

function operationFor(input: {
  readonly source: GamificationSourceReferenceInput;
  readonly action: GamificationSourceAction;
  readonly currentState: GamificationSourceState;
  readonly iteration: number;
  readonly phase: string;
  readonly payload: Record<string, unknown>;
}): GamificationOperation {
  return createGamificationOperation({
    action: input.action,
    source: input.source,
    occurredAt: timestampFor(input.iteration),
    domainDay: timestampFor(input.iteration).slice(0, 10),
    createdAt: timestampFor(input.iteration, input.action === 'complete' ? 1 : 2),
    payload: input.payload,
    currentState: input.currentState,
    idFactory: () => `${input.source.sourceType}-operation-${input.iteration}-${input.phase}`,
  });
}

describe('Property 1: source identity and operation idempotency', () => {
  // **Validates: Requirements 1.1–1.7, 1.11–1.13, 2.1–2.16, 3.1–3.17, 4.1–4.17, 5.1–5.18, 6.1–6.19, 7.1–7.23**
  it('preserves source identity, payloads, and accepted effects across retries and counteractions', () => {
    for (const sourceType of GAMIFICATION_SOURCE_TYPES) {
      for (let iteration = 0; iteration < ITERATION_COUNT; iteration += 1) {
        const sourceInput = sourceInputFor(sourceType, iteration);
        const payload = payloadFor(sourceType, iteration);
        const source = createSourceReference(sourceInput);

        const complete = operationFor({
          source: sourceInput,
          action: 'complete',
          currentState: 'absent',
          iteration,
          phase: 'complete',
          payload,
        });
        const completeRetry = retryGamificationOperation(complete, payload);
        const completedOutcome = createAcceptedOutcome(complete, {
          previousState: 'absent',
          sourceRevision: 1,
          acceptedAt: timestampFor(iteration, 10),
        });
        const completedRetryOutcome = createAcceptedOutcome(completeRetry, {
          previousState: 'absent',
          sourceRevision: 1,
          acceptedAt: timestampFor(iteration, 10),
        });

        const reverse = operationFor({
          source: sourceInput,
          action: 'reverse',
          currentState: 'active',
          iteration,
          phase: 'reverse',
          payload,
        });
        const reverseRetry = retryGamificationOperation(reverse, payload);
        const reversedOutcome = createAcceptedOutcome(reverse, {
          previousState: 'active',
          sourceRevision: 2,
          acceptedAt: timestampFor(iteration, 11),
        });
        const reversedRetryOutcome = createAcceptedOutcome(reverseRetry, {
          previousState: 'active',
          sourceRevision: 2,
          acceptedAt: timestampFor(iteration, 11),
        });

        const restore = operationFor({
          source: sourceInput,
          action: 'restore',
          currentState: 'reversed',
          iteration,
          phase: 'restore',
          payload,
        });
        const restoreRetry = retryGamificationOperation(restore, payload);
        const restoredOutcome = createAcceptedOutcome(restore, {
          previousState: 'reversed',
          sourceRevision: 3,
          acceptedAt: timestampFor(iteration, 12),
        });
        const restoredRetryOutcome = createAcceptedOutcome(restoreRetry, {
          previousState: 'reversed',
          sourceRevision: 3,
          acceptedAt: timestampFor(iteration, 12),
        });

        expect(source.sourceType).toBe(sourceType);
        expect(source.logicalSourceKey).toBe(
          `${source.scopeType}:${source.scopeId}:${sourceType}:${source.sourceCompletionId}`,
        );
        expect(Object.isFrozen(source)).toBe(true);
        expect(complete.payload).toEqual(payload);
        expect(reverse.payload).toEqual(payload);
        expect(restore.payload).toEqual(payload);
        expect(Object.isFrozen(complete.payload)).toBe(true);
        expect(completeRetry).toBe(complete);
        expect(reverseRetry).toBe(reverse);
        expect(restoreRetry).toBe(restore);
        expect(completedRetryOutcome).toEqual(completedOutcome);
        expect(reversedRetryOutcome).toEqual(reversedOutcome);
        expect(restoredRetryOutcome).toEqual(restoredOutcome);
        expect([completedOutcome.state, reversedOutcome.state, restoredOutcome.state]).toEqual([
          'active',
          'reversed',
          'active',
        ]);
        expect([
          completedOutcome.sourceRevision,
          reversedOutcome.sourceRevision,
          restoredOutcome.sourceRevision,
        ]).toEqual([1, 2, 3]);
        expect(
          new Set([
            completedOutcome.logicalSourceKey,
            reversedOutcome.logicalSourceKey,
            restoredOutcome.logicalSourceKey,
          ]),
        ).toEqual(new Set([source.logicalSourceKey]));
        expect(
          new Set([
            completedOutcome.sourceCompletionId,
            reversedOutcome.sourceCompletionId,
            restoredOutcome.sourceCompletionId,
          ]),
        ).toEqual(new Set([source.sourceCompletionId]));
        expect(assertAllowedSourceAction('absent', complete.action)).toBe('complete');
        expect(assertAllowedSourceAction('active', reverse.action)).toBe('reverse');
        expect(assertAllowedSourceAction('reversed', restore.action)).toBe('restore');
      }
    }
  });

  // **Validates: Requirements 1.3, 1.11–1.13, 1.15, 2.13–2.15, 3.13–3.15, 4.13–4.15, 5.14–5.15, 6.14–6.17, 7.15–7.18, 21.8–21.15**
  it('rejects payload mismatches and scope violations while separating new source occurrences', () => {
    for (const sourceType of GAMIFICATION_SOURCE_TYPES) {
      for (let iteration = 0; iteration < ITERATION_COUNT; iteration += 1) {
        const sourceInput = sourceInputFor(sourceType, iteration);
        const source = createSourceReference(sourceInput);
        const payload = payloadFor(sourceType, iteration);
        const operation = operationFor({
          source: sourceInput,
          action: 'complete',
          currentState: 'absent',
          iteration,
          phase: 'mismatch',
          payload,
        });
        const mismatchedPayload = payloadFor(sourceType, iteration, 'mismatch');
        const contract = GAMIFICATION_SOURCE_SCOPE_MATRIX[sourceType];
        const wrongScopeType = contract.scopeType === 'household' ? 'account' : 'household';
        const wrongScopeId = `${wrongScopeType}-${iteration}`;

        expect(() => retryGamificationOperation(operation, mismatchedPayload)).toThrow(
          'operation_payload_mismatch',
        );
        expect(() => retryGamificationOperation(operation, mismatchedPayload)).toThrow(
          'operation_payload_mismatch',
        );
        expect(retryGamificationOperation(operation, payload)).toBe(operation);

        expect(() =>
          createLogicalSourceKey({
            scopeType: wrongScopeType,
            scopeId: wrongScopeId,
            sourceType,
            sourceCompletionId: source.sourceCompletionId,
          }),
        ).toThrow('invalid_scope');
        expect(() =>
          createSourceReference({
            ...sourceInput,
            scopeType: wrongScopeType,
            scopeId: wrongScopeId,
            ownerType: wrongScopeType,
            ownerId: wrongScopeId,
          }),
        ).toThrow('invalid_scope');
        expect(() =>
          createSourceReference({
            ...sourceInput,
            ownerId: `${sourceInput.ownerId}-other`,
          }),
        ).toThrow('invalid_owner');

        const newSourceInput = sourceInputFor(sourceType, iteration, 'new');
        const newSource = createSourceReference(newSourceInput);
        const newOperation = operationFor({
          source: newSourceInput,
          action: 'complete',
          currentState: 'absent',
          iteration,
          phase: 'new-complete',
          payload: payloadFor(sourceType, iteration, 'new'),
        });
        const newOutcome = createAcceptedOutcome(newOperation, {
          previousState: 'absent',
          sourceRevision: 1,
          acceptedAt: timestampFor(iteration, 13),
        });

        expect(newSource.sourceCompletionId).not.toBe(source.sourceCompletionId);
        expect(newSource.logicalSourceKey).not.toBe(source.logicalSourceKey);
        expect(newOperation.operationId).not.toBe(operation.operationId);
        expect(newOutcome.logicalSourceKey).toBe(newSource.logicalSourceKey);
        expect(newOutcome.logicalSourceKey).not.toBe(source.logicalSourceKey);
      }
    }
  });
});
