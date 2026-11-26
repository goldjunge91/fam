import {
  favoriteBrochureStores,
  localBrochureCache,
  localBrochurePages,
  localBrochureStores,
  localBrochures,
} from './brochures';
import { households } from './households';
import { fridgeItems, storageLocations, transactions } from './inventory';
import { mealPlanEntries, mealPlans } from './meal-planner';
import { products, productUsage } from './products';
import { receiptItems, receipts } from './receipts';
import {
  localRecipePreferences,
  recipeComponentItems,
  recipeComponents,
  recipePublicationEvidence,
  recipePublicationOperations,
  recipePublications,
  recipeStepImages,
  recipeStepIngredients,
  recipeSteps,
  recipes,
} from './recipes';
import {
  shoppingCategoryFeedbackEvents,
  shoppingCategoryPreferences,
  shoppingHistory,
  shoppingListItems,
  shoppingRunEvidence,
  shoppingRunOperations,
  shoppingRuns,
  stores,
} from './shopping';
import {
  appliedAssistantShoppingProposals,
  appMeta,
  outbox,
  outboxHistory,
  syncState,
} from './system';
import { injectionPlans, medicationLogs, symptomLogs } from './tracking';

export * from './brochures';
export * from './households';
export * from './inventory';
export * from './meal-planner';
export * from './products';
export * from './receipts';
export * from './recipes';
export * from './shopping';
export * from './system';
export * from './tracking';

export const localDrizzleSchema = {
  appMeta,
  appliedAssistantShoppingProposals,
  favoriteBrochureStores,
  fridgeItems,
  households,
  injectionPlans,
  localBrochureCache,
  localBrochurePages,
  localBrochureStores,
  localBrochures,
  localRecipePreferences,
  mealPlanEntries,
  mealPlans,
  medicationLogs,
  outbox,
  outboxHistory,
  productUsage,
  products,
  recipeComponentItems,
  recipeComponents,
  recipePublicationEvidence,
  recipePublicationOperations,
  recipePublications,
  recipeStepImages,
  recipeStepIngredients,
  recipeSteps,
  recipes,
  receiptItems,
  receipts,
  shoppingCategoryFeedbackEvents,
  shoppingCategoryPreferences,
  shoppingHistory,
  shoppingListItems,
  shoppingRunEvidence,
  shoppingRunOperations,
  shoppingRuns,
  storageLocations,
  stores,
  syncState,
  symptomLogs,
  transactions,
};
