import { z } from 'zod';
import { type Batch, batchSchema } from '../tools/batch-import/schema';
import type { Draft } from './recipe-drafts';

type Recipe = Batch['recipes'][number];
export class CatalogProblem extends Error {}
export const catalogIdentity = z.object({
  id: z.uuid(),
  external_id: z.string(),
  slug: z.string(),
  status: z.enum(['draft', 'archived', 'published']),
});
const position = z.int().nonnegative();
const photo = z.object({
  storage_path: z.string().nullable(),
  alt_text: z.string().nullable(),
  position,
  source_name: z.string().nullable().optional(),
  license: z.string().nullable().optional(),
  attribution_text: z.string().nullable().optional(),
  step_id: z.uuid().optional(),
});
export type CatalogPhoto = z.infer<typeof photo>;
export const details = catalogIdentity.extend({
  title: z.string(),
  instructions: z.string().nullable(),
  source_url: z.string().nullable(),
  default_servings: z.int(),
  prep_time_minutes: z.number().nullable(),
  cook_time_minutes: z.number().nullable(),
  catalog_recipe_components: z.array(
    z.object({ id: z.uuid(), name: z.string(), position, serving_grams: z.number().nullable() }),
  ),
  catalog_recipe_component_items: z.array(
    z.object({
      id: z.uuid(),
      component_id: z.uuid(),
      position,
      product_id: z.uuid().nullable(),
      sub_component_id: z.uuid().nullable(),
      ingredient_name: z.string().nullable(),
      quantity: z.number().nullable(),
      grams: z.number(),
      unit: z.enum(['g', 'kg', 'ml', 'l', 'piece', 'package', 'portion']),
      optional: z.boolean(),
      note: z.string().nullable(),
    }),
  ),
  catalog_recipe_steps: z.array(
    z.object({ id: z.uuid(), position, text: z.string(), timer_minutes: z.number().nullable() }),
  ),
  catalog_recipe_step_ingredients: z.array(
    z.object({ step_id: z.uuid(), item_id: z.uuid(), position }),
  ),
  catalog_recipe_images: z.array(photo),
  catalog_recipe_step_images: z.array(photo),
});
function ordered<T extends { position: number }>(rows: T[]) {
  return [...rows].sort((a, b) => a.position - b.position);
}
export function fromCatalog(data: z.infer<typeof details>) {
  const steps = ordered(data.catalog_recipe_steps);
  const components = ordered(data.catalog_recipe_components);
  const items = ordered(data.catalog_recipe_component_items);
  const links = ordered(data.catalog_recipe_step_ingredients);
  if (
    items.some((i) => !components.some((c) => c.id === i.component_id)) ||
    links.some((i) => !steps.some((s) => s.id === i.step_id)) ||
    items.length >= 1000 ||
    links.length >= 1000
  )
    throw new CatalogProblem('Die Zuordnungen sind unvollständig oder zu umfangreich.');
  const recipe = batchSchema.parse({
    schemaVersion: 2,
    recipes: [
      {
        externalId: data.external_id,
        slug: data.slug,
        title: data.title,
        instructions: data.instructions,
        defaultServings: data.default_servings,
        cookTimeMinutes: data.cook_time_minutes,
        prepTimeMinutes: data.prep_time_minutes,
        components: components.map((c) => ({
          key: c.id,
          name: c.name,
          position: c.position,
          servingGrams: c.serving_grams,
          items: items
            .filter((i) => i.component_id === c.id)
            .map((i) => ({
              key: i.id,
              position: i.position,
              productId: i.product_id ?? undefined,
              ingredientName: i.ingredient_name ?? undefined,
              subComponentKey: i.sub_component_id ?? undefined,
              quantity: i.quantity ?? undefined,
              unit: i.unit,
              grams: i.grams,
              optional: i.optional,
              source_note: i.note,
            })),
        })),
        steps: steps.map((s) => ({
          position: s.position,
          text: s.text,
          timerMinutes: s.timer_minutes,
          ingredientKeys: links.filter((l) => l.step_id === s.id).map((l) => l.item_id),
        })),
      },
    ],
  }).recipes[0];
  return {
    recipe,
    photos: [
      ...ordered(data.catalog_recipe_images),
      ...ordered(data.catalog_recipe_step_images),
    ].flatMap((p) => {
      if (!p.storage_path) return [];
      const step = steps.find((s) => s.id === p.step_id);
      if (p.step_id && !step)
        throw new CatalogProblem('Ein Schrittbild passt zu keinem Kochschritt.');
      return [
        { ...p, storage_path: p.storage_path, stepKey: step ? 'step-' + step.position : null },
      ];
    }),
  };
}

export const fileRequest = z.strictObject({
  schemaVersion: z.union([z.literal(1), z.literal(2)]),
  recipe: z.unknown(),
  english: z.unknown().optional(),
  restoreArchived: z.boolean().default(false),
  withImages: z.boolean().default(false),
});
export function parseFile(input: unknown) {
  const data = fileRequest.parse(input);
  const read = (recipe: unknown) =>
    batchSchema.parse({ schemaVersion: data.schemaVersion, recipes: [recipe] }).recipes[0];
  const recipe = read(data.recipe);
  if (
    !/^[a-zA-Z0-9][a-zA-Z0-9_.:-]{0,199}$/.test(recipe.externalId) ||
    recipe.externalId.startsWith('editor:') ||
    recipe.slug.length > 160 ||
    !recipe.title.trim()
  )
    throw new CatalogProblem('Prüfe Kennung, Kurzname und Titel.');
  return {
    recipe,
    english: data.english === undefined ? undefined : read(data.english),
    restore: data.restoreArchived,
    withImages: data.withImages,
  };
}

function index<T, K>(values: T[], key: (value: T) => K) {
  const map = new Map(values.map((value) => [key(value), value]));
  if (map.size !== values.length)
    throw new CatalogProblem('Doppelte Kennung oder Schrittposition.');
  return map;
}
export function importedDraft(
  recipe: Recipe,
  english: Recipe | undefined,
  products: Map<string, string>,
): Draft {
  const components = ordered(recipe.components);
  const items = components.flatMap((g) => ordered(g.items));
  const itemKeys = index(items, (i) => i.key);
  index(components, (c) => c.key);
  index(recipe.steps, (s) => s.position);
  const enGroups = index(english?.components ?? [], (g) => g.key);
  const enSteps = index(english?.steps ?? [], (s) => s.position);
  const mismatch = () => {
    throw new CatalogProblem('Die deutsche und englische Fassung passen nicht zusammen.');
  };
  if (
    english &&
    (recipe.externalId !== english.externalId ||
      components.length !== enGroups.size ||
      recipe.steps.length !== enSteps.size)
  )
    mismatch();
  const keys = new Map(items.map((item, n) => [item.key, 'ingredient-' + n]));
  return {
    base: {
      title: recipe.title,
      titleEn: english?.title ?? '',
      instructions: recipe.instructions ?? '',
      instructionsEn: english?.instructions ?? '',
      defaultServings: recipe.defaultServings,
      prepTimeMinutes: recipe.prepTimeMinutes ?? null,
      cookTimeMinutes: recipe.cookTimeMinutes ?? null,
      source: recipe.sourceUrl ?? '',
      license: '',
    },
    components: components.map((g, n) => {
      const en = enGroups.get(g.key);
      const enItems = index(en?.items ?? [], (i) => i.key);
      if (english && (!en || enItems.size !== g.items.length)) mismatch();
      return {
        key: 'group-' + n,
        name: g.name,
        nameEn: en?.name ?? '',
        servingGrams: g.servingGrams ?? null,
        items: ordered(g.items).map((i) => {
          const other = enItems.get(i.key);
          if (english && !other) mismatch();
          if (i.subComponentKey)
            throw new CatalogProblem('Untergruppen als Zutaten unterstützt der Editor noch nicht.');
          const name = i.productId ? products.get(i.productId) : i.ingredientName;
          if (!name) throw new CatalogProblem('Ein verknüpftes Produkt fehlt oder ist gesperrt.');
          return {
            key: keys.get(i.key)!,
            ingredientName: name,
            ingredientNameEn: other?.ingredientName ?? '',
            productId: i.productId ?? null,
            grams: i.grams,
            quantity: i.quantity ?? (i.unit === 'g' ? i.grams : null),
            unit: i.unit,
            optional: i.optional,
            note: i.source_note ?? '',
            noteEn: other?.source_note ?? '',
          };
        }),
      };
    }),
    steps: ordered(recipe.steps).map((s) => {
      const en = enSteps.get(s.position);
      if (english && !en) mismatch();
      if (
        new Set(s.ingredientKeys).size !== s.ingredientKeys.length ||
        s.ingredientKeys.some((k) => !itemKeys.has(k))
      )
        throw new CatalogProblem('Ein Kochschritt enthält eine ungültige Zutatenverknüpfung.');
      return {
        key: 'step-' + s.position,
        timerMinutes: s.timerMinutes ?? null,
        segments: [
          { type: 'text', de: s.text, en: en?.text ?? '' },
          ...s.ingredientKeys.map((k) => ({
            type: 'ingredient' as const,
            itemKey: keys.get(k)!,
            quantity: null,
            referenceOnly: true as const,
          })),
        ],
      };
    }),
    images: [],
  };
}
