import {
  createCommandEnvelope,
  createGamificationCommand,
  createGamificationLockKey,
  createInMemoryCommandLedger,
  createProjectionPendingResult,
  retryCommandEnvelope,
} from './commands';
import { GAMIFICATION_SOURCE_SCOPE_MATRIX, GAMIFICATION_SOURCE_TYPES } from './source-contract';

describe('Gamification command boundary contract', () => {
  const accountId = '11111111-1111-4111-8111-111111111111';
  const householdId = '33333333-3333-4333-8333-333333333333';
  const operationId = '44444444-4444-4444-8444-444444444444';
  const personalEnable = {
    kind: 'personal_participation.enable' as const,
  };

  it('normalizes command payloads before calculating a stable digest', () => {
    const first = createGamificationCommand({
      operationId,
      command: personalEnable,
    });
    const second = createGamificationCommand({
      operationId,
      command: { kind: 'personal_participation.enable' },
    });

    expect(first.payloadDigest).toBe(second.payloadDigest);
    expect(first.command).toEqual({ kind: 'personal_participation.enable' });
  });

  it('rejects unknown command fields before the boundary can execute them', () => {
    expect(() =>
      createGamificationCommand({
        operationId,
        command: {
          kind: 'personal_participation.enable',
          unexpected: true,
        },
      }),
    ).toThrow('invalid_payload');
  });

  it('keeps the TypeScript matrix explicit for the SQL source contract', () => {
    expect(GAMIFICATION_SOURCE_SCOPE_MATRIX).toEqual({
      cooking_session_completed: { scopeType: 'household', ownerType: 'household' },
      shopping_run_completed: { scopeType: 'household', ownerType: 'household' },
      meal_plan_completed: { scopeType: 'household', ownerType: 'household' },
      inventory_consumed: { scopeType: 'household', ownerType: 'household' },
      inventory_wasted: { scopeType: 'household', ownerType: 'household' },
      recipe_contributed: { scopeType: 'household', ownerType: 'household' },
      private_meal_log_saved: { scopeType: 'account', ownerType: 'account' },
    });
    expect(Object.keys(GAMIFICATION_SOURCE_SCOPE_MATRIX).sort()).toEqual(
      [...GAMIFICATION_SOURCE_TYPES].sort(),
    );
  });

  it('enforces the source scope matrix before the SQL boundary', () => {
    for (const sourceType of GAMIFICATION_SOURCE_TYPES) {
      const expectedScope = GAMIFICATION_SOURCE_SCOPE_MATRIX[sourceType].scopeType;
      const validScopeId = expectedScope === 'account' ? accountId : householdId;
      const invalidScope = expectedScope === 'account' ? 'household' : 'account';
      const invalidScopeId = expectedScope === 'account' ? householdId : accountId;
      const command = {
        kind: 'source_outcome.complete' as const,
        scopeType: expectedScope,
        scopeId: validScopeId,
        sourceType,
        sourceCompletionId: '55555555-5555-4555-8555-555555555555',
        occurredAt: '2026-11-24T12:00:00.000Z',
        domainDay: '2026-11-24',
        timezoneRevision: 1,
        payload: {},
      };

      expect(() => createGamificationCommand({ operationId, command })).not.toThrow();
      expect(() =>
        createGamificationCommand({
          operationId,
          command: { ...command, scopeType: invalidScope, scopeId: invalidScopeId },
        }),
      ).toThrow('invalid_payload');
    }
  });

  it('uses canonical UUID wire identities and the SQL-compatible digest shape', () => {
    const envelope = createGamificationCommand({
      operationId: 'AAAAAAAA-AAAA-4AAA-8AAA-AAAAAAAAAAAA',
      command: {
        kind: 'source_outcome.complete',
        scopeType: 'household',
        scopeId: '11111111-1111-4111-8111-111111111111',
        sourceType: 'cooking_session_completed',
        sourceCompletionId: '22222222-2222-4222-8222-222222222222',
        occurredAt: '2026-11-24T12:00:00Z',
        domainDay: '2026-11-24',
        timezoneRevision: 1,
        payload: { evidence: 'source-1' },
      },
    });

    expect(envelope.operationId).toBe('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa');
    expect(envelope.command).toEqual(
      expect.objectContaining({
        scopeId: '11111111-1111-4111-8111-111111111111',
        sourceCompletionId: '22222222-2222-4222-8222-222222222222',
        occurredAt: '2026-11-24T12:00:00.000Z',
      }),
    );
    expect(envelope.payloadDigest).toBe(
      'sha256:2bc418b4694b4a46e2c90ea1515a8a166405d366a590ec81dab1a25a8d251b42',
    );
    expect(() =>
      createGamificationCommand({ operationId: 'operation-not-a-uuid', command: personalEnable }),
    ).toThrow('invalid_payload');
  });

  it('returns the stored result for an identical retry and rejects a changed payload', () => {
    const ledger = createInMemoryCommandLedger();
    let executions = 0;
    const execute = (envelope: ReturnType<typeof createCommandEnvelope>) => {
      executions += 1;
      return {
        operationId: envelope.operationId,
        payloadDigest: envelope.payloadDigest,
        resultCode: 'accepted' as const,
        response: { revision: 1 },
      };
    };

    const first = ledger.apply(
      accountId,
      '66666666-6666-4666-8666-666666666666',
      personalEnable,
      execute,
    );
    const retry = ledger.apply(
      accountId,
      '66666666-6666-4666-8666-666666666666',
      personalEnable,
      execute,
    );

    expect(retry).toBe(first);
    expect(executions).toBe(1);
    expect(() =>
      ledger.apply(
        accountId,
        '66666666-6666-4666-8666-666666666666',
        { kind: 'personal_participation.disable' },
        execute,
      ),
    ).toThrow('operation_payload_mismatch');
  });

  it('keeps the lock namespace and business key explicit', () => {
    expect(createGamificationLockKey(accountId, personalEnable)).toBe(
      `gamification:participation:personal:${accountId}`,
    );
    expect(
      createGamificationLockKey(accountId, {
        kind: 'household_participation.enable',
        householdId,
      }),
    ).toBe(`gamification:participation:household:${accountId}:${householdId}`);
    expect(
      createGamificationLockKey(accountId, {
        kind: 'source_outcome.complete',
        scopeType: 'household',
        scopeId: householdId,
        sourceType: 'cooking_session_completed',
        sourceCompletionId: '77777777-7777-4777-8777-777777777777',
        occurredAt: '2026-11-24T12:00:00.000Z',
        domainDay: '2026-11-24',
        timezoneRevision: 1,
        payload: {},
      }),
    ).toBe(
      `gamification:source:household:${householdId}:cooking_session_completed:77777777-7777-4777-8777-777777777777`,
    );
  });

  it('preserves a recoverable projection-pending result without rerunning the command', () => {
    const ledger = createInMemoryCommandLedger();
    const pending = createProjectionPendingResult(
      createCommandEnvelope({
        operationId: '88888888-8888-4888-8888-888888888888',
        command: personalEnable,
      }),
      'fold unavailable',
    );
    let executions = 0;
    const execute = () => {
      executions += 1;
      return pending;
    };

    const first = ledger.apply(
      accountId,
      '88888888-8888-4888-8888-888888888888',
      personalEnable,
      execute,
    );
    const retry = ledger.apply(
      accountId,
      '88888888-8888-4888-8888-888888888888',
      personalEnable,
      execute,
    );

    expect(first.resultCode).toBe('projection_pending');
    expect(first.response).toEqual({
      projectionState: 'projection_pending',
      reason: 'fold unavailable',
    });
    expect(retry).toBe(first);
    expect(executions).toBe(1);
  });

  it('keeps the command envelope stable across retries', () => {
    const envelope = createCommandEnvelope({
      operationId: '99999999-9999-4999-8999-999999999999',
      command: personalEnable,
    });

    expect(retryCommandEnvelope(envelope, { kind: 'personal_participation.enable' })).toBe(
      envelope,
    );
    expect(() =>
      retryCommandEnvelope(envelope, { kind: 'personal_participation.disable' }),
    ).toThrow('operation_payload_mismatch');
  });
});
