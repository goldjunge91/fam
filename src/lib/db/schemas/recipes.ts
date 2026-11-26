import { sql } from 'drizzle-orm';
import {
  check,
  index,
  integer,
  primaryKey,
  real,
  sqliteTable,
  text,
  uniqueIndex,
} from 'drizzle-orm/sqlite-core';

import { mirrorColumns } from './mirror-columns';

export const recipes = sqliteTable(
  'recipes',
  {
    id: text('id').notNull(),
    householdId: text('household_id').notNull(),
    title: text('title').notNull(),
    instructions: text('instructions'),
    createdBy: text('created_by'),
    ...mirrorColumns(),
    coverImagePath: text('cover_image_path'),
    prepTimeMinutes: integer('prep_time_minutes'),
    cookTimeMinutes: integer('cook_time_minutes'),
    storageInstructions: text('storage_instructions'),
    reheatingInstructions: text('reheating_instructions'),
    cheapTips: text('cheap_tips').notNull().default('[]'),
    substitutions: text('substitutions').notNull().default('[]'),
    crispinessLevel: text('crispiness_level'),
    airFryerTimeMinutes: integer('air_fryer_time_minutes'),
    airFryerTemperatureF: integer('air_fryer_temperature_f'),
    variantGroup: text('variant_group'),
    variantType: text('variant_type'),
    dormFriendly: integer('dorm_friendly', { mode: 'boolean' }),
    mealPrepFriendly: integer('meal_prep_friendly', { mode: 'boolean' }),
    whyCheap: text('why_cheap'),
    healthierTips: text('healthier_tips').notNull().default('[]'),
    batchPrepTips: text('batch_prep_tips').notNull().default('[]'),
    optionalAddIns: text('optional_add_ins').notNull().default('[]'),
    difficulty: text('difficulty'),
    dishTypes: text('dish_types').notNull().default('[]'),
    dietaryTags: text('dietary_tags').notNull().default('[]'),
    hashtags: text('hashtags').notNull().default('[]'),
    defaultServings: integer('default_servings').notNull().default(1),
  },
  (table) => [
    primaryKey({ columns: [table.id] }),
    index('recipes_hh_idx').on(table.householdId, table.deletedAt),
    index('recipes_dirty_idx').on(table.dirty).where(sql`${table.dirty} = 1`),
  ],
);

export const recipeComponents = sqliteTable(
  'recipe_components',
  {
    id: text('id').notNull(),
    recipeId: text('recipe_id').notNull(),
    householdId: text('household_id').notNull(),
    name: text('name').notNull(),
    servingGrams: real('serving_grams'),
    ...mirrorColumns(),
  },
  (table) => [
    primaryKey({ columns: [table.id] }),
    index('recipe_components_recipe_idx').on(table.recipeId, table.deletedAt),
    index('recipe_components_dirty_idx').on(table.dirty).where(sql`${table.dirty} = 1`),
  ],
);

export const recipeComponentItems = sqliteTable(
  'recipe_component_items',
  {
    id: text('id').notNull(),
    componentId: text('component_id').notNull(),
    recipeId: text('recipe_id').notNull(),
    householdId: text('household_id').notNull(),
    productId: text('product_id'),
    subComponentId: text('sub_component_id'),
    grams: real('grams'),
    ...mirrorColumns(),
    quantity: real('quantity'),
    unit: text('unit'),
    optional: integer('optional', { mode: 'boolean' }).notNull().default(false),
    note: text('note'),
    sourceText: text('source_text'),
    ingredientSourceType: text('ingredient_source_type'),
    ingredientSourceId: text('ingredient_source_id'),
    ingredientSourceUrl: text('ingredient_source_url'),
    ingredientSourceVersion: text('ingredient_source_version'),
    ingredientSourceLicense: text('ingredient_source_license'),
    ingredientMapping: text('ingredient_mapping')
      .notNull()
      .default('{"version":1,"status":"unknown","ingredientIds":[],"complete":false}'),
  },
  (table) => [
    primaryKey({ columns: [table.id] }),
    index('recipe_component_items_component_idx').on(table.componentId, table.deletedAt),
    index('recipe_component_items_dirty_idx').on(table.dirty).where(sql`${table.dirty} = 1`),
  ],
);

export const recipeSteps = sqliteTable(
  'recipe_steps',
  {
    id: text('id').notNull(),
    recipeId: text('recipe_id').notNull(),
    householdId: text('household_id').notNull(),
    position: integer('position').notNull(),
    text: text('text').notNull(),
    imagePath: text('image_path'),
    ...mirrorColumns(),
    timerMinutes: integer('timer_minutes'),
  },
  (table) => [
    primaryKey({ columns: [table.id] }),
    index('recipe_steps_recipe_idx').on(table.recipeId, table.deletedAt),
    index('recipe_steps_dirty_idx').on(table.dirty).where(sql`${table.dirty} = 1`),
  ],
);

export const recipeStepImages = sqliteTable(
  'recipe_step_images',
  {
    id: text('id').notNull(),
    stepId: text('step_id').notNull(),
    recipeId: text('recipe_id').notNull(),
    householdId: text('household_id').notNull(),
    storagePath: text('storage_path').notNull(),
    position: integer('position').notNull().default(0),
    ...mirrorColumns(),
  },
  (table) => [
    primaryKey({ columns: [table.id] }),
    uniqueIndex('recipe_step_images_storage_path_idx').on(table.storagePath),
    index('recipe_step_images_step_idx').on(table.stepId, table.position, table.deletedAt),
    index('recipe_step_images_recipe_idx').on(table.recipeId, table.position, table.deletedAt),
    index('recipe_step_images_dirty_idx').on(table.dirty).where(sql`${table.dirty} = 1`),
  ],
);

export const recipeStepIngredients = sqliteTable(
  'recipe_step_ingredients',
  {
    id: text('id').notNull(),
    stepId: text('step_id').notNull(),
    itemId: text('item_id').notNull(),
    householdId: text('household_id').notNull(),
    ...mirrorColumns(),
  },
  (table) => [
    primaryKey({ columns: [table.id] }),
    index('recipe_step_ingredients_step_idx').on(table.stepId, table.deletedAt),
    index('recipe_step_ingredients_dirty_idx').on(table.dirty).where(sql`${table.dirty} = 1`),
  ],
);

export const recipePublications = sqliteTable(
  'recipe_publications',
  {
    id: text('id').notNull(),
    recipeId: text('recipe_id').notNull(),
    householdId: text('household_id').notNull(),
    actorAccountId: text('actor_account_id'),
    sourceType: text('source_type').notNull().default('recipe_contributed'),
    completionOperationId: text('completion_operation_id').notNull(),
    lastOperationId: text('last_operation_id').notNull(),
    state: text('state').notNull(),
    sourceRevision: integer('source_revision').notNull().default(0),
    logicalSourceKey: text('logical_source_key').notNull().default(''),
    payloadDigest: text('payload_digest').notNull().default(''),
    projectionState: text('projection_state').notNull().default('projection_pending'),
    timezoneRevision: integer('timezone_revision').notNull().default(1),
    occurredAt: text('occurred_at').notNull(),
    domainDay: text('domain_day').notNull(),
    createdAt: text('created_at').notNull(),
    updatedAt: text('updated_at').notNull(),
  },
  (table) => [
    primaryKey({ columns: [table.id] }),
    uniqueIndex('recipe_publications_completion_operation_idx').on(table.completionOperationId),
    check('recipe_publications_source_type_check', sql`${table.sourceType} = 'recipe_contributed'`),
    check('recipe_publications_state_check', sql`${table.state} in ('active', 'reversed')`),
    check('recipe_publications_source_revision_check', sql`${table.sourceRevision} >= 0`),
    check(
      'recipe_publications_projection_state_check',
      sql`${table.projectionState} in ('projection_pending', 'projection_confirmed', 'projection_failed')`,
    ),
    check('recipe_publications_timezone_revision_check', sql`${table.timezoneRevision} > 0`),
    index('recipe_publications_household_idx').on(table.householdId, table.updatedAt, table.id),
  ],
);

export const recipePublicationEvidence = sqliteTable(
  'recipe_publication_evidence',
  {
    id: text('id').notNull(),
    publicationId: text('publication_id').notNull(),
    recipeId: text('recipe_id').notNull(),
    householdId: text('household_id').notNull(),
    actorAccountId: text('actor_account_id'),
    title: text('title').notNull(),
    componentIds: text('component_ids').notNull(),
    itemIds: text('item_ids').notNull(),
    stepIds: text('step_ids').notNull(),
    snapshot: text('snapshot').notNull(),
    sourceType: text('source_type').notNull().default('recipe_contributed'),
    logicalSourceKey: text('logical_source_key').notNull(),
    payloadDigest: text('payload_digest').notNull(),
    operationId: text('operation_id').notNull(),
    state: text('state').notNull(),
    occurredAt: text('occurred_at').notNull(),
    domainDay: text('domain_day').notNull(),
    createdAt: text('created_at').notNull(),
  },
  (table) => [
    primaryKey({ columns: [table.id] }),
    uniqueIndex('recipe_publication_evidence_publication_idx').on(table.publicationId),
    check(
      'recipe_publication_evidence_source_type_check',
      sql`${table.sourceType} = 'recipe_contributed'`,
    ),
    check('recipe_publication_evidence_state_check', sql`${table.state} in ('active', 'reversed')`),
    index('recipe_publication_evidence_household_idx').on(
      table.householdId,
      table.publicationId,
      table.id,
    ),
  ],
);

export const recipePublicationOperations = sqliteTable(
  'recipe_publication_operations',
  {
    id: text('id').notNull(),
    publicationId: text('publication_id').notNull(),
    recipeId: text('recipe_id').notNull(),
    householdId: text('household_id').notNull(),
    action: text('action').notNull(),
    resultingState: text('resulting_state').notNull(),
    logicalSourceKey: text('logical_source_key').notNull(),
    payloadDigest: text('payload_digest').notNull(),
    evidenceId: text('evidence_id').notNull(),
    occurredAt: text('occurred_at').notNull(),
    createdAt: text('created_at').notNull(),
  },
  (table) => [
    primaryKey({ columns: [table.id] }),
    check(
      'recipe_publication_operations_action_check',
      sql`${table.action} in ('complete', 'reverse', 'restore')`,
    ),
    check(
      'recipe_publication_operations_state_check',
      sql`${table.resultingState} in ('active', 'reversed')`,
    ),
    index('recipe_publication_operations_publication_idx').on(
      table.publicationId,
      table.createdAt,
      table.id,
    ),
  ],
);

export const localRecipePreferences = sqliteTable(
  'local_recipe_preferences',
  {
    userId: text('user_id').notNull(),
    recipeKey: text('recipe_key').notNull(),
    isFavorite: integer('is_favorite', { mode: 'boolean' }).notNull().default(false),
    rating: integer('rating'),
    note: text('note'),
    updatedAt: integer('updated_at').notNull(),
  },
  (table) => [
    primaryKey({ columns: [table.userId, table.recipeKey] }),
    check('local_recipe_preferences_favorite_check', sql`${table.isFavorite} in (0, 1)`),
    check(
      'local_recipe_preferences_rating_check',
      sql`${table.rating} is null or ${table.rating} between 1 and 10`,
    ),
    index('local_recipe_preferences_user_idx').on(table.userId, table.updatedAt),
  ],
);
