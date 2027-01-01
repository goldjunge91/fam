import type { SupabaseClient } from '@supabase/supabase-js';
import { useInfiniteQuery, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import * as Crypto from 'expo-crypto';
import { useTranslation } from 'react-i18next';
import { useSession } from '@/features/auth/session-provider';
import { useActiveHousehold } from '@/features/household/active-household-provider';
import { useAddProductMutation } from '@/features/inventory/use-product-mutations';
import type { IngredientMappingSourceContext } from '@/features/recipes/domain/ingredient-mapping';
import {
  calculateServingNutrition,
  type NutritionTotal,
  type ProductNutritionRow,
} from '@/features/recipes/domain/nutrition';
import { getSupabase } from '@/lib/backend/supabase/remote-client';
import { useAddComponentMutation, useAddItemMutation } from '../hooks/use-recipe-components';
import {
  useAddStepImageMutation,
  useAddStepIngredientMutation,
  useAddStepMutation,
  useUpdateStepMutation,
} from '../hooks/use-recipe-steps';
import type { RecipeDetail, RecipeSubstitution } from '../hooks/use-recipes';
import {
  useAddRecipeMutation,
  useDeleteRecipeMutation,
  useUpdateRecipeMutation,
} from '../hooks/use-recipes';
import { readCatalogSnapshot } from './catalog-translation';
import { getCatalogCoverPath, isCatalogStoragePath } from './recipe-catalog-image';

export type CatalogRecipe = {
  source_version?: number | null;
  requested_locale?: 'de' | 'en';
  resolved_locale?: 'de' | 'en';
  id: string;
  external_id: string;
  slug: string;
  title: string;
  instructions: string | null;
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
  difficulty: 'easy' | 'medium' | 'hard' | null;
  dish_types: string[];
  dietary_tags: string[];
  hashtags: string[];
  default_servings: number;
  status: 'draft' | 'published' | 'archived';
  sort_order: number;
  source_url: string | null;
  cover_image_path: string | null;
};
export type CatalogComponent = {
  id: string;
  recipe_id: string;
  name: string;
  serving_grams: number | null;
  position: number;
};
export type CatalogItem = {
  sourceText?: string;
  ingredientSource?: IngredientMappingSourceContext;
  id: string;
  component_id: string;
  recipe_id: string;
  product_id: string | null;
  sub_component_id: string | null;
  ingredient_name: string | null;
  grams: number;
  quantity: number | null;
  unit: string;
  position: number;
  optional: boolean;
  note: string | null;
};
export type CatalogStep = {
  id: string;
  recipe_id: string;
  position: number;
  text: string;
  timer_minutes: number | null;
};
export type CatalogStepIngredient = {
  step_id: string;
  item_id: string;
  recipe_id: string;
  position: number;
};
export type CatalogImage = {
  id: string;
  recipe_id: string;
  storage_path: string | null;
  source_url: string | null;
  source_page_url: string | null;
  source_name: string | null;
  license: string | null;
  attribution_required: boolean;
  attribution_text: string | null;
  verified_match: boolean;
  alt_text: string | null;
  position: number;
};
export type CatalogDetail = {
  recipe: CatalogRecipe;
  components: CatalogComponent[];
  items: CatalogItem[];
  steps: CatalogStep[];
  stepIngredients: CatalogStepIngredient[];
  images: CatalogImage[];
  stepImages: {
    step_id: string;
    storage_path: string;
    position: number;
    alt_text?: string | null;
  }[];
  productsById: Map<string, { name: string } & ProductNutritionRow>;
  nutrition: NutritionTotal;
};

export const CATALOG_RECIPE_PAGE_SIZE = 20;
const CATALOG_RECIPE_LIST_COLUMNS =
  'id, external_id, slug, title, cook_time_minutes, difficulty, dish_types, dietary_tags, default_servings, status, sort_order, requested_locale, resolved_locale, source_version';

export type CatalogRecipeQueryOptions = {
  dishTypes?: readonly string[];
  searchQuery?: string;
};

export type CatalogRecipePage = {
  recipes: CatalogRecipe[];
  hasMore: boolean;
};

type CatalogRecipePageRequest = CatalogRecipeQueryOptions & {
  offset: number;
  language: 'de' | 'en';
};

export function getCatalogImageReference(
  image: Pick<CatalogImage, 'storage_path' | 'source_url'> | null | undefined,
): string | null {
  return image?.storage_path ?? image?.source_url ?? null;
}

export function resolveCatalogImageUrl(path: string | null | undefined): string | null {
  // iOS App Transport Security blocks direct HTTP image loads.
  return path && /^https:\/\//i.test(path) ? path : null;
}

/** Adaptiert ein Katalogrezept für den gemeinsamen Kochmodus. */
export function toCookingRecipeDetail(detail: CatalogDetail): RecipeDetail {
  const ingredientIdsByStep = new Map<string, string[]>();
  for (const link of detail.stepIngredients) {
    const ingredientIds = ingredientIdsByStep.get(link.step_id) ?? [];
    ingredientIds.push(link.item_id);
    ingredientIdsByStep.set(link.step_id, ingredientIds);
  }

  return {
    recipe: {
      id: detail.recipe.id,
      household_id: '',
      title: detail.recipe.title,
      instructions: detail.recipe.instructions,
      cover_image_path: detail.recipe.cover_image_path,
      cook_time_minutes: detail.recipe.cook_time_minutes,
      difficulty: detail.recipe.difficulty,
      dish_types: detail.recipe.dish_types as RecipeDetail['recipe']['dish_types'],
      dietary_tags: detail.recipe.dietary_tags as RecipeDetail['recipe']['dietary_tags'],
      hashtags: detail.recipe.hashtags,
      default_servings: detail.recipe.default_servings,
      created_by: null,
      created_at: null,
    },
    components: detail.components,
    items: detail.items,
    steps: detail.steps.map((step) => ({
      id: step.id,
      recipe_id: step.recipe_id,
      position: step.position,
      text: step.text,
      image_path: null,
      timer_minutes: step.timer_minutes,
      ingredientIds: ingredientIdsByStep.get(step.id) ?? [],
    })),
    productsById: detail.productsById,
  };
}

const client = () => getSupabase() as unknown as SupabaseClient;

function escapeIlikePattern(value: string) {
  return value.replace(/[\\%_]/g, (character) => `\\${character}`);
}

function useCatalogLanguage() {
  const { i18n } = useTranslation();
  return (i18n.resolvedLanguage ?? i18n.language)?.split(/[-_]/)[0] === 'en' ? 'en' : 'de';
}

async function fetchCatalogRecipePage({
  language,
  offset,
  dishTypes,
  searchQuery,
}: CatalogRecipePageRequest): Promise<CatalogRecipePage> {
  let request = client()
    .from('localized_catalog_recipes')
    .select(CATALOG_RECIPE_LIST_COLUMNS)
    .eq('requested_locale', language)
    .eq('status', 'published');

  if (dishTypes?.length) request = request.overlaps('dish_types', [...dishTypes]);

  const normalizedSearchQuery = searchQuery?.trim();
  if (normalizedSearchQuery) {
    request = request.ilike('search_titles', `%${escapeIlikePattern(normalizedSearchQuery)}%`);
  }

  const { data, error } = await request
    .order('sort_order', { ascending: true })
    .order('title', { ascending: true })
    .order('id', { ascending: true })
    .range(offset, offset + CATALOG_RECIPE_PAGE_SIZE - 1);
  if (error) throw error;

  const recipes = (data ?? []) as CatalogRecipe[];
  if (recipes.length === 0) return { recipes, hasMore: false };

  const { data: imageRows, error: imageError } = await client()
    .from('catalog_recipe_images')
    .select('recipe_id, storage_path, source_url')
    .in(
      'recipe_id',
      recipes.map((recipe) => recipe.id),
    )
    .order('position', { ascending: true });
  if (imageError) throw imageError;

  const coverByRecipe = new Map<string, string>();
  for (const image of imageRows ?? []) {
    const imageReference = getCatalogImageReference(image);
    if (!coverByRecipe.has(image.recipe_id) && imageReference) {
      coverByRecipe.set(image.recipe_id, imageReference);
    }
  }

  return {
    recipes: recipes.map((recipe) => ({
      ...recipe,
      cover_image_path: getCatalogCoverPath(recipe, coverByRecipe.get(recipe.id)),
    })),
    hasMore: recipes.length === CATALOG_RECIPE_PAGE_SIZE,
  };
}

export function getNextCatalogPageParam(
  lastPage: CatalogRecipePage,
  lastPageParam: number,
): number | undefined {
  return lastPage.hasMore ? lastPageParam + CATALOG_RECIPE_PAGE_SIZE : undefined;
}

function templateCoverPath(detail: CatalogDetail): string | null {
  return getCatalogCoverPath(detail.recipe, getCatalogImageReference(detail.images[0]));
}

function validateCopyDetail(detail: CatalogDetail) {
  const componentIds = new Set<string>();
  for (const component of detail.components) {
    if (!component.id || componentIds.has(component.id))
      throw new Error('Das Katalogrezept enthält doppelte Zutaten-Gruppen.');
    if (!component.name.trim()) throw new Error('Eine Zutaten-Gruppe hat keinen Namen.');
    componentIds.add(component.id);
  }

  const itemIds = new Set<string>();
  for (const item of detail.items) {
    if (!item.id || itemIds.has(item.id))
      throw new Error('Das Katalogrezept enthält doppelte Zutaten.');
    if (!componentIds.has(item.component_id))
      throw new Error('Eine Zutat verweist auf eine nicht vorhandene Zutaten-Gruppe.');

    const targets = [
      Boolean(item.product_id),
      Boolean(item.sub_component_id),
      Boolean(item.ingredient_name?.trim()),
    ].filter(Boolean).length;
    if (targets !== 1) throw new Error('Eine Katalogzutat hat kein eindeutiges Ziel.');
    if (item.sub_component_id && !componentIds.has(item.sub_component_id))
      throw new Error('Eine Zutat verweist auf eine nicht vorhandene Untergruppe.');
    if (item.sub_component_id === item.component_id)
      throw new Error('Eine Zutaten-Gruppe kann nicht sich selbst enthalten.');
    if (!Number.isFinite(item.grams) || item.grams <= 0)
      throw new Error('Eine Katalogzutat hat keine gültige Grammmenge.');
    itemIds.add(item.id);
  }

  const stepIds = new Set<string>();
  for (const step of detail.steps) {
    if (!step.id || stepIds.has(step.id))
      throw new Error('Das Katalogrezept enthält doppelte Zubereitungsschritte.');
    if (!step.text.trim()) throw new Error('Ein Zubereitungsschritt ist leer.');
    stepIds.add(step.id);
  }

  for (const link of detail.stepIngredients) {
    if (!stepIds.has(link.step_id) || !itemIds.has(link.item_id))
      throw new Error('Eine Schritt-Zutaten-Verknüpfung ist ungültig.');
  }
}

export function useCatalogRecipes(options: CatalogRecipeQueryOptions = {}) {
  const language = useCatalogLanguage();
  const dishTypes = options.dishTypes ?? [];
  const searchQuery = options.searchQuery?.trim() ?? '';

  return useInfiniteQuery({
    queryKey: ['catalog-recipes', language, dishTypes.join(','), searchQuery],
    staleTime: 0,
    initialPageParam: 0,
    queryFn: ({ pageParam }) =>
      fetchCatalogRecipePage({ offset: pageParam, dishTypes, searchQuery, language }),
    getNextPageParam: (lastPage, _pages, lastPageParam) =>
      getNextCatalogPageParam(lastPage, lastPageParam),
    select: (result) => result.pages.flatMap((page) => page.recipes),
  });
}

async function readOriginal(db: SupabaseClient, recipe: CatalogRecipe) {
  const [components, items, steps, stepIngredients, images] = await Promise.all([
    db.from('catalog_recipe_components').select('*').eq('recipe_id', recipe.id).order('position'),
    db
      .from('catalog_recipe_component_items')
      .select('*')
      .eq('recipe_id', recipe.id)
      .order('position'),
    db.from('catalog_recipe_steps').select('*').eq('recipe_id', recipe.id).order('position'),
    db
      .from('catalog_recipe_step_ingredients')
      .select('*')
      .eq('recipe_id', recipe.id)
      .order('position'),
    db.from('catalog_recipe_images').select('*').eq('recipe_id', recipe.id).order('position'),
  ]);
  for (const result of [components, items, steps, stepIngredients, images])
    if (result.error) throw result.error;
  const catalogItems = (items.data ?? []) as CatalogItem[];
  const stepRows = (steps.data ?? []) as CatalogStep[];
  const stepImages = stepRows.length
    ? ((
        await db
          .from('catalog_recipe_step_images')
          .select('step_id, storage_path, position, alt_text')
          .in(
            'step_id',
            stepRows.map((step) => step.id),
          )
          .order('position')
      ).data ?? [])
    : [];
  return {
    recipe: {
      ...(recipe as CatalogRecipe),
      cover_image_path: getCatalogCoverPath(
        recipe as CatalogRecipe,
        getCatalogImageReference(images.data?.[0]),
      ),
    },
    components: (components.data ?? []) as CatalogComponent[],
    items: catalogItems,
    steps: stepRows,
    stepIngredients: (stepIngredients.data ?? []) as CatalogStepIngredient[],
    images: (images.data ?? []) as CatalogImage[],
    stepImages: stepImages as CatalogDetail['stepImages'],
  };
}

type LocalizedRecipe = Pick<
  CatalogRecipe,
  'source_version' | 'resolved_locale' | 'requested_locale'
> & {
  original: CatalogRecipe;
  content: unknown;
  updated_at: string;
};

export function useCatalogRecipe(slug: string | undefined) {
  const language = useCatalogLanguage();
  const entry = useQuery({
    queryKey: ['catalog-recipe', slug, language],
    enabled: !!slug,
    staleTime: 0,
    gcTime: 0,
    queryFn: async () => {
      const { data, error } = await client()
        .from('localized_catalog_recipes')
        .select('original,content,source_version,requested_locale,resolved_locale,updated_at')
        .eq('requested_locale', language)
        .eq('slug', slug)
        .maybeSingle<LocalizedRecipe>();
      if (error) throw error;
      return data;
    },
  });
  const row = entry.data;
  const detail = useQuery({
    queryKey: [
      'catalog-recipe-detail',
      slug,
      language,
      row?.resolved_locale,
      row?.source_version,
      row?.updated_at,
    ],
    enabled: !!row,
    queryFn: async (): Promise<CatalogDetail | null> => {
      if (!row) return null;
      const db = client();
      const { original, content, ...metadata } = row;
      const recipe = { ...original, ...metadata };
      const snapshot = content
        ? readCatalogSnapshot(recipe, content)
        : await readOriginal(db, recipe);
      const catalogItems = snapshot.items;
      const productIds = [
        ...new Set(catalogItems.flatMap((item) => (item.product_id ? [item.product_id] : []))),
      ];
      const products = productIds.length
        ? await db
            .from('products')
            .select('id, name, kcal_per_100, protein_g_per_100, carbs_g_per_100, fat_g_per_100')
            .in('id', productIds)
        : { data: [], error: null };
      if (products.error) throw products.error;
      const productRows = (products.data ?? []) as ({ name: string } & ProductNutritionRow)[];
      const productsById = new Map(productRows.map((product) => [product.id, product]));
      const nutritionComponents = snapshot.components.map((component) => ({
        id: component.id as string,
        serving_grams:
          component.serving_grams ??
          catalogItems
            .filter((item) => item.component_id === component.id)
            .reduce((sum, item) => sum + item.grams, 0),
      }));
      const nutrition = calculateServingNutrition(nutritionComponents, catalogItems, productsById);
      return { ...snapshot, productsById, nutrition };
    },
  });
  return {
    ...detail,
    isLoading: entry.isLoading || detail.isLoading,
    error: entry.error ?? detail.error,
    data: row ? detail.data : null,
  };
}

export function useCatalogImageUrl(path: string | null | undefined) {
  return useQuery({
    queryKey: ['catalog-image-url', path],
    enabled: Boolean(path),
    queryFn: async () => {
      if (!path) return null;
      if (/\/storage\/v1\/object\/sign\/recipe-(covers|step-images)\//i.test(path)) return null;
      const remoteUrl = resolveCatalogImageUrl(path);
      if (remoteUrl) return remoteUrl;
      const buckets = path.startsWith('templates/')
        ? ['recipe-covers']
        : path.startsWith('catalog/')
          ? ['recipe-catalog', 'recipe-covers']
          : ['recipe-catalog'];
      for (const bucket of buckets) {
        const { data, error } = await client().storage.from(bucket).createSignedUrl(path, 3600);
        if (!error && data?.signedUrl) return data.signedUrl;
      }
      return null;
    },
    staleTime: 50 * 60 * 1000,
  });
}

export function useCopyCatalogRecipeMutation() {
  const queryClient = useQueryClient();
  const { activeHouseholdId } = useActiveHousehold();
  const { session } = useSession();
  const addRecipe = useAddRecipeMutation();
  const addComponent = useAddComponentMutation();
  const addItem = useAddItemMutation();
  const addStep = useAddStepMutation();
  const addStepImage = useAddStepImageMutation();
  const addStepIngredient = useAddStepIngredientMutation();
  const addProduct = useAddProductMutation();
  const deleteRecipe = useDeleteRecipeMutation();
  const updateRecipe = useUpdateRecipeMutation();
  const updateStep = useUpdateStepMutation();
  return useMutation({
    mutationFn: async (detail: CatalogDetail) => {
      if (!activeHouseholdId || !session?.user.id) throw new Error('Kein aktiver Haushalt.');
      validateCopyDetail(detail);

      const sourceCoverPath = templateCoverPath(detail);
      let createdRecipe: { id: string } | null = null;
      const uploadedAssets: Array<{ bucket: string; path: string }> = [];
      const storage = getSupabase();
      try {
        // Legacy template covers already live in `recipe-covers` and are
        // readable below `templates/`. Keep that path on the copied recipe;
        // only assets from the separate catalog bucket need a household copy.
        const isReusableTemplateCover = sourceCoverPath?.startsWith('templates/') ?? false;
        const recipe = await addRecipe.mutateAsync({
          household_id: activeHouseholdId,
          created_by: session.user.id,
          title: detail.recipe.title,
          instructions: detail.recipe.instructions,
          cover_image_path: isReusableTemplateCover ? sourceCoverPath : null,
          prep_time_minutes: detail.recipe.prep_time_minutes ?? null,
          cook_time_minutes: detail.recipe.cook_time_minutes,
          storage_instructions: detail.recipe.storage_instructions ?? null,
          reheating_instructions: detail.recipe.reheating_instructions ?? null,
          cheap_tips: detail.recipe.cheap_tips ?? [],
          substitutions: detail.recipe.substitutions ?? [],
          crispiness_level: detail.recipe.crispiness_level ?? null,
          air_fryer_time_minutes: detail.recipe.air_fryer_time_minutes ?? null,
          air_fryer_temperature_f: detail.recipe.air_fryer_temperature_f ?? null,
          variant_group: detail.recipe.variant_group ?? null,
          variant_type: detail.recipe.variant_type ?? null,
          dorm_friendly: detail.recipe.dorm_friendly ?? null,
          meal_prep_friendly: detail.recipe.meal_prep_friendly ?? null,
          why_cheap: detail.recipe.why_cheap ?? null,
          healthier_tips: detail.recipe.healthier_tips ?? [],
          batch_prep_tips: detail.recipe.batch_prep_tips ?? [],
          optional_add_ins: detail.recipe.optional_add_ins ?? [],
          difficulty: detail.recipe.difficulty,
          dish_types: detail.recipe.dish_types as never,
          dietary_tags: detail.recipe.dietary_tags as never,
          hashtags: detail.recipe.hashtags,
          default_servings: detail.recipe.default_servings,
        });
        createdRecipe = recipe;

        const copyAsset = async (
          sourceBucket: string,
          sourcePath: string,
          targetBucket: string,
          targetPath: string,
        ) => {
          // Storage kopiert serverseitig bucket-uebergreifend. Ein Download als
          // React-Native-Blob und anschliessender Upload ist auf iOS langsam und
          // kann bei groesseren Bildern an der Blob/Base64-Bruecke scheitern.
          const { data, error } = await storage.storage
            .from(sourceBucket)
            .copy(sourcePath, targetPath, { destinationBucket: targetBucket });
          if (error) throw error;
          if (!data?.path) throw new Error('Das Rezeptbild konnte nicht kopiert werden.');
          uploadedAssets.push({ bucket: targetBucket, path: targetPath });
          return targetPath;
        };

        let coverPath = sourceCoverPath;
        if (coverPath && !isReusableTemplateCover && isCatalogStoragePath(coverPath)) {
          coverPath = await copyAsset(
            'recipe-catalog',
            coverPath,
            'recipe-covers',
            `${activeHouseholdId}/${recipe.id}.jpg`,
          );
          await updateRecipe.mutateAsync({
            id: recipe.id,
            household_id: activeHouseholdId,
            title: detail.recipe.title,
            instructions: detail.recipe.instructions,
            cover_image_path: coverPath,
            prep_time_minutes: detail.recipe.prep_time_minutes ?? null,
            cook_time_minutes: detail.recipe.cook_time_minutes,
            storage_instructions: detail.recipe.storage_instructions ?? null,
            reheating_instructions: detail.recipe.reheating_instructions ?? null,
            cheap_tips: detail.recipe.cheap_tips ?? [],
            substitutions: detail.recipe.substitutions ?? [],
            crispiness_level: detail.recipe.crispiness_level ?? null,
            air_fryer_time_minutes: detail.recipe.air_fryer_time_minutes ?? null,
            air_fryer_temperature_f: detail.recipe.air_fryer_temperature_f ?? null,
            variant_group: detail.recipe.variant_group ?? null,
            variant_type: detail.recipe.variant_type ?? null,
            dorm_friendly: detail.recipe.dorm_friendly ?? null,
            meal_prep_friendly: detail.recipe.meal_prep_friendly ?? null,
            why_cheap: detail.recipe.why_cheap ?? null,
            healthier_tips: detail.recipe.healthier_tips ?? [],
            batch_prep_tips: detail.recipe.batch_prep_tips ?? [],
            optional_add_ins: detail.recipe.optional_add_ins ?? [],
            difficulty: detail.recipe.difficulty,
            dish_types: detail.recipe.dish_types as never,
            dietary_tags: detail.recipe.dietary_tags as never,
            hashtags: detail.recipe.hashtags,
            default_servings: detail.recipe.default_servings,
          });
        }

        const componentIds = new Map<string, string>();
        for (const component of detail.components) {
          const componentItems = detail.items.filter((item) => item.component_id === component.id);
          const servingGrams =
            component.serving_grams ??
            componentItems.reduce(
              (sum, item) => sum + (Number.isFinite(item.grams) ? item.grams : 0),
              0,
            );
          const created = await addComponent.mutateAsync({
            recipe_id: recipe.id,
            household_id: activeHouseholdId,
            name: component.name,
            serving_grams: servingGrams > 0 ? servingGrams : null,
          });
          componentIds.set(component.id, created.id);
        }

        const itemIds = new Map<string, string>();
        const manualProductIds = new Map<string, string>();
        for (const item of detail.items) {
          let productId = item.product_id;
          if (!productId && item.ingredient_name) {
            const productKey = item.ingredient_name.trim().toLocaleLowerCase();
            productId = manualProductIds.get(productKey) ?? null;
            if (!productId) {
              productId = (
                await addProduct.mutateAsync({
                  name: item.ingredient_name.trim(),
                  source: 'manual',
                  created_by: session.user.id,
                })
              ).id;
              manualProductIds.set(productKey, productId);
            }
          }
          const componentId = componentIds.get(item.component_id);
          const subComponentId = item.sub_component_id
            ? componentIds.get(item.sub_component_id)
            : null;
          if (!componentId || (item.sub_component_id && !subComponentId))
            throw new Error('Die Zutaten-Gruppen konnten nicht zugeordnet werden.');
          const created = await addItem.mutateAsync({
            component_id: componentId,
            recipe_id: recipe.id,
            household_id: activeHouseholdId,
            product_id: productId,
            sub_component_id: subComponentId,
            grams: item.grams,
            quantity: item.quantity,
            unit: item.unit,
            optional: item.optional,
            note: item.note,
            ...(item.sourceText
              ? { source_text: item.sourceText, ingredientSource: item.ingredientSource }
              : {}),
          });
          itemIds.set(item.id, created.id);
        }

        const stepIds = new Map<string, string>();
        for (const step of detail.steps) {
          const created = await addStep.mutateAsync({
            recipe_id: recipe.id,
            household_id: activeHouseholdId,
            position: step.position,
            text: step.text,
            timer_minutes: step.timer_minutes,
            image_path: null,
          });
          stepIds.set(step.id, created.id);
          const images = detail.stepImages
            .filter((image) => image.step_id === step.id)
            .sort((a, b) => a.position - b.position);
          for (const [position, stepImage] of images.entries()) {
            const imageId = images.length > 1 ? Crypto.randomUUID() : null;
            const imagePath = await copyAsset(
              'recipe-catalog',
              stepImage.storage_path,
              'recipe-step-images',
              imageId
                ? `${activeHouseholdId}/${created.id}/${imageId}.jpg`
                : `${activeHouseholdId}/${created.id}.jpg`,
            );
            if (imageId) {
              await addStepImage.mutateAsync({
                id: imageId,
                step_id: created.id,
                recipe_id: recipe.id,
                household_id: activeHouseholdId,
                position,
                storage_path: imagePath,
              });
              continue;
            }
            await updateStep.mutateAsync({
              id: created.id,
              recipe_id: recipe.id,
              household_id: activeHouseholdId,
              position: step.position,
              text: step.text,
              timer_minutes: step.timer_minutes,
              image_path: imagePath,
            });
          }
        }

        for (const link of detail.stepIngredients) {
          const stepId = stepIds.get(link.step_id);
          const itemId = itemIds.get(link.item_id);
          if (!stepId || !itemId)
            throw new Error('Schritt-Zutaten konnten nicht zugeordnet werden.');
          await addStepIngredient.mutateAsync({
            step_id: stepId,
            recipe_id: recipe.id,
            household_id: activeHouseholdId,
            item_id: itemId,
          });
        }
        return recipe;
      } catch (error) {
        // All database writes above belong to this newly created recipe. Remove
        // only that recipe and its children. Never touch an existing recipe.
        const cleanupErrors: string[] = [];
        if (createdRecipe) {
          try {
            await deleteRecipe.mutateAsync({
              id: createdRecipe.id,
              household_id: activeHouseholdId,
            });
          } catch (cleanupError) {
            cleanupErrors.push(
              cleanupError instanceof Error
                ? cleanupError.message
                : 'Unbekannter Rezept-Cleanup-Fehler',
            );
          }
        }

        // A non-template cover or step image is the only asset this flow may
        // upload. Remove those newly created files on failure; legacy template
        // covers are only referenced and are never touched.
        for (const asset of uploadedAssets) {
          try {
            const { error: removeError } = await storage.storage
              .from(asset.bucket)
              .remove([asset.path]);
            if (removeError) cleanupErrors.push(removeError.message);
          } catch (removeError) {
            cleanupErrors.push(
              removeError instanceof Error
                ? removeError.message
                : 'Unbekannter Asset-Cleanup-Fehler',
            );
          }
        }

        if (cleanupErrors.length > 0) {
          const originalMessage =
            error instanceof Error ? error.message : 'Rezept konnte nicht kopiert werden';
          throw new Error(
            `${originalMessage} (Cleanup fehlgeschlagen: ${cleanupErrors.join('; ')})`,
          );
        }
        throw error;
      }
    },
    onSuccess: (recipe) => {
      queryClient.invalidateQueries({ queryKey: ['recipes', activeHouseholdId] });
      queryClient.invalidateQueries({ queryKey: ['recipe-detail', recipe.id] });
    },
  });
}
