import { Image } from 'expo-image';
import { router } from 'expo-router';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Alert, useWindowDimensions, View } from 'react-native';
import { StyleSheet } from 'react-native-unistyles';

import { HubScreen } from '@/components/layout/hub-screen';
import { font } from '@/components/theme/index';
import { useTheme } from '@/components/theme/ThemeProvider';
import { HeaderIconButton } from '@/components/ui/header-icon-button';
import { MenuButton } from '@/components/ui/menu-button';
import { Button, MIN_TOUCH_SIZE, Press, SegmentedControl, Txt } from '@/constants/ui';
import { useSession } from '@/features/auth/session-provider';
import { useActiveHousehold } from '@/features/household/active-household-provider';
import { useHouseholdMembers } from '@/features/household/api';
import { useNavigationChrome } from '@/features/navigation/navigation-chrome-provider';
import { useRecipes } from '@/features/recipes/hooks/use-recipes';
import { useModulePreferences } from '@/features/settings/module-preferences';
import { useFeatureAccess } from '@/features/settings/use-feature-access';
import {
  type CustomEntryFormValue,
  type EntryFormInitial,
  EntryFormModal,
} from './components/entry-form-modal';
import { type RecipeOption, RecipePickerModal } from './components/recipe-picker-modal';
import { WeekGrid } from './components/week-grid';
import type { ResolvedServings } from './servings';
import { usePortionsPerPerson } from './settings';
import {
  type MealPlanEntry,
  type MealSlot,
  useAddEntryMutation,
  useDeleteEntryMutation,
  useEnsureMealPlanMutation,
  useMealPlan,
  useMealPlanEntriesInRange,
  useReuseLastWeekMutation,
  useUpdateEntryMutation,
} from './use-meal-plans';
import {
  getViewModeLabel,
  getWeekStart,
  periodLabel,
  rangeDates,
  shiftAnchor,
  todayIso,
  VIEW_MODES,
  type ViewMode,
} from './week';

type PendingRecipe = { date: string; slot: MealSlot; recipe: RecipeOption };
type PendingCell = { date: string; slot: MealSlot };

const styles = StyleSheet.create((theme) => ({
  content: {
    flex: 1,
    paddingHorizontal: theme.space.lg,
  },
  periodRow: {
    minHeight: MIN_TOUCH_SIZE,
    flexDirection: 'row',
    alignItems: 'center',
    paddingTop: theme.space.md,
  },
  // Die Mindestflaeche muss auf dem `style` liegen: `containerStyle` von Press
  // landet auf dem animated Wrapper, der selbst nicht antippbar ist.
  periodButton: {
    width: MIN_TOUCH_SIZE,
    height: MIN_TOUCH_SIZE,
    alignItems: 'center',
    justifyContent: 'center',
  },
  periodCopy: {
    flex: 1,
    alignItems: 'center',
  },
  actionsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: theme.space.md,
    paddingTop: theme.space.md,
  },
  actionContainer: {
    flexGrow: 1,
    flexShrink: 0,
  },
  actionContainerStacked: {
    width: '100%',
    flexGrow: 0,
  },
  headerActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.space.xs,
  },
  calendarIcon: {
    width: 19,
    height: 19,
  },
}));

export function MealPlannerScreen() {
  const { t, i18n } = useTranslation();
  const { colors } = useTheme();
  const { fontScale } = useWindowDimensions();
  const stackHeaderActions = fontScale >= font.reflowAtScale;
  const { openDrawer } = useNavigationChrome();
  const { session } = useSession();
  const userId = session?.user.id;
  const { activeHouseholdId } = useActiveHousehold();
  const householdId = activeHouseholdId ?? undefined;
  const { data: rawModules } = useModulePreferences(userId);
  const { getFeatureFlagState } = useFeatureAccess();
  const recipesFeatureEnabled = getFeatureFlagState('module-recipes') !== false;
  const recipesEnabled = rawModules.recipes && recipesFeatureEnabled;

  const [viewMode, setViewMode] = useState<ViewMode>('week');
  const [anchorDate, setAnchorDate] = useState(() => todayIso());
  const [pendingCell, setPendingCell] = useState<PendingCell | null>(null);
  const [isEnteringCustomEntry, setIsEnteringCustomEntry] = useState(false);
  const [pendingRecipe, setPendingRecipe] = useState<PendingRecipe | null>(null);
  const [editingEntry, setEditingEntry] = useState<MealPlanEntry | null>(null);

  const dates = rangeDates(anchorDate, viewMode);
  const weekStart = getWeekStart(anchorDate);

  // Wochenplan der sichtbaren Kalenderwoche — nur fuer die wochenweiten
  // Aktionen ("letzte Woche erneut verwenden", "fehlende Zutaten"), die in
  // Tages-/3-Tage-Ansicht ausgeblendet bleiben. Eintraege selbst haengen
  // nicht an einem einzelnen Plan, siehe useMealPlanEntriesInRange.
  const { data: plan } = useMealPlan(householdId, weekStart);
  const { data: entries = [] } = useMealPlanEntriesInRange(
    householdId,
    dates[0],
    dates[dates.length - 1],
  );
  const { data: recipes = [] } = useRecipes(recipesEnabled ? householdId : undefined);
  const { data: members = [] } = useHouseholdMembers(householdId ?? '');
  const { data: portionsPerPerson } = usePortionsPerPerson();

  const ensurePlan = useEnsureMealPlanMutation();
  const addEntry = useAddEntryMutation();
  const updateEntry = useUpdateEntryMutation();
  const deleteEntry = useDeleteEntryMutation();
  const reuseLastWeek = useReuseLastWeekMutation();

  const recipeOptions: RecipeOption[] = recipesEnabled
    ? recipes.map((r) => ({
        id: r.id,
        title: r.title,
        coverImagePath: r.cover_image_path,
      }))
    : [];

  function handleTapEmptyCell(date: string, slot: MealSlot) {
    setIsEnteringCustomEntry(false);
    setPendingCell({ date, slot });
  }

  function handlePickRecipe(recipe: RecipeOption) {
    if (!pendingCell || !recipesEnabled) return;
    setPendingRecipe({ date: pendingCell.date, slot: pendingCell.slot, recipe });
    setPendingCell(null);
    setIsEnteringCustomEntry(false);
  }

  function handleCreateCustomEntry() {
    if (!pendingCell) return;
    setIsEnteringCustomEntry(true);
  }

  function handleTapEntry(entry: MealPlanEntry) {
    setEditingEntry(entry);
  }

  // Legt bei Bedarf den Wochenplan der Kalenderwoche an, in der `date` liegt
  // — nicht zwingend die aktuell angezeigte Woche, ein 3-Tage-Fenster kann
  // ueber einen Wochenwechsel hinweg liegen.
  async function ensurePlanForDate(date: string) {
    if (!householdId || !userId) throw new Error('Kein Haushalt/Nutzer');
    return ensurePlan.mutateAsync({
      household_id: householdId,
      week_start_date: getWeekStart(date),
      created_by: userId,
    });
  }

  async function handleSaveNewEntry(resolved: ResolvedServings) {
    if (!recipesEnabled || !pendingRecipe || !householdId || !userId) return;
    const targetPlan = await ensurePlanForDate(pendingRecipe.date);
    addEntry.mutate(
      {
        meal_plan_id: targetPlan.id,
        household_id: householdId,
        recipe_id: pendingRecipe.recipe.id,
        entry_date: pendingRecipe.date,
        meal_slot: pendingRecipe.slot,
        servings_mode: resolved.servings_mode,
        portions: resolved.portions,
        people_count: resolved.people_count,
        created_by: userId,
      },
      { onSuccess: () => setPendingRecipe(null) },
    );
  }

  async function handleSaveNewCustomEntry(value: CustomEntryFormValue) {
    if (!pendingCell || !householdId || !userId) return;
    const targetPlan = await ensurePlanForDate(pendingCell.date);
    addEntry.mutate(
      {
        meal_plan_id: targetPlan.id,
        household_id: householdId,
        recipe_id: null,
        custom_title: value.title,
        custom_ingredients: value.ingredients,
        entry_date: pendingCell.date,
        meal_slot: pendingCell.slot,
        servings_mode: 'portions',
        portions: value.portions,
        people_count: null,
        created_by: userId,
      },
      {
        onSuccess: () => {
          setPendingCell(null);
          setIsEnteringCustomEntry(false);
        },
      },
    );
  }

  function handleUpdateEntry(resolved: ResolvedServings) {
    if (!editingEntry || !householdId) return;
    updateEntry.mutate(
      {
        id: editingEntry.id,
        meal_plan_id: editingEntry.meal_plan_id,
        household_id: householdId,
        servings_mode: resolved.servings_mode,
        portions: resolved.portions,
        people_count: resolved.people_count,
      },
      { onSuccess: () => setEditingEntry(null) },
    );
  }

  function handleUpdateCustomEntry(value: CustomEntryFormValue) {
    if (!editingEntry || !householdId) return;
    updateEntry.mutate(
      {
        id: editingEntry.id,
        meal_plan_id: editingEntry.meal_plan_id,
        household_id: householdId,
        custom_title: value.title,
        custom_ingredients: value.ingredients,
        servings_mode: 'portions',
        portions: value.portions,
        people_count: null,
      },
      { onSuccess: () => setEditingEntry(null) },
    );
  }

  function handleDeleteEntry() {
    if (!editingEntry || !householdId) return;
    deleteEntry.mutate(
      {
        id: editingEntry.id,
        meal_plan_id: editingEntry.meal_plan_id,
        household_id: householdId,
      },
      { onSuccess: () => setEditingEntry(null) },
    );
  }

  async function handleReuseLastWeek() {
    if (!householdId || !userId) return;
    const targetPlan = await ensurePlanForDate(weekStart);
    reuseLastWeek.mutate(
      {
        household_id: householdId,
        week_start_date: weekStart,
        target_meal_plan_id: targetPlan.id,
        created_by: userId,
      },
      {
        onSuccess: (result) => {
          if (result.copied === 0) {
            Alert.alert(
              t('mealPlanner.screen.noPreviousWeekTitle'),
              t('mealPlanner.screen.noPreviousWeekMessage'),
            );
          }
        },
      },
    );
  }

  const editingInitial: EntryFormInitial | undefined = editingEntry
    ? {
        servings_mode: editingEntry.servings_mode,
        portions: editingEntry.portions,
        people_count: editingEntry.people_count,
      }
    : undefined;

  return (
    <HubScreen
      header={{
        title: t('mealPlanner.screen.title'),
        leading: <MenuButton onPress={openDrawer} />,
        trailing: (
          <View style={styles.headerActions}>
            <HeaderIconButton
              label={t('mealPlanner.screen.assistant')}
              onPress={() =>
                router.push({
                  pathname: '/assistant',
                  params: { pageContextKind: 'meal_plan', pageContextWeekStart: weekStart },
                })
              }>
              <Txt variant="glyph" tone="accent" weight="700">
                ✦
              </Txt>
            </HeaderIconButton>
            <HeaderIconButton
              label={t('mealPlanner.screen.today')}
              onPress={() => setAnchorDate(todayIso())}>
              <Image
                source="sf:calendar"
                contentFit="contain"
                tintColor={colors.accent}
                style={styles.calendarIcon}
              />
            </HeaderIconButton>
          </View>
        ),
      }}>
      <View style={styles.content}>
        {/* Ansichtsmodus-Tabs (Tag / Woche) */}
        <SegmentedControl
          label={t('mealPlanner.screen.period')}
          options={VIEW_MODES.map((mode) => ({
            value: mode,
            label: getViewModeLabel(t, mode),
            accessibilityLabel: t('mealPlanner.screen.viewModeAccessibility', {
              label: getViewModeLabel(t, mode),
            }),
          }))}
          selected={viewMode}
          onSelect={setViewMode}
          selectionRole="tab"
          appearance="surface"
        />

        {/* Zeitraum-Navigation mit Pfeilen & Monats-/Datumsangabe */}
        <View style={styles.periodRow}>
          <Press
            accessibilityRole="button"
            accessibilityLabel={t('mealPlanner.screen.previous')}
            onPress={() => setAnchorDate((date) => shiftAnchor(date, viewMode, -1))}
            style={styles.periodButton}>
            <Txt variant="title" tone="secondary">
              ‹
            </Txt>
          </Press>
          <View style={styles.periodCopy}>
            <Txt variant="body" weight="700">
              {periodLabel(dates, i18n.language)}
            </Txt>
          </View>
          <Press
            accessibilityRole="button"
            accessibilityLabel={t('mealPlanner.screen.next')}
            onPress={() => setAnchorDate((date) => shiftAnchor(date, viewMode, 1))}
            style={styles.periodButton}>
            <Txt variant="title" tone="secondary">
              ›
            </Txt>
          </Press>
        </View>

        {viewMode === 'week' ? (
          <View style={styles.actionsRow}>
            <Button
              title={t('mealPlanner.screen.reuseLastWeek')}
              variant="secondary"
              size="sm"
              style={[styles.actionContainer, stackHeaderActions && styles.actionContainerStacked]}
              accessibilityLabel={t('mealPlanner.screen.reuseLastWeek')}
              onPress={handleReuseLastWeek}
            />
            <Button
              title={t('mealPlanner.screen.prepareShopping')}
              variant="secondary"
              size="sm"
              style={[styles.actionContainer, stackHeaderActions && styles.actionContainerStacked]}
              accessibilityLabel={t('mealPlanner.screen.prepareShopping')}
              disabled={!plan}
              onPress={() => {
                if (!plan) return;
                router.push({
                  pathname: '/meal-planner/shopping-needs',
                  params: { mealPlanId: plan.id },
                });
              }}
            />
          </View>
        ) : null}

        <WeekGrid
          dates={dates}
          entries={entries}
          onTapEntry={handleTapEntry}
          onTapEmptyCell={handleTapEmptyCell}
        />
      </View>

      {/* Rezept-Auswahlmodal beim Tippen auf einen leeren Slot */}
      <RecipePickerModal
        visible={pendingCell !== null && recipesEnabled && !isEnteringCustomEntry}
        recipes={recipeOptions}
        onDismiss={() => setPendingCell(null)}
        onSelect={handlePickRecipe}
        onCreateCustom={handleCreateCustomEntry}
      />

      {pendingCell && (!recipesEnabled || isEnteringCustomEntry) ? (
        <EntryFormModal
          mode="custom"
          visible
          entryDate={pendingCell.date}
          mealSlot={pendingCell.slot}
          onDismiss={() => {
            setPendingCell(null);
            setIsEnteringCustomEntry(false);
          }}
          onSave={handleSaveNewCustomEntry}
        />
      ) : null}

      {/* Portions- & Slot-Formular für neu hinzugefügte Mahlzeiten */}
      {pendingRecipe ? (
        <EntryFormModal
          visible
          recipeTitle={pendingRecipe.recipe.title}
          entryDate={pendingRecipe.date}
          mealSlot={pendingRecipe.slot}
          portionsPerPerson={portionsPerPerson ?? 1.25}
          householdMemberCount={members.length}
          onDismiss={() => setPendingRecipe(null)}
          onSave={handleSaveNewEntry}
        />
      ) : null}

      {editingEntry && editingEntry.recipe_id !== null ? (
        <EntryFormModal
          visible
          recipeTitle={editingEntry.recipe_title}
          entryDate={editingEntry.entry_date}
          mealSlot={editingEntry.meal_slot}
          portionsPerPerson={portionsPerPerson ?? 1.25}
          householdMemberCount={members.length}
          initial={editingInitial}
          onDismiss={() => setEditingEntry(null)}
          onSave={handleUpdateEntry}
          onDelete={handleDeleteEntry}
        />
      ) : null}

      {editingEntry && editingEntry.recipe_id === null ? (
        <EntryFormModal
          mode="custom"
          visible
          entryDate={editingEntry.entry_date}
          mealSlot={editingEntry.meal_slot}
          initial={{
            title: editingEntry.custom_title ?? '',
            ingredients: editingEntry.custom_ingredients ?? [],
            portions: editingEntry.portions,
          }}
          onDismiss={() => setEditingEntry(null)}
          onSave={handleUpdateCustomEntry}
          onDelete={handleDeleteEntry}
        />
      ) : null}
    </HubScreen>
  );
}
