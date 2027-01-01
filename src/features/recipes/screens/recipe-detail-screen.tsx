/**
 * Rezept-Detailansicht mit zwei Tabs:
 *   1. „Details“ — Hero-Bild, Basis-Fakten, portionierbare Zutatenliste,
 *      Nährwerte und Zubereitungsschritte.
 *   2. „Bewertungen“ — eigene Punktebewertung plus Notiz.
 *
 * Route: /recipe/[id]; Daten kommen über useRecipeDetail aus der
 * lokalen SQLite-Spiegelung (Offline-first).
 *
 * Datei-Gliederung:
 *   1. Kleine UI-Bausteine (DetailFact, NutritionStat, ManageRow, …)
 *   2. IngredientGroups — Zutaten nach Komponenten, auf Portionen skaliert
 *   3. RecipeDetailScreen — Haupt-Screen mit Tabs, Verwaltungs-Modal,
 *      Shopping-Sheet und Rating-Sheet
 */
import { router, useLocalSearchParams } from 'expo-router';
import { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Alert, Modal, ScrollView, Share, useWindowDimensions, View } from 'react-native';
import { StyleSheet } from 'react-native-unistyles';
import { BackButton } from '@/components/layout/back-button';
import { HubScreen } from '@/components/layout/hub-screen';
import { borderWidth, font, radius, rs } from '@/components/theme/index';
import { useTheme } from '@/components/theme/ThemeProvider';
import { AccessibleHeading } from '@/components/ui/accessible-heading';
import { HeaderIconButton } from '@/components/ui/header-icon-button';
import { Button, Press, Txt } from '@/constants/ui';
import { ReportContentSheet, type ReportTarget } from '@/features/feedback/report-content-sheet';
import { useActiveHousehold } from '@/features/household/active-household-provider';
import { getUnitLabel } from '@/lib/units';
import { HeartGlyph, HeroArtwork } from '../components/recipe-detail-primitives';
import { RecipeRatingSheet } from '../components/recipe-rating-sheet';
import { RecipeShoppingSheet } from '../components/recipe-shopping-sheet';
import { StepRichContent } from '../components/step-rich-content';
import { useRecipeCoverUrl } from '../data/household-recipe-images';
import {
  catalogIngredientName,
  flattenRecipeItems,
  type MentionableIngredient,
} from '../domain/ingredient-mentions';
import { calculateServingNutrition, scaleServing } from '../domain/nutrition';
import { useRecipeFavorites } from '../domain/recipe-favorites';
import { useRecipeRating } from '../domain/recipe-ratings';
import type { RecipeStep } from '../hooks/use-recipe-steps';
import { type RecipeDetail, useDeleteRecipeMutation, useRecipeDetail } from '../hooks/use-recipes';
import {
  getDietaryTagLabel,
  getDifficultyLabel,
  getDishTypeLabel,
} from '../wizard/recipe-metadata-options';

const styles = StyleSheet.create((theme) => ({
  loading: {
    padding: theme.space.xxxl,
    textAlign: 'center',
  },
  detailFact: {
    flex: 1,
    minWidth: 0,
    alignItems: 'center',
    paddingHorizontal: theme.space.xs,
  },
  detailFactStacked: {
    width: '100%',
    flex: 0,
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingHorizontal: 0,
    paddingVertical: theme.space.md,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: theme.border,
  },
  factLabel: {
    paddingTop: theme.space.md,
    textAlign: 'center',
  },
  factLabelStacked: {
    paddingTop: 0,
    textAlign: 'right',
  },
  step: {
    gap: theme.space.lg,
    paddingVertical: theme.space.lg,
  },
  stepRow: {
    flexDirection: 'row',
    gap: theme.space.md,
  },
  stepNumber: {
    width: rs(30),
  },
  stepCopy: {
    flex: 1,
    gap: theme.space.xs,
  },
  nutritionStat: {
    flex: 1,
    minHeight: rs(58),
    minWidth: 0,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: theme.space.xs,
  },
  manageRow: {
    minHeight: rs(45),
    justifyContent: 'center',
    paddingHorizontal: theme.space.md,
  },
  ingredients: {
    gap: theme.space.xl,
  },
  ingredientGroup: {
    paddingTop: theme.space.lg,
  },
  ingredientHeader: {
    minHeight: rs(40),
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: theme.space.md,
  },
  ingredientItem: {
    minHeight: rs(44),
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: theme.space.lg,
  },
  ingredientName: {
    flex: 1,
  },
  emptyIngredients: {
    paddingVertical: theme.space.lg,
  },
  emptyIngredientGroup: {
    paddingVertical: theme.space.md,
  },
  scroll: {
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: theme.space.lg,
    paddingBottom: rs(108),
  },
  hero: {
    height: rs(178),
    marginHorizontal: -theme.space.lg,
    overflow: 'hidden',
  },
  tabs: {
    flexDirection: 'row',
    marginTop: theme.space.xxl,
  },
  tabsStacked: {
    flexDirection: 'column',
  },
  tabContainer: {
    flex: 1,
  },
  tabContainerStacked: {
    flex: 0,
    width: '100%',
  },
  tab: {
    width: '100%',
    minHeight: theme.controlSizes.touchTarget,
    alignItems: 'center',
    justifyContent: 'center',
    borderBottomWidth: 3,
  },
  facts: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    paddingVertical: theme.space.lg,
  },
  instructions: {
    paddingTop: theme.space.lg,
  },
  tags: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    columnGap: theme.space.lg,
    rowGap: theme.space.sm,
    paddingTop: theme.space.md,
  },
  tagMore: {
    textDecorationLine: 'underline',
  },
  ingredientHeaderRow: {
    minHeight: rs(58),
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: theme.space.sm,
    marginTop: theme.space.xl,
  },
  ingredientHeaderStacked: {
    flexDirection: 'column',
    alignItems: 'stretch',
    paddingVertical: theme.space.sm,
  },
  stepper: {
    flexGrow: 1,
    flexShrink: 1,
    minHeight: rs(44),
    borderRadius: theme.radius.sm,
    flexDirection: 'row',
    alignItems: 'center',
  },
  stepperButtonContainer: {
    minWidth: theme.controlSizes.touchTarget,
  },
  stepperButton: {
    minHeight: theme.controlSizes.touchTarget,
    alignItems: 'center',
    justifyContent: 'center',
  },
  servings: {
    flexGrow: 1,
    flexShrink: 1,
    textAlign: 'center',
  },
  missingButton: {
    minHeight: theme.controlSizes.touchTarget,
    marginTop: theme.space.lg,
    borderRadius: theme.radius.sm,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: theme.space.sm,
  },
  nutrition: {
    flexDirection: 'row',
    marginTop: theme.space.lg,
  },
  preparationHeader: {
    minHeight: rs(58),
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: theme.space.sm,
    marginTop: theme.space.xl,
  },
  emptySteps: {
    paddingVertical: theme.space.lg,
  },
  ratings: {
    paddingTop: theme.space.xl,
  },
  ratingRow: {
    minHeight: rs(58),
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: theme.space.xl,
    paddingBottom: theme.space.lg,
  },
  noteBody: {
    paddingTop: theme.space.xs,
  },
  ratingEmpty: {
    alignItems: 'center',
    paddingVertical: theme.space.xxxl,
  },
  ratingHint: {
    paddingTop: theme.space.md,
    textAlign: 'center',
  },
  ratingButton: {
    minHeight: theme.controlSizes.touchTarget,
    marginTop: theme.space.xxl,
    borderRadius: theme.radius.sm,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: theme.space.lg,
  },
  floatingContainer: {
    position: 'absolute',
    left: rs(15),
    right: rs(15),
    bottom: theme.space.sm,
  },
  floatingButton: {
    minHeight: theme.controlSizes.touchTarget,
    alignSelf: 'center',
    borderRadius: theme.radius.sm,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: theme.space.xxl,
  },
  floatingButtonLargeText: {
    width: '100%',
    paddingHorizontal: theme.space.md,
  },
  manageBackdrop: {
    flex: 1,
    justifyContent: 'flex-end',
  },
  manageSheet: {
    borderTopLeftRadius: theme.radius.famLarge,
    borderTopRightRadius: theme.radius.famLarge,
    paddingHorizontal: theme.space.lg,
    paddingTop: theme.space.md,
    paddingBottom: theme.space.xl,
  },
  manageHandle: {
    width: rs(38),
    height: rs(4),
    alignSelf: 'center',
    borderRadius: radius.s,
  },
  manageHeader: {
    minHeight: rs(58),
    paddingTop: theme.space.md,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-end',
    gap: theme.space.sm,
  },
  manageClose: {
    width: rs(32),
    height: rs(32),
    borderRadius: theme.radius.sm,
    alignItems: 'center',
    justifyContent: 'center',
  },
}));

function round(value: number): number {
  return Math.round(value);
}

function MoreGlyph() {
  return (
    <Txt variant="caption" weight="800" tracking="wide">
      •••
    </Txt>
  );
}

function DetailFact({
  value,
  label,
  withDivider = false,
  stacked = false,
}: {
  value: string;
  label: string;
  withDivider?: boolean;
  stacked?: boolean;
}) {
  const { colors } = useTheme();

  return (
    <View
      style={[
        styles.detailFact,
        stacked && styles.detailFactStacked,
        withDivider && !stacked && { borderLeftColor: colors.border, borderLeftWidth: 1 },
      ]}>
      <Txt variant="heading" center>
        {value}
      </Txt>
      <Txt
        variant="caption"
        tone="secondary"
        style={[styles.factLabel, stacked && styles.factLabelStacked]}>
        {label}
      </Txt>
    </View>
  );
}

/** Einzelner Zubereitungsschritt: optionales Bild, Nummer, Text mit @-Mentions, Timer. */
function RecipeStepItem({
  step,
  index,
  isLast,
  ingredients,
  onReportImage,
}: {
  step: RecipeStep;
  index: number;
  isLast: boolean;
  ingredients: MentionableIngredient[];
  onReportImage: (path: string, imageIndex: number) => void;
}) {
  const { colors } = useTheme();
  const { t } = useTranslation();

  return (
    <View
      style={[styles.step, !isLast && { borderBottomColor: colors.border, borderBottomWidth: 1 }]}>
      <View style={styles.stepRow}>
        <Txt variant="heading" tone="primary" style={styles.stepNumber}>
          {index + 1}
        </Txt>
        <View style={styles.stepCopy}>
          <StepRichContent
            text={step.text}
            ingredients={ingredients}
            images={
              step.images && step.images.length > 0
                ? step.images.map((image, imageIndex) => ({
                    key: image.id,
                    path: image.storage_path,
                    accessibilityLabel:
                      imageIndex === 0
                        ? t('recipes.detail.stepImage', { step: index + 1 })
                        : t('recipes.detail.stepImageNumbered', {
                            image: imageIndex + 1,
                            step: index + 1,
                          }),
                  }))
                : step.image_path
                  ? [
                      {
                        key: step.image_path,
                        path: step.image_path,
                        accessibilityLabel: t('recipes.detail.stepImage', { step: index + 1 }),
                      },
                    ]
                  : []
            }
            variant="body"
            weight="500"
          />
          {(step.images?.length
            ? step.images.map((image) => image.storage_path)
            : step.image_path
              ? [step.image_path]
              : []
          ).map((path, imageIndex) => (
            <Button
              key={path}
              title={t('feedback.report.imageEntry')}
              accessibilityLabel={t('feedback.report.imageStepEntry', {
                step: index + 1,
                image: imageIndex + 1,
              })}
              onPress={() => onReportImage(path, imageIndex)}
              variant="link"
              size="sm"
              flat
            />
          ))}
          {step.timer_minutes !== null ? (
            <Txt variant="caption" tone="secondary">
              {t('recipes.detail.timer', { count: step.timer_minutes })}
            </Txt>
          ) : null}
        </View>
      </View>
    </View>
  );
}

/** Zelle der Nährwerttabelle (Wert + Label untereinander). */
function NutritionStat({ value, label }: { value: string; label: string }) {
  return (
    <View style={styles.nutritionStat}>
      <Txt variant="heading">{value}</Txt>
      <Txt variant="caption" tone="secondary" style={styles.factLabel} weight="500">
        {label}
      </Txt>
    </View>
  );
}

function ManageRow({
  label,
  onPress,
  danger = false,
  isLast = false,
}: {
  label: string;
  onPress: () => void;
  danger?: boolean;
  isLast?: boolean;
}) {
  const { colors } = useTheme();

  return (
    <Press
      onPress={onPress}
      accessibilityRole="button"
      style={[
        styles.manageRow,
        !isLast && { borderBottomColor: colors.border, borderBottomWidth: 1 },
      ]}>
      <Txt variant="caption" tone={danger ? 'danger' : 'primary'} weight="500">
        {label}
      </Txt>
    </Press>
  );
}

function isImportedTextItem(item: RecipeDetail['items'][number]): boolean {
  return (
    item.ingredientSource?.source === 'import_source' ||
    (item.product_id === null && (item.sourceText?.trim().length ?? 0) > 0)
  );
}

function formatIngredientAmount(
  item: RecipeDetail['items'][number],
  servings: number,
  t: ReturnType<typeof useTranslation>['t'],
): string | null {
  const amount =
    item.quantity !== null
      ? item.quantity * servings
      : item.grams !== null
        ? item.grams * servings
        : null;
  const unit = item.quantity !== null || item.grams === null ? item.unit : 'g';
  const parts = [
    amount === null ? null : String(Number.isInteger(amount) ? amount : Number(amount.toFixed(6))),
    unit?.trim() ? getUnitLabel(unit, t) : null,
  ].filter((part): part is string => part !== null);
  return parts.length > 0 ? parts.join(' ') : null;
}

/**
 * Zutatenliste gegliedert nach Komponenten (z.B. „Teig“, „Belag“).
 * Mengen werden mit dem Portionsfaktor multipliziert; Produkte liefern
 * den Anzeigenamen, importierte Textzeilen behalten ihren Quelltext.
 */
function IngredientGroups({ data, servings }: { data: RecipeDetail; servings: number }) {
  const { colors } = useTheme();
  const { t } = useTranslation();
  const importedComponentIds = new Set(
    data.items.filter(isImportedTextItem).map((item) => item.component_id),
  );
  const groups = data.components.filter(
    (component) => component.serving_grams !== null || importedComponentIds.has(component.id),
  );

  if (groups.length === 0) {
    return (
      <Txt variant="body" tone="secondary" style={styles.emptyIngredients}>
        {t('recipes.detail.noIngredients')}
      </Txt>
    );
  }

  const componentNames = new Map(
    data.components.map((component) => [component.id, component.name]),
  );

  return (
    <View style={styles.ingredients}>
      {groups.map((component) => {
        const items = data.items.filter((item) => item.component_id === component.id);
        const preparedGrams =
          component.serving_grams === null ? null : component.serving_grams * servings;

        return (
          <View key={component.id} style={styles.ingredientGroup}>
            <View
              style={[
                styles.ingredientHeader,
                { borderBottomColor: colors.border, borderBottomWidth: 1 },
              ]}>
              <AccessibleHeading label={component.name} />
              {preparedGrams !== null ? (
                <Txt variant="caption" tone="secondary">
                  {t('recipes.detail.prepared', { count: preparedGrams })}
                </Txt>
              ) : null}
            </View>
            {items.map((item, index) => {
              const product = item.product_id ? data.productsById.get(item.product_id) : undefined;
              const originalName =
                catalogIngredientName(item) ??
                product?.name ??
                item.sourceText?.trim() ??
                item.ingredient_name?.trim() ??
                (item.sub_component_id ? componentNames.get(item.sub_component_id) : undefined) ??
                t('recipes.detail.ingredientFallback');
              const substitution = data.recipe.substitutions?.find(
                (candidate) =>
                  candidate.forIngredientId === item.id ||
                  candidate.forIngredientId.toLocaleLowerCase('de-DE') ===
                    originalName.toLocaleLowerCase('de-DE'),
              );
              const name = substitution
                ? t('recipes.detail.instead', {
                    replacement: substitution.swap,
                    original: originalName,
                  })
                : originalName;
              const amount = formatIngredientAmount(item, servings, t);
              return (
                <View
                  key={item.id}
                  style={[
                    styles.ingredientItem,
                    index < items.length - 1 && {
                      borderBottomColor: colors.border,
                      borderBottomWidth: 1,
                    },
                  ]}>
                  <Txt variant="body" weight="500" style={styles.ingredientName} numberOfLines={1}>
                    {name}
                  </Txt>
                  {substitution || amount === null ? null : (
                    <Txt variant="body" tone="secondary" weight="500">
                      {amount}
                    </Txt>
                  )}
                </View>
              );
            })}
            {items.length === 0 ? (
              <Txt variant="body" tone="secondary" style={styles.emptyIngredientGroup}>
                {t('recipes.detail.noIngredientsInGroup')}
              </Txt>
            ) : null}
          </View>
        );
      })}
    </View>
  );
}

/**
 * Haupt-Screen: lädt Rezept + Komponenten + Items + Steps über
 * useRecipeDetail. Der Portions-Stepper skaliert lokal (kein Server-Call),
 * Nährwerte und Zutatenmengen werden aus baseServing × servings berechnet.
 */
export function RecipeDetailScreen() {
  const { t } = useTranslation();
  const { colors } = useTheme();
  const { fontScale } = useWindowDimensions();
  const useStackedLayout = fontScale >= font.reflowAtScale;
  const { id } = useLocalSearchParams<{ id: string }>();
  const [servings, setServings] = useState(1);
  const [activeTab, setActiveTab] = useState<'details' | 'ratings'>('details');
  const [showAllTags, setShowAllTags] = useState(false);
  const [manageOpen, setManageOpen] = useState(false);
  const [shoppingOpen, setShoppingOpen] = useState(false);
  const [ratingOpen, setRatingOpen] = useState(false);
  const [reportTarget, setReportTarget] = useState<ReportTarget | null>(null);
  const { activeHouseholdId } = useActiveHousehold();
  const { data: detail, isLoading } = useRecipeDetail(id);
  const data = detail?.recipe.household_id === activeHouseholdId ? detail : null;
  const { data: coverUrl } = useRecipeCoverUrl(data?.recipe.cover_image_path);
  const { isFavorite, toggleFavorite } = useRecipeFavorites();
  const deleteMutation = useDeleteRecipeMutation();
  const rating = useRecipeRating(id);

  const baseServing = useMemo(
    () => (data ? calculateServingNutrition(data.components, data.items, data.productsById) : null),
    [data],
  );
  const mentionIngredients = useMemo(
    () => (data ? flattenRecipeItems(data.items, data.productsById) : []),
    [data],
  );
  const scaledServing =
    baseServing && baseServing.grams > 0 ? scaleServing(baseServing, servings) : null;

  function deleteRecipe() {
    if (!data) return;
    Alert.alert(
      t('recipes.detail.deleteTitle'),
      t('recipes.detail.deleteMessage', { title: data.recipe.title }),
      [
        { text: t('common.actions.cancel'), style: 'cancel' },
        {
          text: t('recipes.detail.delete'),
          style: 'destructive',
          onPress: () =>
            deleteMutation.mutate(
              { id: data.recipe.id, household_id: data.recipe.household_id },
              { onSuccess: () => router.back() },
            ),
        },
      ],
    );
  }

  if (isLoading || !data) {
    return (
      <HubScreen
        header={{
          title: t('recipes.detail.title'),
          leading: <BackButton label={t('recipes.detail.back')} variant="header" />,
        }}>
        <Txt variant="body" tone="secondary" style={styles.loading}>
          {isLoading ? t('recipes.detail.loading') : t('recipes.detail.unavailable')}
        </Txt>
      </HubScreen>
    );
  }

  const { recipe } = data;
  const favoriteKey = `recipe:${recipe.id}` as const;
  const favorite = isFavorite(favoriteKey);
  const tags = Array.from(
    new Set([
      ...recipe.dish_types.map((tag) => getDishTypeLabel(t, tag)),
      ...recipe.dietary_tags.map((tag) => getDietaryTagLabel(t, tag)),
      ...recipe.hashtags.map((tag) => `#${tag}`),
    ]),
  );
  const visibleTags = showAllTags ? tags : tags.slice(0, 3);

  return (
    <HubScreen
      header={{
        title: recipe.title,
        leading: <BackButton label={t('recipes.detail.back')} variant="header" />,
        trailing: (
          <>
            <HeaderIconButton
              label={
                favorite ? t('recipes.detail.favoriteRemove') : t('recipes.detail.favoriteAdd')
              }
              onPress={() => void toggleFavorite(favoriteKey)}>
              <HeartGlyph filled={favorite} />
            </HeaderIconButton>
            <HeaderIconButton
              label={t('recipes.detail.assistantContext')}
              onPress={() =>
                router.push({
                  pathname: '/assistant',
                  params: { pageContextKind: 'recipe', pageContextRecipeId: recipe.id },
                })
              }>
              <Txt variant="glyph" tone="accent" weight="700">
                ✦
              </Txt>
            </HeaderIconButton>
            <HeaderIconButton
              label={t('recipes.detail.manage')}
              onPress={() => setManageOpen(true)}>
              <MoreGlyph />
            </HeaderIconButton>
          </>
        ),
      }}>
      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}>
        {/* Rezept-Titelbild / Artwork */}
        <View style={styles.hero}>
          <HeroArtwork coverUrl={coverUrl} title={recipe.title} />
        </View>

        {/* Tab-Leiste (Details vs. Bewertungen) */}
        <View
          style={[
            styles.tabs,
            useStackedLayout && styles.tabsStacked,
            { borderBottomColor: colors.border, borderBottomWidth: 1 },
          ]}>
          {(['details', 'ratings'] as const).map((tab) => {
            const selected = activeTab === tab;
            const label =
              tab === 'details' ? t('recipes.detail.details') : t('recipes.detail.ratings');
            return (
              <Press
                key={tab}
                onPress={() => setActiveTab(tab)}
                accessibilityRole="tab"
                accessibilityLabel={label}
                accessibilityState={{ selected: selected }}
                containerStyle={[
                  styles.tabContainer,
                  useStackedLayout && styles.tabContainerStacked,
                ]}
                style={[
                  styles.tab,
                  { borderBottomColor: selected ? colors.accent : 'transparent' },
                ]}>
                <Txt variant="heading" tone={selected ? 'primary' : 'secondary'}>
                  {label}
                </Txt>
              </Press>
            );
          })}
        </View>

        {activeTab === 'details' ? (
          <View>
            {/* Basis-Fakten (Kalorien, Zubereitungszeit, Schwierigkeitsgrad) */}
            <View
              style={[styles.facts, { borderBottomColor: colors.border, borderBottomWidth: 1 }]}>
              <DetailFact
                stacked={useStackedLayout}
                value={
                  scaledServing ? t('recipes.log.kcal', { value: round(scaledServing.kcal) }) : '–'
                }
                label={t('recipes.detail.kcalPerServing')}
              />
              <DetailFact
                stacked={useStackedLayout}
                value={
                  recipe.cook_time_minutes
                    ? t('recipes.card.minutes', { count: recipe.cook_time_minutes })
                    : '–'
                }
                label={t('recipes.detail.time')}
                withDivider
              />
              <DetailFact
                stacked={useStackedLayout}
                value={recipe.difficulty ? getDifficultyLabel(t, recipe.difficulty) : '–'}
                label={t('recipes.detail.difficulty')}
                withDivider
              />
            </View>

            {/* Beschreibung / Allgemeine Kochanleitung */}
            {recipe.instructions ? (
              <Txt variant="body" weight="500" style={styles.instructions}>
                {recipe.instructions}
              </Txt>
            ) : null}

            {/* Kategorien- und Hashtags */}
            {tags.length > 0 ? (
              <View style={styles.tags}>
                {visibleTags.map((tag) => (
                  <Txt key={tag} variant="caption" tone="secondary" weight="500">
                    {tag.startsWith('#') ? tag : `#${tag}`}
                  </Txt>
                ))}
                {tags.length > 3 ? (
                  <Press
                    onPress={() => setShowAllTags((visible) => !visible)}
                    accessibilityRole="button"
                    accessibilityLabel={
                      showAllTags ? t('recipes.detail.fewerTags') : t('recipes.detail.allTags')
                    }
                    accessibilityState={{ expanded: showAllTags }}
                    hitSlop={8}>
                    <Txt variant="caption" tone="secondary" style={styles.tagMore} weight="500">
                      {showAllTags
                        ? t('recipes.detail.fewer')
                        : t('recipes.detail.moreTags', { count: tags.length - 3 })}
                    </Txt>
                  </Press>
                ) : null}
              </View>
            ) : null}

            {/* Zutaten-Kopf mit Portionsrechner-Stepper (+ / -) */}
            <View
              testID="recipe-ingredient-header"
              style={[
                styles.ingredientHeaderRow,
                useStackedLayout && styles.ingredientHeaderStacked,
                { borderBottomColor: colors.border, borderBottomWidth: 1 },
              ]}>
              <AccessibleHeading label={t('recipes.detail.ingredients')} />
              <View style={[styles.stepper, { backgroundColor: colors.backgroundElement }]}>
                <Press
                  onPress={() => setServings((value) => Math.max(1, value - 1))}
                  accessibilityRole="button"
                  accessibilityLabel={t('recipes.detail.lessServings')}
                  containerStyle={styles.stepperButtonContainer}
                  style={styles.stepperButton}>
                  <Txt variant="subheading" tone="secondary" weight="500">
                    −
                  </Txt>
                </Press>
                <Txt variant="body" weight="700" style={styles.servings}>
                  {t('recipes.card.servings', { count: servings })}
                </Txt>
                <Press
                  onPress={() => setServings((value) => value + 1)}
                  accessibilityRole="button"
                  accessibilityLabel={t('recipes.detail.moreServings')}
                  containerStyle={styles.stepperButtonContainer}
                  style={styles.stepperButton}>
                  <Txt variant="subheading" tone="secondary" weight="500">
                    +
                  </Txt>
                </Press>
              </View>
            </View>

            {/* Zutatenliste nach Komponenten gegliedert */}
            <IngredientGroups data={data} servings={servings} />

            {/* Button zur Übernahme fehlender Zutaten in die Einkaufsliste */}
            <Press
              accessibilityRole="button"
              accessibilityLabel={t('recipes.detail.missingIngredients')}
              onPress={() => setShoppingOpen(true)}
              style={[
                styles.missingButton,
                { borderColor: colors.border, borderWidth: borderWidth.base },
              ]}>
              <Txt variant="heading" tone="primary" center>
                {t('recipes.detail.missingIngredients')}
              </Txt>
            </Press>

            {/* Nährwerttabelle (kcal, Protein, Kohlenhydrate, Fett) */}
            {scaledServing ? (
              <View
                style={[
                  styles.nutrition,
                  {
                    borderTopColor: colors.border,
                    borderTopWidth: 1,
                    borderBottomColor: colors.border,
                    borderBottomWidth: 1,
                  },
                ]}>
                <NutritionStat
                  value={String(round(scaledServing.kcal))}
                  label={t('recipes.calorie.kcal')}
                />
                <NutritionStat
                  value={`${round(scaledServing.protein_g)} g`}
                  label={t('recipes.detail.protein')}
                />
                <NutritionStat
                  value={`${round(scaledServing.carbs_g)} g`}
                  label={t('recipes.detail.carbs')}
                />
                <NutritionStat
                  value={`${round(scaledServing.fat_g)} g`}
                  label={t('recipes.detail.fat')}
                />
              </View>
            ) : null}

            {/* Zubereitungsschritte mit Bildern und Text */}
            <View
              style={[
                styles.preparationHeader,
                { borderBottomColor: colors.border, borderBottomWidth: 1 },
              ]}>
              <AccessibleHeading label={t('recipes.detail.preparation')} />
              <Txt variant="caption" tone="secondary" weight="500">
                {t('recipes.detail.step', { count: data.steps.length })}
              </Txt>
            </View>
            {data.steps.length > 0 ? (
              <View>
                {data.steps.map((step, index) => (
                  <RecipeStepItem
                    key={step.id}
                    step={step}
                    index={index}
                    isLast={index === data.steps.length - 1}
                    ingredients={mentionIngredients}
                    onReportImage={(path, imageIndex) =>
                      setReportTarget({
                        kind: 'recipe_image',
                        targetId: recipe.id,
                        householdId: recipe.household_id,
                        subtargetId: path,
                        preview: `${recipe.title} · ${t('recipes.detail.stepImageNumbered', {
                          step: index + 1,
                          image: imageIndex + 1,
                        })}`,
                      })
                    }
                  />
                ))}
              </View>
            ) : (
              <Txt variant="body" tone="secondary" style={styles.emptySteps}>
                {t('recipes.detail.noSteps')}
              </Txt>
            )}
          </View>
        ) : (
          /* Bewertungen & Notizen Tab */
          <View style={styles.ratings}>
            {rating ? (
              <>
                {/* Anzeige der eigenen Punktebewertung */}
                <View
                  style={[
                    styles.ratingRow,
                    { borderBottomColor: colors.border, borderBottomWidth: 1 },
                  ]}>
                  <Txt variant="title" weight="700">
                    ★ {rating.score}{' '}
                    <Txt variant="heading" tone="secondary">
                      / 10
                    </Txt>
                  </Txt>
                  <Txt variant="caption" tone="secondary" weight="500">
                    {t('recipes.detail.yourRating')}
                  </Txt>
                </View>
                {/* Eigene persönliche Notiz zum Rezept */}
                {rating.note ? (
                  <>
                    <AccessibleHeading label={t('recipes.detail.yourNote')} />
                    <Txt variant="body" weight="500" style={styles.noteBody}>
                      {rating.note}
                    </Txt>
                  </>
                ) : null}
              </>
            ) : (
              /* Leerzustand für Bewertungen */
              <View style={styles.ratingEmpty}>
                <Txt variant="label" weight="700">
                  {t('recipes.detail.noRating')}
                </Txt>
                <Txt variant="body" tone="secondary" weight="500" style={styles.ratingHint}>
                  {t('recipes.detail.ratingHint')}
                </Txt>
              </View>
            )}
            {/* Button zum Erstellen/Bearbeiten der Bewertung */}
            <Press
              onPress={() => setRatingOpen(true)}
              accessibilityRole="button"
              accessibilityLabel={
                rating ? t('recipes.detail.ratingEdit') : t('recipes.detail.rate')
              }
              style={[styles.ratingButton, { backgroundColor: colors.accent }]}>
              <Txt variant="heading" tone="onAccent">
                {rating ? t('recipes.detail.ratingEdit') : t('recipes.detail.rate')}
              </Txt>
            </Press>
          </View>
        )}
      </ScrollView>

      {/* Fixierter Floating-Button zum Starten des Kochmodus */}
      <View style={styles.floatingContainer}>
        <Press
          onPress={() => router.push({ pathname: '/recipe/cook', params: { id: recipe.id } })}
          accessibilityRole="button"
          accessibilityLabel={t('recipes.detail.startCooking')}
          style={[
            styles.floatingButton,
            useStackedLayout && styles.floatingButtonLargeText,
            { backgroundColor: colors.accent },
          ]}>
          <Txt variant="heading" tone="onAccent">
            {t('recipes.detail.startCooking')}
          </Txt>
        </Press>
      </View>

      {/* Aktions-Modal zur Rezeptverwaltung (Bearbeiten, Teilen, Löschen) */}
      <Modal
        visible={manageOpen}
        transparent
        statusBarTranslucent
        animationType="slide"
        onRequestClose={() => setManageOpen(false)}>
        <Press
          haptic="none"
          scaleTo={1}
          containerStyle={styles.manageBackdrop}
          style={[styles.manageBackdrop, { backgroundColor: colors.scrim }]}
          onPress={() => setManageOpen(false)}>
          <Press
            haptic="none"
            scaleTo={1}
            style={[styles.manageSheet, { backgroundColor: colors.backgroundElement }]}
            onPress={(event) => event.stopPropagation()}>
            <View style={[styles.manageHandle, { backgroundColor: colors.border }]} />
            <View style={styles.manageHeader}>
              <AccessibleHeading label={t('recipes.detail.manage')} />
              <Press
                onPress={() => setManageOpen(false)}
                accessibilityRole="button"
                accessibilityLabel={t('recipes.detail.close')}
                style={[styles.manageClose, { backgroundColor: colors.backgroundSoft }]}>
                <Txt variant="heading" tone="secondary">
                  ×
                </Txt>
              </Press>
            </View>
            <ManageRow
              label={t('recipes.detail.edit')}
              onPress={() => {
                setManageOpen(false);
                router.push({ pathname: '/recipe/create', params: { id: recipe.id } });
              }}
            />
            <ManageRow
              label={t('recipes.detail.share')}
              onPress={async () => {
                setManageOpen(false);
                const ingredientLines = data.items.map((item) => {
                  const product = item.product_id
                    ? data.productsById.get(item.product_id)
                    : undefined;
                  const ingredientName =
                    catalogIngredientName(item) ??
                    product?.name ??
                    item.sourceText?.trim() ??
                    item.ingredient_name?.trim() ??
                    t('recipes.detail.ingredientFallback');
                  const amount = formatIngredientAmount(item, 1, t);
                  return `• ${ingredientName}${amount ? `: ${amount}` : ''}`;
                });
                await Share.share({
                  title: recipe.title,
                  message: [
                    recipe.title,
                    recipe.instructions,
                    ingredientLines.length > 0
                      ? `${t('recipes.detail.ingredients')}:\n${ingredientLines.join('\n')}`
                      : null,
                  ]
                    .filter(Boolean)
                    .join('\n\n'),
                });
              }}
            />
            <ManageRow
              label={t('recipes.detail.checkUpdate')}
              onPress={() => {
                setManageOpen(false);
                Alert.alert(t('recipes.detail.updateTitle'), t('recipes.detail.updateMessage'));
              }}
            />
            <ManageRow
              label={t('feedback.report.recipeEntry')}
              onPress={() => {
                setManageOpen(false);
                setReportTarget({
                  kind: 'recipe',
                  targetId: recipe.id,
                  householdId: recipe.household_id,
                  subtargetId: null,
                  preview: recipe.title,
                });
              }}
            />
            {recipe.cover_image_path ? (
              <ManageRow
                label={t('feedback.report.imageEntry')}
                onPress={() => {
                  setManageOpen(false);
                  setReportTarget({
                    kind: 'recipe_image',
                    targetId: recipe.id,
                    householdId: recipe.household_id,
                    subtargetId: recipe.cover_image_path,
                    preview: `${recipe.title} · ${t('feedback.report.cover')}`,
                  });
                }}
              />
            ) : null}
            <ManageRow
              label={t('recipes.detail.delete')}
              danger
              isLast
              onPress={() => {
                setManageOpen(false);
                deleteRecipe();
              }}
            />
          </Press>
        </Press>
      </Modal>

      {/* Einkaufs-Sheet für fehlende Zutaten */}
      <RecipeShoppingSheet
        visible={shoppingOpen}
        detail={data}
        servings={servings}
        onClose={() => setShoppingOpen(false)}
      />

      {/* Bewertungs-Sheet */}
      <RecipeRatingSheet
        recipeId={recipe.id}
        visible={ratingOpen}
        onClose={() => setRatingOpen(false)}
      />
      <ReportContentSheet target={reportTarget} onClose={() => setReportTarget(null)} />
    </HubScreen>
  );
}
