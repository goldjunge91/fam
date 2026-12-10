import { zodResolver } from '@hookform/resolvers/zod';
import { useQueryClient } from '@tanstack/react-query';
import * as Crypto from 'expo-crypto';
import { Image } from 'expo-image';
import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { useForm } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { Alert, KeyboardAvoidingView, ScrollView, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { StyleSheet } from 'react-native-unistyles';
import { BackButton } from '@/components/layout/back-button';
import { PageHeader } from '@/components/layout/page-header';
import { radius, rs } from '@/components/theme/index';
import { useTheme } from '@/components/theme/ThemeProvider';
import { Press, Txt } from '@/constants/ui';
import { useSession } from '@/features/auth/session-provider';
import { useActiveHousehold } from '@/features/household/active-household-provider';
import { persistOffProductIfNeeded } from '@/features/inventory/persist-off-product';
import { useAddProductMutation } from '@/features/inventory/use-product-mutations';
import type { CatalogProduct } from '@/features/product-search/types';
import {
  completeRecipeImportDraft,
  loadRecipeImportDrafts,
} from '@/features/recipe-import/data/recipe-import-storage';
import type { RecipeImportDraftRecord } from '@/features/recipe-import/types';
import { trackAnalyticsEvent } from '@/lib/analytics';
import { getDatabase } from '@/lib/db/local-client';
import {
  RECIPE_FORM_DEFAULTS,
  type RecipeFormValues,
  recipeFormSchema,
} from '@/lib/db/zod/recipe-form-schema.zod';
import { useRozeniteRHFDevTools } from '@/lib/optionals/RozeniteDevTools';
import { toGramsEquivalent } from '@/lib/units';
import {
  pickRecipeImage,
  uploadRecipeCoverImage,
  uploadRecipeStepImage,
  useRecipeCoverUrl,
} from '../data/household-recipe-images';
import {
  type IngredientMappingReview,
  type IngredientMappingSourceContext,
  isCurrentIngredientMappingReview,
  normalizeIngredientMappingReview,
  UNKNOWN_INGREDIENT_MAPPING,
} from '../domain/ingredient-mapping';
import {
  createRecipePublicationIdentity,
  isCompleteRecipePublication,
  type RecipePublicationIdentity,
  type RecipePublicationSnapshotInput,
} from '../domain/recipe-publication';
import {
  useAddComponentMutation,
  useAddItemMutation,
  useDeleteComponentMutation,
  useDeleteItemMutation,
  useUpdateComponentMutation,
  useUpdateItemMutation,
} from '../hooks/use-recipe-components';
import {
  useAddStepImageMutation,
  useAddStepIngredientMutation,
  useAddStepMutation,
  useDeleteStepImageMutation,
  useDeleteStepMutation,
  useRemoveStepIngredientMutation,
  useUpdateStepImageMutation,
  useUpdateStepMutation,
} from '../hooks/use-recipe-steps';
import {
  type ProductRow,
  type RecipeAggregateMutationInput,
  useAddRecipeMutation,
  useRecipeDetail,
  useSaveRecipePublicationMutation,
  useUpdateRecipeMutation,
} from '../hooks/use-recipes';
import { RecipeWizardStepBasics } from '../wizard/recipe-wizard-step-basics';
import { RecipeWizardStepPreview } from '../wizard/recipe-wizard-step-preview';
import { RecipeWizardStepSteps } from '../wizard/recipe-wizard-step-steps';
import {
  type IngredientComponentGroup,
  MAX_RECIPE_STEP_IMAGES,
  newIngredient,
  newWizardStep,
  type WizardStepItem,
} from '../wizard/types';

const ORIGINAL_TEXT_CHUNK_SIZE = 4_096;

function splitOriginalText(text: string) {
  const chunks: { start: number; text: string }[] = [];
  let chunk = '';
  let chunkStart = 0;
  let offset = 0;

  for (const character of text) {
    if (chunk.length + character.length > ORIGINAL_TEXT_CHUNK_SIZE) {
      chunks.push({ start: chunkStart, text: chunk });
      chunk = '';
      chunkStart = offset;
    }
    chunk += character;
    offset += character.length;
  }

  if (chunk) chunks.push({ start: chunkStart, text: chunk });
  return chunks;
}

type ResolvedIngredient = {
  sourceItemId: string;
  existingItemId: string | null;
  productId: string | null;
  product: CatalogProduct | null;
  grams: number | null;
  quantity: number | null;
  unit: string | null;
  sourceText: string | null;
  ingredientSource: IngredientMappingSourceContext | null;
  ingredientMapping: IngredientMappingReview;
};

function mappingForRecipeItem(
  item: IngredientComponentGroup['items'][number],
): IngredientMappingReview {
  const mapping = normalizeIngredientMappingReview(item.ingredientMapping);
  if (
    mapping.status === 'verified' &&
    isCurrentIngredientMappingReview(mapping, item.mappingSource ?? null) &&
    mapping.evidenceSnapshot === (item.mappingEvidenceSnapshot ?? '').trim()
  )
    return mapping;
  return { ...UNKNOWN_INGREDIENT_MAPPING };
}

function productLabelSource(product: CatalogProduct): IngredientMappingSourceContext | null {
  const sourceVersion = product.offLastModifiedAt ?? product.recordUpdatedAt;
  const sourceId = product.barcode || product.productId;
  if (!sourceVersion || !sourceId) return null;
  return {
    source: 'product_label',
    sourceId,
    sourceUrl: product.barcode
      ? `https://world.openfoodfacts.org/product/${encodeURIComponent(product.barcode)}`
      : null,
    sourceVersion,
    license: product.offLastModifiedAt ? 'ODbL' : null,
  };
}

function storedProductLabelSource(product: ProductRow): IngredientMappingSourceContext | null {
  const sourceVersion =
    product.off_last_modified_at ??
    (product.updated_at ? new Date(product.updated_at).toISOString() : null);
  const sourceId = product.barcode || product.id;
  if (!sourceVersion || !sourceId) return null;
  return {
    source: 'product_label',
    sourceId,
    sourceUrl: product.barcode
      ? `https://world.openfoodfacts.org/product/${encodeURIComponent(product.barcode)}`
      : null,
    sourceVersion,
    license: product.source === 'off' ? 'ODbL' : null,
  };
}

function importSourceContext(draft: RecipeImportDraftRecord): IngredientMappingSourceContext {
  return {
    source: 'import_source',
    sourceId: draft.sourceUrl ?? draft.id,
    sourceUrl: draft.sourceUrl,
    sourceVersion: draft.createdAt,
    license: null,
  };
}

const styles = StyleSheet.create((theme) => ({
  root: {
    flex: 1,
    backgroundColor: theme.background,
  },
  safeArea: {
    flex: 1,
    width: '100%',
    maxWidth: 800,
    alignSelf: 'center',
  },
  progress: {
    height: rs(16),
    flexDirection: 'row',
    gap: theme.space.md,
    paddingHorizontal: theme.space.lg,
    paddingTop: theme.space.md,
    paddingBottom: theme.space.md,
  },
  progressSegment: {
    flex: 1,
    height: rs(4),
    borderRadius: radius.s,
  },
  importInfo: {
    gap: theme.space.sm,
    paddingTop: theme.space.xs,
    paddingBottom: theme.space.md,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: theme.border,
  },
  importSourceImage: {
    width: rs(112),
    height: rs(84),
    borderRadius: theme.radius.md,
  },
  keyboard: {
    flex: 1,
  },
  scroll: {
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: theme.space.lg,
    paddingBottom: theme.space.lg,
  },
}));

export function RecipeCreateScreen() {
  const { t } = useTranslation();
  const { colors } = useTheme();
  const { id, importDraftId } = useLocalSearchParams<{ id?: string; importDraftId?: string }>();
  const { session } = useSession();
  const userId = session?.user.id;
  const { activeHouseholdId } = useActiveHousehold();
  const queryClient = useQueryClient();

  const { data } = useRecipeDetail(id);
  const addRecipe = useAddRecipeMutation();
  const saveRecipePublication = useSaveRecipePublicationMutation();
  const updateRecipe = useUpdateRecipeMutation();
  const addComponent = useAddComponentMutation();
  const updateComponent = useUpdateComponentMutation();
  const deleteComponent = useDeleteComponentMutation();
  const addItem = useAddItemMutation();
  const updateItem = useUpdateItemMutation();
  const deleteItem = useDeleteItemMutation();
  const addProduct = useAddProductMutation();
  const addStep = useAddStepMutation();
  const updateStep = useUpdateStepMutation();
  const addStepImage = useAddStepImageMutation();
  const updateStepImage = useUpdateStepImageMutation();
  const deleteStepImage = useDeleteStepImageMutation();
  const deleteStep = useDeleteStepMutation();
  const addStepIngredient = useAddStepIngredientMutation();
  const removeStepIngredient = useRemoveStepIngredientMutation();

  const isEditing = !!data;
  const householdId = data?.recipe.household_id ?? activeHouseholdId ?? undefined;

  const [wizardStep, setWizardStep] = useState<1 | 2 | 3 | 4>(1);
  const {
    control,
    formState: { isSubmitting },
    handleSubmit,
    reset,
    watch,
  } = useForm<RecipeFormValues>({
    defaultValues: RECIPE_FORM_DEFAULTS,
    mode: 'onChange',
    resolver: zodResolver(recipeFormSchema),
  });
  useRozeniteRHFDevTools({ control, id: 'recipe-create', reset });
  const {
    title,
    description,
    cookTimeMinutes,
    defaultServings,
    difficulty,
    dishTypes,
    dietaryTags,
    hashtagsInput,
  } = watch();
  const [localCoverUri, setLocalCoverUri] = useState<string | null>(null);
  const [existingCoverPath, setExistingCoverPath] = useState<string | null>(null);
  const { data: existingCoverUrl } = useRecipeCoverUrl(existingCoverPath);

  const [components, setComponents] = useState<IngredientComponentGroup[]>([
    {
      id: 'comp-1',
      title: t('recipes.wizard.ingredientsTab'),
      items: [newIngredient()],
      existingComponentId: null,
    },
  ]);

  const [wizardSteps, setWizardSteps] = useState<WizardStepItem[]>([newWizardStep()]);
  const [importedDraft, setImportedDraft] = useState<RecipeImportDraftRecord | null>(null);
  const [showOriginalText, setShowOriginalText] = useState(false);
  const publicationIdentityRef = useRef<RecipePublicationIdentity | null>(null);
  const newRecipeIdRef = useRef<string | null>(null);

  useEffect(() => {
    if (!data) return;
    reset({
      title: data.recipe.title,
      description: data.recipe.instructions ?? '',
      cookTimeMinutes: data.recipe.cook_time_minutes ? String(data.recipe.cook_time_minutes) : '',
      defaultServings: data.recipe.default_servings,
      difficulty: data.recipe.difficulty,
      dishTypes: data.recipe.dish_types,
      dietaryTags: data.recipe.dietary_tags,
      hashtagsInput: data.recipe.hashtags.join(' '),
    });
    setExistingCoverPath(data.recipe.cover_image_path);

    const hydrated: IngredientComponentGroup[] = data.components.map((component) => ({
      id: component.id,
      title: component.name,
      existingComponentId: component.id,
      items: data.items
        .filter(
          (item) =>
            item.component_id === component.id &&
            (item.product_id !== null ||
              item.ingredientSource?.source === 'import_source' ||
              (item.sourceText?.trim().length ?? 0) > 0),
        )
        .map((item) => {
          const product = item.product_id ? data.productsById.get(item.product_id) : undefined;
          const savedMapping = item.ingredientMapping ?? { ...UNKNOWN_INGREDIENT_MAPPING };
          const mappingSource = product ? storedProductLabelSource(product) : item.ingredientSource;
          const currentMapping = isCurrentIngredientMappingReview(
            savedMapping,
            mappingSource ?? null,
          )
            ? savedMapping
            : { ...UNKNOWN_INGREDIENT_MAPPING };
          const isImportSource =
            item.ingredientSource?.source === 'import_source' ||
            (item.product_id === null && (item.sourceText?.trim().length ?? 0) > 0);
          return {
            id: item.id,
            product: null,
            productQuery: product?.name ?? item.sourceText ?? '',
            quantity:
              item.quantity !== null
                ? String(item.quantity)
                : isImportSource
                  ? ''
                  : String(item.grams),
            unit: item.unit ?? '',
            notConvertible: false,
            existingItemId: item.id,
            existingProductId: item.product_id,
            sourceText: item.sourceText ?? null,
            ingredientMapping: currentMapping,
            mappingEvidenceSnapshot:
              currentMapping.status === 'verified' ? currentMapping.evidenceSnapshot : '',
            mappingSource,
          };
        }),
    }));
    if (hydrated.length > 0) setComponents(hydrated);

    const hydratedSteps: WizardStepItem[] = data.steps
      .slice()
      .sort((a, b) => a.position - b.position)
      .map((step) => ({
        id: step.id,
        serverId: step.id,
        text: step.text,
        localImageUris: [],
        existingImages:
          step.images && step.images.length > 0
            ? step.images.map((image) => ({
                id: image.id,
                storagePath: image.storage_path,
                position: image.position,
              }))
            : step.image_path
              ? [{ id: null, storagePath: step.image_path, position: 0 }]
              : [],
        timerMinutes: step.timer_minutes,
        ingredientIds: step.ingredientIds,
      }));
    if (hydratedSteps.length > 0) setWizardSteps(hydratedSteps);
  }, [data, reset]);

  useEffect(() => {
    if (!importDraftId || !userId || data) return;
    let current = true;
    void loadRecipeImportDrafts(userId)
      .then((drafts) => {
        if (!current) return;
        const imported = drafts.find((candidate) => candidate.id === importDraftId);
        if (!imported) {
          Alert.alert(
            t('recipes.wizard.importDraftMissing'),
            t('recipes.wizard.importDraftMissingMessage'),
          );
          return;
        }
        setImportedDraft(imported);
        reset({
          ...RECIPE_FORM_DEFAULTS,
          title: imported.draft.title,
          description: imported.draft.notes ?? '',
          defaultServings: imported.draft.servings ?? RECIPE_FORM_DEFAULTS.defaultServings,
          difficulty: imported.draft.difficulty ?? null,
          dishTypes: imported.draft.dishTypes ?? [],
          dietaryTags: imported.draft.dietaryTags ?? [],
          hashtagsInput: (imported.draft.hashtags ?? []).map((tag) => `#${tag}`).join(' '),
        });
        setLocalCoverUri(imported.draft.coverImageUri ?? null);
        setComponents([
          {
            id: 'imported-ingredients',
            title: t('recipes.wizard.ingredientsTab'),
            existingComponentId: null,
            items: imported.draft.ingredients.map((ingredient) => ({
              ...newIngredient(),
              productQuery: ingredient.name,
              quantity: ingredient.quantity === null ? '' : String(ingredient.quantity),
              unit: ingredient.unit ?? '',
              sourceText: ingredient.name,
              ingredientExtractionConfidence: ingredient.confidence,
              ingredientMapping: { ...UNKNOWN_INGREDIENT_MAPPING },
              mappingEvidenceSnapshot: imported.originalText ?? '',
              mappingSource: importSourceContext(imported),
            })),
          },
        ]);
        setWizardSteps(
          imported.draft.steps.map((text) => ({
            ...newWizardStep(),
            text,
          })),
        );
      })
      .catch((loadError: unknown) => {
        if (current) {
          Alert.alert(
            t('recipes.wizard.importDraftOpenError'),
            loadError instanceof Error ? loadError.message : t('common.fallback.retry'),
          );
        }
      });
    return () => {
      current = false;
    };
  }, [data, importDraftId, reset, userId, t]);

  async function handlePickCover() {
    const uri = await pickRecipeImage();
    if (uri) setLocalCoverUri(uri);
  }

  function handleAddIngredient(componentId: string) {
    setComponents((prev) =>
      prev.map((comp) =>
        comp.id === componentId ? { ...comp, items: [...comp.items, newIngredient()] } : comp,
      ),
    );
  }

  function handleRemoveIngredient(componentId: string, ingredientId: string) {
    setComponents((prev) =>
      prev.map((comp) =>
        comp.id === componentId
          ? { ...comp, items: comp.items.filter((item) => item.id !== ingredientId) }
          : comp,
      ),
    );
  }

  function handleSelectProduct(componentId: string, ingredientId: string, product: CatalogProduct) {
    setComponents((prev) =>
      prev.map((comp) => {
        if (comp.id !== componentId) return comp;
        return {
          ...comp,
          items: comp.items.map((item) =>
            item.id === ingredientId
              ? {
                  ...item,
                  product,
                  productQuery: product.name,
                  existingProductId: null,
                  ingredientMapping: { ...UNKNOWN_INGREDIENT_MAPPING },
                  mappingEvidenceSnapshot: product.ingredients ?? '',
                  mappingSource: productLabelSource(product),
                }
              : item,
          ),
        };
      }),
    );
  }

  function handleUpdateIngredientQuery(componentId: string, ingredientId: string, query: string) {
    setComponents((prev) =>
      prev.map((comp) => {
        if (comp.id !== componentId) return comp;
        return {
          ...comp,
          items: comp.items.map((item) =>
            item.id === ingredientId
              ? {
                  ...item,
                  productQuery: query,
                  product: null,
                  existingProductId: null,
                  ingredientMapping: { ...UNKNOWN_INGREDIENT_MAPPING },
                  mappingEvidenceSnapshot:
                    item.mappingSource?.source === 'import_source'
                      ? item.mappingEvidenceSnapshot
                      : '',
                  mappingSource:
                    item.mappingSource?.source === 'import_source'
                      ? item.mappingSource
                      : importedDraft
                        ? importSourceContext(importedDraft)
                        : null,
                }
              : item,
          ),
        };
      }),
    );
  }

  function handleIngredientMappingChange(
    componentId: string,
    ingredientId: string,
    ingredientMapping: IngredientMappingReview,
  ) {
    setComponents((prev) =>
      prev.map((comp) =>
        comp.id !== componentId
          ? comp
          : {
              ...comp,
              items: comp.items.map((item) =>
                item.id === ingredientId ? { ...item, ingredientMapping } : item,
              ),
            },
      ),
    );
  }

  function handleIngredientEvidenceChange(
    componentId: string,
    ingredientId: string,
    mappingEvidenceSnapshot: string,
  ) {
    setComponents((prev) =>
      prev.map((comp) =>
        comp.id !== componentId
          ? comp
          : {
              ...comp,
              items: comp.items.map((item) =>
                item.id === ingredientId ? { ...item, mappingEvidenceSnapshot } : item,
              ),
            },
      ),
    );
  }

  function handleUpdateQuantity(componentId: string, ingredientId: string, quantity: string) {
    setComponents((prev) =>
      prev.map((comp) => {
        if (comp.id !== componentId) return comp;
        return {
          ...comp,
          items: comp.items.map((item) =>
            item.id === ingredientId ? { ...item, quantity } : item,
          ),
        };
      }),
    );
  }

  function handleUpdateUnit(componentId: string, ingredientId: string, unit: string) {
    setComponents((prev) =>
      prev.map((comp) => {
        if (comp.id !== componentId) return comp;
        return {
          ...comp,
          items: comp.items.map((item) => (item.id === ingredientId ? { ...item, unit } : item)),
        };
      }),
    );
  }

  function handleAddComponentGroup() {
    setComponents((prev) => [
      ...prev,
      {
        id: `comp-${Date.now()}`,
        title: t('recipes.wizard.groupDefault', { count: prev.length + 1 }),
        items: [newIngredient()],
        existingComponentId: null,
      },
    ]);
  }

  function handleUpdateComponentTitle(componentId: string, componentTitle: string) {
    setComponents((prev) =>
      prev.map((comp) => (comp.id === componentId ? { ...comp, title: componentTitle } : comp)),
    );
  }

  function handleRemoveComponentGroup(componentId: string) {
    setComponents((prev) =>
      prev.length <= 1 ? prev : prev.filter((comp) => comp.id !== componentId),
    );
  }

  function handleCancel() {
    const hasInput =
      title.trim() || components.some((c) => c.items.some((i) => i.product || i.existingProductId));
    if (!hasInput) {
      router.back();
      return;
    }
    Alert.alert(t('recipes.wizard.discardTitle'), t('recipes.wizard.discardMessage'), [
      { text: t('recipes.wizard.back'), style: 'cancel' },
      { text: t('recipes.wizard.discard'), style: 'destructive', onPress: () => router.back() },
    ]);
  }

  function handleNextFromBasics() {
    void handleSubmit(() => setWizardStep(2))();
  }

  async function saveValidatedRecipe({
    title,
    description,
    cookTimeMinutes,
    defaultServings,
    difficulty,
    dishTypes,
    dietaryTags,
    hashtagsInput,
  }: RecipeFormValues) {
    if (!householdId || !userId) return;
    let publicationIdentity: RecipePublicationIdentity | null = null;
    if (!isEditing) {
      if (publicationIdentityRef.current === null) {
        publicationIdentityRef.current = createRecipePublicationIdentity(() => Crypto.randomUUID());
      }
      publicationIdentity = publicationIdentityRef.current;
    }
    try {
      const db = await getDatabase();
      const resolvedItemsByComponent = new Map<string, ResolvedIngredient[]>();
      const enforceIngredientValidation = importedDraft === null;
      let hasInvalidIngredient = false;
      const validatedComponents: IngredientComponentGroup[] = [];

      // Alle Zutaten vor der ersten Mutation sicher einlesen. Die allgemeine
      // Rezeptanlage blockiert bei teilweise ausgefüllten oder nicht umrechenbaren
      // Zeilen; Importentwürfe dürfen solche Eingaben ohne zusätzliche Prüfung speichern.
      for (const comp of components) {
        const resolvedItems: ResolvedIngredient[] = [];
        const validatedItems = [];

        for (const item of comp.items) {
          const isImport = importedDraft !== null;
          const hasProduct = !!(item.product || item.existingProductId);
          const hasImportSourceText = !!item.sourceText?.trim();
          const hasInput =
            hasProduct ||
            !!item.productQuery.trim() ||
            !!item.quantity.trim() ||
            hasImportSourceText;
          if (!hasInput) {
            validatedItems.push(item);
            continue;
          }

          if (isImport) {
            const parsedQuantity =
              item.quantity.trim() === '' ? null : Number.parseFloat(item.quantity);
            const quantity =
              parsedQuantity === null || !Number.isFinite(parsedQuantity) ? null : parsedQuantity;
            const unit = item.unit.trim() || null;
            const sourceText = hasProduct
              ? item.sourceText?.trim() || null
              : item.productQuery.trim() || item.sourceText?.trim() || null;

            if (!hasProduct && !sourceText) {
              validatedItems.push({ ...item, notConvertible: false });
              continue;
            }

            let grams: number | null = null;
            if (quantity !== null && quantity > 0 && unit !== null) {
              const productRow = item.existingProductId
                ? await db.getFirstAsync<{ serving_size_g: number | null }>(
                    'select serving_size_g from products where id = ?',
                    [item.existingProductId],
                  )
                : null;
              const conversion = toGramsEquivalent(quantity, unit, {
                servingWeightG: productRow?.serving_size_g ?? undefined,
              });
              grams = conversion.convertible && conversion.grams > 0 ? conversion.grams : null;
            }

            validatedItems.push({ ...item, notConvertible: false });
            resolvedItems.push({
              sourceItemId: item.id,
              existingItemId: item.product ? null : item.existingItemId,
              productId: item.product ? null : item.existingProductId,
              product: item.product,
              grams,
              quantity,
              unit,
              sourceText,
              ingredientSource: item.mappingSource ?? null,
              ingredientMapping: mappingForRecipeItem(item),
            });
            continue;
          }

          const quantity = Number.parseFloat(item.quantity);
          if (!hasProduct || !(quantity > 0)) {
            if (enforceIngredientValidation) hasInvalidIngredient = true;
            validatedItems.push({ ...item, notConvertible: false });
            continue;
          }

          const productRow = item.existingProductId
            ? await db.getFirstAsync<{ serving_size_g: number | null }>(
                'select serving_size_g from products where id = ?',
                [item.existingProductId],
              )
            : null;
          const conversion = toGramsEquivalent(quantity, item.unit, {
            servingWeightG: productRow?.serving_size_g ?? undefined,
          });

          if (!conversion.convertible) {
            if (enforceIngredientValidation) {
              hasInvalidIngredient = true;
              validatedItems.push({ ...item, notConvertible: true });
            } else {
              validatedItems.push({ ...item, notConvertible: false });
            }
            continue;
          }

          validatedItems.push({ ...item, notConvertible: false });
          resolvedItems.push({
            sourceItemId: item.id,
            existingItemId: item.product ? null : item.existingItemId,
            productId: item.product ? null : item.existingProductId,
            product: item.product,
            grams: conversion.grams,
            quantity,
            unit: item.unit,
            sourceText: item.sourceText ?? null,
            ingredientSource: item.mappingSource ?? null,
            ingredientMapping: mappingForRecipeItem(item),
          });
        }

        resolvedItemsByComponent.set(comp.id, resolvedItems);
        validatedComponents.push({ ...comp, items: validatedItems });
      }

      if (hasInvalidIngredient) {
        setComponents(validatedComponents);
        setWizardStep(2);
        Alert.alert(
          t('recipes.wizard.invalidIngredientsTitle'),
          t('recipes.wizard.invalidIngredientsMessage'),
        );
        return;
      }

      const hashtags = hashtagsInput
        .split(/[\s,#]+/)
        .map((h) => h.trim().toLowerCase())
        .filter(Boolean);
      const cookTime = Number.parseInt(cookTimeMinutes, 10);

      const metadata = {
        instructions: description.trim() || null,
        cook_time_minutes: Number.isFinite(cookTime) && cookTime > 0 ? cookTime : null,
        difficulty,
        dish_types: dishTypes,
        dietary_tags: dietaryTags,
        hashtags,
        default_servings: defaultServings,
      };

      let newRecipeId: string;
      if (isEditing) {
        newRecipeId = data.recipe.id;
      } else {
        if (newRecipeIdRef.current === null) newRecipeIdRef.current = Crypto.randomUUID();
        newRecipeId = newRecipeIdRef.current;
      }
      let coverPath = existingCoverPath;
      const publicationCandidate: RecipePublicationSnapshotInput | null =
        !isEditing && publicationIdentity
          ? {
              recipeId: newRecipeId,
              householdId,
              actorAccountId: userId,
              title: title.trim(),
              instructions: metadata.instructions,
              components: components.map((component) => ({
                id: component.id,
                name: component.title,
              })),
              items: components.flatMap((component) =>
                (resolvedItemsByComponent.get(component.id) ?? []).map((item) => ({
                  id: item.existingItemId ?? item.sourceItemId,
                  componentId: component.id,
                  productId: item.productId ?? item.product?.productId ?? null,
                  quantity: item.quantity,
                  unit: item.unit,
                })),
              ),
              steps: wizardSteps
                .filter((step) => step.text.trim().length > 0)
                .map((step) => ({ id: step.id, text: step.text, timerMinutes: step.timerMinutes })),
            }
          : null;

      if (
        publicationIdentity &&
        publicationCandidate &&
        isCompleteRecipePublication(publicationCandidate)
      ) {
        if (localCoverUri) {
          coverPath = await uploadRecipeCoverImage(localCoverUri, householdId, newRecipeId);
          await queryClient.invalidateQueries({ queryKey: ['RecipeCover', coverPath] });
        }

        const mutations: RecipeAggregateMutationInput[] = [];
        const recipeRow = {
          id: newRecipeId,
          household_id: householdId,
          title: title.trim(),
          instructions: metadata.instructions,
          cover_image_path: coverPath,
          prep_time_minutes: null,
          cook_time_minutes: metadata.cook_time_minutes,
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
          difficulty: metadata.difficulty,
          dish_types: metadata.dish_types,
          dietary_tags: metadata.dietary_tags,
          hashtags: metadata.hashtags,
          default_servings: metadata.default_servings,
          created_by: userId,
        };
        mutations.push({
          entity: 'recipes',
          entityId: newRecipeId,
          op: 'insert',
          payload: recipeRow,
        });

        const publicationComponents: Array<RecipePublicationSnapshotInput['components'][number]> =
          [];
        const publicationItems: Array<RecipePublicationSnapshotInput['items'][number]> = [];
        const localToRealItemId = new Map<string, string>();

        for (const component of components) {
          const resolvedItems = resolvedItemsByComponent.get(component.id) ?? [];
          if (resolvedItems.length === 0) continue;

          const componentId = Crypto.randomUUID();
          const totalGrams = resolvedItems.reduce((sum, item) => sum + (item.grams ?? 0), 0);
          mutations.push({
            entity: 'recipe_components',
            entityId: componentId,
            op: 'insert',
            payload: {
              id: componentId,
              recipe_id: newRecipeId,
              household_id: householdId,
              name: component.title.trim(),
              serving_grams: totalGrams > 0 ? totalGrams : null,
            },
          });
          publicationComponents.push({ id: componentId, name: component.title.trim() });

          for (const resolved of resolvedItems) {
            const source = component.items.find((item) => item.id === resolved.sourceItemId);
            if (!source) continue;
            const productId =
              resolved.productId ??
              (resolved.product
                ? await persistOffProductIfNeeded(resolved.product, userId, addProduct)
                : null);
            const itemId = Crypto.randomUUID();
            const ingredientSource = resolved.ingredientSource;
            mutations.push({
              entity: 'recipe_component_items',
              entityId: itemId,
              op: 'insert',
              payload: {
                id: itemId,
                component_id: componentId,
                recipe_id: newRecipeId,
                household_id: householdId,
                product_id: productId,
                sub_component_id: null,
                grams: resolved.grams,
                quantity: resolved.quantity,
                unit: resolved.unit,
                optional: false,
                note: null,
                source_text: resolved.sourceText,
                ingredient_source_type: ingredientSource?.source ?? null,
                ingredient_source_id: ingredientSource?.sourceId ?? null,
                ingredient_source_url: ingredientSource?.sourceUrl ?? null,
                ingredient_source_version: ingredientSource?.sourceVersion ?? null,
                ingredient_source_license: ingredientSource?.license ?? null,
                ingredient_mapping: resolved.ingredientMapping,
              },
            });
            localToRealItemId.set(resolved.sourceItemId, itemId);
            publicationItems.push({
              id: itemId,
              componentId,
              productId,
              subComponentId: null,
              quantity: resolved.quantity,
              unit: resolved.unit,
            });
          }
        }

        const publicationSteps: Array<RecipePublicationSnapshotInput['steps'][number]> = [];
        for (const [position, step] of wizardSteps
          .filter((candidate) => candidate.text.trim().length > 0)
          .entries()) {
          const stepId = Crypto.randomUUID();
          mutations.push({
            entity: 'recipe_steps',
            entityId: stepId,
            op: 'insert',
            payload: {
              id: stepId,
              recipe_id: newRecipeId,
              household_id: householdId,
              position,
              text: step.text.trim(),
              image_path: null,
              timer_minutes: step.timerMinutes,
            },
          });
          publicationSteps.push({
            id: stepId,
            text: step.text.trim(),
            timerMinutes: step.timerMinutes,
          });

          if (step.localImageUris.length > MAX_RECIPE_STEP_IMAGES) {
            throw new Error('Ein Rezeptschritt darf höchstens drei Bilder enthalten.');
          }
          for (const [imagePosition, uri] of step.localImageUris.entries()) {
            const imageId = Crypto.randomUUID();
            const storagePath = await uploadRecipeStepImage(uri, householdId, stepId, imageId);
            await queryClient.invalidateQueries({ queryKey: ['RecipeStepImage', storagePath] });
            mutations.push({
              entity: 'recipe_step_images',
              entityId: imageId,
              op: 'insert',
              payload: {
                id: imageId,
                step_id: stepId,
                recipe_id: newRecipeId,
                household_id: householdId,
                storage_path: storagePath,
                position: imagePosition,
              },
            });
          }

          for (const localItemId of step.ingredientIds) {
            const realItemId = localToRealItemId.get(localItemId);
            if (!realItemId) continue;
            const linkId = Crypto.randomUUID();
            mutations.push({
              entity: 'recipe_step_ingredients',
              entityId: linkId,
              op: 'insert',
              payload: {
                id: linkId,
                step_id: stepId,
                item_id: realItemId,
                household_id: householdId,
              },
            });
          }
        }

        const publicationSnapshot: RecipePublicationSnapshotInput = {
          recipeId: newRecipeId,
          householdId,
          actorAccountId: userId,
          title: title.trim(),
          instructions: metadata.instructions,
          components: publicationComponents,
          items: publicationItems,
          steps: publicationSteps,
        };
        if (!isCompleteRecipePublication(publicationSnapshot)) {
          throw new Error(
            'Die vollständige Recipe-Publication-Evidence konnte nicht erstellt werden.',
          );
        }

        await saveRecipePublication.mutateAsync({
          recipeId: newRecipeId,
          householdId,
          mutations,
          publication: {
            identity: publicationIdentity,
            snapshot: publicationSnapshot,
            actorAccountId: userId,
          },
        });
        trackAnalyticsEvent('recipe.create.completed');
        if (importDraftId && userId) {
          await completeRecipeImportDraft(userId, importDraftId, newRecipeId).catch(
            () => undefined,
          );
        }
        router.replace({ pathname: '/recipe/[id]', params: { id: newRecipeId } });
        return;
      }

      if (!isEditing) {
        newRecipeId = (
          await addRecipe.mutateAsync({
            household_id: householdId,
            title: title.trim(),
            created_by: userId,
            ...metadata,
          })
        ).id;
      }

      if (localCoverUri) {
        coverPath = await uploadRecipeCoverImage(localCoverUri, householdId, newRecipeId);
        await queryClient.invalidateQueries({ queryKey: ['RecipeCover', coverPath] });
      }

      if (isEditing || coverPath) {
        await updateRecipe.mutateAsync({
          id: newRecipeId,
          household_id: householdId,
          title: title.trim(),
          cover_image_path: coverPath,
          ...metadata,
        });
      }

      const localToRealItemId = new Map<string, string>();

      {
        const updatedComponents: IngredientComponentGroup[] = [];

        const originalComponentIds = new Set(data ? data.components.map((c) => c.id) : []);
        const originalItemByComponent = new Map<string, string>();
        if (data) {
          for (const item of data.items) {
            if (
              item.product_id !== null ||
              item.ingredientSource?.source === 'import_source' ||
              (item.sourceText?.trim().length ?? 0) > 0
            ) {
              originalItemByComponent.set(item.id, item.component_id);
            }
          }
        }
        const keptComponentIds = new Set<string>();
        const keptItemIds = new Set<string>();

        for (const comp of components) {
          const updatedItemsById = new Map(comp.items.map((item) => [item.id, item]));
          const resolvedItems = resolvedItemsByComponent.get(comp.id) ?? [];

          if (resolvedItems.length === 0) {
            if (comp.existingComponentId) {
              keptComponentIds.add(comp.existingComponentId);
              await updateComponent.mutateAsync({
                id: comp.existingComponentId,
                recipe_id: newRecipeId,
                household_id: householdId,
                name: comp.title,
                serving_grams: null,
              });
            }
            updatedComponents.push({
              ...comp,
              items: comp.items.map((item) => updatedItemsById.get(item.id) ?? item),
            });
            continue;
          }

          const totalGrams = resolvedItems.reduce((sum, r) => sum + (r.grams ?? 0), 0);

          let realComponentId: string;
          if (comp.existingComponentId) {
            keptComponentIds.add(comp.existingComponentId);
            await updateComponent.mutateAsync({
              id: comp.existingComponentId,
              recipe_id: newRecipeId,
              household_id: householdId,
              name: comp.title,
              serving_grams: totalGrams > 0 ? totalGrams : null,
            });
            realComponentId = comp.existingComponentId;
          } else {
            const created = await addComponent.mutateAsync({
              recipe_id: newRecipeId,
              household_id: householdId,
              name: comp.title,
              serving_grams: totalGrams > 0 ? totalGrams : null,
            });
            realComponentId = created.id;
          }

          for (const resolved of resolvedItems) {
            const source = updatedItemsById.get(resolved.sourceItemId);
            if (!source) continue;
            const productId =
              resolved.productId ??
              (resolved.product
                ? await persistOffProductIfNeeded(resolved.product, userId, addProduct)
                : null);

            if (resolved.existingItemId) {
              keptItemIds.add(resolved.existingItemId);
              await updateItem.mutateAsync({
                id: resolved.existingItemId,
                recipe_id: newRecipeId,
                household_id: householdId,
                product_id: productId,
                grams: resolved.grams,
                quantity: resolved.quantity,
                unit: resolved.unit,
                source_text: resolved.sourceText,
                ingredientSource: resolved.ingredientSource,
                ingredientMapping: resolved.ingredientMapping,
              });
              localToRealItemId.set(resolved.sourceItemId, resolved.existingItemId);
            } else {
              const added = await addItem.mutateAsync({
                component_id: realComponentId,
                recipe_id: newRecipeId,
                household_id: householdId,
                product_id: productId,
                grams: resolved.grams,
                quantity: resolved.quantity,
                unit: resolved.unit,
                source_text: resolved.sourceText,
                ingredientSource: resolved.ingredientSource,
                ingredientMapping: resolved.ingredientMapping,
              });
              localToRealItemId.set(resolved.sourceItemId, added.id);
            }
            updatedItemsById.set(resolved.sourceItemId, { ...source, notConvertible: false });
          }

          updatedComponents.push({
            ...comp,
            items: comp.items.map((item) => updatedItemsById.get(item.id) ?? item),
          });
        }

        setComponents(updatedComponents);

        if (isEditing) {
          for (const componentId of originalComponentIds) {
            if (!keptComponentIds.has(componentId)) {
              await deleteComponent.mutateAsync({
                id: componentId,
                recipe_id: newRecipeId,
                household_id: householdId,
              });
            }
          }
          for (const [itemId, componentId] of originalItemByComponent) {
            if (!keptItemIds.has(itemId) && keptComponentIds.has(componentId)) {
              await deleteItem.mutateAsync({
                id: itemId,
                recipe_id: newRecipeId,
                household_id: householdId,
              });
            }
          }
        }
      }

      const stepsDb = await getDatabase();
      const originalStepIds = new Set(data ? data.steps.map((s) => s.id) : []);
      const keptStepIds = new Set<string>();

      let position = 0;
      for (const step of wizardSteps) {
        if (!step.text.trim()) continue;

        let stepId: string;
        if (step.serverId) {
          keptStepIds.add(step.serverId);
          stepId = step.serverId;
          if (step.existingImages.length + step.localImageUris.length > MAX_RECIPE_STEP_IMAGES) {
            throw new Error(t('recipes.wizard.maxImages'));
          }

          const originalImages = data?.steps.find((item) => item.id === stepId)?.images ?? [];
          const retainedImageIds = new Set(
            step.existingImages.flatMap((image) => (image.id ? [image.id] : [])),
          );
          for (const image of originalImages) {
            if (!retainedImageIds.has(image.id)) {
              await deleteStepImage.mutateAsync({
                id: image.id,
                recipe_id: newRecipeId,
                household_id: householdId,
              });
            }
          }

          const uploadedImages = await Promise.all(
            step.localImageUris.map(async (uri) => {
              const imageId = Crypto.randomUUID();
              const storagePath = await uploadRecipeStepImage(uri, householdId, stepId, imageId);
              await queryClient.invalidateQueries({ queryKey: ['RecipeStepImage', storagePath] });
              return { id: imageId, storagePath };
            }),
          );
          const hasChildImages = originalImages.length > 0 || uploadedImages.length > 0;
          const legacyImage = step.existingImages.find((image) => image.id === null);
          const imagesToKeep = [
            ...(legacyImage && hasChildImages
              ? [{ id: Crypto.randomUUID(), storagePath: legacyImage.storagePath }]
              : []),
            ...step.existingImages
              .filter((image) => image.id !== null)
              .map((image) => ({ id: image.id as string, storagePath: image.storagePath })),
            ...uploadedImages,
          ];
          for (const [imagePosition, image] of imagesToKeep.entries()) {
            if (imagePosition >= MAX_RECIPE_STEP_IMAGES) {
              throw new Error(t('recipes.wizard.maxImages'));
            }
            const existing = originalImages.find((item) => item.id === image.id);
            if (existing) {
              await updateStepImage.mutateAsync({
                id: existing.id,
                step_id: stepId,
                recipe_id: newRecipeId,
                household_id: householdId,
                position: imagePosition,
              });
            } else {
              await addStepImage.mutateAsync({
                id: image.id,
                step_id: stepId,
                recipe_id: newRecipeId,
                household_id: householdId,
                storage_path: image.storagePath,
                position: imagePosition,
              });
            }
          }
          const legacyImagePath = legacyImage && !hasChildImages ? legacyImage.storagePath : null;
          await updateStep.mutateAsync({
            id: stepId,
            recipe_id: newRecipeId,
            household_id: householdId,
            position,
            text: step.text.trim(),
            image_path: legacyImagePath,
            timer_minutes: step.timerMinutes,
          });

          const existingLinks = await stepsDb.getAllAsync<{ id: string }>(
            'select id from recipe_step_ingredients where step_id = ? and deleted_at is null',
            [stepId],
          );
          for (const link of existingLinks) {
            await removeStepIngredient.mutateAsync({
              id: link.id,
              recipe_id: newRecipeId,
              household_id: householdId,
            });
          }
        } else {
          const created = await addStep.mutateAsync({
            recipe_id: newRecipeId,
            household_id: householdId,
            position,
            text: step.text.trim(),
            timer_minutes: step.timerMinutes,
          });
          stepId = created.id;

          if (step.localImageUris.length > MAX_RECIPE_STEP_IMAGES) {
            throw new Error(t('recipes.wizard.maxImages'));
          }
          for (const [imagePosition, uri] of step.localImageUris.entries()) {
            const imageId = Crypto.randomUUID();
            const storagePath = await uploadRecipeStepImage(uri, householdId, stepId, imageId);
            await queryClient.invalidateQueries({ queryKey: ['RecipeStepImage', storagePath] });
            await addStepImage.mutateAsync({
              id: imageId,
              step_id: stepId,
              recipe_id: newRecipeId,
              household_id: householdId,
              storage_path: storagePath,
              position: imagePosition,
            });
          }
        }

        for (const localItemId of step.ingredientIds) {
          const realItemId = localToRealItemId.get(localItemId);
          if (!realItemId) continue;
          await addStepIngredient.mutateAsync({
            step_id: stepId,
            item_id: realItemId,
            recipe_id: newRecipeId,
            household_id: householdId,
          });
        }

        position += 1;
      }

      for (const stepId of originalStepIds) {
        if (!keptStepIds.has(stepId)) {
          await deleteStep.mutateAsync({
            id: stepId,
            recipe_id: newRecipeId,
            household_id: householdId,
          });
        }
      }

      trackAnalyticsEvent(isEditing ? 'recipe.update.completed' : 'recipe.create.completed');

      if (importDraftId && userId) {
        await completeRecipeImportDraft(userId, importDraftId, newRecipeId).catch(() => undefined);
      }
      router.replace({ pathname: '/recipe/[id]', params: { id: newRecipeId } });
    } catch (err) {
      Alert.alert(
        t('recipes.wizard.error'),
        err instanceof Error ? err.message : t('recipes.wizard.saveError'),
      );
    }
  }

  const handleFinalSave = handleSubmit(saveValidatedRecipe, () => setWizardStep(1));

  const coverPreviewUri = localCoverUri ?? existingCoverUrl ?? null;

  return (
    <View style={styles.root}>
      <SafeAreaView style={styles.safeArea} edges={['top', 'left', 'right']}>
        {/* Header mit Titel (Erstellen/Bearbeiten) und Abbrechen-Button */}
        <PageHeader
          title={
            importedDraft
              ? t('recipes.wizard.importReview')
              : isEditing
                ? t('recipes.wizard.editTitle')
                : t('recipes.wizard.createTitle')
          }
          leading={
            <BackButton label={t('recipes.wizard.back')} variant="header" onPress={handleCancel} />
          }
        />

        {/* 4-stufiger Wizard-Fortschrittsbalken */}
        <View style={styles.progress}>
          {[1, 2, 3, 4].map((step) => (
            <View
              key={step}
              style={[
                styles.progressSegment,
                { backgroundColor: step <= wizardStep ? colors.accent : colors.backgroundSoft },
              ]}
            />
          ))}
        </View>

        <KeyboardAvoidingView
          style={styles.keyboard}
          behavior={process.env.EXPO_OS === 'ios' ? 'padding' : undefined}
          keyboardVerticalOffset={12}>
          {wizardStep === 1 ? (
            /* Schritt 1: Basisdaten (Titel, Foto, Zeit, Portionen, Tags) */
            <ScrollView
              style={styles.scroll}
              contentContainerStyle={styles.scrollContent}
              showsVerticalScrollIndicator={false}
              keyboardShouldPersistTaps="handled"
              testID="recipe-create-step-scroll">
              {importedDraft ? (
                <View style={styles.importInfo}>
                  <Txt variant="label" weight="700">
                    {importedDraft.sourceLabel}
                  </Txt>
                  <Txt variant="label" tone="secondary">
                    {t('recipes.wizard.reviewHint')}
                  </Txt>
                  {importedDraft.mediaUris[0] ? (
                    <Image
                      source={{ uri: importedDraft.mediaUris[0] }}
                      contentFit="cover"
                      style={styles.importSourceImage}
                    />
                  ) : null}
                  {importedDraft.draft.warnings.map((warning, index) =>
                    index < 3 ? (
                      <Txt key={String(index)} variant="label" tone="secondary">
                        {warning}
                      </Txt>
                    ) : null,
                  )}
                  {importedDraft.draft.ingredients.some(
                    (ingredient) => ingredient.confidence !== 'high',
                  ) ? (
                    <Txt variant="label" tone="secondary">
                      {t('recipes.wizard.checkIngredients', {
                        ingredients: importedDraft.draft.ingredients
                          .filter((ingredient) => ingredient.confidence !== 'high')
                          .map((ingredient) => ingredient.name)
                          .join(' · '),
                      })}
                    </Txt>
                  ) : null}
                  {importedDraft.originalText ? (
                    <>
                      <Press
                        accessibilityRole="button"
                        onPress={() => setShowOriginalText((visible) => !visible)}>
                        <Txt variant="label" weight="700">
                          {showOriginalText
                            ? t('recipes.wizard.hideOriginal')
                            : t('recipes.wizard.showOriginal')}
                        </Txt>
                      </Press>
                      {showOriginalText ? (
                        <View testID="recipe-original-text">
                          {splitOriginalText(importedDraft.originalText).map((chunk) => (
                            <Txt key={chunk.start} variant="label" tone="secondary">
                              {chunk.text}
                            </Txt>
                          ))}
                        </View>
                      ) : null}
                    </>
                  ) : null}
                </View>
              ) : null}
              <RecipeWizardStepBasics
                mode="details"
                control={control}
                coverPreviewUri={coverPreviewUri}
                onPickCover={handlePickCover}
                components={components}
                onAddIngredient={handleAddIngredient}
                onRemoveIngredient={handleRemoveIngredient}
                onSelectProduct={handleSelectProduct}
                onUpdateIngredientQuery={handleUpdateIngredientQuery}
                onUpdateQuantity={handleUpdateQuantity}
                onUpdateUnit={handleUpdateUnit}
                reviewerId={userId}
                onIngredientMappingChange={handleIngredientMappingChange}
                onIngredientEvidenceChange={handleIngredientEvidenceChange}
                onAddComponentGroup={handleAddComponentGroup}
                onUpdateComponentTitle={handleUpdateComponentTitle}
                onRemoveComponentGroup={handleRemoveComponentGroup}
                saving={isSubmitting}
                onCancel={handleCancel}
                onNext={handleNextFromBasics}
              />
            </ScrollView>
          ) : wizardStep === 2 ? (
            /* Schritt 2: Zutaten & Komponentengruppen */
            <ScrollView
              style={styles.scroll}
              contentContainerStyle={styles.scrollContent}
              showsVerticalScrollIndicator={false}
              keyboardShouldPersistTaps="handled">
              <RecipeWizardStepBasics
                mode="ingredients"
                control={control}
                coverPreviewUri={coverPreviewUri}
                onPickCover={handlePickCover}
                components={components}
                onAddIngredient={handleAddIngredient}
                onRemoveIngredient={handleRemoveIngredient}
                onSelectProduct={handleSelectProduct}
                onUpdateIngredientQuery={handleUpdateIngredientQuery}
                onUpdateQuantity={handleUpdateQuantity}
                onUpdateUnit={handleUpdateUnit}
                reviewerId={userId}
                showIngredientMapping={!importedDraft}
                onIngredientMappingChange={handleIngredientMappingChange}
                onIngredientEvidenceChange={handleIngredientEvidenceChange}
                onAddComponentGroup={handleAddComponentGroup}
                onUpdateComponentTitle={handleUpdateComponentTitle}
                onRemoveComponentGroup={handleRemoveComponentGroup}
                saving={isSubmitting}
                onCancel={() => setWizardStep(1)}
                onNext={() => setWizardStep(3)}
              />
            </ScrollView>
          ) : wizardStep === 3 ? (
            /* Schritt 3: Zubereitungsschritte mit Schrittbildern & Zutatenverknüpfung */
            <RecipeWizardStepSteps
              steps={wizardSteps}
              onStepsChange={setWizardSteps}
              components={components}
              onBack={() => setWizardStep(2)}
              onNext={() => setWizardStep(4)}
            />
          ) : (
            /* Schritt 4: Gesamt-Vorschau & Speichern */
            <RecipeWizardStepPreview
              coverPreviewUri={coverPreviewUri}
              title={title}
              description={description}
              cookTimeMinutes={cookTimeMinutes}
              defaultServings={defaultServings}
              difficulty={difficulty}
              dishTypes={dishTypes}
              dietaryTags={dietaryTags}
              hashtagsInput={hashtagsInput}
              components={components}
              steps={wizardSteps}
              saving={isSubmitting}
              onBack={() => setWizardStep(3)}
              onSave={() => void handleFinalSave()}
            />
          )}
        </KeyboardAvoidingView>
      </SafeAreaView>
    </View>
  );
}
