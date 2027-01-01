import { Image } from 'expo-image';
import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ActivityIndicator, Alert, ScrollView, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { StyleSheet } from 'react-native-unistyles';
import { BackButton } from '@/components/layout/back-button';
import { HubScreen } from '@/components/layout/hub-screen';
import { borderWidth, font, radius, rs, space } from '@/components/theme/index';
import { useTheme } from '@/components/theme/ThemeProvider';
import { AccessibleHeading } from '@/components/ui/accessible-heading';
import { HeaderIconButton } from '@/components/ui/header-icon-button';
import { Press, Txt } from '@/constants/ui';
import { useSession } from '@/features/auth/session-provider';
import { useActiveHousehold } from '@/features/household/active-household-provider';
import { HeartGlyph, HeroArtwork } from '@/features/recipes/components/recipe-detail-primitives';
import { useRecipeFavorites } from '@/features/recipes/domain/recipe-favorites';
import {
  type Difficulty,
  getDietaryTagLabel,
  getDifficultyLabel,
  getDishTypeLabel,
} from '@/features/recipes/wizard/recipe-metadata-options';
import { getUnitLabel } from '@/lib/units';
import type { CatalogDetail, CatalogStep } from './use-recipe-catalog';
import {
  useCatalogImageUrl,
  useCatalogRecipe,
  useCopyCatalogRecipeMutation,
} from './use-recipe-catalog';

function round(value: number): number {
  return Math.round(value);
}

function catalogDifficultyLabel(
  t: ReturnType<typeof useTranslation>['t'],
  value: string | null,
): string | null {
  switch (value) {
    case 'easy':
    case 'medium':
    case 'hard':
      return getDifficultyLabel(t, value as Difficulty);
    default:
      return value;
  }
}

function catalogDishTypeLabel(t: ReturnType<typeof useTranslation>['t'], value: string): string {
  switch (value) {
    case 'breakfast':
    case 'lunch':
    case 'dinner':
    case 'snack':
    case 'dessert':
    case 'appetizer':
    case 'brunch':
      return getDishTypeLabel(t, value);
    default:
      return value;
  }
}

function catalogDietaryTagLabel(t: ReturnType<typeof useTranslation>['t'], value: string): string {
  switch (value) {
    case 'vegetarian':
    case 'vegan':
    case 'high_fat':
    case 'low_fat':
    case 'lactose_free':
    case 'sugar_free':
    case 'gluten_free':
      return getDietaryTagLabel(t, value);
    default:
      return value;
  }
}

const styles = StyleSheet.create((theme) => ({
  detailFact: {
    flexGrow: 1,
    flexShrink: 0,
    minWidth: '30%',
    alignItems: 'center',
    paddingHorizontal: theme.space.xs,
  },
  detailFactStacked: {
    width: '100%',
    flexGrow: 0,
    flexShrink: 1,
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingHorizontal: 0,
    paddingVertical: theme.space.md,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: theme.border,
  },
  detailFactLabel: {
    paddingTop: theme.space.md,
    textAlign: 'center',
  },
  detailFactLabelStacked: {
    paddingTop: 0,
    textAlign: 'right',
  },
  step: {
    gap: theme.space.lg,
    paddingVertical: theme.space.xxl,
  },
  stepContent: {
    flexDirection: 'row',
    gap: theme.space.md,
  },
  stepIndex: {
    width: 30,
  },
  stepCopy: {
    flex: 1,
    gap: theme.space.xs,
  },
  ingredients: {
    gap: theme.space.xl,
  },
  ingredientGroup: {
    paddingTop: theme.space.lg,
  },
  ingredientHeader: {
    minHeight: 40,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: theme.space.md,
  },
  ingredientRow: {
    minHeight: 44,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: theme.space.lg,
  },
  ingredientName: {
    flex: 1,
  },
  emptyText: {
    paddingVertical: theme.space.xxl,
  },
  scroll: {
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: theme.space.xxl,
    paddingBottom: theme.space.lg,
  },
  hero: {
    height: 178,
    marginHorizontal: -rs(24),
    overflow: 'hidden',
  },
  tabs: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginTop: theme.space.xxl,
    borderBottomWidth: 1,
  },
  tabsStacked: {
    flexDirection: 'column',
  },
  tab: {
    flexGrow: 1,
    flexShrink: 0,
    minHeight: 48,
    alignItems: 'center',
    justifyContent: 'center',
    borderBottomWidth: 3,
  },
  tabStacked: {
    width: '100%',
    flexGrow: 0,
  },
  tabContainerStacked: {
    width: '100%',
    flex: 0,
  },
  facts: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    columnGap: theme.space.sm,
    rowGap: theme.space.lg,
    paddingVertical: theme.space.xxl,
    borderBottomWidth: 1,
  },
  factsStacked: {
    flexDirection: 'column',
    rowGap: 0,
  },
  instructions: {
    paddingTop: theme.space.xxl,
  },
  tags: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    columnGap: theme.space.lg,
    rowGap: theme.space.sm,
    paddingTop: theme.space.lg,
  },
  tagMore: {
    textDecorationLine: 'underline',
  },
  ingredientsHeading: {
    minHeight: 58,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: theme.space.lg,
    marginTop: theme.space.xl,
    borderBottomWidth: 1,
  },
  servingLabel: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.space.sm,
  },
  stepper: {
    width: 112,
    height: 44,
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: theme.radius.sm,
  },
  stepperButton: {
    width: 44,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepperValue: {
    flex: 1,
    minWidth: 24,
    textAlign: 'center',
  },
  preparationHeading: {
    minHeight: 58,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: theme.space.lg,
    marginTop: theme.space.xl,
    borderBottomWidth: 1,
  },
  reviewsEmpty: {
    alignItems: 'center',
    paddingVertical: theme.space.xxxl,
  },
  reviewHint: {
    paddingTop: theme.space.md,
  },
  footer: {
    paddingHorizontal: space.lg,
    paddingBottom: theme.space.lg,
  },
  footerActions: {
    flexDirection: 'row',
    gap: theme.space.sm,
  },
  footerActionsLargeText: {
    flexDirection: 'column',
  },
  footerPress: {
    flex: 1,
  },
  footerPressStacked: {
    flex: 0,
    alignSelf: 'stretch',
    width: '100%',
  },
  footerButton: {
    minHeight: 48,
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: theme.space.sm,
    borderRadius: theme.radius.sm,
  },
  footerButtonStacked: {
    flex: 0,
    alignSelf: 'stretch',
  },
  loading: {
    padding: theme.space.xxxl,
    textAlign: 'center',
  },
}));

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
        withDivider && !stacked
          ? { borderLeftColor: colors.border, borderLeftWidth: 1 }
          : undefined,
      ]}>
      <Txt variant="heading" center>
        {value}
      </Txt>
      <Txt
        variant="caption"
        tone="secondary"
        style={[styles.detailFactLabel, stacked && styles.detailFactLabelStacked]}>
        {label}
      </Txt>
    </View>
  );
}

function CatalogStepImage({
  image,
  index,
}: {
  image: CatalogDetail['stepImages'][number];
  index: number;
}) {
  const { t } = useTranslation();
  const { data: imageUrl } = useCatalogImageUrl(image.storage_path);
  return imageUrl ? (
    <Image
      source={{ uri: imageUrl }}
      contentFit="cover"
      accessibilityLabel={image.alt_text || t('recipes.detail.stepImage', { step: index + 1 })}
      style={{ width: '100%', height: 180, borderRadius: radius.md }}
    />
  ) : null;
}

function CatalogStepItem({
  step,
  index,
  isLast,
  images,
}: {
  step: CatalogStep;
  index: number;
  isLast: boolean;
  images: CatalogDetail['stepImages'];
}) {
  const { colors } = useTheme();
  const { t } = useTranslation();

  return (
    <View
      style={[
        styles.step,
        !isLast ? { borderBottomColor: colors.border, borderBottomWidth: 1 } : undefined,
      ]}>
      {images.map((image) => (
        <CatalogStepImage key={image.storage_path} image={image} index={index} />
      ))}
      <View style={styles.stepContent}>
        <Txt variant="heading" tone="primary" style={styles.stepIndex}>
          {index + 1}
        </Txt>
        <View style={styles.stepCopy}>
          <Txt variant="body" weight="500">
            {step.text}
          </Txt>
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

function IngredientGroups({ detail, servings }: { detail: CatalogDetail; servings: number }) {
  const { colors } = useTheme();
  const { t, i18n } = useTranslation();
  const componentNames = new Map(
    detail.components.map((component) => [component.id, component.name]),
  );

  if (detail.components.length === 0) {
    return (
      <Txt variant="body" tone="secondary" style={styles.emptyText}>
        {t('recipes.detail.noIngredients')}
      </Txt>
    );
  }

  return (
    <View style={styles.ingredients}>
      {detail.components.map((component) => {
        const items = detail.items.filter((item) => item.component_id === component.id);
        const preparedGrams = (component.serving_grams ?? 0) * servings;

        return (
          <View key={component.id} style={styles.ingredientGroup}>
            <View
              style={[
                styles.ingredientHeader,
                { borderBottomColor: colors.border, borderBottomWidth: 1 },
              ]}>
              <AccessibleHeading label={component.name} />
              {component.serving_grams !== null ? (
                <Txt variant="caption" tone="secondary">
                  {t('recipes.detail.prepared', {
                    count: new Intl.NumberFormat(i18n.language).format(round(preparedGrams)),
                  })}
                </Txt>
              ) : null}
            </View>
            {items.map((item, index) => {
              const product = item.product_id
                ? detail.productsById.get(item.product_id)
                : undefined;
              const name =
                item.sourceText ??
                product?.name ??
                item.ingredient_name ??
                (item.sub_component_id ? componentNames.get(item.sub_component_id) : undefined) ??
                t('recipes.detail.ingredientFallback');
              const quantity = (item.quantity !== null ? item.quantity : item.grams) * servings;
              const unit = item.quantity !== null ? item.unit : 'g';

              return (
                <View
                  key={item.id}
                  style={[
                    styles.ingredientRow,
                    index < items.length - 1
                      ? { borderBottomColor: colors.border, borderBottomWidth: 1 }
                      : undefined,
                  ]}>
                  <Txt variant="body" weight="700" style={styles.ingredientName} numberOfLines={1}>
                    {name}
                  </Txt>
                  <Txt variant="body" tone="secondary" weight="500">
                    {new Intl.NumberFormat(i18n.language).format(round(quantity))}{' '}
                    {getUnitLabel(unit, t)}
                  </Txt>
                </View>
              );
            })}
            {items.length === 0 ? (
              <Txt variant="body" tone="secondary" style={styles.emptyText}>
                {t('recipes.detail.noIngredientsInGroup')}
              </Txt>
            ) : null}
          </View>
        );
      })}
    </View>
  );
}

export function RecipeCatalogDetailScreen() {
  const { fontScale } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const useStackedLayout = fontScale >= font.reflowAtScale;
  const { t, i18n } = useTranslation();
  const { colors } = useTheme();
  const { slug } = useLocalSearchParams<{ slug: string }>();
  const [servings, setServings] = useState<number | null>(null);
  const [activeTab, setActiveTab] = useState<'details' | 'ratings'>('details');
  const [showAllTags, setShowAllTags] = useState(false);
  const { activeHouseholdId } = useActiveHousehold();
  const { session } = useSession();
  const { data: detail, isLoading } = useCatalogRecipe(slug);
  const copyRecipe = useCopyCatalogRecipeMutation();
  const { isFavorite, toggleFavorite } = useRecipeFavorites();
  const coverPath = detail?.recipe.cover_image_path ?? detail?.images[0]?.storage_path;
  const { data: coverUrl } = useCatalogImageUrl(coverPath);

  async function copyToHousehold() {
    if (!detail || !activeHouseholdId || !session?.user.id) return;
    try {
      const recipe = await copyRecipe.mutateAsync(detail);
      router.replace({ pathname: '/recipe/[id]', params: { id: recipe.id } });
    } catch (error: unknown) {
      Alert.alert(
        t('recipes.detail.copyErrorTitle'),
        error instanceof Error ? error.message : t('recipes.detail.copyError'),
      );
    }
  }

  if (isLoading || !detail) {
    return (
      <HubScreen
        header={{
          title: t('recipes.detail.title'),
          leading: <BackButton label={t('recipes.detail.back')} variant="header" />,
        }}>
        <Txt variant="body" tone="secondary" style={styles.loading}>
          {t('recipes.detail.loading')}
        </Txt>
      </HubScreen>
    );
  }

  const { recipe } = detail;
  const currentServings = servings ?? recipe.default_servings;
  const scale = currentServings / Math.max(1, recipe.default_servings);
  const kcalPer100g =
    detail.nutrition.grams > 0
      ? round((detail.nutrition.kcal / detail.nutrition.grams) * 100)
      : null;
  const tags = Array.from(
    new Set([
      ...recipe.dish_types.map((tag) => catalogDishTypeLabel(t, tag)),
      ...recipe.dietary_tags.map((tag) => catalogDietaryTagLabel(t, tag)),
      ...recipe.hashtags.map((tag) => (tag.startsWith('#') ? tag : `#${tag}`)),
    ]),
  );
  const visibleTags = showAllTags ? tags : tags.slice(0, 3);
  const favoriteKey = `catalog:${recipe.id}` as const;
  const favorite = isFavorite(favoriteKey);
  const buttonDisabled = copyRecipe.isPending || !activeHouseholdId || !session;

  return (
    <HubScreen
      header={{
        title: recipe.title,
        leading: <BackButton label={t('recipes.detail.back')} variant="header" />,
        trailing: (
          <HeaderIconButton
            label={favorite ? t('recipes.detail.favoriteRemove') : t('recipes.detail.favoriteAdd')}
            onPress={() => void toggleFavorite(favoriteKey)}>
            <HeartGlyph filled={favorite} />
          </HeaderIconButton>
        ),
      }}>
      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}>
        <View style={styles.hero}>
          <HeroArtwork coverUrl={coverUrl} title={recipe.title} />
        </View>
        {recipe.requested_locale === 'en' && recipe.resolved_locale === 'de' ? (
          <Txt variant="caption">{t('recipes.catalog.originalGerman')}</Txt>
        ) : null}

        <View
          style={[
            styles.tabs,
            useStackedLayout && styles.tabsStacked,
            { borderBottomColor: colors.border },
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
                  styles.footerPress,
                  useStackedLayout && styles.tabContainerStacked,
                ]}
                style={[
                  styles.tab,
                  useStackedLayout && styles.tabStacked,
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
            <View
              style={[
                styles.facts,
                useStackedLayout && styles.factsStacked,
                { borderBottomColor: colors.border },
              ]}>
              <DetailFact
                stacked={useStackedLayout}
                value={
                  kcalPer100g !== null
                    ? `${new Intl.NumberFormat(i18n.language).format(kcalPer100g)} ${t('recipes.calorie.kcal')}`
                    : '–'
                }
                label={t('recipes.detail.kcalPer100g')}
              />
              <DetailFact
                stacked={useStackedLayout}
                value={
                  recipe.cook_time_minutes
                    ? t('recipes.card.minutes', {
                        count: new Intl.NumberFormat(i18n.language).format(
                          recipe.cook_time_minutes,
                        ),
                      })
                    : '–'
                }
                label={t('recipes.detail.time')}
                withDivider
              />
              <DetailFact
                stacked={useStackedLayout}
                value={
                  recipe.difficulty
                    ? (catalogDifficultyLabel(t, recipe.difficulty) ?? recipe.difficulty)
                    : '–'
                }
                label={t('recipes.detail.difficulty')}
                withDivider
              />
            </View>

            {recipe.instructions ? (
              <Txt variant="body" style={styles.instructions} weight="500">
                {recipe.instructions}
              </Txt>
            ) : null}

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

            <View style={[styles.ingredientsHeading, { borderBottomColor: colors.border }]}>
              <AccessibleHeading label={t('recipes.detail.ingredientsList')} />
              <View style={styles.servingLabel}>
                <Txt variant="body" weight="700">
                  {t('recipes.detail.servings')}
                </Txt>
                <View style={[styles.stepper, { backgroundColor: colors.backgroundElement }]}>
                  <Press
                    onPress={() =>
                      setServings((value) => Math.max(1, (value ?? currentServings) - 1))
                    }
                    accessibilityRole="button"
                    accessibilityLabel={t('recipes.detail.lessServings')}
                    style={styles.stepperButton}>
                    <Txt variant="subheading" tone="secondary" weight="500">
                      −
                    </Txt>
                  </Press>
                  <Txt variant="body" weight="700" style={styles.stepperValue}>
                    {currentServings}
                  </Txt>
                  <Press
                    onPress={() => setServings((value) => (value ?? currentServings) + 1)}
                    accessibilityRole="button"
                    accessibilityLabel={t('recipes.detail.moreServings')}
                    style={styles.stepperButton}>
                    <Txt variant="subheading" tone="secondary" weight="500">
                      +
                    </Txt>
                  </Press>
                </View>
              </View>
            </View>

            <IngredientGroups detail={detail} servings={scale} />

            <View style={[styles.preparationHeading, { borderBottomColor: colors.border }]}>
              <AccessibleHeading label={t('recipes.detail.preparation')} />
              <Txt variant="caption" tone="secondary" weight="500">
                {t('recipes.detail.step', { count: detail.steps.length })}
              </Txt>
            </View>
            {detail.steps.length > 0 ? (
              <View>
                {detail.steps.map((step, index) => (
                  <CatalogStepItem
                    key={step.id}
                    step={step}
                    index={index}
                    isLast={index === detail.steps.length - 1}
                    images={detail.stepImages.filter((image) => image.step_id === step.id)}
                  />
                ))}
              </View>
            ) : (
              <Txt variant="body" tone="secondary" style={styles.emptyText}>
                {t('recipes.detail.noSteps')}
              </Txt>
            )}
          </View>
        ) : (
          <View style={styles.reviewsEmpty}>
            <Txt variant="body" tone="secondary" style={styles.reviewHint} center>
              {t('recipes.detail.ratingsUnavailable')}
            </Txt>
          </View>
        )}
      </ScrollView>

      <View style={[styles.footer, { paddingBottom: space.lg + insets.bottom }]}>
        <View style={[styles.footerActions, useStackedLayout && styles.footerActionsLargeText]}>
          <Press
            onPress={() => router.push({ pathname: '/recipe/cook', params: { slug: recipe.slug } })}
            accessibilityRole="button"
            accessibilityLabel={t('recipes.detail.startCooking')}
            containerStyle={[styles.footerPress, useStackedLayout && styles.footerPressStacked]}
            style={[
              styles.footerButton,
              useStackedLayout && styles.footerButtonStacked,
              {
                backgroundColor: colors.backgroundElement,
                borderColor: colors.accent,
                borderWidth: borderWidth.base,
              },
            ]}>
            <Txt variant="label" tone="primary" weight="700" center>
              {t('recipes.detail.startCooking')}
            </Txt>
          </Press>
          <Press
            onPress={() => void copyToHousehold()}
            disabled={buttonDisabled}
            accessibilityRole="button"
            accessibilityLabel={t('recipes.detail.copy')}
            containerStyle={[styles.footerPress, useStackedLayout && styles.footerPressStacked]}
            style={[
              styles.footerButton,
              useStackedLayout && styles.footerButtonStacked,
              { backgroundColor: colors.accent, opacity: buttonDisabled ? 0.45 : 1 },
            ]}>
            {copyRecipe.isPending ? (
              <ActivityIndicator color={colors.onAccent} />
            ) : (
              <Txt variant="label" tone="onAccent" weight="700" center>
                {t('recipes.detail.copy')}
              </Txt>
            )}
          </Press>
        </View>
      </View>
    </HubScreen>
  );
}
