import { assertEquals } from 'jsr:@std/assert@1';

import { CONTEXT_LIMITS } from './context-limits.ts';
import type { GatewayFoodRules } from './handler.ts';

type FakeResponse = {
  data: unknown[] | Record<string, unknown> | null;
  error: { message: string } | null;
  count?: number;
};

const EMPTY_RULE_SNAPSHOT: GatewayFoodRules = {
  allergies: [],
  allergyCodes: [],
  customAllergies: [],
  intolerances: [],
  intoleranceCodes: [],
  customIntolerances: [],
  avoidFoods: [],
  dislikedFoods: [],
  updatedAt: `hmac-sha256:${'0'.repeat(64)}`,
};

type FakeOrder = {
  column: string;
  ascending: boolean;
  nullsFirst: boolean;
};

type FakeCall = {
  table: string;
  select: string | null;
  filters: Array<{ kind: string; column: string; value: unknown }>;
  orders: FakeOrder[];
  limit: number | null;
};

function compareFakeValues(left: unknown, right: unknown, order: FakeOrder): number {
  if (left === right) return 0;
  if (left === null || left === undefined) return order.nullsFirst ? -1 : 1;
  if (right === null || right === undefined) return order.nullsFirst ? 1 : -1;

  const comparison = typeof left === 'number' && typeof right === 'number'
    ? left - right
    : String(left).localeCompare(String(right), 'de');
  return order.ascending ? comparison : -comparison;
}

class FakeQuery {
  constructor(
    private readonly call: FakeCall,
    private readonly response: FakeResponse,
  ) {}

  select(columns: string): this {
    this.call.select = columns;
    return this;
  }

  eq(column: string, value: unknown): this {
    this.call.filters.push({ kind: 'eq', column, value });
    return this;
  }

  is(column: string, value: unknown): this {
    this.call.filters.push({ kind: 'is', column, value });
    return this;
  }

  ilike(column: string, value: string): this {
    this.call.filters.push({ kind: 'ilike', column, value });
    return this;
  }

  gt(column: string, value: unknown): this {
    this.call.filters.push({ kind: 'gt', column, value });
    return this;
  }

  gte(column: string, value: unknown): this {
    this.call.filters.push({ kind: 'gte', column, value });
    return this;
  }

  lte(column: string, value: unknown): this {
    this.call.filters.push({ kind: 'lte', column, value });
    return this;
  }

  in(column: string, value: string[]): this {
    this.call.filters.push({ kind: 'in', column, value });
    return this;
  }

  neq(column: string, value: unknown): this {
    this.call.filters.push({ kind: 'neq', column, value });
    return this;
  }

  order(
    column: string,
    options?: { ascending?: boolean; nullsFirst?: boolean },
  ): this {
    const ascending = options?.ascending ?? true;
    this.call.orders.push({
      column,
      ascending,
      nullsFirst: options?.nullsFirst ?? !ascending,
    });
    return this;
  }

  limit(value: number): this {
    this.call.limit = value;
    return this;
  }

  private materializedResponse(): FakeResponse {
    if (!Array.isArray(this.response.data)) return this.response;

    const filteredData = this.response.data.filter((row) => {
      if (typeof row !== 'object' || row === null || Array.isArray(row)) return true;
      const record = row as Record<string, unknown>;
      return this.call.filters.every(({ kind, column, value }) => {
        const rowValue = record[column];
        if (kind === 'gte' && typeof rowValue === 'string' && typeof value === 'string') {
          return rowValue >= value;
        }
        if (kind === 'lte' && typeof rowValue === 'string' && typeof value === 'string') {
          return rowValue <= value;
        }
        return true;
      });
    });
    const data = [...filteredData].sort((left, right) => {
      if (
        typeof left !== 'object' || left === null || Array.isArray(left) ||
        typeof right !== 'object' || right === null || Array.isArray(right)
      ) return 0;
      for (const order of this.call.orders) {
        const comparison = compareFakeValues(
          (left as Record<string, unknown>)[order.column],
          (right as Record<string, unknown>)[order.column],
          order,
        );
        if (comparison !== 0) return comparison;
      }
      return 0;
    });
    return {
      ...this.response,
      data: this.call.limit === null ? data : data.slice(0, this.call.limit),
    };
  }

  maybeSingle(): Promise<FakeResponse> {
    return Promise.resolve(this.materializedResponse());
  }

  then<TResult1 = FakeResponse, TResult2 = never>(
    onfulfilled?: ((value: FakeResponse) => TResult1 | PromiseLike<TResult1>) | null,
    onrejected?: ((reason: unknown) => TResult2 | PromiseLike<TResult2>) | null,
  ): PromiseLike<TResult1 | TResult2> {
    return Promise.resolve(this.materializedResponse()).then(onfulfilled, onrejected);
  }
}

function fakeClient(
  responses: Record<string, FakeResponse[]>,
): { client: unknown; calls: FakeCall[] } {
  const calls: FakeCall[] = [];
  return {
    client: {
      from(table: string) {
        const call: FakeCall = { table, select: null, filters: [], orders: [], limit: null };
        calls.push(call);
        const response = responses[table]?.shift() ?? { data: [], error: null };
        return new FakeQuery(call, response);
      },
    },
    calls,
  };
}

function pageRecipeData(recipeId = 'recipe-page', title = 'Seitengericht') {
  return {
    id: recipeId,
    household_id: 'household-1',
    title,
    prep_time_minutes: 5,
    cook_time_minutes: 10,
    default_servings: 2,
    dietary_tags: ['vegetarian'],
    deleted_at: null,
    updated_at: '2026-11-01T00:00:00.000Z',
  };
}

function recipeRows(recipeId = 'recipe-page') {
  return {
    recipe_components: [{
      data: [{ id: `component-${recipeId}`, recipe_id: recipeId, name: 'Hauptzutat' }],
      error: null,
    }],
    recipe_component_items: [{
      data: [{
        id: `item-${recipeId}`,
        recipe_id: recipeId,
        product_id: 'product-tomato',
        sub_component_id: null,
        quantity: 1,
        unit: 'piece',
        ingredient_mapping: {
          version: 1,
          status: 'unknown',
          ingredientIds: [],
          complete: false,
        },
        ingredient_source_type: null,
        ingredient_source_id: null,
        ingredient_source_url: null,
        ingredient_source_version: null,
        ingredient_source_license: null,
        products: { name: 'Tomate' },
      }],
      error: null,
    }],
  };
}

async function loadContextModule() {
  Deno.env.set('SUPABASE_URL', 'http://127.0.0.1:54321');
  Deno.env.set('SUPABASE_ANON_KEY', 'local-anon');
  Deno.env.set('SUPABASE_SECRET_KEYS', JSON.stringify({ default: 'local-service' }));
  return await import('./index.ts');
}

Deno.test('loads only the explicit page recipe and keeps shopping names as bounded snapshots', async () => {
  const { loadCookingContext } = await loadContextModule();
  const shoppingNames = Array.from(
    { length: CONTEXT_LIMITS.recipeNamesPerShoppingItem + 2 },
    (_, index) => `Rezept ${index}`,
  );
  const { client, calls } = fakeClient({
    fridge_items: [{ data: [], error: null, count: 0 }],
    shopping_list_items: [{
      data: [{
        id: 'shopping-1',
        product_id: null,
        name: 'Tomaten',
        quantity: 1,
        unit: 'piece',
        category_id: null,
        store_id: null,
        checked_at: null,
        recipe_names: shoppingNames,
      }],
      error: null,
      count: 1,
    }],
    recipes: [{ data: [pageRecipeData()], error: null }],
    ...recipeRows(),
  });

  const result = await loadCookingContext(
    'household-1',
    'Bearer user-token',
    { ...EMPTY_RULE_SNAPSHOT, allergyCodes: ['peanuts'] },
    ['milk'],
    { kind: 'recipe', recipeId: 'recipe-page' },
    client as never,
    undefined,
    { mode: 'all' },
  );

  assertEquals(result.ok, true);
  if (!result.ok) throw new Error('expected context to load');
  assertEquals(result.context.householdRecipes?.map((recipe) => recipe.recipeId), ['recipe-page']);
  assertEquals(
    result.context.shoppingList?.[0]?.recipeNames.length,
    CONTEXT_LIMITS.recipeNamesPerShoppingItem,
  );
  assertEquals(result.context.shoppingList?.[0]?.recipeNamesTruncated, true);
  assertEquals(result.context.shoppingList?.[0]?.recipeNamesOmittedCount, 2);
  assertEquals(result.context.shoppingList?.[0]?.productId, null);
  assertEquals(result.context.recipes, []);
  assertEquals(result.context.householdRecipes?.[0]?.allergenProjection?.allergenIds, [
    'EU_05_PEANUTS',
    'EU_07_MILK',
  ]);
  assertEquals(calls.filter((call) => call.table === 'recipes').length, 1);
  assertEquals(calls.some((call) => call.table === 'catalog_recipe_component_items'), false);
});

Deno.test('loads a bounded set of active household alternatives for an explicit stock check', async () => {
  const { loadCookingContext } = await loadContextModule();
  const selectedRows = recipeRows('recipe-page');
  const alternativeRows = recipeRows('recipe-alternative');
  const { client, calls } = fakeClient({
    fridge_items: [{ data: [], error: null, count: 0 }],
    shopping_list_items: [{ data: [], error: null, count: 0 }],
    recipes: [
      { data: [pageRecipeData()], error: null },
      {
        data: [
          pageRecipeData('recipe-alternative', 'Alternative'),
          {
            ...pageRecipeData('recipe-deleted', 'Deleted'),
            deleted_at: '2026-11-01T00:00:00.000Z',
          },
          { ...pageRecipeData('recipe-other-household', 'Other'), household_id: 'household-2' },
          pageRecipeData('recipe-page', 'Selected'),
        ],
        error: null,
      },
    ],
    recipe_components: [...selectedRows.recipe_components, ...alternativeRows.recipe_components],
    recipe_component_items: [
      ...selectedRows.recipe_component_items,
      ...alternativeRows.recipe_component_items,
    ],
  });

  const result = await loadCookingContext(
    'household-1',
    'Bearer user-token',
    null,
    [],
    { kind: 'recipe', recipeId: 'recipe-page' },
    client as never,
    undefined,
    undefined,
    undefined,
    true,
  );

  assertEquals(result.ok, true);
  if (!result.ok) throw new Error('expected context to load');
  assertEquals(result.context.householdRecipes?.map((recipe) => recipe.recipeId), [
    'recipe-page',
    'recipe-alternative',
  ]);
  const recipeCalls = calls.filter((call) => call.table === 'recipes');
  assertEquals(recipeCalls.length, 2);
  assertEquals(recipeCalls[1]?.filters, [
    { kind: 'eq', column: 'household_id', value: 'household-1' },
    { kind: 'is', column: 'deleted_at', value: null },
    { kind: 'neq', column: 'id', value: 'recipe-page' },
  ]);
  assertEquals(recipeCalls[1]?.orders, [
    { column: 'title', ascending: true, nullsFirst: false },
    { column: 'id', ascending: true, nullsFirst: false },
  ]);
  assertEquals(recipeCalls[1]?.limit, CONTEXT_LIMITS.pageRecipeAlternatives);
});

Deno.test('keeps the selected recipe when optional alternative ingredients fail to load', async () => {
  const { loadCookingContext } = await loadContextModule();
  const selectedRows = recipeRows('recipe-page');
  const { client } = fakeClient({
    fridge_items: [{ data: [], error: null, count: 0 }],
    shopping_list_items: [{ data: [], error: null, count: 0 }],
    recipes: [
      { data: [pageRecipeData()], error: null },
      { data: [pageRecipeData('recipe-alternative', 'Alternative')], error: null },
    ],
    recipe_components: [
      ...selectedRows.recipe_components,
      { data: null, error: { message: 'optional alternative query failed' } },
    ],
    recipe_component_items: [
      ...selectedRows.recipe_component_items,
      { data: [], error: null },
    ],
  });

  const result = await loadCookingContext(
    'household-1',
    'Bearer user-token',
    null,
    [],
    { kind: 'recipe', recipeId: 'recipe-page' },
    client as never,
    undefined,
    undefined,
    undefined,
    true,
  );

  assertEquals(result.ok, true);
  if (!result.ok) throw new Error('expected context to load');
  assertEquals(result.context.householdRecipes?.map((recipe) => recipe.recipeId), ['recipe-page']);
});

Deno.test('loads visible meal-plan recipes in date order without an unrelated household fallback', async () => {
  const { loadCookingContext } = await loadContextModule();
  const mealEntries = Array.from({ length: CONTEXT_LIMITS.mealPlanEntries + 1 }, (_, index) => ({
    id: `entry-${index}`,
    entry_date: `2026-11-${String(9 + Math.min(index, 6)).padStart(2, '0')}`,
    meal_slot: 'dinner',
    recipe_id: 'recipe-page',
    custom_title: null,
    custom_ingredients: [],
    portions: 2,
  }));
  const { client, calls } = fakeClient({
    fridge_items: [{ data: [], error: null, count: 0 }],
    shopping_list_items: [{ data: [], error: null, count: 0 }],
    meal_plans: [{
      data: { id: 'plan-1', name: 'Woche', week_start_date: '2026-11-09' },
      error: null,
    }],
    meal_plan_entries: [{ data: mealEntries, error: null, count: mealEntries.length }],
    recipes: [{ data: [pageRecipeData()], error: null }],
    ...recipeRows(),
  });

  const result = await loadCookingContext(
    'household-1',
    'Bearer user-token',
    null,
    [],
    { kind: 'meal_plan', weekStartDate: '2026-11-09' },
    client as never,
  );

  assertEquals(result.ok, true);
  if (!result.ok) throw new Error('expected context to load');
  assertEquals(result.context.mealPlan?.entries.length, CONTEXT_LIMITS.mealPlanEntries);
  assertEquals(result.context.mealPlan?.truncated, true);
  assertEquals(result.context.mealPlan?.omittedCount, 1);
  assertEquals(result.context.householdRecipes?.map((recipe) => recipe.recipeId), ['recipe-page']);
  assertEquals(calls.filter((call) => call.table === 'recipes').length, 1);
});

Deno.test('loads a bounded and stable household recipe selection for the general assistant', async () => {
  const { loadCookingContext } = await loadContextModule();
  const alphaRows = recipeRows('recipe-alpha');
  const zetaRows = recipeRows('recipe-zeta');
  const { client, calls } = fakeClient({
    fridge_items: [{ data: [], error: null, count: 0 }],
    shopping_list_items: [{ data: [], error: null, count: 0 }],
    recipes: [{
      data: [
        pageRecipeData('recipe-zeta', 'Zeta'),
        { ...pageRecipeData('recipe-global', 'Global'), household_id: 'household-2' },
        pageRecipeData('recipe-alpha', 'Alpha'),
      ],
      error: null,
    }],
    recipe_components: [
      ...alphaRows.recipe_components,
      ...zetaRows.recipe_components,
    ],
    recipe_component_items: [
      ...alphaRows.recipe_component_items,
      ...zetaRows.recipe_component_items,
    ],
  });

  const result = await loadCookingContext(
    'household-1',
    'Bearer user-token',
    null,
    [],
    undefined,
    client as never,
    undefined,
    { mode: 'all' },
  );

  assertEquals(result.ok, true);
  if (!result.ok) throw new Error('expected context to load');
  assertEquals(result.context.householdRecipes?.map((recipe) => recipe.recipeId), [
    'recipe-alpha',
    'recipe-zeta',
  ]);
  const recipeCall = calls.find((call) => call.table === 'recipes');
  assertEquals(recipeCall?.filters, [
    { kind: 'eq', column: 'household_id', value: 'household-1' },
    { kind: 'is', column: 'deleted_at', value: null },
  ]);
  assertEquals(recipeCall?.orders, [
    { column: 'title', ascending: true, nullsFirst: false },
    { column: 'id', ascending: true, nullsFirst: false },
  ]);
  assertEquals(recipeCall?.limit, CONTEXT_LIMITS.householdRecipes + 1);
  assertEquals(result.context.householdRecipesTruncated, undefined);
});

Deno.test('marks an all-recipes lookup truncated when a recipe exists after the context limit', async () => {
  const { loadCookingContext } = await loadContextModule();
  const { client, calls } = fakeClient({
    fridge_items: [{ data: [], error: null, count: 0 }],
    shopping_list_items: [{ data: [], error: null, count: 0 }],
    recipes: [{
      data: Array.from(
        { length: CONTEXT_LIMITS.householdRecipes + 1 },
        (_, index) => pageRecipeData(`recipe-${String(index).padStart(2, '0')}`, `Recipe ${index}`),
      ),
      error: null,
    }],
  });

  const result = await loadCookingContext(
    'household-1',
    'Bearer user-token',
    null,
    [],
    undefined,
    client as never,
    undefined,
    { mode: 'all' },
  );

  assertEquals(result.ok, true);
  if (!result.ok) throw new Error('expected context to load');
  assertEquals(result.context.householdRecipesTruncated, true);
  assertEquals(result.context.householdRecipes?.length, 0);
  assertEquals(
    calls.find((call) => call.table === 'recipes')?.limit,
    CONTEXT_LIMITS.householdRecipes + 1,
  );
});

Deno.test('resolves proposal recipe ids only from active recipes in the requested household', async () => {
  const { loadCookingContext } = await loadContextModule();
  const targetRows = recipeRows('recipe-target');
  const { client, calls } = fakeClient({
    fridge_items: [{ data: [], error: null, count: 0 }],
    shopping_list_items: [{ data: [], error: null, count: 0 }],
    recipes: [{
      data: [
        pageRecipeData('recipe-target', 'Ziel'),
        { ...pageRecipeData('recipe-global', 'Ziel'), household_id: 'household-2' },
        { ...pageRecipeData('recipe-deleted', 'Ziel'), deleted_at: '2026-11-01T00:00:00.000Z' },
      ],
      error: null,
    }],
    recipe_components: targetRows.recipe_components,
    recipe_component_items: targetRows.recipe_component_items,
  });

  const result = await loadCookingContext(
    'household-1',
    'Bearer user-token',
    null,
    [],
    undefined,
    client as never,
    undefined,
    { mode: 'ids', recipeIds: ['recipe-target'] },
  );

  assertEquals(result.ok, true);
  if (!result.ok) throw new Error('expected context to load');
  assertEquals(result.context.householdRecipes?.map((recipe) => recipe.recipeId), [
    'recipe-target',
  ]);
  const recipeCall = calls.find((call) => call.table === 'recipes');
  assertEquals(recipeCall?.filters, [
    { kind: 'eq', column: 'household_id', value: 'household-1' },
    { kind: 'is', column: 'deleted_at', value: null },
    { kind: 'in', column: 'id', value: ['recipe-target'] },
  ]);
  assertEquals(recipeCall?.orders, []);
});

Deno.test('loads an exact named recipe before bounded alternatives and page context', async () => {
  const { loadCookingContext } = await loadContextModule();
  const targetRows = recipeRows('recipe-quiche');
  const pageRows = recipeRows('recipe-page');
  const alternativeRows = recipeRows('recipe-alternative');
  const target = pageRecipeData('recipe-quiche', 'Quiche Lorraine');
  const page = pageRecipeData('recipe-page', 'Kartoffelauflauf');
  const { client, calls } = fakeClient({
    fridge_items: [{ data: [], error: null, count: 0 }],
    shopping_list_items: [{ data: [], error: null, count: 0 }],
    recipes: [
      { data: [target], error: null },
      { data: [target, page], error: null },
      { data: [pageRecipeData('recipe-alternative', 'Zucchini-Pfanne')], error: null },
    ],
    recipe_components: [
      ...targetRows.recipe_components,
      ...pageRows.recipe_components,
      ...alternativeRows.recipe_components,
    ],
    recipe_component_items: [
      ...targetRows.recipe_component_items,
      ...pageRows.recipe_component_items,
      ...alternativeRows.recipe_component_items,
    ],
  });

  const result = await loadCookingContext(
    'household-1',
    'Bearer user-token',
    null,
    [],
    { kind: 'recipe', recipeId: 'recipe-page' },
    client as never,
    undefined,
    { mode: 'title', title: 'Quiche Lorraine' },
    undefined,
    true,
  );

  assertEquals(result.ok, true);
  if (!result.ok) throw new Error('expected context to load');
  assertEquals(result.context.householdRecipes?.map((recipe) => recipe.recipeId), [
    'recipe-quiche',
    'recipe-page',
    'recipe-alternative',
  ]);
  assertEquals(calls.filter((call) => call.table === 'recipes').map((call) => call.filters), [
    [
      { kind: 'eq', column: 'household_id', value: 'household-1' },
      { kind: 'is', column: 'deleted_at', value: null },
      { kind: 'ilike', column: 'title', value: 'Quiche Lorraine' },
    ],
    [
      { kind: 'eq', column: 'household_id', value: 'household-1' },
      { kind: 'is', column: 'deleted_at', value: null },
      { kind: 'in', column: 'id', value: ['recipe-quiche', 'recipe-page'] },
    ],
    [
      { kind: 'eq', column: 'household_id', value: 'household-1' },
      { kind: 'is', column: 'deleted_at', value: null },
      { kind: 'neq', column: 'id', value: 'recipe-quiche' },
    ],
  ]);
  assertEquals(calls.find((call) => call.table === 'recipes')?.limit, 2);
});

Deno.test('rejects missing and ambiguous named recipe titles before loading ingredients', async () => {
  const { loadCookingContext } = await loadContextModule();
  const cases = [
    { recipes: [], expectedError: 'recipe_not_found' },
    {
      recipes: [
        pageRecipeData('recipe-1', 'Quiche Lorraine'),
        pageRecipeData('recipe-2', 'Quiche Lorraine'),
      ],
      expectedError: 'recipe_name_ambiguous',
    },
  ];
  for (const testCase of cases) {
    const { client, calls } = fakeClient({
      fridge_items: [{ data: [], error: null, count: 0 }],
      shopping_list_items: [{ data: [], error: null, count: 0 }],
      recipes: [{ data: testCase.recipes, error: null }],
    });

    const result = await loadCookingContext(
      'household-1',
      'Bearer user-token',
      null,
      [],
      undefined,
      client as never,
      undefined,
      { mode: 'title', title: 'Quiche Lorraine' },
    );

    assertEquals(result.ok, false);
    if (result.ok) throw new Error('expected named recipe lookup to fail');
    assertEquals(result.error, testCase.expectedError);
    assertEquals(calls.filter((call) => call.table === 'recipe_components'), []);
    assertEquals(calls.filter((call) => call.table === 'recipe_component_items'), []);
  }
});

Deno.test('keeps page-context recipe priority over an additional household selection', async () => {
  const { loadCookingContext } = await loadContextModule();
  const { client } = fakeClient({
    fridge_items: [{ data: [], error: null, count: 0 }],
    shopping_list_items: [{ data: [], error: null, count: 0 }],
    recipes: [{ data: [pageRecipeData()], error: null }],
    ...recipeRows(),
  });

  const result = await loadCookingContext(
    'household-1',
    'Bearer user-token',
    null,
    [],
    { kind: 'recipe', recipeId: 'recipe-page' },
    client as never,
    undefined,
    { mode: 'all' },
  );

  assertEquals(result.ok, true);
  if (!result.ok) throw new Error('expected context to load');
  assertEquals(result.context.householdRecipes?.map((recipe) => recipe.recipeId), ['recipe-page']);
});

Deno.test('loads valid imported recipe positions without inventing product or food-rule mappings', async () => {
  const { loadCookingContext } = await loadContextModule();
  for (const sourceType of ['import_source', 'recipe_text']) {
    const rows = recipeRows();
    const { client, calls } = fakeClient({
      fridge_items: [{ data: [], error: null, count: 0 }],
      shopping_list_items: [{ data: [], error: null, count: 0 }],
      recipes: [{ data: [pageRecipeData()], error: null }],
      ...rows,
      recipe_component_items: [{
        data: [{
          ...rows.recipe_component_items[0].data[0],
          product_id: null,
          products: null,
          source_text: 'Kartoffeln',
          ingredient_source_type: sourceType,
          quantity: 300,
          unit: 'g',
        }],
        error: null,
      }],
    });
    const result = await loadCookingContext(
      'household-1',
      'Bearer user-token',
      EMPTY_RULE_SNAPSHOT,
      [],
      { kind: 'recipe', recipeId: 'recipe-page' },
      client as never,
    );
    assertEquals(result.ok, true);
    if (!result.ok) throw new Error('expected context to load');
    if (sourceType === 'import_source') {
      const recipe = result.context.householdRecipes?.[0];
      assertEquals(recipe?.ingredients[0]?.normalizedName, 'Kartoffeln');
      assertEquals(recipe?.ingredients[0]?.quantity, 300);
      assertEquals(recipe?.ingredients[0]?.unit, 'g');
      assertEquals(recipe?.ingredients[0]?.productId, null);
      assertEquals(recipe?.canonicalIngredientMappingComplete, false);
      assertEquals(
        calls.find((call) => call.table === 'recipe_component_items')?.select?.includes(
          'source_text',
        ),
        true,
      );
    } else {
      assertEquals(result.context.householdRecipes, []);
      assertEquals(result.context.unavailableRecipeIds, ['recipe-page']);
    }
  }
});

Deno.test('loads displayed inventory amounts and package contents from stored thousandths', async () => {
  const { loadCookingContext } = await loadContextModule();
  const { client, calls } = fakeClient({
    fridge_items: [{
      data: [{
        id: 'lot-passata',
        product_id: null,
        name: 'Passierte Tomaten',
        quantity: 1000,
        unit: 'package',
        package_size: 500000,
        package_size_unit: 'g',
        expiry_date: null,
        location_id: null,
      }],
      error: null,
      count: 1,
    }],
    shopping_list_items: [{ data: [], error: null, count: 0 }],
  });
  const result = await loadCookingContext(
    'household-1',
    'Bearer user-token',
    null,
    [],
    undefined,
    client as never,
  );
  assertEquals(result.ok, true);
  if (!result.ok) throw new Error('expected context to load');
  const lot = result.context.inventory.lots[0];
  assertEquals(lot.quantity, 1);
  assertEquals(lot.packageSize, 500);
  assertEquals(lot.packageSizeUnit, 'g');
  assertEquals(
    calls.find((call) => call.table === 'fridge_items')?.select?.includes('package_size'),
    true,
  );
});

Deno.test('loads inventory by expiry relevance before applying the lot cap', async () => {
  const { loadCookingContext } = await loadContextModule();
  const pastDate = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString().slice(0, 10);
  const futureDate = new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString().slice(0, 10);
  const expiredRows = Array.from(
    { length: CONTEXT_LIMITS.inventoryLots + 1 },
    (_, index) => ({
      id: `expired-${String(index).padStart(3, '0')}`,
      product_id: null,
      name: `Expired ${String(index).padStart(3, '0')}`,
      quantity: 1,
      unit: 'piece',
      expiry_date: pastDate,
      location_id: null,
    }),
  );
  const { client, calls } = fakeClient({
    fridge_items: [{
      data: [
        ...expiredRows,
        {
          id: 'current-date-first',
          product_id: null,
          name: 'Noch verwendbar',
          quantity: 1,
          unit: 'piece',
          expiry_date: futureDate,
          location_id: null,
        },
      ],
      error: null,
      count: CONTEXT_LIMITS.inventoryLots + 2,
    }],
    shopping_list_items: [{ data: [], error: null, count: 0 }],
  });

  const result = await loadCookingContext(
    'household-1',
    'Bearer user-token',
    null,
    [],
    undefined,
    client as never,
  );

  assertEquals(result.ok, true);
  if (!result.ok) throw new Error('expected context to load');
  assertEquals(result.context.inventory.lots[0]?.lotId, 'current-date-first');
  assertEquals(result.context.inventory.lots.length, CONTEXT_LIMITS.inventoryLots);
  assertEquals(result.context.inventory.omittedCount, 2);
  assertEquals(result.context.inventory.scope, 'household');
  assertEquals(result.context.inventory.lots[0]?.expiryDate, futureDate);
  assertEquals(result.context.inventory.lots[0]?.bestBefore, null);
  assertEquals(result.context.inventory.lots[0]?.useBy, null);
  assertEquals(
    calls.find((call) => call.table === 'fridge_items')?.orders,
    [
      { column: 'expiry_date', ascending: false, nullsFirst: true },
      { column: 'name', ascending: true, nullsFirst: false },
      { column: 'id', ascending: true, nullsFirst: false },
    ],
  );
});

Deno.test('distinguishes fifty from fifty-one household lots across count fallbacks', async () => {
  const { loadCookingContext } = await loadContextModule();
  const cases = [
    { lotCount: CONTEXT_LIMITS.inventoryLots, reportedCount: CONTEXT_LIMITS.inventoryLots },
    { lotCount: CONTEXT_LIMITS.inventoryLots + 1 },
    { lotCount: CONTEXT_LIMITS.inventoryLots + 1, reportedCount: CONTEXT_LIMITS.inventoryLots },
  ];
  for (const { lotCount, reportedCount } of cases) {
    const rows = Array.from({ length: lotCount }, (_, index) => ({
      id: `lot-${index}`,
      product_id: null,
      name: `Lebensmittel ${index}`,
      quantity: 1,
      unit: 'piece',
      expiry_date: null,
      location_id: null,
    }));
    const { client, calls } = fakeClient({
      fridge_items: [{
        data: rows,
        error: null,
        ...(reportedCount === undefined ? {} : { count: reportedCount }),
      }],
      shopping_list_items: [{ data: [], error: null, count: 0 }],
    });

    const result = await loadCookingContext(
      'household-1',
      'Bearer user-token',
      null,
      [],
      undefined,
      client as never,
    );

    assertEquals(result.ok, true);
    if (!result.ok) throw new Error('expected context to load');
    assertEquals(result.context.inventory.lots.length, CONTEXT_LIMITS.inventoryLots);
    assertEquals(
      result.context.inventory.omittedCount ?? 0,
      lotCount - CONTEXT_LIMITS.inventoryLots,
    );
    assertEquals(
      result.context.inventory.truncated === true,
      lotCount > CONTEXT_LIMITS.inventoryLots,
    );
    assertEquals(
      calls.find((call) => call.table === 'fridge_items')?.limit,
      CONTEXT_LIMITS.inventoryLots + 1,
    );
  }
});

Deno.test('marks an explicit lot selection separately from full household inventory', async () => {
  const { loadCookingContext } = await loadContextModule();
  const { client, calls } = fakeClient({
    fridge_items: [{
      data: [{
        id: 'selected-lot',
        product_id: null,
        name: 'Tomate',
        quantity: 1,
        unit: 'piece',
        expiry_date: null,
        location_id: null,
      }],
      error: null,
      count: 1,
    }],
    shopping_list_items: [{ data: [], error: null, count: 0 }],
  });

  const result = await loadCookingContext(
    'household-1',
    'Bearer user-token',
    null,
    [],
    undefined,
    client as never,
    ['selected-lot'],
  );

  assertEquals(result.ok, true);
  if (!result.ok) throw new Error('expected context to load');
  assertEquals(result.context.inventory.scope, 'selected_lots');
  assertEquals(
    calls.find((call) => call.table === 'fridge_items')?.filters.find(
      (filter) => filter.kind === 'in',
    ),
    { kind: 'in', column: 'id', value: ['selected-lot'] },
  );
});

Deno.test('filters expired lots before limiting soon-to-use focus', async () => {
  const { loadCookingContext } = await loadContextModule();
  const today = new Date();
  const dateAtOffset = (days: number) => {
    const date = new Date(today);
    date.setUTCDate(date.getUTCDate() + days);
    return date.toISOString().slice(0, 10);
  };
  const offsets = [-5, -4, -3, -2, -1, 1];
  for (const lotCount of [5, 6]) {
    const rows = offsets.slice(0, lotCount).map((days) => ({
      id: `lot-${days}`,
      product_id: null,
      name: `Lebensmittel ${days}`,
      quantity: 1,
      unit: 'piece',
      expiry_date: dateAtOffset(days),
      location_id: null,
    }));
    const { client, calls } = fakeClient({
      fridge_items: [{ data: rows, error: null }],
      shopping_list_items: [{ data: [], error: null, count: 0 }],
    });

    const result = await loadCookingContext(
      'household-1',
      'Bearer user-token',
      null,
      [],
      undefined,
      client as never,
      undefined,
      undefined,
      'soon_to_use',
    );

    assertEquals(result.ok, true);
    if (!result.ok) throw new Error('expected context to load');
    assertEquals(
      result.context.inventory.lots.map((lot) => lot.lotId),
      lotCount === 5 ? [] : ['lot-1'],
    );
    assertEquals(result.context.inventory.omittedCount ?? 0, 0);
    assertEquals(result.context.inventory.truncated === true, false);
    assertEquals(result.context.inventory.scope, 'soon_to_use');
    const inventoryCall = calls.find((call) => call.table === 'fridge_items');
    assertEquals(inventoryCall?.limit, 6);
    assertEquals(
      inventoryCall?.filters.find((filter) => filter.kind === 'gte'),
      {
        kind: 'gte',
        column: 'expiry_date',
        value: dateAtOffset(0),
      },
    );
    assertEquals(
      inventoryCall?.filters.find((filter) => filter.kind === 'lte'),
      {
        kind: 'lte',
        column: 'expiry_date',
        value: dateAtOffset(10),
      },
    );
  }
});

Deno.test('omits meal-plan recipe references that are missing, soft-deleted, or incomplete', async () => {
  const { loadCookingContext } = await loadContextModule();
  const completeRows = recipeRows();
  const { client } = fakeClient({
    fridge_items: [{ data: [], error: null, count: 0 }],
    shopping_list_items: [{ data: [], error: null, count: 0 }],
    meal_plans: [{
      data: { id: 'plan-1', name: 'Woche', week_start_date: '2026-11-09' },
      error: null,
    }],
    meal_plan_entries: [{
      data: [
        {
          id: 'entry-complete',
          entry_date: '2026-11-09',
          meal_slot: 'dinner',
          recipe_id: 'recipe-page',
          custom_title: null,
          custom_ingredients: [],
          portions: 2,
        },
        {
          id: 'entry-missing',
          entry_date: '2026-11-10',
          meal_slot: 'dinner',
          recipe_id: 'recipe-missing',
          custom_title: null,
          custom_ingredients: [],
          portions: 2,
        },
        {
          id: 'entry-soft-deleted',
          entry_date: '2026-11-11',
          meal_slot: 'dinner',
          recipe_id: 'recipe-soft-deleted',
          custom_title: null,
          custom_ingredients: [],
          portions: 2,
        },
        {
          id: 'entry-incomplete',
          entry_date: '2026-11-12',
          meal_slot: 'dinner',
          recipe_id: 'recipe-incomplete',
          custom_title: null,
          custom_ingredients: [],
          portions: 2,
        },
        {
          id: 'entry-custom',
          entry_date: '2026-11-13',
          meal_slot: 'dinner',
          recipe_id: null,
          custom_title: 'Resteabend',
          custom_ingredients: [],
          portions: 2,
        },
      ],
      error: null,
      count: 5,
    }],
    recipes: [{
      data: [
        pageRecipeData(),
        {
          ...pageRecipeData(),
          id: 'recipe-incomplete',
          title: 'Unvollständig',
        },
      ],
      error: null,
    }],
    recipe_components: [
      ...completeRows.recipe_components,
      { data: [], error: null },
    ],
    recipe_component_items: [
      ...completeRows.recipe_component_items,
      { data: [], error: null },
    ],
  });

  const result = await loadCookingContext(
    'household-1',
    'Bearer user-token',
    null,
    [],
    { kind: 'meal_plan', weekStartDate: '2026-11-09' },
    client as never,
  );

  assertEquals(result.ok, true);
  if (!result.ok) throw new Error('expected context to load');
  assertEquals(
    result.context.mealPlan?.entries.map((entry) => ({
      entryId: entry.entryId,
      recipeId: entry.recipeId,
      title: entry.title,
    })),
    [
      { entryId: 'entry-complete', recipeId: 'recipe-page', title: 'Seitengericht' },
      { entryId: 'entry-custom', recipeId: null, title: 'Resteabend' },
    ],
  );
});
