import { isInventoryQuantitySufficient } from '../recipe-inventory-check';
import type { AssistantRecipeProposal, AssistantRecipeReference } from '../types';

export const MAX_SAVED_RECIPE_UNIT_LENGTH = 200;

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isValidIsoDate(value: unknown): value is string {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(`${value}T00:00:00.000Z`);
  return Number.isFinite(date.getTime()) && date.toISOString().slice(0, 10) === value;
}

export function isAssistantRecipeReference(value: unknown): value is AssistantRecipeReference {
  return (
    isRecord(value) &&
    typeof value.recipeId === 'string' &&
    value.recipeId.length > 0 &&
    value.recipeId.length <= 128 &&
    typeof value.title === 'string' &&
    value.title.length > 0 &&
    value.title.length <= 200 &&
    (value.alternative === undefined || value.alternative === true) &&
    (value.source === 'household' || value.source === 'catalog') &&
    (value.source !== 'catalog' || (typeof value.slug === 'string' && value.slug.length > 0)) &&
    (value.slug === undefined || (typeof value.slug === 'string' && value.slug.length <= 160)) &&
    (value.coverImagePath === undefined ||
      value.coverImagePath === null ||
      (typeof value.coverImagePath === 'string' && value.coverImagePath.length <= 500)) &&
    (value.inventoryComplete === undefined || typeof value.inventoryComplete === 'boolean') &&
    (value.inventory === undefined ||
      (Array.isArray(value.inventory) &&
        value.inventory.length <= 60 &&
        value.inventory.every(
          (item) =>
            isRecord(item) &&
            typeof item.id === 'string' &&
            item.id.length > 0 &&
            item.id.length <= 180 &&
            typeof item.name === 'string' &&
            item.name.length > 0 &&
            item.name.length <= 300 &&
            (item.recipeQuantity === null ||
              (typeof item.recipeQuantity === 'number' &&
                Number.isFinite(item.recipeQuantity) &&
                item.recipeQuantity > 0)) &&
            (item.recipeUnit === null ||
              (typeof item.recipeUnit === 'string' &&
                item.recipeUnit.length <= MAX_SAVED_RECIPE_UNIT_LENGTH)) &&
            ['sufficient', 'insufficient', 'unknown', 'unlinked'].includes(String(item.status)) &&
            (item.availableQuantity === null ||
              (typeof item.availableQuantity === 'number' &&
                Number.isFinite(item.availableQuantity) &&
                item.availableQuantity >= 0)) &&
            (item.missingQuantity === null ||
              (typeof item.missingQuantity === 'number' &&
                Number.isFinite(item.missingQuantity) &&
                item.missingQuantity >= 0)) &&
            (item.unit === null ||
              (typeof item.unit === 'string' &&
                item.unit.length <= MAX_SAVED_RECIPE_UNIT_LENGTH)) &&
            (item.incompatibleUnits === undefined ||
              (Array.isArray(item.incompatibleUnits) &&
                item.incompatibleUnits.length > 0 &&
                item.incompatibleUnits.length <= 8 &&
                item.incompatibleUnits.every(
                  (unit) =>
                    typeof unit === 'string' &&
                    unit.trim().length > 0 &&
                    unit.length <= MAX_SAVED_RECIPE_UNIT_LENGTH,
                ))) &&
            (item.isLowerBound === undefined || item.isLowerBound === true) &&
            (item.pastBestBeforeDate === undefined || isValidIsoDate(item.pastBestBeforeDate)),
        )))
  );
}

export function isAssistantRecipeInventoryCheck(
  value: unknown,
): value is NonNullable<AssistantRecipeProposal['ingredients'][number]['inventoryCheck']> {
  if (!isRecord(value)) return false;
  const validAvailableLowerBound =
    value.availableLowerBound === undefined ||
    (isRecord(value.availableLowerBound) &&
      typeof value.availableLowerBound.quantity === 'number' &&
      Number.isFinite(value.availableLowerBound.quantity) &&
      value.availableLowerBound.quantity >= 0 &&
      typeof value.availableLowerBound.unit === 'string' &&
      value.availableLowerBound.unit.trim().length > 0 &&
      value.availableLowerBound.unit.length <= MAX_SAVED_RECIPE_UNIT_LENGTH);
  const validIncompatibleUnits =
    value.incompatibleUnits === undefined ||
    (Array.isArray(value.incompatibleUnits) &&
      value.incompatibleUnits.length > 0 &&
      value.incompatibleUnits.length <= 8 &&
      value.incompatibleUnits.every(
        (unit) =>
          typeof unit === 'string' &&
          unit.trim().length > 0 &&
          unit.length <= MAX_SAVED_RECIPE_UNIT_LENGTH,
      ));
  if (value.status === 'unlinked') {
    return (
      value.availableQuantity === null && value.missingQuantity === null && value.unit === null
    );
  }
  if (value.isLowerBound !== undefined && value.isLowerBound !== true) return false;
  if (value.status === 'unknown') {
    return (
      validAvailableLowerBound &&
      validIncompatibleUnits &&
      value.missingQuantity === null &&
      ((value.availableQuantity === null && value.unit === null) ||
        (typeof value.availableQuantity === 'number' &&
          Number.isFinite(value.availableQuantity) &&
          value.availableQuantity >= 0 &&
          typeof value.unit === 'string' &&
          value.unit.trim().length > 0 &&
          value.unit.length <= MAX_SAVED_RECIPE_UNIT_LENGTH))
    );
  }
  return (
    (value.status === 'sufficient' || value.status === 'insufficient') &&
    typeof value.availableQuantity === 'number' &&
    Number.isFinite(value.availableQuantity) &&
    value.availableQuantity >= 0 &&
    typeof value.missingQuantity === 'number' &&
    Number.isFinite(value.missingQuantity) &&
    (value.status === 'sufficient' ? value.missingQuantity === 0 : value.missingQuantity > 0) &&
    typeof value.unit === 'string' &&
    value.unit.trim().length > 0 &&
    value.unit.length <= MAX_SAVED_RECIPE_UNIT_LENGTH
  );
}

export function isVerifiedRecipeAlternativeIngredient(
  value: unknown,
): value is AssistantRecipeProposal['ingredients'][number] {
  if (!isRecord(value)) return false;
  const { name, quantity, unit, confidence, inventoryLotId, inventoryCheck } = value;
  return (
    typeof name === 'string' &&
    name.trim().length > 0 &&
    name.length <= 300 &&
    ['high', 'medium', 'low'].includes(String(confidence)) &&
    typeof quantity === 'number' &&
    Number.isFinite(quantity) &&
    quantity > 0 &&
    typeof unit === 'string' &&
    unit.trim().length > 0 &&
    unit.length <= 20 &&
    (inventoryLotId === undefined ||
      inventoryLotId === null ||
      (typeof inventoryLotId === 'string' &&
        inventoryLotId.trim().length > 0 &&
        inventoryLotId.length <= 128)) &&
    isAssistantRecipeInventoryCheck(inventoryCheck) &&
    inventoryCheck.status === 'sufficient' &&
    inventoryCheck.missingQuantity === 0 &&
    isInventoryQuantitySufficient(quantity, inventoryCheck.availableQuantity) &&
    inventoryCheck.unit === unit
  );
}

function hasConsistentSufficientInventoryCheck(ingredient: Record<string, unknown>): boolean {
  const inventoryCheck = ingredient.inventoryCheck;
  if (!isRecord(inventoryCheck) || inventoryCheck.status !== 'sufficient') return true;
  if (
    typeof ingredient.quantity !== 'number' ||
    typeof inventoryCheck.availableQuantity !== 'number' ||
    typeof ingredient.unit !== 'string'
  ) {
    return false;
  }
  return (
    inventoryCheck.unit !== ingredient.unit ||
    isInventoryQuantitySufficient(ingredient.quantity, inventoryCheck.availableQuantity)
  );
}

export function isAssistantRecipeDraft(value: unknown): value is AssistantRecipeProposal {
  return (
    isRecord(value) &&
    value.kind === 'recipe_proposal.v1' &&
    (value.alternative === undefined || value.alternative === true) &&
    typeof value.title === 'string' &&
    value.title.trim().length > 0 &&
    value.title.length <= 160 &&
    (value.servings === null ||
      (typeof value.servings === 'number' &&
        Number.isInteger(value.servings) &&
        value.servings > 0)) &&
    Array.isArray(value.ingredients) &&
    value.ingredients.length > 0 &&
    value.ingredients.length <= 60 &&
    value.ingredients.every((ingredient) => {
      if (!isRecord(ingredient)) return false;
      const { name, quantity, unit, confidence, inventoryLotId, inventoryCheck } = ingredient;
      return (
        typeof name === 'string' &&
        name.trim().length > 0 &&
        name.length <= 300 &&
        (quantity === null ||
          (typeof quantity === 'number' && Number.isFinite(quantity) && quantity > 0)) &&
        (unit === null || (typeof unit === 'string' && unit.length <= 20)) &&
        ['high', 'medium', 'low'].includes(String(confidence)) &&
        (inventoryLotId === undefined ||
          inventoryLotId === null ||
          (typeof inventoryLotId === 'string' &&
            inventoryLotId.trim().length > 0 &&
            inventoryLotId.length <= 128)) &&
        (inventoryCheck === undefined || isAssistantRecipeInventoryCheck(inventoryCheck)) &&
        hasConsistentSufficientInventoryCheck(ingredient)
      );
    }) &&
    (value.alternative !== true ||
      value.ingredients.every(isVerifiedRecipeAlternativeIngredient)) &&
    Array.isArray(value.steps) &&
    value.steps.length > 0 &&
    value.steps.length <= 40 &&
    value.steps.every(
      (step) => typeof step === 'string' && step.trim().length > 0 && step.length <= 2_000,
    ) &&
    (value.notes === null || (typeof value.notes === 'string' && value.notes.length <= 2_000)) &&
    Array.isArray(value.warnings) &&
    value.warnings.length <= 20 &&
    value.warnings.every((warning) => typeof warning === 'string' && warning.trim().length > 0)
  );
}

export function isVerifiedAssistantRecipeAlternative(
  value: unknown,
): value is AssistantRecipeProposal {
  return isAssistantRecipeDraft(value) && value.alternative === true;
}
