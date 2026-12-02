import {
  favoriteBrochureStores,
  localBrochureCache,
  localBrochurePages,
  localBrochureStores,
  localBrochures,
} from './brochures';
import {
  gamificationAccountTimezoneVersions,
  gamificationAchievementDefinitions,
  gamificationAchievementStates,
  gamificationCommandResults,
  gamificationHouseholdChallengeDefinitions,
  gamificationHouseholdChallengeInputs,
  gamificationHouseholdChallengeInstances,
  gamificationHouseholdIntervals,
  gamificationHouseholdOutcomeEvents,
  gamificationHouseholdParticipation,
  gamificationHouseholdProgressWeeks,
  gamificationHouseholdTimezoneVersions,
  gamificationLegacyMigrations,
  gamificationPersonalActiveDays,
  gamificationPersonalContributions,
  gamificationPersonalIntervals,
  gamificationPersonalParticipation,
  gamificationPersonalStreaks,
  gamificationPrivateChallengeDefinitions,
  gamificationPrivateChallengeInputs,
  gamificationPrivateChallengeInstances,
  gamificationPrivateEvidence,
  gamificationPrivateSourceOutcomes,
  gamificationProtectionDays,
  gamificationProtectionGrants,
  gamificationSourceDefinitions,
  gamificationSourceOperations,
  gamificationXpGrants,
  gamificationXpRules,
} from './gamification';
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
import { injectionPlans, medicationLogs, privateMealLogs, symptomLogs } from './tracking';

export * from './brochures';
export * from './gamification';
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
  gamificationAccountTimezoneVersions,
  gamificationAchievementDefinitions,
  gamificationAchievementStates,
  gamificationCommandResults,
  gamificationHouseholdChallengeDefinitions,
  gamificationHouseholdChallengeInputs,
  gamificationHouseholdChallengeInstances,
  gamificationHouseholdIntervals,
  gamificationHouseholdOutcomeEvents,
  gamificationHouseholdParticipation,
  gamificationHouseholdProgressWeeks,
  gamificationHouseholdTimezoneVersions,
  gamificationLegacyMigrations,
  gamificationPersonalActiveDays,
  gamificationPersonalContributions,
  gamificationPersonalIntervals,
  gamificationPersonalParticipation,
  gamificationPersonalStreaks,
  gamificationPrivateChallengeDefinitions,
  gamificationPrivateChallengeInputs,
  gamificationPrivateChallengeInstances,
  gamificationPrivateEvidence,
  gamificationPrivateSourceOutcomes,
  gamificationProtectionDays,
  gamificationProtectionGrants,
  gamificationSourceDefinitions,
  gamificationSourceOperations,
  gamificationXpGrants,
  gamificationXpRules,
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
  privateMealLogs,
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
