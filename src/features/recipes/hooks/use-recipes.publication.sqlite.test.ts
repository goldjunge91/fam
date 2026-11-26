import {
  applyRecipePublicationCounteractionInTransaction,
  createRecipePublicationIdentity,
  type RecipePublicationSnapshotInput,
} from '@/features/recipes/domain/recipe-publication';
import {
  type RecipeAggregateMutationInput,
  saveRecipePublicationAggregate,
} from '@/features/recipes/hooks/use-recipes';
import {
  applyLocalSchema,
  createTestDatabase,
  type TestDatabase,
} from '../../../../test/node-sqlite-adapter';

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
    // Test harness only: the generated local schema predates these declared fields.
    // Remove this setup after the local migration is regenerated.
    await db.execAsync(`
      alter table recipe_publications add column source_revision integer not null default 0;
      alter table recipe_publications add column logical_source_key text not null default '';
      alter table recipe_publications add column payload_digest text not null default '';
      alter table recipe_publications add column projection_state text not null default 'projection_pending';
      alter table recipe_publications add column timezone_revision integer not null default 1;
    `);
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
});
