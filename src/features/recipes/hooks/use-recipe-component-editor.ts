import { useCallback, useState } from 'react';
import type { CatalogProduct } from '@/features/product-search/types';
import type { RecipeImportDraftRecord } from '@/features/recipe-import/types';
import {
  type IngredientMappingReview,
  type IngredientMappingSourceContext,
  UNKNOWN_INGREDIENT_MAPPING,
} from '@/features/recipes/domain/ingredient-mapping';
import { type IngredientComponentGroup, type IngredientItem, newIngredient } from '../wizard/types';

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

function importSourceContext(draft: RecipeImportDraftRecord): IngredientMappingSourceContext {
  return {
    source: 'import_source',
    sourceId: draft.sourceUrl ?? draft.id,
    sourceUrl: draft.sourceUrl,
    sourceVersion: draft.createdAt,
    license: null,
  };
}

type UseRecipeComponentEditorOptions = {
  initialGroupTitle: string;
  getGroupTitle: (count: number) => string;
  importedDraft: RecipeImportDraftRecord | null;
};

export function useRecipeComponentEditor({
  initialGroupTitle,
  getGroupTitle,
  importedDraft,
}: UseRecipeComponentEditorOptions) {
  const [components, setComponents] = useState<IngredientComponentGroup[]>(() => [
    {
      id: 'comp-1',
      title: initialGroupTitle,
      items: [newIngredient()],
      existingComponentId: null,
    },
  ]);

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

  function updateIngredient(
    componentId: string,
    ingredientId: string,
    update: (item: IngredientItem) => IngredientItem,
  ) {
    setComponents((prev) =>
      prev.map((comp) =>
        comp.id === componentId
          ? {
              ...comp,
              items: comp.items.map((item) => (item.id === ingredientId ? update(item) : item)),
            }
          : comp,
      ),
    );
  }

  function handleSelectProduct(componentId: string, ingredientId: string, product: CatalogProduct) {
    updateIngredient(componentId, ingredientId, (item) => ({
      ...item,
      product,
      productQuery: product.name,
      existingProductId: null,
      ingredientMapping: { ...UNKNOWN_INGREDIENT_MAPPING },
      mappingEvidenceSnapshot: product.ingredients ?? '',
      mappingSource: productLabelSource(product),
    }));
  }

  function handleUpdateIngredientQuery(componentId: string, ingredientId: string, query: string) {
    updateIngredient(componentId, ingredientId, (item) => {
      const isImported = item.mappingSource?.source === 'import_source';
      return {
        ...item,
        productQuery: query,
        product: null,
        existingProductId: null,
        ingredientMapping: { ...UNKNOWN_INGREDIENT_MAPPING },
        mappingEvidenceSnapshot: isImported ? item.mappingEvidenceSnapshot : '',
        mappingSource: isImported
          ? item.mappingSource
          : importedDraft
            ? importSourceContext(importedDraft)
            : null,
      };
    });
  }

  function handleIngredientMappingChange(
    componentId: string,
    ingredientId: string,
    ingredientMapping: IngredientMappingReview,
  ) {
    updateIngredient(componentId, ingredientId, (item) => ({ ...item, ingredientMapping }));
  }

  function handleIngredientEvidenceChange(
    componentId: string,
    ingredientId: string,
    mappingEvidenceSnapshot: string,
  ) {
    updateIngredient(componentId, ingredientId, (item) => ({ ...item, mappingEvidenceSnapshot }));
  }

  function handleUpdateQuantity(componentId: string, ingredientId: string, quantity: string) {
    updateIngredient(componentId, ingredientId, (item) => ({ ...item, quantity }));
  }

  function handleUpdateUnit(componentId: string, ingredientId: string, unit: string) {
    updateIngredient(componentId, ingredientId, (item) => ({ ...item, unit }));
  }

  function handleAddComponentGroup() {
    setComponents((prev) => [
      ...prev,
      {
        id: `comp-${Date.now()}`,
        title: getGroupTitle(prev.length + 1),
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

  const setImportedDraftComponents = useCallback(
    (draft: RecipeImportDraftRecord, groupTitle: string) => {
      const mappingSource = importSourceContext(draft);
      setComponents([
        {
          id: 'imported-ingredients',
          title: groupTitle,
          existingComponentId: null,
          items: draft.draft.ingredients.map((ingredient) => ({
            ...newIngredient(),
            productQuery: ingredient.name,
            quantity: ingredient.quantity === null ? '' : String(ingredient.quantity),
            unit: ingredient.unit ?? '',
            sourceText: ingredient.name,
            ingredientExtractionConfidence: ingredient.confidence,
            ingredientMapping: { ...UNKNOWN_INGREDIENT_MAPPING },
            mappingEvidenceSnapshot: draft.originalText ?? '',
            mappingSource,
          })),
        },
      ]);
    },
    [],
  );

  return {
    components,
    setComponents,
    setImportedDraftComponents,
    handleAddIngredient,
    handleRemoveIngredient,
    handleSelectProduct,
    handleUpdateIngredientQuery,
    handleIngredientMappingChange,
    handleIngredientEvidenceChange,
    handleUpdateQuantity,
    handleUpdateUnit,
    handleAddComponentGroup,
    handleUpdateComponentTitle,
    handleRemoveComponentGroup,
  };
}
