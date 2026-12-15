import { useQuery } from '@tanstack/react-query';
import { Image } from 'expo-image';
import { router } from 'expo-router';
import type { TFunction } from 'i18next';
import { useTranslation } from 'react-i18next';
import { Alert, View } from 'react-native';
import { StyleSheet } from 'react-native-unistyles';
import { rs } from '@/components/theme/index';
import { AccessibleHeading } from '@/components/ui/accessible-heading';
import { Button, Card, Pill, Press, Surface, Txt } from '@/constants/ui';
import { useRecipeCoverUrl } from '@/features/recipes/data/household-recipe-images';
import type { AppLanguage } from '@/i18n';
import { getDatabase } from '@/lib/db/local-client';
import { formatAmount } from '@/lib/format/package-size';
import { getUnitLabel } from '@/lib/units';
import type { AssistantMessage, AssistantProposal } from '../types';

type MealPlanProposal = Extract<AssistantProposal, { kind: 'meal_plan_proposal.v1' }>;
type ShoppingItemProposal = Extract<AssistantProposal, { kind: 'shopping_list_item_proposal.v1' }>;
type ShoppingListProposal = Extract<AssistantProposal, { kind: 'shopping_list_proposal.v1' }>;
type IngredientSwapProposal = Extract<AssistantProposal, { kind: 'ingredient_swap_proposal.v1' }>;
type MealPlanProposalItem = MealPlanProposal['meals'][number];

type AssistantProposalCardProps = {
  proposal: AssistantProposal;
  message: AssistantMessage;
  proposalIndex: number;
  applyingProposalId: string | null;
  onApplyMealPlan: (proposal: MealPlanProposal, key: string) => void | Promise<void>;
  onApplyShoppingItem: (
    proposal: ShoppingItemProposal,
    messageId: string,
    proposalIndex: number,
    key: string,
  ) => void | Promise<void>;
  onApplyShoppingList: (
    proposal: ShoppingListProposal,
    messageId: string,
    proposalIndex: number,
    key: string,
  ) => void | Promise<void>;
  onApplyIngredientSwap: (
    proposal: IngredientSwapProposal,
    messageId: string,
    proposalIndex: number,
    key: string,
  ) => void | Promise<void>;
};

const styles = StyleSheet.create((theme) => ({
  card: {
    width: '100%',
    gap: theme.space.sm,
    marginTop: theme.space.sm,
  },
  actions: {
    flexDirection: 'row',
    gap: theme.space.sm,
    marginTop: theme.space.xs,
  },
  action: {
    flex: 1,
  },
  mealButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.space.md,
    paddingVertical: theme.space.sm,
  },
  mealImage: {
    width: rs(76),
    height: rs(68),
    borderRadius: theme.radius.md,
  },
  mealPlaceholder: {
    width: rs(76),
    height: rs(68),
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: theme.radius.md,
  },
  mealCopy: {
    flex: 1,
    minWidth: 0,
    gap: theme.space.xs,
  },
}));

/** Renders a meal card inside an assistant meal-plan proposal. */
function AssistantProposalMealRow({
  meal,
  language,
  t,
}: {
  meal: MealPlanProposalItem;
  language: AppLanguage;
  t: TFunction;
}) {
  const { data: coverImagePath } = useQuery({
    queryKey: ['assistant-recipe-cover-path', meal.recipeId],
    queryFn: async () => {
      const db = await getDatabase();
      const row = await db.getFirstAsync<{ cover_image_path: string | null }>(
        'select cover_image_path from recipes where id = ? and deleted_at is null limit 1',
        [meal.recipeId],
      );
      return row?.cover_image_path ?? null;
    },
  });
  const { data: imageUrl } = useRecipeCoverUrl(coverImagePath);
  const locale = language === 'en' ? 'en-US' : 'de-DE';
  const day = new Date(`${meal.date}T12:00:00`).toLocaleDateString(locale, {
    weekday: 'short',
  });
  const mealSlot = getMealSlotLabel(t, meal.mealSlot);

  return (
    <Press
      accessibilityRole="button"
      accessibilityLabel={t('aiAssistant.mealPlan.mealAccessibility', {
        name: meal.recipeTitle,
        day,
        count: meal.portions,
      })}
      onPress={() => router.push({ pathname: '/recipe/[id]', params: { id: meal.recipeId } })}
      style={styles.mealButton}>
      {imageUrl ? (
        <Image source={{ uri: imageUrl }} contentFit="cover" style={styles.mealImage} />
      ) : (
        <Surface tone="soft" style={styles.mealPlaceholder}>
          <Txt variant="glyph" tone="accent" weight="700">
            ✦
          </Txt>
        </Surface>
      )}
      <View style={styles.mealCopy}>
        <Txt variant="body" weight="700" numberOfLines={2}>
          {meal.recipeTitle}
        </Txt>
        <Txt variant="caption" tone="secondary">
          {t('aiAssistant.mealPlan.mealDetails', {
            day,
            mealSlot,
            count: meal.portions,
          })}
        </Txt>
        <Txt variant="caption" tone="secondary" numberOfLines={2}>
          {meal.rationale}
        </Txt>
      </View>
      <Txt variant="glyphSmall" tone="secondary">
        ›
      </Txt>
    </Press>
  );
}

/** Renders an assistant proposal and sends confirmed actions to the action hook. */
export function AssistantProposalCard({
  proposal,
  message,
  proposalIndex,
  applyingProposalId,
  onApplyMealPlan,
  onApplyShoppingItem,
  onApplyShoppingList,
  onApplyIngredientSwap,
}: AssistantProposalCardProps) {
  const { i18n } = useTranslation();
  const language =
    message.replyLanguage ??
    ((i18n.resolvedLanguage ?? i18n.language).startsWith('en') ? 'en' : 'de');
  const t = i18n.getFixedT(language);
  const key = `${message.id}-${String(proposalIndex)}`;

  if (proposal.kind === 'recipe_proposal.v1') {
    return (
      <Card style={styles.card}>
        <AccessibleHeading label={t('aiAssistant.recipeDraft.reference')} />
        {proposal.alternative ? (
          <Txt variant="caption" tone="secondary">
            {t('aiAssistant.recipeInventory.alternative')}
          </Txt>
        ) : null}
        <Txt variant="body" weight="700">
          {proposal.title}
        </Txt>
        <Txt variant="caption" tone="secondary">
          {t('aiAssistant.recipeDraft.notSaved')}
        </Txt>
        {proposal.servings === null ? null : (
          <Txt variant="caption" tone="secondary">
            {t('aiAssistant.recipeDraft.servings', { count: proposal.servings })}
          </Txt>
        )}
        <Txt variant="caption" tone="secondary">
          {t('aiAssistant.recipeDraft.ingredients')}
        </Txt>
        {proposal.ingredients.map((ingredient, ingredientIndex) => {
          const label =
            ingredient.quantity !== null && ingredient.unit
              ? formatAmount(ingredient.quantity, ingredient.unit, t, language)
              : t('aiAssistant.recipeDraft.quantityUnknown');
          const stockCheck = ingredient.inventoryCheck;
          const stock =
            stockCheck?.status === 'sufficient'
              ? t(
                  stockCheck.isLowerBound
                    ? 'aiAssistant.recipeDraft.stockSufficientAtLeast'
                    : 'aiAssistant.recipeDraft.stockSufficient',
                  {
                    amount: formatAmount(
                      stockCheck.availableQuantity,
                      stockCheck.unit,
                      t,
                      language,
                    ),
                  },
                )
              : stockCheck?.status === 'unknown' &&
                  stockCheck.incompatibleUnits?.length &&
                  ingredient.unit
                ? t('aiAssistant.recipeDraft.stockUnitMismatch', {
                    inventoryUnits: stockCheck.incompatibleUnits
                      .map((inventoryUnit) => getUnitLabel(inventoryUnit, t))
                      .join(', '),
                    recipeUnit: getUnitLabel(ingredient.unit, t),
                  })
                : t('aiAssistant.recipeDraft.stockUnknown');
          return (
            <View key={`${ingredient.name}-${String(ingredientIndex)}`}>
              <Txt variant="body">{`${label} ${ingredient.name}`}</Txt>
              <Txt variant="caption" tone="secondary">
                {stock}
              </Txt>
            </View>
          );
        })}
        <Txt variant="caption" tone="secondary">
          {t('aiAssistant.recipeDraft.steps')}
        </Txt>
        {proposal.steps.map((step, index) => (
          <Txt key={`${key}-step-${String(index)}`} variant="body">
            {`${index + 1}. ${step}`}
          </Txt>
        ))}
        {proposal.warnings.map((warning, index) => (
          <Txt key={`${key}-warning-${String(index)}`} variant="caption" tone="secondary">
            {warning}
          </Txt>
        ))}
      </Card>
    );
  }

  if (proposal.kind === 'meal_plan_proposal.v1') {
    const meals = proposal.meals
      .map((meal) =>
        t('aiAssistant.mealPlan.confirmMeal', {
          date: meal.date,
          title: meal.recipeTitle,
          count: meal.portions,
        }),
      )
      .join('\n');

    return (
      <Card style={styles.card}>
        <Txt variant="body" weight="700">
          {t('aiAssistant.mealPlan.title', { count: proposal.meals.length })}
        </Txt>
        {proposal.meals.map((meal) => (
          <AssistantProposalMealRow
            key={`${meal.date}-${meal.mealSlot}`}
            meal={meal}
            language={language}
            t={t}
          />
        ))}
        <Pill
          tone="pantry"
          selected={proposal.foodRulesUpdatedAt !== null}
          label={
            proposal.foodRulesUpdatedAt !== null
              ? t('aiAssistant.mealPlan.rulesVerified')
              : t('aiAssistant.mealPlan.rulesMissing')
          }
        />
        <Txt variant="caption" tone="secondary">
          {proposal.safetyNote}
        </Txt>
        <View style={styles.actions}>
          <Button
            accessibilityLabel={t('aiAssistant.mealPlan.reviewAccessibility')}
            disabled={applyingProposalId !== null}
            onPress={() =>
              Alert.alert(
                t('aiAssistant.mealPlan.confirmTitle'),
                `${meals}\n\n${proposal.safetyNote}`,
                [
                  { text: t('aiAssistant.mealPlan.confirmBack'), style: 'cancel' },
                  {
                    text: t('aiAssistant.mealPlan.applyAccessibility'),
                    onPress: () => void onApplyMealPlan(proposal, key),
                  },
                ],
              )
            }
            variant="secondary"
            size="sm"
            flat
            title={t('aiAssistant.mealPlan.review')}
            style={styles.action}
          />
          <Button
            accessibilityLabel={t('aiAssistant.mealPlan.applyAccessibility')}
            disabled={applyingProposalId !== null}
            onPress={() => void onApplyMealPlan(proposal, key)}
            variant="primary"
            size="sm"
            loading={applyingProposalId === key}
            title={t('aiAssistant.mealPlan.apply')}
            style={styles.action}
          />
        </View>
      </Card>
    );
  }

  if (proposal.kind === 'shopping_list_item_proposal.v1') {
    const isApplied = message.appliedProposalIndexes?.includes(proposalIndex) ?? false;
    const quantityLabel = formatShoppingItemQuantity(t, proposal);
    const warning =
      proposal.foodRuleStatus === 'unknown'
        ? t('aiAssistant.shoppingList.unknownWarning')
        : t('aiAssistant.shoppingList.noRulesWarning');

    return (
      <Card style={styles.card}>
        <AccessibleHeading label={t('aiAssistant.shoppingList.title')} />
        <Txt variant="body">
          {quantityLabel} · {proposal.name}
        </Txt>
        <Txt variant="caption" tone="secondary">
          {warning}
        </Txt>
        <Button
          accessibilityLabel={t('aiAssistant.shoppingList.applyAccessibility', {
            name: proposal.name,
          })}
          disabled={isApplied || applyingProposalId !== null}
          onPress={() =>
            Alert.alert(
              t('aiAssistant.shoppingList.confirmTitle'),
              `${quantityLabel} · ${proposal.name}\n\n${warning}`,
              [
                { text: t('aiAssistant.shoppingList.cancel'), style: 'cancel' },
                {
                  text: t('aiAssistant.shoppingList.apply'),
                  onPress: () => void onApplyShoppingItem(proposal, message.id, proposalIndex, key),
                },
              ],
            )
          }
          variant="primary"
          size="sm"
          loading={applyingProposalId === key}
          title={
            isApplied ? t('aiAssistant.shoppingList.added') : t('aiAssistant.shoppingList.apply')
          }
          style={styles.action}
        />
      </Card>
    );
  }

  if (proposal.kind === 'shopping_list_proposal.v1') {
    const isApplied = message.appliedProposalIndexes?.includes(proposalIndex) ?? false;
    const warning = proposal.items.some((item) => item.foodRuleStatus === 'unknown')
      ? t('aiAssistant.shoppingList.unknownItemsWarning')
      : t('aiAssistant.shoppingList.noRulesWarning');

    return (
      <Card style={styles.card}>
        <AccessibleHeading label={t('aiAssistant.shoppingList.title')} />
        {proposal.items.map((item) => (
          <Txt key={`${item.name}-${item.unit}`} variant="body">
            {formatShoppingProposalItem(t, item)}
          </Txt>
        ))}
        <Txt variant="caption" tone="secondary">
          {warning}
        </Txt>
        <Button
          accessibilityLabel={t('aiAssistant.shoppingList.applyAllAccessibility')}
          disabled={isApplied || applyingProposalId !== null}
          onPress={() =>
            Alert.alert(
              t('aiAssistant.shoppingList.confirmTitle'),
              `${proposal.summary}\n\n${warning}`,
              [
                { text: t('aiAssistant.shoppingList.cancel'), style: 'cancel' },
                {
                  text: t('aiAssistant.shoppingList.apply'),
                  onPress: () => void onApplyShoppingList(proposal, message.id, proposalIndex, key),
                },
              ],
            )
          }
          variant="primary"
          size="sm"
          loading={applyingProposalId === key}
          title={
            isApplied ? t('aiAssistant.shoppingList.added') : t('aiAssistant.shoppingList.apply')
          }
          style={styles.action}
        />
      </Card>
    );
  }

  return (
    <Card style={styles.card}>
      <AccessibleHeading label={t('aiAssistant.ingredientSwap.title')} />
      <Txt variant="body">
        {t('aiAssistant.ingredientSwap.item', {
          recipeTitle: proposal.recipeTitle,
          ingredientName: proposal.ingredientName,
          replacement: proposal.replacement,
        })}
      </Txt>
      <Txt variant="body" tone="secondary">
        {proposal.rationale}
      </Txt>
      <Pill
        tone="pantry"
        selected={proposal.foodRulesUpdatedAt !== null}
        label={
          proposal.foodRulesUpdatedAt !== null
            ? t('aiAssistant.ingredientSwap.rulesVerified')
            : t('aiAssistant.ingredientSwap.rulesMissing')
        }
      />
      <Txt variant="caption" tone="secondary">
        {proposal.safetyNote}
      </Txt>
      <View style={styles.actions}>
        <Button
          title={t('aiAssistant.ingredientSwap.forThisTime')}
          accessibilityLabel={t('aiAssistant.ingredientSwap.forThisTimeAccessibility')}
          disabled={applyingProposalId !== null}
          onPress={() =>
            router.push({
              pathname: '/recipe/cook',
              params: {
                id: proposal.recipeId,
                swapIngredient: proposal.ingredientName,
                swapReplacement: proposal.replacement,
              },
            })
          }
          variant="secondary"
          size="sm"
          flat
          style={styles.action}
        />
        <Button
          title={t('aiAssistant.ingredientSwap.save')}
          accessibilityLabel={t('aiAssistant.ingredientSwap.saveAccessibility')}
          disabled={applyingProposalId !== null}
          onPress={() =>
            Alert.alert(
              t('aiAssistant.ingredientSwap.confirmTitle'),
              t('aiAssistant.ingredientSwap.confirmMessage', {
                ingredientName: proposal.ingredientName,
                replacement: proposal.replacement,
              }),
              [
                { text: t('aiAssistant.shoppingList.cancel'), style: 'cancel' },
                {
                  text: t('aiAssistant.ingredientSwap.save'),
                  onPress: () =>
                    void onApplyIngredientSwap(proposal, message.id, proposalIndex, key),
                },
              ],
            )
          }
          variant="primary"
          size="sm"
          loading={applyingProposalId === key}
          style={styles.action}
        />
      </View>
      <Button
        title={t('aiAssistant.ingredientSwap.viewRecipe')}
        onPress={() => router.push({ pathname: '/recipe/[id]', params: { id: proposal.recipeId } })}
        variant="secondary"
        full
      />
    </Card>
  );
}

/** Localizes a meal slot for the meal-plan proposal. */
function getMealSlotLabel(t: TFunction, mealSlot: MealPlanProposalItem['mealSlot']): string {
  switch (mealSlot) {
    case 'breakfast':
      return t('aiAssistant.mealPlan.breakfast');
    case 'lunch':
      return t('aiAssistant.mealPlan.lunch');
    case 'dinner':
      return t('aiAssistant.mealPlan.dinner');
  }
}

/** Localizes proposal units while preserving singular and plural labels. */
function getProposalUnitLabel(t: TFunction, rawUnit: string, quantity: number): string {
  if (quantity === 1) return getUnitLabel(rawUnit, t);
  switch (rawUnit) {
    case 'package':
      return t('aiAssistant.units.packagePlural');
    case 'portion':
      return t('aiAssistant.units.portionPlural');
    default:
      return getUnitLabel(rawUnit, t);
  }
}

/** Formats the quantity and unit for one proposed shopping item. */
function formatShoppingItemQuantity(t: TFunction, proposal: ShoppingItemProposal): string {
  return t('aiAssistant.shoppingList.quantity', {
    quantity: proposal.quantity,
    unit: getProposalUnitLabel(t, proposal.unit, proposal.quantity),
  });
}

/** Formats one item in a multi-item shopping proposal. */
function formatShoppingProposalItem(
  t: TFunction,
  item: ShoppingListProposal['items'][number],
): string {
  return t('aiAssistant.shoppingList.item', {
    quantity: item.quantity,
    unit: getProposalUnitLabel(t, item.unit, item.quantity),
    name: item.name,
  });
}
