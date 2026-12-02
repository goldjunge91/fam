import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, renderHook, waitFor } from '@testing-library/react-native';
import { createElement, type ReactNode } from 'react';

import { assertOperationId } from '@/features/gamification/domain';
import {
  applyRecipePublicationCounteractionInTransaction,
  createRecipePublicationIdentity,
  type RecipePublicationSnapshotInput,
} from '@/features/recipes/domain/recipe-publication';
import {
  type RecipeAggregateMutationInput,
  saveRecipePublicationAggregate,
  useDeleteRecipeMutation,
  useRepublishRecipeMutation,
  useRestoreRecipeMutation,
} from '@/features/recipes/hooks/use-recipes';
import { getDatabase } from '@/lib/db/local-client';
import type { SerializedSqlDatabase } from '@/lib/db/serialize';
import {
  applyLocalSchema,
  createTestDatabase,
  type TestDatabase,
} from '../../../../test/node-sqlite-adapter';

jest.mock('@/lib/analytics', () => ({ trackAnalyticsEvent: jest.fn() }));
jest.mock('@/lib/db/local-client', () => ({ getDatabase: jest.fn() }));

const mockGetDatabase = jest.mocked(getDatabase);

function createIdentity() {
  let next = 0;
  return createRecipePublicationIdentity(() => `publication-test-${++next}`);
}

function createSaveInput() {
  const identity = createIdentity();
  const snapshot: RecipePublicationSnapshotInput = {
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
        quantity: 100,
        unit: 'g',
      },
    ],
    steps: [{ id: 'step-1', text: 'Tomaten waschen', timerMinutes: 5 }],
  };
  const mutations: RecipeAggregateMutationInput[] = [
    {
      entity: 'recipes',
      entityId: 'recipe-1',
      op: 'insert',
      payload: {
        id: 'recipe-1',
        household_id: 'household-1',
        title: 'Tomatensuppe',
        instructions: null,
        cover_image_path: null,
        prep_time_minutes: null,
        cook_time_minutes: null,
        storage_instructions: null,
        reheating_instructions: null,
        cheap_tips: [],
        substitutions: [],
        crispiness_level: null,
        air_fryer_time_minutes: null,
        air_fryer_temperature_f: null,
        variant_group: null,
        variant_type: null,
        dorm_friendly: null,
        meal_prep_friendly: null,
        why_cheap: null,
        healthier_tips: [],
        batch_prep_tips: [],
        optional_add_ins: [],
        difficulty: 'easy',
        dish_types: [],
        dietary_tags: [],
        hashtags: [],
        default_servings: 2,
        created_by: 'account-1',
      },
    },
    {
      entity: 'recipe_components',
      entityId: 'component-1',
      op: 'insert',
      payload: {
        id: 'component-1',
        recipe_id: 'recipe-1',
        household_id: 'household-1',
        name: 'Zutaten',
        serving_grams: 100,
      },
    },
    {
      entity: 'recipe_component_items',
      entityId: 'item-1',
      op: 'insert',
      payload: {
        id: 'item-1',
        component_id: 'component-1',
        recipe_id: 'recipe-1',
        household_id: 'household-1',
        product_id: 'product-1',
        sub_component_id: null,
        grams: 100,
        quantity: 100,
        unit: 'g',
        optional: false,
        note: null,
        source_text: null,
        ingredient_source_type: null,
        ingredient_source_id: null,
        ingredient_source_url: null,
        ingredient_source_version: null,
        ingredient_source_license: null,
        ingredient_mapping: { version: 1, status: 'unknown', ingredientIds: [], complete: false },
      },
    },
    {
      entity: 'recipe_steps',
      entityId: 'step-1',
      op: 'insert',
      payload: {
        id: 'step-1',
        recipe_id: 'recipe-1',
        household_id: 'household-1',
        position: 0,
        text: 'Tomaten waschen',
        image_path: null,
        timer_minutes: null,
      },
    },
  ];

  return {
    recipeId: 'recipe-1',
    householdId: 'household-1',
    mutations,
    publication: { identity, snapshot },
  } as const;
}

describe('Recipe Publication SQLite boundary', () => {
  let db: TestDatabase;

  beforeEach(async () => {
    db = createTestDatabase();
    await applyLocalSchema(db);
  });

  afterEach(() => db.close());

  it('rolls back recipe rows, evidence, and outbox when a dependent insert fails', async () => {
    await db.execAsync(`
      create trigger fail_recipe_step_insert
      before insert on recipe_steps
      begin select raise(abort, 'recipe step failed'); end
    `);

    await expect(saveRecipePublicationAggregate(db, createSaveInput())).rejects.toThrow(
      'recipe step failed',
    );

    for (const table of [
      'recipes',
      'recipe_components',
      'recipe_component_items',
      'recipe_steps',
      'recipe_publications',
      'recipe_publication_evidence',
      'recipe_publication_operations',
      'outbox',
      'outbox_history',
    ]) {
      const rows = await db.getAllAsync(`select * from ${table}`);
      expect(rows).toEqual([]);
    }
  });

  it('does not create publication evidence for root-only saves or unchanged template copies', async () => {
    const rootOnly = createSaveInput();
    const rootOnlySnapshot: RecipePublicationSnapshotInput = {
      ...rootOnly.publication.snapshot,
      components: [],
      items: [],
      steps: [],
    };
    const rootOnlyResult = await saveRecipePublicationAggregate(db, {
      ...rootOnly,
      mutations: [],
      publication: {
        ...rootOnly.publication,
        snapshot: rootOnlySnapshot,
      },
    });

    const unchangedCopy = createSaveInput();
    const unchangedCopyResult = await saveRecipePublicationAggregate(db, {
      ...unchangedCopy,
      mutations: [],
      publication: {
        ...unchangedCopy.publication,
        snapshot: {
          ...unchangedCopy.publication.snapshot,
          templateCopyUnchanged: true,
        },
      },
    });

    expect(rootOnlyResult.contributed).toBe(false);
    expect(unchangedCopyResult.contributed).toBe(false);
    expect(await db.getAllAsync('select id from recipe_publications')).toEqual([]);
    expect(await db.getAllAsync('select id from recipe_publication_evidence')).toEqual([]);
    expect(await db.getAllAsync('select id from recipe_publication_operations')).toEqual([]);
  });

  it('persists one complete publication and keeps retries idempotent', async () => {
    const input = createSaveInput();
    const first = await saveRecipePublicationAggregate(db, input);
    const second = await saveRecipePublicationAggregate(db, input);

    expect(first).toEqual({
      recipeId: 'recipe-1',
      publicationId: input.publication.identity.publicationId,
      operationId: input.publication.identity.operationId,
      contributed: true,
    });
    expect(second).toEqual(first);
    expect(await db.getAllAsync('select id from recipes')).toEqual([{ id: 'recipe-1' }]);
    expect(await db.getAllAsync('select id, state from recipe_publications')).toEqual([
      { id: input.publication.identity.publicationId, state: 'active' },
    ]);
    const publication = await db.getFirstAsync<{
      source_revision: number;
      logical_source_key: string;
      payload_digest: string;
      projection_state: string;
      timezone_revision: number;
    }>(
      `select source_revision, logical_source_key, payload_digest,
              projection_state, timezone_revision
         from recipe_publications`,
    );
    expect(publication).toMatchObject({
      source_revision: 1,
      logical_source_key: `household:household-1:recipe_contributed:${input.publication.identity.publicationId}`,
      projection_state: 'projection_pending',
      timezone_revision: 1,
    });
    expect(publication?.payload_digest).toMatch(/^sha256:[0-9a-f]{64}$/);
    expect(await db.getAllAsync('select id from recipe_publication_evidence')).toHaveLength(1);
    expect(await db.getAllAsync('select id from recipe_publication_operations')).toHaveLength(1);
    expect(await db.getAllAsync('select entity from outbox order by id')).toEqual([
      { entity: 'recipes' },
      { entity: 'recipe_components' },
      { entity: 'recipe_component_items' },
      { entity: 'recipe_steps' },
      { entity: 'gamification_source_operations' },
    ]);

    const evidence = await db.getFirstAsync<{ snapshot: string; payload_digest: string }>(
      'select snapshot, payload_digest from recipe_publication_evidence',
    );
    expect(JSON.parse(evidence?.snapshot ?? '{}')).toEqual(
      expect.objectContaining({
        instructions: 'Mit Salz abschmecken.',
        items: [expect.objectContaining({ quantity: 100, unit: 'g' })],
        steps: [expect.objectContaining({ timerMinutes: 5 })],
      }),
    );
    expect(evidence?.payload_digest).toMatch(/^sha256:[0-9a-f]{64}$/);

    await expect(
      saveRecipePublicationAggregate(db, {
        ...input,
        publication: {
          ...input.publication,
          snapshot: {
            ...input.publication.snapshot,
            items: [{ ...input.publication.snapshot.items[0], quantity: 101 }],
          },
        },
      }),
    ).rejects.toThrow('operation_payload_mismatch');
  });

  it('reverses and restores the same publication source', async () => {
    const input = createSaveInput();
    await saveRecipePublicationAggregate(db, input);

    await db.withExclusiveTransactionAsync(async (txn) => {
      await applyRecipePublicationCounteractionInTransaction(txn, {
        publicationId: input.publication.identity.publicationId,
        householdId: 'household-1',
        action: 'reverse',
        operationId: 'publication-reverse',
        createdAt: '2026-11-24T10:05:00.000Z',
      });
    });
    await db.withExclusiveTransactionAsync(async (txn) => {
      await applyRecipePublicationCounteractionInTransaction(txn, {
        publicationId: input.publication.identity.publicationId,
        householdId: 'household-1',
        action: 'restore',
        operationId: 'publication-restore',
        createdAt: '2026-11-24T10:06:00.000Z',
      });
    });

    expect(await db.getAllAsync('select id, state from recipe_publications')).toEqual([
      { id: input.publication.identity.publicationId, state: 'active' },
    ]);
    expect(
      await db.getAllAsync(
        `select source_revision, logical_source_key, payload_digest,
                projection_state, timezone_revision
           from recipe_publications`,
      ),
    ).toEqual([
      {
        source_revision: 1,
        logical_source_key: `household:household-1:recipe_contributed:${input.publication.identity.publicationId}`,
        payload_digest: expect.stringMatching(/^sha256:[0-9a-f]{64}$/),
        projection_state: 'projection_pending',
        timezone_revision: 1,
      },
    ]);
    expect(
      await db.getAllAsync(
        'select action, resulting_state from recipe_publication_operations order by rowid',
      ),
    ).toEqual([
      { action: 'complete', resulting_state: 'active' },
      { action: 'reverse', resulting_state: 'reversed' },
      { action: 'restore', resulting_state: 'active' },
    ]);
  });

  it('converges to one stored publication when a second device submits the same publication', async () => {
    const deviceA = createSaveInput();
    const first = await saveRecipePublicationAggregate(db, deviceA);

    // Das zweite Geraet kennt dieselbe Publication ID, aber eine eigene
    // Operation ID und einen eigenen lokalen Zeitpunkt. Der erste Abschluss
    // bleibt massgeblich und es entsteht kein zweiter Datensatz.
    const deviceB = {
      ...deviceA,
      publication: {
        ...deviceA.publication,
        identity: {
          publicationId: deviceA.publication.identity.publicationId,
          operationId: assertOperationId('device-b-operation'),
        },
        occurredAt: '2026-11-24T10:01:00.000Z',
      },
    };
    const second = await saveRecipePublicationAggregate(db, deviceB);

    expect(second).toEqual(first);
    expect(second.operationId).toBe(deviceA.publication.identity.operationId);
    expect(await db.getAllAsync('select id from recipe_publications')).toHaveLength(1);
    expect(await db.getAllAsync('select id from recipe_publication_evidence')).toHaveLength(1);
    expect(await db.getAllAsync('select id from recipe_publication_operations')).toHaveLength(1);
    expect(await db.getAllAsync('select entity from outbox')).toHaveLength(5);
  });

  it('creates no second source outcome for a later edit', async () => {
    const input = createSaveInput();
    await saveRecipePublicationAggregate(db, input);

    // Ein spaeterer Edit laeuft ohne Publication-Identity: Der fachliche
    // Edit wird gespeichert, erzeugt aber keine zweite Quelle.
    const edit = await saveRecipePublicationAggregate(db, {
      recipeId: 'recipe-1',
      householdId: 'household-1',
      mutations: [
        {
          entity: 'recipes',
          entityId: 'recipe-1',
          op: 'update',
          payload: { id: 'recipe-1', household_id: 'household-1', title: 'Neue Tomatensuppe' },
        },
      ],
    });

    expect(edit).toEqual({
      recipeId: 'recipe-1',
      publicationId: null,
      operationId: null,
      contributed: false,
    });
    expect(await db.getFirstAsync('select title from recipes where id = ?', ['recipe-1'])).toEqual({
      title: 'Neue Tomatensuppe',
    });
    expect(await db.getAllAsync('select id, state from recipe_publications')).toEqual([
      { id: String(input.publication.identity.publicationId), state: 'active' },
    ]);
    expect(await db.getAllAsync('select id from recipe_publication_evidence')).toHaveLength(1);
    expect(await db.getAllAsync('select id from recipe_publication_operations')).toHaveLength(1);
  });

  it('keeps a withdraw retry with the same operation id idempotent', async () => {
    const input = createSaveInput();
    await saveRecipePublicationAggregate(db, input);
    const publicationId = String(input.publication.identity.publicationId);

    // Der Port liefert `void` — das Kommando wird aus der Transaktion mitgenommen.
    type CounteractionCommand = Awaited<
      ReturnType<typeof applyRecipePublicationCounteractionInTransaction>
    >;
    const applyReverse = async (): Promise<CounteractionCommand> => {
      let command: CounteractionCommand | null = null;
      await db.withExclusiveTransactionAsync(async (txn) => {
        command = await applyRecipePublicationCounteractionInTransaction(txn, {
          publicationId,
          householdId: 'household-1',
          action: 'reverse',
          operationId: 'withdraw-retry-op',
          createdAt: '2026-11-24T10:05:00.000Z',
        });
      });
      if (!command) throw new Error('Gegenaktion ohne Kommando.');
      return command;
    };

    const first = await applyReverse();
    const retry = await applyReverse();

    expect(retry.operationId).toBe(first.operationId);
    expect(retry.source.logicalSourceKey).toBe(first.source.logicalSourceKey);
    expect(await db.getAllAsync('select id, state from recipe_publications')).toEqual([
      { id: publicationId, state: 'reversed' },
    ]);
    expect(
      await db.getAllAsync('select action from recipe_publication_operations order by rowid'),
    ).toEqual([{ action: 'complete' }, { action: 'reverse' }]);
  });

  it('rejects counteractions from the wrong state and unknown publications', async () => {
    const input = createSaveInput();
    await saveRecipePublicationAggregate(db, input);
    const publicationId = String(input.publication.identity.publicationId);

    // Restore ist nur aus dem Zustand `reversed` erlaubt.
    await expect(
      db.withExclusiveTransactionAsync(async (txn) => {
        await applyRecipePublicationCounteractionInTransaction(txn, {
          publicationId,
          householdId: 'household-1',
          action: 'restore',
          operationId: 'restore-too-early',
          createdAt: '2026-11-24T10:05:00.000Z',
        });
      }),
    ).rejects.toThrow('nicht mit restore');

    await expect(
      db.withExclusiveTransactionAsync(async (txn) => {
        await applyRecipePublicationCounteractionInTransaction(txn, {
          publicationId: 'missing-publication',
          householdId: 'household-1',
          action: 'reverse',
          operationId: 'reverse-missing',
          createdAt: '2026-11-24T10:06:00.000Z',
        });
      }),
    ).rejects.toThrow('Gegenaktion fehlt');

    await db.withExclusiveTransactionAsync(async (txn) => {
      await applyRecipePublicationCounteractionInTransaction(txn, {
        publicationId,
        householdId: 'household-1',
        action: 'reverse',
        operationId: 'withdraw-op',
        createdAt: '2026-11-24T10:07:00.000Z',
      });
    });

    // Ein zweites Withdraw mit neuer Operation ID ist ein unzulaessiger Uebergang.
    await expect(
      db.withExclusiveTransactionAsync(async (txn) => {
        await applyRecipePublicationCounteractionInTransaction(txn, {
          publicationId,
          householdId: 'household-1',
          action: 'reverse',
          operationId: 'withdraw-op-second',
          createdAt: '2026-11-24T10:08:00.000Z',
        });
      }),
    ).rejects.toThrow('nicht mit reverse');

    expect(await db.getAllAsync('select id, state from recipe_publications')).toEqual([
      { id: publicationId, state: 'reversed' },
    ]);
    expect(
      await db.getAllAsync('select action from recipe_publication_operations order by rowid'),
    ).toEqual([{ action: 'complete' }, { action: 'reverse' }]);
  });

  describe('counteraction hooks against the real local database', () => {
    let queryClient: QueryClient;

    function wrapper({ children }: { children: ReactNode }) {
      return createElement(QueryClientProvider, { client: queryClient }, children);
    }

    beforeEach(() => {
      mockGetDatabase.mockResolvedValue(db as unknown as SerializedSqlDatabase);
      // gcTime Infinity verhindert endlose GC-Timer nach dem Test (siehe use-recipes.test.tsx).
      queryClient = new QueryClient({
        defaultOptions: {
          queries: { retry: false, gcTime: Number.POSITIVE_INFINITY },
          mutations: { retry: false, gcTime: Number.POSITIVE_INFINITY },
        },
      });
    });

    afterEach(() => queryClient.clear());

    it('withdraws an active publication on delete and keeps the retry free of duplicates', async () => {
      const input = createSaveInput();
      await saveRecipePublicationAggregate(db, input);
      const publicationId = String(input.publication.identity.publicationId);

      const { result } = await renderHook(() => useDeleteRecipeMutation(), { wrapper });
      await act(async () => {
        await result.current.mutateAsync({
          id: 'recipe-1',
          household_id: 'household-1',
          operation_id: 'withdraw-op-1',
        });
      });
      await waitFor(() => expect(result.current.isSuccess).toBe(true));

      expect(await db.getAllAsync('select id, state from recipe_publications')).toEqual([
        { id: publicationId, state: 'reversed' },
      ]);
      expect(
        await db.getAllAsync('select action from recipe_publication_operations order by rowid'),
      ).toEqual([{ action: 'complete' }, { action: 'reverse' }]);
      expect(
        await db.getFirstAsync('select deleted_at from recipes where id = ?', ['recipe-1']),
      ).toEqual({ deleted_at: expect.any(Number) });
      const outboxAfterDelete = await db.getAllAsync<{ op: string }>('select op from outbox');
      expect(outboxAfterDelete.filter(({ op }) => op === 'delete')).toHaveLength(4);

      // Retry nach verlorener Antwort: gleiche Operation ID, keine Duplikate.
      const { result: retryResult } = await renderHook(() => useDeleteRecipeMutation(), {
        wrapper,
      });
      await act(async () => {
        await retryResult.current.mutateAsync({
          id: 'recipe-1',
          household_id: 'household-1',
          operation_id: 'withdraw-op-1',
        });
      });
      await waitFor(() => expect(retryResult.current.isSuccess).toBe(true));

      expect(
        await db.getAllAsync('select action from recipe_publication_operations order by rowid'),
      ).toEqual([{ action: 'complete' }, { action: 'reverse' }]);
      const outboxAfterRetry = await db.getAllAsync<{ op: string }>('select op from outbox');
      expect(outboxAfterRetry.filter(({ op }) => op === 'delete')).toHaveLength(4);
    });

    it('restores a withdrawn publication via restore and republish', async () => {
      const input = createSaveInput();
      await saveRecipePublicationAggregate(db, input);
      const publicationId = String(input.publication.identity.publicationId);

      const { result: deleteResult } = await renderHook(() => useDeleteRecipeMutation(), {
        wrapper,
      });
      await act(async () => {
        await deleteResult.current.mutateAsync({
          id: 'recipe-1',
          household_id: 'household-1',
          operation_id: 'withdraw-op-2',
        });
      });
      await waitFor(() => expect(deleteResult.current.isSuccess).toBe(true));

      const { result: restoreResult } = await renderHook(() => useRestoreRecipeMutation(), {
        wrapper,
      });
      await act(async () => {
        await restoreResult.current.mutateAsync({
          id: 'recipe-1',
          household_id: 'household-1',
          operation_id: 'restore-op-1',
        });
      });
      await waitFor(() => expect(restoreResult.current.isSuccess).toBe(true));

      expect(await db.getAllAsync('select id, state from recipe_publications')).toEqual([
        { id: publicationId, state: 'active' },
      ]);
      expect(
        await db.getAllAsync('select action from recipe_publication_operations order by rowid'),
      ).toEqual([{ action: 'complete' }, { action: 'reverse' }, { action: 'restore' }]);

      // Republish nutzt denselben Restore-Pfad nach einem erneuten Withdraw.
      const { result: withdrawAgainResult } = await renderHook(() => useDeleteRecipeMutation(), {
        wrapper,
      });
      await act(async () => {
        await withdrawAgainResult.current.mutateAsync({
          id: 'recipe-1',
          household_id: 'household-1',
          operation_id: 'withdraw-op-3',
        });
      });
      await waitFor(() => expect(withdrawAgainResult.current.isSuccess).toBe(true));

      const { result: republishResult } = await renderHook(() => useRepublishRecipeMutation(), {
        wrapper,
      });
      await act(async () => {
        await republishResult.current.mutateAsync({
          id: 'recipe-1',
          household_id: 'household-1',
          operation_id: 'republish-op-1',
        });
      });
      await waitFor(() => expect(republishResult.current.isSuccess).toBe(true));

      expect(await db.getAllAsync('select id, state from recipe_publications')).toEqual([
        { id: publicationId, state: 'active' },
      ]);
      expect(
        await db.getAllAsync('select action from recipe_publication_operations order by rowid'),
      ).toEqual([
        { action: 'complete' },
        { action: 'reverse' },
        { action: 'restore' },
        { action: 'reverse' },
        { action: 'restore' },
      ]);
    });
  });
});
