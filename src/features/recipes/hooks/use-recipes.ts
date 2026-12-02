import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import * as Crypto from 'expo-crypto';
import {
  type IngredientMappingSourceContext,
  normalizeIngredientMappingReview,
} from '@/features/recipes/domain/ingredient-mapping';
import {
  calculateServingNutrition,
  type ProductNutritionRow,
  type RecipeComponentRow,
} from '@/features/recipes/domain/nutrition';
import {
  applyRecipePublicationCounteractionInTransaction,
  createRecipePublicationSourceCommand,
  isCompleteRecipePublication,
  persistRecipePublicationCompletion,
  type RecipePublicationIdentity,
  type RecipePublicationSnapshotInput,
} from '@/features/recipes/domain/recipe-publication';
import type {
  RecipeComponent,
  RecipeComponentItem,
} from '@/features/recipes/hooks/use-recipe-components';
import type { RecipeStep, RecipeStepImage } from '@/features/recipes/hooks/use-recipe-steps';
import { trackAnalyticsEvent } from '@/lib/analytics';
import { parseJsonArray } from '@/lib/db/json-array';
import { getDatabase } from '@/lib/db/local-client';
import {
  type EnqueueMutationInput,
  enqueueMutation,
  enqueueMutationStepsInExclusiveTransaction,
} from '@/lib/db/outbox';
import type { SqlDatabase } from '@/lib/db/types';
import {
  gamificationCommandMutation,
  loadLatestHouseholdTimezoneRevision,
} from '@/lib/sync/gamification-outbox';
import { applyLocalMirrorWrite } from '@/lib/sync/mirror-write';
import type { DietaryTag, Difficulty, DishType } from '../wizard/recipe-metadata-options';

export type { DietaryTag, Difficulty, DishType } from '../wizard/recipe-metadata-options';

export type RecipeSubstitution = {
  forIngredientId: string;
  swap: string;
  savings?: string;
};

export type RecipeListItem = {
  id: string;
  household_id: string;
  title: string;
  instructions: string | null;
  cover_image_path: string | null;
  prep_time_minutes?: number | null;
  cook_time_minutes: number | null;
  storage_instructions?: string | null;
  reheating_instructions?: string | null;
  cheap_tips?: string[];
  substitutions?: RecipeSubstitution[];
  crispiness_level?: string | null;
  air_fryer_time_minutes?: number | null;
  air_fryer_temperature_f?: number | null;
  variant_group?: string | null;
  variant_type?: string | null;
  dorm_friendly?: boolean | null;
  meal_prep_friendly?: boolean | null;
  why_cheap?: string | null;
  healthier_tips?: string[];
  batch_prep_tips?: string[];
  optional_add_ins?: string[];
  difficulty: Difficulty | null;
  dish_types: DishType[];
  dietary_tags: DietaryTag[];
  hashtags: string[];
  default_servings: number;
  created_by: string | null;
  created_at: string | null;
  kcalPerServing?: number | null;
  proteinGPerServing?: number | null;
  carbsGPerServing?: number | null;
};

/** Rohzeile aus SQLite: die `text[]`-Server-Spalten kommen lokal als JSON-Text an. */
type RecipeRow = Omit<RecipeListItem, 'dish_types' | 'dietary_tags' | 'hashtags'> & {
  dish_types: string;
  dietary_tags: string;
  hashtags: string;
  cheap_tips: string;
  substitutions: string;
  healthier_tips: string;
  batch_prep_tips: string;
  optional_add_ins: string;
  dorm_friendly: number | null;
  meal_prep_friendly: number | null;
};

type RecipeComponentItemDbRow = Omit<
  RecipeComponentItem,
  'note' | 'optional' | 'ingredientMapping' | 'sourceText' | 'ingredientSource'
> & {
  optional: number;
  note: string | null;
  source_text: string | null;
  ingredient_source_type: string | null;
  ingredient_source_id: string | null;
  ingredient_source_url: string | null;
  ingredient_source_version: string | null;
  ingredient_source_license: string | null;
  ingredient_mapping: string;
};

function readIngredientMapping(value: string): RecipeComponentItem['ingredientMapping'] {
  try {
    return normalizeIngredientMappingReview(JSON.parse(value) as unknown);
  } catch {
    return normalizeIngredientMappingReview(undefined);
  }
}

function readIngredientSource(
  row: Pick<
    RecipeComponentItemDbRow,
    | 'ingredient_source_type'
    | 'ingredient_source_id'
    | 'ingredient_source_url'
    | 'ingredient_source_version'
    | 'ingredient_source_license'
  >,
): IngredientMappingSourceContext | null {
  if (
    row.ingredient_source_type !== 'recipe_text' &&
    row.ingredient_source_type !== 'product_label' &&
    row.ingredient_source_type !== 'import_source'
  )
    return null;
  if (!row.ingredient_source_id || !row.ingredient_source_version) return null;
  return {
    source: row.ingredient_source_type,
    sourceId: row.ingredient_source_id,
    sourceUrl: row.ingredient_source_url,
    sourceVersion: row.ingredient_source_version,
    license: row.ingredient_source_license,
  };
}

function nullableBoolean(value: number | null | undefined): boolean | null {
  return value === null || value === undefined ? null : value === 1;
}

function toRecipeListItem(row: RecipeRow): RecipeListItem {
  return {
    ...row,
    dish_types: parseJsonArray<DishType>(row.dish_types),
    dietary_tags: parseJsonArray<DietaryTag>(row.dietary_tags),
    hashtags: parseJsonArray<string>(row.hashtags),
    cheap_tips: parseJsonArray<string>(row.cheap_tips),
    substitutions: parseJsonArray<RecipeSubstitution>(row.substitutions),
    healthier_tips: parseJsonArray<string>(row.healthier_tips),
    batch_prep_tips: parseJsonArray<string>(row.batch_prep_tips),
    optional_add_ins: parseJsonArray<string>(row.optional_add_ins),
    dorm_friendly: nullableBoolean(row.dorm_friendly),
    meal_prep_friendly: nullableBoolean(row.meal_prep_friendly),
  };
}

const RECIPE_COLUMNS = `id, household_id, title, instructions, cover_image_path,
  prep_time_minutes, cook_time_minutes, storage_instructions, reheating_instructions,
  cheap_tips, substitutions, crispiness_level, air_fryer_time_minutes,
  air_fryer_temperature_f, variant_group, variant_type, dorm_friendly,
  meal_prep_friendly, why_cheap, healthier_tips, batch_prep_tips, optional_add_ins,
  difficulty, dish_types, dietary_tags, hashtags, default_servings,
  created_by, created_at`;

export type ProductRow = ProductNutritionRow & {
  name: string;
  barcode?: string | null;
  source?: 'off' | 'manual';
  off_last_modified_at?: string | null;
  updated_at?: number;
};

export type RecipeDetail = {
  recipe: RecipeListItem;
  components: RecipeComponent[];
  items: RecipeComponentItem[];
  steps: RecipeStep[];
  productsById: Map<string, ProductRow>;
};

type RecipeMetadataInput = {
  prep_time_minutes?: number | null;
  storage_instructions?: string | null;
  reheating_instructions?: string | null;
  cheap_tips?: string[];
  substitutions?: RecipeSubstitution[];
  crispiness_level?: string | null;
  air_fryer_time_minutes?: number | null;
  air_fryer_temperature_f?: number | null;
  variant_group?: string | null;
  variant_type?: string | null;
  dorm_friendly?: boolean | null;
  meal_prep_friendly?: boolean | null;
  why_cheap?: string | null;
  healthier_tips?: string[];
  batch_prep_tips?: string[];
  optional_add_ins?: string[];
};

function nowStamp() {
  return { iso: new Date().toISOString(), ms: Date.now() };
}

export type RecipeAggregateEntity =
  | 'recipes'
  | 'recipe_components'
  | 'recipe_component_items'
  | 'recipe_steps'
  | 'recipe_step_images'
  | 'recipe_step_ingredients';

export type RecipeAggregateMutationOperation = 'insert' | 'update' | 'delete' | 'restore';

export type RecipeAggregateMutationInput = {
  readonly entity: RecipeAggregateEntity;
  readonly entityId: string;
  readonly op: RecipeAggregateMutationOperation;
  readonly payload: Record<string, unknown>;
  readonly localPayload?: Record<string, unknown>;
};

export type RecipePublicationSaveInput = {
  readonly recipeId: string;
  readonly householdId: string;
  readonly mutations: readonly RecipeAggregateMutationInput[];
  readonly publication?: {
    readonly identity: RecipePublicationIdentity;
    readonly snapshot: RecipePublicationSnapshotInput;
    readonly actorAccountId?: string | null;
    readonly occurredAt?: string;
    readonly domainDay?: string;
  };
};

export type RecipePublicationSaveResult = {
  readonly recipeId: string;
  readonly publicationId: string | null;
  readonly operationId: string | null;
  readonly contributed: boolean;
};

function toRecipeOutboxMutation(
  input: RecipeAggregateMutationInput,
  iso: string,
  nowMs: number,
): EnqueueMutationInput {
  const payload = { ...input.payload };
  if (input.op === 'insert') payload.created_at ??= iso;
  if (input.op === 'delete') payload.deleted_at ??= iso;
  if (input.op !== 'restore') payload.updated_at ??= iso;
  else payload.deleted_at = null;

  const localPayload =
    input.localPayload ??
    (input.op === 'insert'
      ? { ...payload, created_at: payload.created_at ?? iso }
      : input.op === 'delete' || input.op === 'restore'
        ? { id: input.entityId }
        : payload);

  return {
    entity: input.entity,
    entityId: input.entityId,
    op: input.op,
    payload,
    applyLocally: (txn) => applyLocalMirrorWrite(txn, input.entity, input.op, localPayload, nowMs),
  };
}

export async function saveRecipePublicationAggregate(
  db: SqlDatabase,
  input: RecipePublicationSaveInput,
): Promise<RecipePublicationSaveResult> {
  const { iso, ms } = nowStamp();
  let result: RecipePublicationSaveResult = {
    recipeId: input.recipeId,
    publicationId: input.publication?.identity.publicationId ?? null,
    operationId: input.publication?.identity.operationId ?? null,
    contributed: false,
  };

  await enqueueMutationStepsInExclusiveTransaction(db, async (txn, append) => {
    if (input.publication) {
      const existing = await txn.getFirstAsync<{
        id: string;
        state: 'active' | 'reversed';
        completion_operation_id: string;
        occurred_at: string;
        domain_day: string;
      }>(
        `select id, state, completion_operation_id, occurred_at, domain_day
           from recipe_publications where id = ? and household_id = ?`,
        [input.publication.identity.publicationId, input.householdId],
      );
      if (existing) {
        if (!isCompleteRecipePublication(input.publication.snapshot)) {
          throw new Error('operation_payload_mismatch');
        }
        const expectedCommand = createRecipePublicationSourceCommand({
          action: 'complete',
          currentState: 'absent',
          identity: input.publication.identity,
          snapshot: input.publication.snapshot,
          occurredAt: existing.occurred_at,
          domainDay: existing.domain_day,
          createdAt: existing.occurred_at,
          actorAccountId: input.publication.actorAccountId,
        });
        const storedEvidence = await txn.getFirstAsync<{ payload_digest: string }>(
          `select payload_digest from recipe_publication_evidence where publication_id = ?`,
          [existing.id],
        );
        if (!storedEvidence || storedEvidence.payload_digest !== expectedCommand.payloadDigest) {
          throw new Error('operation_payload_mismatch');
        }
        result = {
          ...result,
          operationId: existing.completion_operation_id,
          contributed: existing.state === 'active',
        };
        return;
      }
    }

    for (const mutation of input.mutations) {
      await append(toRecipeOutboxMutation(mutation, iso, ms));
    }

    if (!input.publication || !isCompleteRecipePublication(input.publication.snapshot)) return;

    const occurredAt = input.publication.occurredAt ?? new Date().toISOString();
    const command = createRecipePublicationSourceCommand({
      action: 'complete',
      currentState: 'absent',
      identity: input.publication.identity,
      snapshot: input.publication.snapshot,
      occurredAt,
      domainDay: input.publication.domainDay ?? occurredAt.slice(0, 10),
      createdAt: iso,
      actorAccountId: input.publication.actorAccountId,
    });
    await persistRecipePublicationCompletion(txn, {
      command,
      snapshot: input.publication.snapshot,
      actorAccountId: input.publication.actorAccountId,
      createdAt: iso,
      updatedAt: iso,
    });
    // Gamification-Transport (Requirement 19.2/19.4): Publication, Evidence
    // und der Source Command liegen in derselben atomaren Transaktion.
    const publication = input.publication;
    const timezoneRevision = await loadLatestHouseholdTimezoneRevision(txn, input.householdId);
    await append(
      gamificationCommandMutation({
        operationId: command.operationId,
        rpc: 'publish_recipe',
        args: {
          p_operation_id: command.operationId,
          p_household_id: input.householdId,
          p_publication_id: publication.identity.publicationId,
          p_recipe_id: input.recipeId,
          p_action: 'complete',
          p_occurred_at: occurredAt,
          p_domain_day: command.domainDay,
          p_timezone_revision: timezoneRevision,
          p_payload: command.payload,
        },
        entity: 'gamification_source_operations',
        entityId: command.operationId,
        now: ms,
      }),
    );
    result = { ...result, contributed: true };
  });

  return result;
}

// ------------------------------------------------------------------- Queries

export function useRecipes(householdId: string | undefined) {
  return useQuery({
    queryKey: ['recipes', householdId],
    queryFn: async () => {
      if (!householdId) return [];
      const db = await getDatabase();
      const rows = await db.getAllAsync<RecipeRow>(
        `select ${RECIPE_COLUMNS}
         from recipes
         where household_id = ? and deleted_at is null
         order by title collate nocase`,
        [householdId],
      );
      const recipes = rows.map(toRecipeListItem);
      if (recipes.length === 0) return recipes;

      const recipeIds = recipes.map((recipe) => recipe.id);
      const placeholders = recipeIds.map(() => '?').join(', ');
      type NutritionComponentRow = RecipeComponentRow & { recipe_id: string };
      type NutritionItemRow = RecipeComponentItem & { recipe_id: string };
      const [components, items] = await Promise.all([
        db.getAllAsync<NutritionComponentRow>(
          `select id, recipe_id, serving_grams
           from recipe_components
           where recipe_id in (${placeholders}) and deleted_at is null`,
          recipeIds,
        ),
        db.getAllAsync<NutritionItemRow>(
          `select component_id, recipe_id, product_id, sub_component_id, grams
           from recipe_component_items
           where recipe_id in (${placeholders}) and deleted_at is null`,
          recipeIds,
        ),
      ]);

      const productIds = [
        ...new Set(items.map((item) => item.product_id).filter((id): id is string => !!id)),
      ];
      const productsById = new Map<string, ProductNutritionRow>();
      if (productIds.length > 0) {
        const productPlaceholders = productIds.map(() => '?').join(', ');
        const products = await db.getAllAsync<ProductNutritionRow>(
          `select id, kcal_per_100, protein_g_per_100, carbs_g_per_100, fat_g_per_100
           from products where id in (${productPlaceholders})`,
          productIds,
        );
        for (const product of products) productsById.set(product.id, product);
      }

      const componentsByRecipe = new Map<string, RecipeComponentRow[]>();
      for (const component of components) {
        const list = componentsByRecipe.get(component.recipe_id) ?? [];
        list.push(component);
        componentsByRecipe.set(component.recipe_id, list);
      }
      const itemsByRecipe = new Map<string, RecipeComponentItem[]>();
      for (const item of items) {
        const list = itemsByRecipe.get(item.recipe_id) ?? [];
        list.push(item);
        itemsByRecipe.set(item.recipe_id, list);
      }

      return recipes.map((recipe) => {
        const nutrition = calculateServingNutrition(
          componentsByRecipe.get(recipe.id) ?? [],
          itemsByRecipe.get(recipe.id) ?? [],
          productsById,
        );
        const hasNutrition = nutrition.kcal > 0;
        return {
          ...recipe,
          kcalPerServing: hasNutrition ? Math.round(nutrition.kcal) : null,
          proteinGPerServing: hasNutrition ? Math.round(nutrition.protein_g) : null,
          carbsGPerServing: hasNutrition ? Math.round(nutrition.carbs_g) : null,
        };
      });
    },
    enabled: !!householdId,
    networkMode: 'always',
  });
}

export function useRecipeDetail(recipeId: string | undefined) {
  return useQuery({
    queryKey: ['recipe-detail', recipeId],
    queryFn: async (): Promise<RecipeDetail | null> => {
      if (!recipeId) return null;
      const db = await getDatabase();

      const recipeRow = await db.getFirstAsync<RecipeRow>(
        `select ${RECIPE_COLUMNS} from recipes where id = ? and deleted_at is null`,
        [recipeId],
      );
      if (!recipeRow) return null;
      const recipe = toRecipeListItem(recipeRow);

      const components = await db.getAllAsync<RecipeComponent>(
        `select id, recipe_id, name, serving_grams
         from recipe_components
         where recipe_id = ? and deleted_at is null`,
        [recipeId],
      );

      const itemRows = await db.getAllAsync<RecipeComponentItemDbRow>(
        `select id, component_id, product_id, sub_component_id, grams, quantity, unit, optional, note,
                source_text, ingredient_source_type, ingredient_source_id, ingredient_source_url,
                ingredient_source_version, ingredient_source_license, ingredient_mapping
         from recipe_component_items
         where recipe_id = ? and deleted_at is null`,
        [recipeId],
      );
      const items: RecipeComponentItem[] = itemRows.map(
        ({ ingredient_mapping, source_text, ...row }) => ({
          ...row,
          sourceText: source_text,
          ingredientMapping: readIngredientMapping(ingredient_mapping),
          ingredientSource: readIngredientSource({
            ingredient_source_type: row.ingredient_source_type,
            ingredient_source_id: row.ingredient_source_id,
            ingredient_source_url: row.ingredient_source_url,
            ingredient_source_version: row.ingredient_source_version,
            ingredient_source_license: row.ingredient_source_license,
          }),
          optional: row.optional === 1,
        }),
      );

      const stepRows = await db.getAllAsync<Omit<RecipeStep, 'ingredientIds'>>(
        `select id, recipe_id, position, text, image_path, timer_minutes
         from recipe_steps
         where recipe_id = ? and deleted_at is null
         order by position`,
        [recipeId],
      );
      const stepImageRows = await db.getAllAsync<RecipeStepImage>(
        `select id, step_id, recipe_id, household_id, storage_path, position
         from recipe_step_images
         where recipe_id = ? and deleted_at is null
         order by step_id, position`,
        [recipeId],
      );
      const imagesByStep = new Map<string, RecipeStepImage[]>();
      for (const image of stepImageRows) {
        const images = imagesByStep.get(image.step_id) ?? [];
        images.push(image);
        imagesByStep.set(image.step_id, images);
      }
      const stepIngredientRows = await db.getAllAsync<{ step_id: string; item_id: string }>(
        `select rsi.step_id, rsi.item_id
         from recipe_step_ingredients rsi
         join recipe_steps rs on rs.id = rsi.step_id
         where rs.recipe_id = ? and rsi.deleted_at is null and rs.deleted_at is null`,
        [recipeId],
      );
      const ingredientIdsByStep = new Map<string, string[]>();
      for (const row of stepIngredientRows) {
        const list = ingredientIdsByStep.get(row.step_id) ?? [];
        list.push(row.item_id);
        ingredientIdsByStep.set(row.step_id, list);
      }
      const steps: RecipeStep[] = stepRows.map((row) => ({
        ...row,
        images: imagesByStep.get(row.id) ?? [],
        ingredientIds: ingredientIdsByStep.get(row.id) ?? [],
      }));

      const productIds = [
        ...new Set(items.map((i) => i.product_id).filter((id): id is string => !!id)),
      ];
      const productsById = new Map<string, ProductRow>();
      if (productIds.length > 0) {
        const placeholders = productIds.map(() => '?').join(', ');
        const products = await db.getAllAsync<ProductRow>(
          `select id, name, barcode, source, off_last_modified_at, updated_at,
                  kcal_per_100, protein_g_per_100, carbs_g_per_100, fat_g_per_100
           from products where id in (${placeholders})`,
          productIds,
        );
        for (const p of products) productsById.set(p.id, p);
      }

      return { recipe, components, items, steps, productsById };
    },
    enabled: !!recipeId,
    networkMode: 'always',
  });
}

// ----------------------------------------------------------------- Mutations

export function useSaveRecipePublicationMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    networkMode: 'always',
    mutationFn: async (input: RecipePublicationSaveInput) => {
      const db = await getDatabase();
      return saveRecipePublicationAggregate(db, input);
    },
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ['recipes', variables.householdId] });
      queryClient.invalidateQueries({ queryKey: ['recipe-detail', variables.recipeId] });
      queryClient.invalidateQueries({ queryKey: ['sync-status'] });
    },
  });
}

export function useAddRecipeMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    networkMode: 'always',
    mutationFn: async (
      input: {
        household_id: string;
        title: string;
        instructions?: string | null;
        cover_image_path?: string | null;
        cook_time_minutes?: number | null;
        difficulty?: Difficulty | null;
        dish_types?: DishType[];
        dietary_tags?: DietaryTag[];
        hashtags?: string[];
        default_servings?: number;
        created_by: string;
      } & RecipeMetadataInput,
    ) => {
      const db = await getDatabase();
      const id = Crypto.randomUUID();
      const { iso, ms } = nowStamp();

      const row = {
        id,
        household_id: input.household_id,
        title: input.title,
        instructions: input.instructions ?? null,
        cover_image_path: input.cover_image_path ?? null,
        prep_time_minutes: input.prep_time_minutes ?? null,
        cook_time_minutes: input.cook_time_minutes ?? null,
        storage_instructions: input.storage_instructions ?? null,
        reheating_instructions: input.reheating_instructions ?? null,
        cheap_tips: input.cheap_tips ?? [],
        substitutions: input.substitutions ?? [],
        crispiness_level: input.crispiness_level ?? null,
        air_fryer_time_minutes: input.air_fryer_time_minutes ?? null,
        air_fryer_temperature_f: input.air_fryer_temperature_f ?? null,
        variant_group: input.variant_group ?? null,
        variant_type: input.variant_type ?? null,
        dorm_friendly: input.dorm_friendly ?? null,
        meal_prep_friendly: input.meal_prep_friendly ?? null,
        why_cheap: input.why_cheap ?? null,
        healthier_tips: input.healthier_tips ?? [],
        batch_prep_tips: input.batch_prep_tips ?? [],
        optional_add_ins: input.optional_add_ins ?? [],
        difficulty: input.difficulty ?? null,
        dish_types: input.dish_types ?? [],
        dietary_tags: input.dietary_tags ?? [],
        hashtags: input.hashtags ?? [],
        default_servings: input.default_servings ?? 1,
        created_by: input.created_by,
      };

      await enqueueMutation(db, {
        entity: 'recipes',
        entityId: id,
        op: 'insert',
        payload: { ...row, created_at: iso, updated_at: iso },
        applyLocally: (txn) =>
          applyLocalMirrorWrite(txn, 'recipes', 'insert', { ...row, created_at: iso }, ms),
      });

      return row;
    },
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ['recipes', variables.household_id] });
      queryClient.invalidateQueries({ queryKey: ['sync-status'] });
    },
  });
}

export function useUpdateRecipeMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    networkMode: 'always',
    mutationFn: async (
      input: {
        id: string;
        household_id: string;
        title: string;
        instructions?: string | null;
        cover_image_path?: string | null;
        cook_time_minutes?: number | null;
        difficulty?: Difficulty | null;
        dish_types?: DishType[];
        dietary_tags?: DietaryTag[];
        hashtags?: string[];
        default_servings?: number;
      } & RecipeMetadataInput,
    ) => {
      const db = await getDatabase();
      const { iso, ms } = nowStamp();

      const patch = {
        instructions: input.instructions ?? null,
        cover_image_path: input.cover_image_path ?? null,
        cook_time_minutes: input.cook_time_minutes ?? null,
        difficulty: input.difficulty ?? null,
        dish_types: input.dish_types ?? [],
        dietary_tags: input.dietary_tags ?? [],
        hashtags: input.hashtags ?? [],
        default_servings: input.default_servings ?? 1,
        ...(input.prep_time_minutes !== undefined && {
          prep_time_minutes: input.prep_time_minutes,
        }),
        ...(input.storage_instructions !== undefined && {
          storage_instructions: input.storage_instructions,
        }),
        ...(input.reheating_instructions !== undefined && {
          reheating_instructions: input.reheating_instructions,
        }),
        ...(input.cheap_tips !== undefined && { cheap_tips: input.cheap_tips }),
        ...(input.substitutions !== undefined && { substitutions: input.substitutions }),
        ...(input.crispiness_level !== undefined && {
          crispiness_level: input.crispiness_level,
        }),
        ...(input.air_fryer_time_minutes !== undefined && {
          air_fryer_time_minutes: input.air_fryer_time_minutes,
        }),
        ...(input.air_fryer_temperature_f !== undefined && {
          air_fryer_temperature_f: input.air_fryer_temperature_f,
        }),
        ...(input.variant_group !== undefined && { variant_group: input.variant_group }),
        ...(input.variant_type !== undefined && { variant_type: input.variant_type }),
        ...(input.dorm_friendly !== undefined && { dorm_friendly: input.dorm_friendly }),
        ...(input.meal_prep_friendly !== undefined && {
          meal_prep_friendly: input.meal_prep_friendly,
        }),
        ...(input.why_cheap !== undefined && { why_cheap: input.why_cheap }),
        ...(input.healthier_tips !== undefined && { healthier_tips: input.healthier_tips }),
        ...(input.batch_prep_tips !== undefined && { batch_prep_tips: input.batch_prep_tips }),
        ...(input.optional_add_ins !== undefined && {
          optional_add_ins: input.optional_add_ins,
        }),
      };

      await enqueueMutation(db, {
        entity: 'recipes',
        entityId: input.id,
        op: 'update',
        payload: {
          id: input.id,
          household_id: input.household_id,
          title: input.title,
          ...patch,
          updated_at: iso,
        },
        applyLocally: (txn) =>
          applyLocalMirrorWrite(
            txn,
            'recipes',
            'update',
            { id: input.id, title: input.title, ...patch },
            ms,
          ),
      });

      return input.id;
    },
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ['recipes', variables.household_id] });
      queryClient.invalidateQueries({ queryKey: ['recipe-detail', variables.id] });
      queryClient.invalidateQueries({ queryKey: ['sync-status'] });
    },
  });
}

type RecipeCounteractionMutationInput = {
  readonly id: string;
  readonly household_id: string;
  readonly operation_id?: string;
  readonly operationId?: string;
};

function operationIdForCounteraction(input: RecipeCounteractionMutationInput): string {
  return input.operation_id ?? input.operationId ?? Crypto.randomUUID();
}

async function loadRecipeChildIds(db: SqlDatabase, recipeId: string, includeDeleted: boolean) {
  const deletedClause = includeDeleted ? '' : ' and deleted_at is null';
  const components = await db.getAllAsync<{ id: string }>(
    `select id from recipe_components where recipe_id = ?${deletedClause}`,
    [recipeId],
  );
  const items = await db.getAllAsync<{ id: string }>(
    `select id from recipe_component_items where recipe_id = ?${deletedClause}`,
    [recipeId],
  );
  const steps = await db.getAllAsync<{ id: string }>(
    `select id from recipe_steps where recipe_id = ?${deletedClause}`,
    [recipeId],
  );
  const stepIds = steps.map(({ id }) => id);
  const stepIngredients =
    stepIds.length === 0
      ? []
      : await db.getAllAsync<{ id: string }>(
          `select id from recipe_step_ingredients
             where step_id in (${stepIds.map(() => '?').join(', ')})${deletedClause}`,
          stepIds,
        );
  const stepImages =
    stepIds.length === 0
      ? []
      : await db.getAllAsync<{ id: string }>(
          `select id from recipe_step_images
             where step_id in (${stepIds.map(() => '?').join(', ')})${deletedClause}`,
          stepIds,
        );

  return { components, items, steps, stepIngredients, stepImages };
}

async function appendRecipeCounteractionMutations(
  append: (input: EnqueueMutationInput) => Promise<void>,
  input: RecipeCounteractionMutationInput,
  ids: Awaited<ReturnType<typeof loadRecipeChildIds>>,
  operation: 'delete' | 'restore',
  iso: string,
  ms: number,
): Promise<void> {
  const entityIds: Array<{ entity: RecipeAggregateEntity; id: string }> = [
    ...ids.stepIngredients.map(({ id }) => ({ entity: 'recipe_step_ingredients' as const, id })),
    ...ids.stepImages.map(({ id }) => ({ entity: 'recipe_step_images' as const, id })),
    ...ids.steps.map(({ id }) => ({ entity: 'recipe_steps' as const, id })),
    ...ids.items.map(({ id }) => ({ entity: 'recipe_component_items' as const, id })),
    ...ids.components.map(({ id }) => ({ entity: 'recipe_components' as const, id })),
    { entity: 'recipes', id: input.id },
  ];

  for (const row of entityIds) {
    await append({
      entity: row.entity,
      entityId: row.id,
      op: operation,
      payload: {
        id: row.id,
        household_id: input.household_id,
        ...(operation === 'delete' ? { deleted_at: iso } : { deleted_at: null }),
        updated_at: iso,
      },
      applyLocally: (txn) => applyLocalMirrorWrite(txn, row.entity, operation, { id: row.id }, ms),
    });
  }
}

export function useDeleteRecipeMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    networkMode: 'always',
    mutationFn: async (input: RecipeCounteractionMutationInput) => {
      const operationId = operationIdForCounteraction(input);
      const db = await getDatabase();
      const { iso, ms } = nowStamp();

      await enqueueMutationStepsInExclusiveTransaction(db, async (txn, append) => {
        const ids = await loadRecipeChildIds(txn, input.id, false);
        const publication = await txn.getFirstAsync<{
          id: string;
          state: 'active' | 'reversed';
        }>(`select id, state from recipe_publications where recipe_id = ? and household_id = ?`, [
          input.id,
          input.household_id,
        ]);
        const existingOperation = publication
          ? await txn.getFirstAsync<{ id: string }>(
              `select id from recipe_publication_operations
                 where id = ? and publication_id = ?`,
              [operationId, publication.id],
            )
          : null;

        if (publication && (publication.state === 'active' || existingOperation)) {
          const counterCommand = await applyRecipePublicationCounteractionInTransaction(txn, {
            publicationId: publication.id,
            householdId: input.household_id,
            action: 'reverse',
            operationId,
            createdAt: iso,
          });
          if (existingOperation) return;
          const timezoneRevision = await loadLatestHouseholdTimezoneRevision(
            txn,
            input.household_id,
          );
          await append(
            gamificationCommandMutation({
              operationId,
              rpc: 'publish_recipe',
              args: {
                p_operation_id: operationId,
                p_household_id: input.household_id,
                p_publication_id: publication.id,
                p_recipe_id: input.id,
                p_action: 'reverse',
                p_occurred_at: counterCommand.occurredAt,
                p_domain_day: counterCommand.domainDay,
                p_timezone_revision: timezoneRevision,
                p_payload: counterCommand.payload,
              },
              entity: 'gamification_source_operations',
              entityId: operationId,
              now: ms,
            }),
          );
        }
        await appendRecipeCounteractionMutations(append, input, ids, 'delete', iso, ms);
      });

      return input.id;
    },
    onSuccess: (_, variables) => {
      trackAnalyticsEvent('recipe.delete.completed');
      queryClient.invalidateQueries({ queryKey: ['recipes', variables.household_id] });
      queryClient.invalidateQueries({ queryKey: ['recipe-detail', variables.id] });
      queryClient.invalidateQueries({ queryKey: ['sync-status'] });
    },
  });
}

export function useRestoreRecipeMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    networkMode: 'always',
    mutationFn: async (input: RecipeCounteractionMutationInput) => {
      const operationId = operationIdForCounteraction(input);
      const db = await getDatabase();
      const { iso, ms } = nowStamp();

      await enqueueMutationStepsInExclusiveTransaction(db, async (txn, append) => {
        const ids = await loadRecipeChildIds(txn, input.id, true);
        const publication = await txn.getFirstAsync<{
          id: string;
          state: 'active' | 'reversed';
        }>(`select id, state from recipe_publications where recipe_id = ? and household_id = ?`, [
          input.id,
          input.household_id,
        ]);
        const existingOperation = publication
          ? await txn.getFirstAsync<{ id: string }>(
              `select id from recipe_publication_operations
                 where id = ? and publication_id = ?`,
              [operationId, publication.id],
            )
          : null;

        if (publication && (publication.state === 'reversed' || existingOperation)) {
          const counterCommand = await applyRecipePublicationCounteractionInTransaction(txn, {
            publicationId: publication.id,
            householdId: input.household_id,
            action: 'restore',
            operationId,
            createdAt: iso,
          });
          if (existingOperation) return;
          const timezoneRevision = await loadLatestHouseholdTimezoneRevision(
            txn,
            input.household_id,
          );
          await append(
            gamificationCommandMutation({
              operationId,
              rpc: 'publish_recipe',
              args: {
                p_operation_id: operationId,
                p_household_id: input.household_id,
                p_publication_id: publication.id,
                p_recipe_id: input.id,
                p_action: 'restore',
                p_occurred_at: counterCommand.occurredAt,
                p_domain_day: counterCommand.domainDay,
                p_timezone_revision: timezoneRevision,
                p_payload: counterCommand.payload,
              },
              entity: 'gamification_source_operations',
              entityId: operationId,
              now: ms,
            }),
          );
        }
        await appendRecipeCounteractionMutations(append, input, ids, 'restore', iso, ms);
      });

      return input.id;
    },
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ['recipes', variables.household_id] });
      queryClient.invalidateQueries({ queryKey: ['recipe-detail', variables.id] });
      queryClient.invalidateQueries({ queryKey: ['sync-status'] });
    },
  });
}

export function useRepublishRecipeMutation() {
  return useRestoreRecipeMutation();
}
