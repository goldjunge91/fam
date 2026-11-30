import {
  assertAllowedSourceAction,
  assertProjectableOutcome,
  createAcceptedOutcome,
  createGamificationOperation,
  createLogicalSourceKey,
  createPayloadDigest,
  createSourceReference,
  foldInventoryConsumedRescue,
  GAMIFICATION_SOURCE_ACTIONS,
  GAMIFICATION_SOURCE_SCOPE_MATRIX,
  GAMIFICATION_SOURCE_TYPES,
  inventoryConsumedPayload,
  retryGamificationOperation,
  validateParticipationReference,
  validateSourceParticipation,
} from './source-contract';

describe('Gamification source contract', () => {
  const householdSource = {
    scopeType: 'household',
    scopeId: 'household-1',
    ownerType: 'household',
    ownerId: 'household-1',
    sourceType: 'cooking_session_completed',
    sourceCompletionId: 'session-1',
  } as const;
  const occurredAt = '2026-09-04T10:00:00.000Z';

  it('declares the allowed source types and their scopes', () => {
    expect(GAMIFICATION_SOURCE_TYPES).toEqual([
      'cooking_session_completed',
      'shopping_run_completed',
      'meal_plan_completed',
      'inventory_consumed',
      'inventory_wasted',
      'recipe_contributed',
      'private_meal_log_saved',
    ]);
    expect(GAMIFICATION_SOURCE_SCOPE_MATRIX).toEqual({
      cooking_session_completed: { scopeType: 'household', ownerType: 'household' },
      shopping_run_completed: { scopeType: 'household', ownerType: 'household' },
      meal_plan_completed: { scopeType: 'household', ownerType: 'household' },
      inventory_consumed: { scopeType: 'household', ownerType: 'household' },
      inventory_wasted: { scopeType: 'household', ownerType: 'household' },
      recipe_contributed: { scopeType: 'household', ownerType: 'household' },
      private_meal_log_saved: { scopeType: 'account', ownerType: 'account' },
    });
    expect(GAMIFICATION_SOURCE_ACTIONS).toEqual(['complete', 'reverse', 'restore']);
  });

  it('builds a stable logical source key from the four identity parts', () => {
    const first = createLogicalSourceKey(householdSource);
    const second = createLogicalSourceKey({ ...householdSource });

    expect(first).toBe('household:household-1:cooking_session_completed:session-1');
    expect(second).toBe(first);
    expect(
      createLogicalSourceKey({ ...householdSource, sourceCompletionId: 'session-2' }),
    ).not.toBe(first);
  });

  it('validates every source scope and owner before creating a reference', () => {
    for (const sourceType of GAMIFICATION_SOURCE_TYPES) {
      const contract = GAMIFICATION_SOURCE_SCOPE_MATRIX[sourceType];
      const id = sourceType === 'private_meal_log_saved' ? 'account-1' : 'household-1';
      expect(
        createSourceReference({
          scopeType: contract.scopeType,
          scopeId: id,
          ownerType: contract.ownerType,
          ownerId: id,
          sourceType,
          sourceCompletionId: `${sourceType}-1`,
        }),
      ).toEqual(
        expect.objectContaining({
          sourceType,
          logicalSourceKey: expect.any(String),
        }),
      );
    }

    expect(() =>
      createSourceReference({ ...householdSource, sourceType: 'weight_entry_saved' }),
    ).toThrow('unsupported_source_type');
    expect(() =>
      createSourceReference({ ...householdSource, scopeType: 'account', ownerType: 'account' }),
    ).toThrow('invalid_scope');
    expect(() =>
      createSourceReference({ ...householdSource, ownerId: 'another-household' }),
    ).toThrow('invalid_owner');
    expect(() => createSourceReference({ ...householdSource, scopeId: '' })).toThrow('invalid_id');
    expect(() =>
      createSourceReference({ ...householdSource, sourceCompletionId: 'contains:separator' }),
    ).toThrow('invalid_id');
  });

  it('accepts only complete, reverse, and restore in the defined state order', () => {
    expect(() => assertAllowedSourceAction('absent', 'complete')).not.toThrow();
    expect(() => assertAllowedSourceAction('active', 'reverse')).not.toThrow();
    expect(() => assertAllowedSourceAction('reversed', 'restore')).not.toThrow();
    expect(() => assertAllowedSourceAction('active', 'complete')).toThrow('invalid_transition');
    expect(() => assertAllowedSourceAction('reversed', 'reverse')).toThrow('invalid_transition');
    expect(() => assertAllowedSourceAction('unknown' as never, 'complete')).toThrow(
      'invalid_transition',
    );
    expect(() => assertAllowedSourceAction('absent', 'delete')).toThrow('invalid_action');
  });

  it('creates an operation before the local attempt and keeps retry payloads immutable', () => {
    const evidence = { evidenceId: 'evidence-1', amount: 1 };
    const operation = createGamificationOperation({
      action: 'complete',
      source: householdSource,
      occurredAt,
      domainDay: '2026-09-04',
      createdAt: '2026-09-04T10:00:01.000Z',
      payload: evidence,
      idFactory: () => 'operation-1',
    });

    evidence.amount = 99;

    expect(operation.operationId).toBe('operation-1');
    expect(operation.payload).toEqual({ evidenceId: 'evidence-1', amount: 1 });
    expect(Object.isFrozen(operation.payload)).toBe(true);
    expect(retryGamificationOperation(operation, operation.payload)).toBe(operation);
    expect(() =>
      retryGamificationOperation(operation, { evidenceId: 'evidence-1', amount: 2 }),
    ).toThrow('operation_payload_mismatch');
    expect(createPayloadDigest({ amount: 1, evidenceId: 'evidence-1' })).toBe(
      createPayloadDigest({ evidenceId: 'evidence-1', amount: 1 }),
    );
    expect(createPayloadDigest({})).toBe(
      'sha256:44136fa355b3678a1146ad16f7e8649e94fb4fc21fe77e8310c060f61caaff8a',
    );
  });

  it('creates accepted outcomes with the same logical source across counteractions', () => {
    const participation = [
      {
        kind: 'household' as const,
        accountId: 'account-1',
        householdId: 'household-1',
        operationId: 'participation-operation-1',
        revision: 1,
        state: 'enabled' as const,
        effectiveAt: occurredAt,
      },
    ];
    const complete = createGamificationOperation({
      action: 'complete',
      source: householdSource,
      occurredAt,
      domainDay: '2026-09-04',
      payload: { evidenceId: 'evidence-1' },
      idFactory: () => 'operation-complete',
    });
    const accepted = createAcceptedOutcome(complete, {
      previousState: 'absent',
      sourceRevision: 1,
      acceptedAt: '2026-09-04T10:00:02.000Z',
      participation,
    });

    const reverse = createGamificationOperation({
      action: 'reverse',
      source: householdSource,
      occurredAt,
      domainDay: '2026-09-04',
      payload: { evidenceId: 'evidence-1' },
      idFactory: () => 'operation-reverse',
    });
    const reversed = createAcceptedOutcome(reverse, {
      previousState: 'active',
      sourceRevision: 2,
      acceptedAt: '2026-09-04T10:00:03.000Z',
      participation,
    });

    expect(accepted.state).toBe('active');
    expect(reversed.state).toBe('reversed');
    expect(reversed.logicalSourceKey).toBe(accepted.logicalSourceKey);
    expect(reversed.sourceCompletionId).toBe(accepted.sourceCompletionId);
    expect(reversed.sourceRevision).toBeGreaterThan(accepted.sourceRevision);
  });

  it('validates timestamps, participation references, and projectable outcomes', () => {
    expect(() =>
      createGamificationOperation({
        action: 'complete',
        source: householdSource,
        occurredAt: 'not-a-timestamp',
        domainDay: '2026-09-04',
        payload: {},
        idFactory: () => 'operation-invalid-time',
      }),
    ).toThrow('invalid_timestamp');
    expect(() =>
      createGamificationOperation({
        action: 'complete',
        source: householdSource,
        occurredAt: '2026-99-99T10:00:00.000Z',
        domainDay: '2026-09-04',
        payload: {},
        idFactory: () => 'operation-invalid-calendar-time',
      }),
    ).toThrow('invalid_timestamp');
    expect(() =>
      createGamificationOperation({
        action: 'complete',
        source: householdSource,
        occurredAt,
        domainDay: '2026-02-30',
        payload: {},
        idFactory: () => 'operation-invalid-day',
      }),
    ).toThrow('invalid_domain_day');

    expect(
      validateParticipationReference({
        kind: 'personal',
        accountId: 'account-1',
        operationId: 'participation-operation-personal',
        revision: 1,
        state: 'enabled',
        effectiveAt: occurredAt,
      }),
    ).toEqual(expect.objectContaining({ kind: 'personal', accountId: 'account-1', revision: 1 }));
    expect(() =>
      validateParticipationReference({
        kind: 'household',
        accountId: 'account-1',
        householdId: 'household-1',
        operationId: 'participation-operation-invalid',
        revision: 0,
        state: 'enabled',
        effectiveAt: occurredAt,
      }),
    ).toThrow('invalid_participation');
    expect(() =>
      validateSourceParticipation(createSourceReference(householdSource), [
        {
          kind: 'household',
          accountId: 'account-1',
          householdId: 'household-2',
          operationId: 'participation-operation-wrong-household',
          revision: 1,
          state: 'enabled',
          effectiveAt: occurredAt,
        },
      ]),
    ).toThrow('invalid_participation');

    const operation = createGamificationOperation({
      action: 'complete',
      source: householdSource,
      occurredAt,
      domainDay: '2026-09-04',
      payload: {},
      idFactory: () => 'operation-projectable',
    });
    const outcome = createAcceptedOutcome(operation, {
      previousState: 'absent',
      sourceRevision: 1,
      acceptedAt: occurredAt,
      participation: [],
    });
    expect(assertProjectableOutcome(outcome)).toEqual(outcome);
    expect(() => assertProjectableOutcome({ ...outcome, sourceType: 'workout_completed' })).toThrow(
      'unsupported_source_type',
    );
  });
});

describe('inventory_consumed rescue payload', () => {
  const expiry = '2026-11-30';

  it('qualifies a consume at most 3 milliseconds-precise UTC days before expiry', () => {
    expect(
      foldInventoryConsumedRescue({
        occurredAt: '2026-11-27T00:00:00.000Z',
        payload: { expiry_date: expiry },
      }).rescued,
    ).toBe(true);
    expect(
      foldInventoryConsumedRescue({
        occurredAt: '2026-11-26T23:59:59.999Z',
        payload: { expiry_date: expiry },
      }).rescued,
    ).toBe(false);
    expect(
      foldInventoryConsumedRescue({
        occurredAt: '2026-11-30T23:59:59.999Z',
        payload: { expiry_date: expiry },
      }).rescued,
    ).toBe(true);
    expect(
      foldInventoryConsumedRescue({
        occurredAt: '2026-12-01T00:00:00.000Z',
        payload: { expiry_date: expiry },
      }).rescued,
    ).toBe(false);
    expect(
      foldInventoryConsumedRescue({
        occurredAt: '2026-11-27T00:00:00.0009Z',
        payload: { expiry_date: expiry },
      }).rescued,
    ).toBe(true);
  });

  it('treats a payload without a usable expiry date as no rescue and does not throw', () => {
    const occurredAt = '2026-11-27T00:00:00.000Z';
    const cases = [
      {},
      { expiry_date: null },
      { expiry_date: '2026-02-31' },
      { expiry_date: '2026-11-30T00:00:00.000Z' },
      { note: 'old' },
      null,
      [],
    ];

    for (const payload of cases) {
      expect(foldInventoryConsumedRescue({ occurredAt, payload })).toEqual({ rescued: false });
    }
    expect(
      foldInventoryConsumedRescue({ occurredAt: 'gestern', payload: { expiry_date: expiry } }),
    ).toEqual({ rescued: false });
    expect(inventoryConsumedPayload(null)).toEqual({});
    expect(inventoryConsumedPayload(undefined)).toEqual({});
    expect(inventoryConsumedPayload('2026-02-31')).toEqual({});
    expect(inventoryConsumedPayload(expiry)).toEqual({ expiry_date: expiry });
  });
});
