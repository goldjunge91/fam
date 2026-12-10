import { useQueryClient } from '@tanstack/react-query';
import { useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Alert } from 'react-native';
import { useAddShoppingItem } from '@/features/shopping-list/hooks/use-shopping-list-mutations';
import {
  ApplyIngredientSwapProposalError,
  applyAssistantIngredientSwapProposal,
} from '../data/apply-ingredient-swap-proposal';
import {
  ApplyMealPlanProposalError,
  applyAssistantMealPlanProposal,
} from '../data/apply-meal-plan-proposal';
import { applyAssistantShoppingListProposal } from '../data/apply-shopping-list-proposal';
import type { AssistantProposal, AssistantThread } from '../types';
import { upsertAssistantThread } from './use-assistant-threads';

type UseAssistantProposalActionsOptions = {
  userId: string | undefined;
  householdId: string | null;
  activeThread: AssistantThread | null;
  threads: AssistantThread[];
  persistThreads: (threads: AssistantThread[]) => Promise<void>;
};

type AppliedProposalIndexes = {
  messageId: string;
  proposalIndex: number;
};

/** Adds an applied marker to a chat message after its proposal succeeds. */
function markProposalApplied(
  thread: AssistantThread,
  { messageId, proposalIndex }: AppliedProposalIndexes,
  appliedAt: string,
): AssistantThread {
  return {
    ...thread,
    messages: thread.messages.map((message) =>
      message.id === messageId
        ? {
            ...message,
            appliedProposalIndexes: [
              ...new Set([...(message.appliedProposalIndexes ?? []), proposalIndex]),
            ],
          }
        : message,
    ),
    updatedAt: appliedAt,
  };
}

/** Maps stale meal-plan proposal failures to localized user messages. */
function mealPlanApplyErrorMessage(
  t: ReturnType<typeof useTranslation>['t'],
  code: string,
): string {
  switch (code) {
    case 'food_rules_changed':
      return t('aiAssistant.mealPlan.errorFoodRules');
    case 'food_rule_coverage_changed':
    case 'recipe_evidence_changed':
      return t('aiAssistant.mealPlan.errorCoverage');
    case 'recipe_changed':
      return t('aiAssistant.mealPlan.errorRecipe');
    case 'meal_slot_conflict':
      return t('aiAssistant.mealPlan.errorConflict');
    default:
      return t('aiAssistant.mealPlan.errorInvalid');
  }
}

/** Maps stale ingredient-swap proposal failures to localized user messages. */
function ingredientSwapApplyErrorMessage(
  t: ReturnType<typeof useTranslation>['t'],
  code: string,
): string {
  switch (code) {
    case 'food_rules_changed':
      return t('aiAssistant.ingredientSwap.errorFoodRules');
    case 'food_rule_coverage_changed':
      return t('aiAssistant.ingredientSwap.errorCoverage');
    case 'recipe_changed':
    case 'recipe_evidence_changed':
      return t('aiAssistant.ingredientSwap.errorRecipe');
    default:
      return t('aiAssistant.ingredientSwap.errorInvalid');
  }
}

/** Owns proposal mutations, duplicate-apply protection, history markers, and cache refreshes. */
export function useAssistantProposalActions({
  userId,
  householdId,
  activeThread,
  threads,
  persistThreads,
}: UseAssistantProposalActionsOptions) {
  const { t } = useTranslation();
  const queryClient = useQueryClient();
  const addShoppingItem = useAddShoppingItem();
  const [applyingProposalId, setApplyingProposalId] = useState<string | null>(null);
  const applyingProposalRef = useRef<string | null>(null);

  /** Applies a confirmed meal-plan proposal and refreshes meal-plan queries. */
  async function applyMealPlanProposal(
    proposal: Extract<AssistantProposal, { kind: 'meal_plan_proposal.v1' }>,
    key: string,
  ) {
    if (!userId || !householdId || applyingProposalRef.current) return;
    applyingProposalRef.current = key;
    setApplyingProposalId(key);
    try {
      const result = await applyAssistantMealPlanProposal({
        householdId,
        userId,
        proposal,
      });
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['meal-plan'] }),
        queryClient.invalidateQueries({ queryKey: ['meal-plan-entries'] }),
        queryClient.invalidateQueries({ queryKey: ['meal-plan-entries-range'] }),
        queryClient.invalidateQueries({ queryKey: ['sync-status'] }),
      ]);
      Alert.alert(
        t('aiAssistant.mealPlan.addedTitle'),
        result.addedCount === 0
          ? t('aiAssistant.mealPlan.alreadyAdded')
          : t('aiAssistant.mealPlan.added', { count: result.addedCount }),
      );
    } catch (applyError: unknown) {
      const message =
        applyError instanceof ApplyMealPlanProposalError
          ? mealPlanApplyErrorMessage(t, applyError.code)
          : t('aiAssistant.mealPlan.errorGeneric');
      Alert.alert(t('aiAssistant.mealPlan.errorTitle'), message);
    } finally {
      applyingProposalRef.current = null;
      setApplyingProposalId(null);
    }
  }

  /** Adds one proposed shopping item and marks it applied in the thread. */
  async function applyShoppingItemProposal(
    proposal: Extract<AssistantProposal, { kind: 'shopping_list_item_proposal.v1' }>,
    messageId: string,
    proposalIndex: number,
    key: string,
  ) {
    if (!activeThread || !userId || !householdId || applyingProposalRef.current) return;
    applyingProposalRef.current = key;
    setApplyingProposalId(key);
    let itemWasAdded = false;
    try {
      await addShoppingItem.mutateAsync({
        household_id: householdId,
        name: proposal.name,
        quantity: proposal.quantity,
        unit: proposal.unit,
        product_id: null,
        category_id: null,
        category_source: null,
      });
      itemWasAdded = true;
      const appliedAt = new Date().toISOString();
      const updatedThread = markProposalApplied(
        activeThread,
        { messageId, proposalIndex },
        appliedAt,
      );
      await persistThreads(upsertAssistantThread(threads, updatedThread));
      Alert.alert(
        t('aiAssistant.shoppingList.updatedTitle'),
        t('aiAssistant.shoppingList.itemAdded', { name: proposal.name }),
      );
    } catch {
      if (itemWasAdded) {
        Alert.alert(
          t('aiAssistant.shoppingList.itemSavedTitle'),
          t('aiAssistant.shoppingList.itemSavedButHistoryFailed'),
        );
      } else {
        Alert.alert(
          t('aiAssistant.shoppingList.itemErrorTitle'),
          t('aiAssistant.shoppingList.itemError'),
        );
      }
    } finally {
      applyingProposalRef.current = null;
      setApplyingProposalId(null);
    }
  }

  /** Applies an idempotent multi-item proposal and records its durable result. */
  async function applyShoppingListProposal(
    proposal: Extract<AssistantProposal, { kind: 'shopping_list_proposal.v1' }>,
    messageId: string,
    proposalIndex: number,
    key: string,
  ) {
    if (!activeThread || !userId || !householdId || applyingProposalRef.current) return;
    applyingProposalRef.current = key;
    setApplyingProposalId(key);
    let result: Awaited<ReturnType<typeof applyAssistantShoppingListProposal>>;
    try {
      result = await applyAssistantShoppingListProposal({
        userId,
        householdId,
        proposalKey: key,
        proposal,
      });
    } catch {
      Alert.alert(
        t('aiAssistant.shoppingList.itemErrorTitle'),
        t('aiAssistant.shoppingList.listError'),
      );
      applyingProposalRef.current = null;
      setApplyingProposalId(null);
      return;
    }

    const appliedAt = new Date().toISOString();
    const updatedThread = markProposalApplied(
      activeThread,
      { messageId, proposalIndex },
      appliedAt,
    );
    let historySaved = true;
    try {
      // The local mutation already committed, so a failed history write must not permit a retry.
      await persistThreads(upsertAssistantThread(threads, updatedThread));
    } catch {
      historySaved = false;
    }
    try {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['shopping_list_items', householdId] }),
        queryClient.invalidateQueries({ queryKey: ['meal-plan-shopping-needs'] }),
        queryClient.invalidateQueries({ queryKey: ['recipe-shopping-needs'] }),
        queryClient.invalidateQueries({ queryKey: ['sync-status'] }),
      ]);
    } catch {
      // The local mutation and idempotency receipt are already committed.
    }
    const resultMessage = result.alreadyApplied
      ? t('aiAssistant.shoppingList.alreadyApplied')
      : t('aiAssistant.shoppingList.countAdded', { count: result.addedCount });
    Alert.alert(
      t('aiAssistant.shoppingList.updatedTitle'),
      historySaved
        ? resultMessage
        : `${resultMessage}${t('aiAssistant.shoppingList.historyFailedSuffix')}`,
    );
    applyingProposalRef.current = null;
    setApplyingProposalId(null);
  }

  /** Applies an ingredient swap and refreshes its recipe and household views. */
  async function applyIngredientSwapProposal(
    proposal: Extract<AssistantProposal, { kind: 'ingredient_swap_proposal.v1' }>,
    messageId: string,
    proposalIndex: number,
    key: string,
  ) {
    if (!activeThread || !userId || !householdId || applyingProposalRef.current) return;
    applyingProposalRef.current = key;
    setApplyingProposalId(key);
    try {
      const result = await applyAssistantIngredientSwapProposal({ householdId, proposal });
      const appliedAt = new Date().toISOString();
      const updatedThread = markProposalApplied(
        activeThread,
        { messageId, proposalIndex },
        appliedAt,
      );
      await persistThreads(upsertAssistantThread(threads, updatedThread));
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['recipe-detail', proposal.recipeId] }),
        queryClient.invalidateQueries({ queryKey: ['recipes', householdId] }),
        queryClient.invalidateQueries({ queryKey: ['sync-status'] }),
      ]);
      Alert.alert(
        t('aiAssistant.ingredientSwap.updatedTitle'),
        result.changed
          ? t('aiAssistant.ingredientSwap.changed')
          : t('aiAssistant.ingredientSwap.unchanged'),
      );
    } catch (applyError: unknown) {
      const message =
        applyError instanceof ApplyIngredientSwapProposalError
          ? ingredientSwapApplyErrorMessage(t, applyError.code)
          : t('aiAssistant.ingredientSwap.errorGeneric');
      Alert.alert(t('aiAssistant.ingredientSwap.errorTitle'), message);
    } finally {
      applyingProposalRef.current = null;
      setApplyingProposalId(null);
    }
  }

  return {
    applyingProposalId,
    applyIngredientSwapProposal,
    applyMealPlanProposal,
    applyShoppingItemProposal,
    applyShoppingListProposal,
  };
}
