import { readFileSync } from 'node:fs';
import { join } from 'node:path';

import {
  assertOperationId,
  assertSourceCompletionId,
  retryGamificationOperation,
} from '@/features/gamification/domain';
import {
  classifyRecipePublicationAttempt,
  createRecipePublicationIdentity,
  createRecipePublicationSourceCommand,
  isCompleteRecipePublication,
  type RecipePublicationSnapshotInput,
} from './recipe-publication';

const completeSnapshot: RecipePublicationSnapshotInput = {
  recipeId: 'recipe-1',
  householdId: 'household-1',
  actorAccountId: 'account-1',
  title: 'Tomatensuppe',
  instructions: 'Mit Salz abschmecken.',
  components: [{ id: 'component-1', name: 'Zutaten' }],
  items: [
    {
      id: 'item-1',
      componentId: 'component-1',
      productId: 'product-1',
      quantity: 250,
      unit: 'g',
    },
  ],
  steps: [{ id: 'step-1', text: 'Tomaten waschen', timerMinutes: 5 }],
};

describe('Recipe-Publication-Domain', () => {
  it('creates the publication and operation IDs before the first final save attempt', () => {
    const identity = createRecipePublicationIdentity(
      (() => {
        let next = 0;
        return () => `generated-${++next}`;
      })(),
    );

    expect(identity).toEqual({
      publicationId: 'generated-1',
      operationId: 'generated-2',
    });
  });

  it('requires quantity and unit for every active item and digests full preparation content', () => {
    expect(
      isCompleteRecipePublication({
        ...completeSnapshot,
        items: [{ ...completeSnapshot.items[0], quantity: null }],
      }),
    ).toBe(false);
    expect(
      isCompleteRecipePublication({
        ...completeSnapshot,
        items: [{ ...completeSnapshot.items[0], unit: null }],
      }),
    ).toBe(false);

    const create = (snapshot: RecipePublicationSnapshotInput) =>
      createRecipePublicationSourceCommand({
        action: 'complete',
        currentState: 'absent',
        identity: {
          publicationId: assertSourceCompletionId('digest-publication'),
          operationId: assertOperationId('digest-operation'),
        },
        snapshot,
        occurredAt: '2026-11-24T10:00:00.000Z',
        domainDay: '2026-11-24',
        createdAt: '2026-11-24T10:00:00.000Z',
      }).payloadDigest;

    expect(create(completeSnapshot)).not.toBe(
      create({ ...completeSnapshot, instructions: 'Andere Vorbereitung.' }),
    );
    expect(create(completeSnapshot)).not.toBe(
      create({
        ...completeSnapshot,
        items: [{ ...completeSnapshot.items[0], quantity: 300 }],
      }),
    );
    expect(create(completeSnapshot)).not.toBe(
      create({
        ...completeSnapshot,
        steps: [{ ...completeSnapshot.steps[0], text: 'Tomaten schneiden' }],
      }),
    );
  });

  it('requires a title, active component, valid active item, and active preparation step', () => {
    expect(isCompleteRecipePublication(completeSnapshot)).toBe(true);
    expect(isCompleteRecipePublication({ ...completeSnapshot, title: '   ' })).toBe(false);
    expect(isCompleteRecipePublication({ ...completeSnapshot, components: [] })).toBe(false);
    expect(
      isCompleteRecipePublication({
        ...completeSnapshot,
        items: [{ id: 'item-1', componentId: 'component-1' }],
      }),
    ).toBe(false);
    expect(
      isCompleteRecipePublication({ ...completeSnapshot, steps: [{ id: 'step-1', text: ' ' }] }),
    ).toBe(false);
    expect(isCompleteRecipePublication({ ...completeSnapshot, templateCopyUnchanged: true })).toBe(
      false,
    );
  });

  it('keeps one logical source through completion, withdrawal, and restoration', () => {
    let next = 0;
    const identity = createRecipePublicationIdentity(() => `id-${++next}`);
    const complete = createRecipePublicationSourceCommand({
      action: 'complete',
      currentState: 'absent',
      identity,
      snapshot: completeSnapshot,
      occurredAt: '2026-11-24T10:00:00.000Z',
      domainDay: '2026-11-24',
    });
    const reverse = createRecipePublicationSourceCommand({
      action: 'reverse',
      currentState: 'active',
      identity: { ...identity, operationId: assertOperationId('operation-reverse') },
      snapshot: completeSnapshot,
      occurredAt: complete.occurredAt,
      domainDay: complete.domainDay,
    });
    const restore = createRecipePublicationSourceCommand({
      action: 'restore',
      currentState: 'reversed',
      identity: { ...identity, operationId: assertOperationId('operation-restore') },
      snapshot: completeSnapshot,
      occurredAt: complete.occurredAt,
      domainDay: complete.domainDay,
    });

    expect(complete.source.sourceType).toBe('recipe_contributed');
    expect(complete.source.sourceCompletionId).toBe(identity.publicationId);
    expect(reverse.source.logicalSourceKey).toBe(complete.source.logicalSourceKey);
    expect(restore.source.logicalSourceKey).toBe(complete.source.logicalSourceKey);
    expect(new Set([complete.operationId, reverse.operationId, restore.operationId]).size).toBe(3);
  });

  it('classifies root-only saves and other partial examples as non-completions', () => {
    const rootOnlySnapshot: RecipePublicationSnapshotInput = {
      ...completeSnapshot,
      components: [],
      items: [],
      steps: [],
    };
    const unchangedCopySnapshot = { ...completeSnapshot, templateCopyUnchanged: true };

    for (const [kind, snapshot] of [
      ['edit', completeSnapshot],
      ['preview', completeSnapshot],
      ['draft', completeSnapshot],
      ['root', rootOnlySnapshot],
      ['partial_failure', completeSnapshot],
      ['template_copy', unchangedCopySnapshot],
    ] as const) {
      expect(classifyRecipePublicationAttempt({ kind, snapshot })).toBe(kind);
    }

    expect(isCompleteRecipePublication(rootOnlySnapshot)).toBe(false);
    expect(isCompleteRecipePublication(unchangedCopySnapshot)).toBe(false);
    expect(classifyRecipePublicationAttempt({ kind: 'final', snapshot: completeSnapshot })).toBe(
      'complete',
    );
    expect(
      classifyRecipePublicationAttempt({ kind: 'final', snapshot: unchangedCopySnapshot }),
    ).toBe('partial_failure');
  });

  it('rejects a final save when a child item is incomplete', () => {
    const childFailure: RecipePublicationSnapshotInput = {
      ...completeSnapshot,
      items: [{ id: 'item-1', componentId: 'component-1', productId: null }],
    };

    expect(classifyRecipePublicationAttempt({ kind: 'final', snapshot: childFailure })).toBe(
      'partial_failure',
    );
    expect(isCompleteRecipePublication(childFailure)).toBe(false);
    let next = 0;
    const childFailureIdentity = createRecipePublicationIdentity(
      () => `child-failure-id-${++next}`,
    );
    expect(() =>
      createRecipePublicationSourceCommand({
        action: 'complete',
        currentState: 'absent',
        identity: childFailureIdentity,
        snapshot: childFailure,
        occurredAt: '2026-11-24T10:00:00.000Z',
        domainDay: '2026-11-24',
      }),
    ).toThrow('vollständige Abschluss-Evidence');
  });

  it('creates one complete household source for a full final save', () => {
    let next = 0;
    const identity = createRecipePublicationIdentity(() => `full-save-${++next}`);
    const command = createRecipePublicationSourceCommand({
      action: 'complete',
      currentState: 'absent',
      identity,
      snapshot: completeSnapshot,
      occurredAt: '2026-11-24T10:00:00.000Z',
      domainDay: '2026-11-24',
      createdAt: '2026-11-24T10:00:00.000Z',
    });

    expect(command.source).toEqual(
      expect.objectContaining({
        scopeType: 'household',
        scopeId: 'household-1',
        sourceType: 'recipe_contributed',
        sourceCompletionId: identity.publicationId,
      }),
    );
    expect(command.source.logicalSourceKey).toBe(
      `household:household-1:recipe_contributed:${identity.publicationId}`,
    );
    expect(command.operationId).toBe(identity.operationId);
  });

  it('keeps the publication identity and payload stable across a retry', () => {
    let next = 0;
    const identity = createRecipePublicationIdentity(() => `retry-${++next}`);
    const command = createRecipePublicationSourceCommand({
      action: 'complete',
      currentState: 'absent',
      identity,
      snapshot: completeSnapshot,
      occurredAt: '2026-11-24T10:00:00.000Z',
      domainDay: '2026-11-24',
      createdAt: '2026-11-24T10:00:00.000Z',
    });

    const retry = retryGamificationOperation(command);

    expect(retry).toBe(command);
    expect(retry.source.sourceCompletionId).toBe(command.source.sourceCompletionId);
    expect(retry.payloadDigest).toBe(command.payloadDigest);
    expect(() =>
      retryGamificationOperation(command, { ...command.payload, title: 'Andere Suppe' }),
    ).toThrow('operation_payload_mismatch');
  });

  it('uses one logical source for the same publication submitted by multiple devices', () => {
    let next = 0;
    const publicationId = createRecipePublicationIdentity(() => `device-a-${++next}`).publicationId;
    const deviceA = createRecipePublicationSourceCommand({
      action: 'complete',
      currentState: 'absent',
      identity: {
        publicationId,
        operationId: assertOperationId('device-a-operation'),
      },
      snapshot: completeSnapshot,
      occurredAt: '2026-11-24T10:00:00.000Z',
      domainDay: '2026-11-24',
      createdAt: '2026-11-24T10:00:00.000Z',
    });
    const deviceB = createRecipePublicationSourceCommand({
      action: 'complete',
      currentState: 'absent',
      identity: {
        publicationId,
        operationId: assertOperationId('device-b-operation'),
      },
      snapshot: completeSnapshot,
      occurredAt: '2026-11-24T10:00:00.000Z',
      domainDay: '2026-11-24',
      createdAt: '2026-11-24T10:00:00.000Z',
    });

    expect(deviceB.source.logicalSourceKey).toBe(deviceA.source.logicalSourceKey);
    expect(deviceB.source.sourceCompletionId).toBe(deviceA.source.sourceCompletionId);
    expect(deviceB.operationId).not.toBe(deviceA.operationId);
  });

  it('assigns a new publication identity to a distinct recipe', () => {
    let next = 0;
    const idFactory = () => `new-recipe-${++next}`;
    const first = createRecipePublicationIdentity(idFactory);
    const second = createRecipePublicationIdentity(idFactory);

    expect(second.publicationId).not.toBe(first.publicationId);
    expect(
      createRecipePublicationSourceCommand({
        action: 'complete',
        currentState: 'absent',
        identity: first,
        snapshot: completeSnapshot,
        occurredAt: '2026-11-24T10:00:00.000Z',
        domainDay: '2026-11-24',
        createdAt: '2026-11-24T10:00:00.000Z',
      }).source.logicalSourceKey,
    ).not.toBe(
      createRecipePublicationSourceCommand({
        action: 'complete',
        currentState: 'absent',
        identity: second,
        snapshot: { ...completeSnapshot, recipeId: 'recipe-2' },
        occurredAt: '2026-11-24T10:00:00.000Z',
        domainDay: '2026-11-24',
        createdAt: '2026-11-24T10:00:00.000Z',
      }).source.logicalSourceKey,
    );
  });
});

describe('Recipe-Publication-SQL contract', () => {
  it('rejects missing or mistyped normalized instructions and timer metadata', () => {
    const sql = readFileSync(
      join(process.cwd(), 'supabase/schemas/35_gamification_recipe.sql'),
      'utf8',
    );
    const validatorStart = sql.indexOf(
      'create or replace function private.recipe_publication_snapshot_is_complete',
    );
    const validatorEnd = sql.indexOf(
      'revoke all on function private.recipe_publication_snapshot_is_complete',
      validatorStart,
    );
    const validator = sql.slice(validatorStart, validatorEnd);

    expect(validator).toMatch(
      /if not \(p_snapshot \? 'instructions'\)\s+or jsonb_typeof\(p_snapshot -> 'instructions'\) not in \('string', 'null'\) then\s+return false;/u,
    );
    expect(validator).toMatch(
      /or not \(v_step \? 'timerMinutes'\)\s+or jsonb_typeof\(v_step -> 'timerMinutes'\) not in \('number', 'null'\) then\s+return false;/u,
    );
  });
});
