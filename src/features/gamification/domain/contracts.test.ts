import {
  assertGamificationOutcomeStatus,
  assertSourceTransition,
  GAMIFICATION_EXCLUDED_INPUTS,
  GAMIFICATION_OUTCOME_STATUSES,
  GAMIFICATION_PROJECTION_DEFINITIONS,
  GAMIFICATION_SOURCE_CONTRACTS,
  GAMIFICATION_SOURCE_DEFINITIONS,
  GAMIFICATION_SOURCE_REVERSE_STATES,
  GAMIFICATION_SOURCE_TYPES,
  isParticipationActiveAt,
  validateParticipationInterval,
} from './contracts';
import {
  createGamificationOperation,
  createLogicalSourceKey,
  retryGamificationOperation,
} from './source-contract';

describe('Gamification contract matrix', () => {
  const source = {
    scopeType: 'household',
    scopeId: 'household-1',
    ownerType: 'household',
    ownerId: 'household-1',
    sourceType: 'cooking_session_completed',
    sourceCompletionId: 'session-1',
  } as const;

  it('defines the sources with stable scope and completion ownership', () => {
    expect(GAMIFICATION_SOURCE_DEFINITIONS.map(({ sourceType }) => sourceType)).toEqual([
      'cooking_session_completed',
      'shopping_run_completed',
      'meal_plan_completed',
      'inventory_consumed',
      'inventory_wasted',
      'recipe_contributed',
      'private_meal_log_saved',
    ]);

    expect(GAMIFICATION_SOURCE_DEFINITIONS).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          sourceType: 'private_meal_log_saved',
          scopeType: 'account',
          ownerType: 'account',
          completionIdAuthority: 'client',
        }),
        expect.objectContaining({
          sourceType: 'meal_plan_completed',
          scopeType: 'household',
          completionIdAuthority: 'server',
        }),
      ]),
    );
    expect(GAMIFICATION_SOURCE_DEFINITIONS).toHaveLength(7);
  });

  it('keeps definitions and projections closed over the canonical source tuple', () => {
    expect(Object.keys(GAMIFICATION_SOURCE_CONTRACTS)).toEqual([...GAMIFICATION_SOURCE_TYPES]);
    expect(GAMIFICATION_SOURCE_DEFINITIONS.map(({ sourceType }) => sourceType)).toEqual([
      ...GAMIFICATION_SOURCE_TYPES,
    ]);

    const canonicalSourceTypes = new Set(GAMIFICATION_SOURCE_TYPES);
    for (const projection of GAMIFICATION_PROJECTION_DEFINITIONS) {
      expect(
        projection.sourceTypes.every((sourceType) => canonicalSourceTypes.has(sourceType)),
      ).toBe(true);
    }
  });

  it('keeps the logical source key and retry payload stable', () => {
    const logicalSourceKey = createLogicalSourceKey(source);
    const operation = createGamificationOperation({
      action: 'complete',
      source,
      occurredAt: '2026-11-24T12:00:00.000Z',
      domainDay: '2026-11-24',
      createdAt: '2026-11-24T12:00:01.000Z',
      payload: { evidenceId: 'evidence-1', amount: 1 },
      idFactory: () => 'operation-1',
    });

    expect(logicalSourceKey).toBe('household:household-1:cooking_session_completed:session-1');
    expect(retryGamificationOperation(operation, { amount: 1, evidenceId: 'evidence-1' })).toBe(
      operation,
    );
    expect(() =>
      retryGamificationOperation(operation, { amount: 2, evidenceId: 'evidence-1' }),
    ).toThrow('operation_payload_mismatch');
  });

  it('defines one complete, reverse and restore path for every source', () => {
    expect(GAMIFICATION_SOURCE_REVERSE_STATES).toEqual([
      { action: 'complete', from: 'absent', to: 'active', counteraction: null },
      { action: 'reverse', from: 'active', to: 'reversed', counteraction: 'restore' },
      { action: 'restore', from: 'reversed', to: 'active', counteraction: 'reverse' },
    ]);

    expect(assertSourceTransition('absent', 'complete')).toBe('active');
    expect(assertSourceTransition('active', 'reverse')).toBe('reversed');
    expect(assertSourceTransition('reversed', 'restore')).toBe('active');
    expect(() => assertSourceTransition('active', 'complete')).toThrow('invalid_transition');
  });

  it('validates confirmed participation intervals as half-open ranges', () => {
    const interval = validateParticipationInterval({
      kind: 'household',
      accountId: 'account-1',
      householdId: 'household-1',
      revision: 2,
      operationId: 'participation-op-2',
      startsAt: '2026-11-24T10:00:00.000Z',
      endsAt: '2026-11-24T11:00:00.000Z',
    });

    expect(isParticipationActiveAt(interval, '2026-11-24T10:00:00.000Z')).toBe(true);
    expect(isParticipationActiveAt(interval, '2026-11-24T10:59:59.999Z')).toBe(true);
    expect(isParticipationActiveAt(interval, '2026-11-24T11:00:00.000Z')).toBe(false);
    expect(() =>
      validateParticipationInterval({
        ...interval,
        endsAt: '2026-11-24T09:00:00.000Z',
      }),
    ).toThrow('invalid_participation');

    expect(
      validateParticipationInterval({
        kind: 'personal',
        accountId: 'account-1',
        revision: 1,
        operationId: 'participation-op-1',
        startsAt: '2026-11-24T10:00:00.000Z',
      }),
    ).toEqual({
      kind: 'personal',
      accountId: 'account-1',
      revision: 1,
      operationId: 'participation-op-1',
      startsAt: '2026-11-24T10:00:00.000Z',
    });
    expect(() => validateParticipationInterval(null)).toThrow('Participation-Intervall fehlt');
    expect(() =>
      validateParticipationInterval({
        kind: 'unknown',
        accountId: 'account-1',
        revision: 0,
        operationId: 'participation-op-1',
        startsAt: '2026-11-24T10:00:00.000Z',
      }),
    ).toThrow('invalid_participation');
    expect(() =>
      validateParticipationInterval({
        kind: 'unknown',
        accountId: 'account-1',
        revision: 1,
        operationId: 'participation-op-1',
        startsAt: '2026-11-24T10:00:00.000Z',
      }),
    ).toThrow('muss personal oder household sein');
    expect(() =>
      validateParticipationInterval({
        kind: 'personal',
        accountId: 'account-1',
        revision: 0,
        operationId: 'participation-op-1',
        startsAt: '2026-11-24T10:00:00.000Z',
      }),
    ).toThrow('invalid_participation');
    expect(() =>
      validateParticipationInterval({
        kind: 'personal',
        accountId: 'account-1',
        revision: 1,
        operationId: 'participation-op-1',
        startsAt: 'yesterday',
      }),
    ).toThrow('invalid_participation');
  });

  it('keeps status values and projection ownership explicit', () => {
    expect(GAMIFICATION_OUTCOME_STATUSES).toEqual([
      'confirmed',
      'provisional',
      'rejected',
      'unavailable',
    ]);
    for (const status of GAMIFICATION_OUTCOME_STATUSES) {
      expect(assertGamificationOutcomeStatus(status)).toBe(status);
    }
    expect(() => assertGamificationOutcomeStatus('unknown')).toThrow('invalid_status');

    expect(GAMIFICATION_PROJECTION_DEFINITIONS).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          id: 'personal_xp',
          owner: 'account',
          directClientWrite: 'denied',
        }),
        expect.objectContaining({
          id: 'household_progress',
          owner: 'household',
          directClientWrite: 'denied',
        }),
      ]),
    );
    expect(GAMIFICATION_PROJECTION_DEFINITIONS.map((projection) => projection.id)).not.toContain(
      'private_challenges',
    );
  });

  it('lists the excluded sources and alternate farming paths', () => {
    expect(GAMIFICATION_EXCLUDED_INPUTS).toEqual(
      expect.arrayContaining([
        'weight_entry',
        'workout',
        'fasting_window',
        'child_profile',
        'app_open',
        'navigation',
        'tap',
        'recipe_edit',
        'food_entry_row',
        'shopping_history',
        'inventory_delete',
        'inventory_move',
        'inventory_correction',
        'historical_reconstruction',
      ]),
    );
  });
});
