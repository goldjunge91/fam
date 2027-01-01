import { z } from 'zod';
import type { CatalogDetail, CatalogRecipe } from './use-recipe-catalog';

const key = z.string().regex(/^[a-zA-Z0-9_-]+$/);
const label = z.string().trim().min(1);
const published = z.object({
  title: label,
  instructions: z.string().nullish(),
  license: z.string(),
  components: z
    .array(
      z.object({
        key,
        name: label,
        position: z.int(),
        servingGrams: z.number().positive().nullish(),
        items: z
          .array(
            z.object({
              key,
              ingredientName: label,
              productId: z.uuid(),
              position: z.int(),
              quantity: z.number().positive(),
              grams: z.number().positive(),
              unit: label,
              optional: z.boolean(),
              note: z.string(),
            }),
          )
          .nonempty(),
      }),
    )
    .nonempty(),
  steps: z
    .array(
      z.object({
        key,
        text: label,
        position: z.int(),
        timerMinutes: z.int().nullable(),
        segments: z.array(
          z.discriminatedUnion('type', [
            z.object({ type: z.literal('text') }),
            z.object({ type: z.literal('ingredient'), itemKey: key }),
          ]),
        ),
      }),
    )
    .nonempty(),
  images: z
    .array(
      z.object({
        key: z.string().regex(/^[a-zA-Z0-9_-]+\.(?:png|webp|jpe?g)$/),
        position: z.int(),
        stepKey: key.nullable(),
        source: label,
        license: label,
        alt: label,
      }),
    )
    .nonempty(),
});

type CatalogSnapshot = Omit<CatalogDetail, 'productsById' | 'nutrition'>;

// Ein veröffentlichter Textsatz enthält alle Beziehungen desselben Standes.
// Seine Schlüssel gelten nur innerhalb dieses Rezepts. Produkt-IDs bleiben global.
export function readCatalogSnapshot(recipe: CatalogRecipe, value: unknown): CatalogSnapshot {
  const doc = published.parse(value);
  const recipe_id = recipe.id;
  const components = doc.components.map((group) => ({
    id: group.key,
    recipe_id,
    name: group.name,
    position: group.position,
    serving_grams: group.servingGrams ?? null,
  }));
  const items = doc.components.flatMap((group) =>
    group.items.map((item) => ({
      id: item.key,
      component_id: group.key,
      recipe_id,
      product_id: item.productId,
      sub_component_id: null,
      ingredient_name: null,
      sourceText: item.ingredientName,
      ingredientSource: {
        source: 'recipe_text' as const,
        sourceId: `catalog:${recipe_id}:${item.key}`,
        sourceUrl: recipe.source_url,
        sourceVersion: String(recipe.source_version),
        license: doc.license,
      },
      quantity: item.quantity,
      grams: item.grams,
      unit: item.unit,
      position: item.position,
      optional: item.optional,
      note: item.note || null,
    })),
  );
  const steps = doc.steps.map((step) => ({
    id: step.key,
    recipe_id,
    position: step.position,
    text: step.text,
    timer_minutes: step.timerMinutes,
  }));
  const stepIngredients = doc.steps.flatMap((step) => {
    const ids = new Set(
      step.segments.flatMap((part) => (part.type === 'ingredient' ? [part.itemKey] : [])),
    );
    return [...ids].map((item_id, position) => ({
      step_id: step.key,
      item_id,
      recipe_id,
      position,
    }));
  });
  const path = (key: string) => `editor/${recipe_id}/${key}`;
  const images = doc.images
    .filter((image) => image.stepKey === null)
    .map((image) => ({
      id: image.key,
      recipe_id,
      storage_path: path(image.key),
      source_url: null,
      source_page_url: null,
      source_name: image.source,
      license: image.license,
      attribution_required: false,
      attribution_text: null,
      verified_match: false,
      alt_text: image.alt,
      position: image.position,
    }));
  const stepImages = doc.images.flatMap((image) =>
    image.stepKey
      ? [
          {
            step_id: image.stepKey,
            storage_path: path(image.key),
            position: image.position,
            alt_text: image.alt,
          },
        ]
      : [],
  );
  return {
    recipe: {
      ...recipe,
      title: doc.title,
      instructions: doc.instructions ?? null,
      cover_image_path: images[0]?.storage_path ?? null,
    },
    components,
    items,
    steps,
    stepIngredients,
    images,
    stepImages,
  };
}
