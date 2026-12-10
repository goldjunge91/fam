import { render, screen, userEvent } from '@testing-library/react-native';
import { router } from 'expo-router';
import { Alert } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { MIN_TOUCH_SIZE } from '@/constants/ui';
import { i18n } from '@/i18n';
import { MealPlannerScreen } from './meal-planner-screen';

function renderScreen() {
  // `Screen` liest die Safe-Area-Insets; ohne Provider und ohne gemessene
  // Rahmenwerte wirft der Hook (siehe settings-screen.test.tsx).
  return render(
    <SafeAreaProvider
      initialMetrics={{
        frame: { x: 0, y: 0, width: 390, height: 844 },
        insets: { top: 47, left: 0, right: 0, bottom: 34 },
      }}>
      <MealPlannerScreen />
    </SafeAreaProvider>,
  );
}

const mockEnsureMutate = jest.fn();
const mockEnsureMutateAsync = jest.fn().mockResolvedValue({ id: 'plan-1' });
type MutationCallbacks = { onSuccess?: () => void };
type ReuseCallbacks = { onSuccess?: (result: { copied: number }) => void };
const mockReuseMutate = jest.fn((_input: unknown, options?: ReuseCallbacks) =>
  options?.onSuccess?.({ copied: 0 }),
);
const mockUpdateMutate = jest.fn((_input: unknown, options?: MutationCallbacks) =>
  options?.onSuccess?.(),
);
const mockDeleteMutate = jest.fn((_input: unknown, options?: MutationCallbacks) =>
  options?.onSuccess?.(),
);
let mockRecipesPreference = true;
let mockRecipesFeatureFlag: boolean | undefined = true;
let mockRecipesFeatureFlagOverride: boolean | undefined;
let mockHasPlus = true;
let mockRecipes = [{ id: 'r1', title: 'Spaghetti Bolognese', cover_image_path: null }];
let mockRecipeCoverUrl: string | null = null;
let mockEntries = [
  {
    id: 'entry-1',
    meal_plan_id: 'plan-1',
    household_id: 'hh-1',
    recipe_id: 'r1' as string | null,
    custom_title: null as string | null,
    custom_ingredients: [] as { name: string; quantity: number; unit: string }[],
    entry_date: '2026-08-17',
    meal_slot: 'dinner' as const,
    servings_mode: 'portions' as const,
    portions: 4,
    people_count: null as number | null,
    recipe_title: 'Spaghetti Bolognese',
    recipe_cover_image_path: null as string | null,
  },
];

// Stabile Objektidentitaet noetig: `AutoBackButton` (Screen) haengt seinen
// Effekt an `[navigation]` - ein bei jedem Aufruf neu erzeugtes Objekt
// triggert den Effekt jedes Mal erneut und damit eine Endlosschleife aus
// setState-Aufrufen.
const mockNavigation = { canGoBack: () => true, addListener: () => () => {} };

jest.mock('expo-router', () => ({
  router: { push: jest.fn(), back: jest.fn(), canGoBack: () => true },
  // `Screen` fragt bei einem `back`-Ziel ohne `href` per `useNavigation()`,
  // ob es etwas zum Zurueckgehen gibt (AutoBackButton) — ausserhalb eines
  // Navigators gibt es dafuer keinen echten Kontext.
  useNavigation: () => mockNavigation,
}));

jest.mock('@/features/auth/session-provider', () => ({
  useSession: () => ({ session: { user: { id: 'user-1' } } }),
}));

jest.mock('@/features/household/active-household-provider', () => ({
  useActiveHousehold: () => ({ activeHouseholdId: 'hh-1' }),
  useOptionalActiveHousehold: () => ({ activeHouseholdId: 'hh-1' }),
}));

jest.mock('@/features/household/api', () => ({
  useHouseholdMembers: () => ({ data: [{ id: 'user-1' }, { id: 'user-2' }] }),
}));

jest.mock('@/features/settings/module-preferences', () => ({
  useModulePreferences: () => ({
    data: {
      fridge: true,
      shoppingList: true,
      calories: true,
      recipes: mockRecipesPreference,
      mealPlanner: true,
    },
  }),
}));

jest.mock('@/lib/observability/providers/posthog', () => ({
  useFeatureFlags: () => ({ 'module-recipes': mockRecipesFeatureFlag }),
  useFeatureFlag: () => mockRecipesFeatureFlag,
}));

jest.mock('@/features/settings/use-feature-access', () => ({
  useFeatureAccess: () => ({
    getFeatureFlagState: () => mockRecipesFeatureFlagOverride ?? mockRecipesFeatureFlag,
  }),
}));

jest.mock('@/features/premium/premium-provider', () => ({
  usePremium: () => ({ hasPlus: mockHasPlus }),
}));

jest.mock('@/features/recipes/hooks/use-recipes', () => ({
  useRecipes: () => ({
    data: mockRecipes,
  }),
}));
jest.mock('@/components/forms/wheel-picker-field', () => {
  const { Pressable, Text, View } =
    jest.requireActual<typeof import('react-native')>('react-native');

  return {
    WheelPickerField: ({
      label,
      options,
      onChange,
    }: {
      label?: string;
      options: readonly { value: string; label: string }[];
      onChange: (value: string) => void;
    }) => (
      <View>
        {options.map((option) => (
          <Pressable
            key={option.value}
            accessibilityRole="button"
            accessibilityLabel={`${label ?? 'Auswahl'}: ${option.label}`}
            onPress={() => onChange(option.value)}>
            <Text>{option.label}</Text>
          </Pressable>
        ))}
      </View>
    ),
  };
});
// Der Rezept-Picker zeigt das Rezeptbild ueber `useRecipeCoverUrl` (echtes
// `useQuery`) — ohne QueryClientProvider in diesem Test-Setup wuerde das
// werfen, siehe react-query-Fehlermeldung "No QueryClient set".
jest.mock('@/features/recipes/data/household-recipe-images', () => ({
  useRecipeCoverUrl: () => ({ data: mockRecipeCoverUrl }),
}));

jest.mock('./settings', () => ({
  usePortionsPerPerson: () => ({ data: 1.25 }),
}));

jest.mock('@/features/navigation/navigation-chrome-provider', () => ({
  useNavigationChrome: () => ({ openDrawer: jest.fn(), openProfile: jest.fn() }),
}));

jest.mock('@/features/navigation/use-profile-initials', () => ({
  useProfileInitials: () => 'MM',
  useProfileAvatar: () => ({ initials: 'MM', avatarUrl: null }),
}));

const mockAddMutate = jest.fn((_input: unknown, options?: MutationCallbacks) =>
  options?.onSuccess?.(),
);

jest.mock('./use-meal-plans', () => ({
  useMealPlan: () => ({
    data: { id: 'plan-1', name: 'Woche 34', week_start_date: '2026-08-17' },
    isLoading: false,
  }),
  useMealPlanEntriesInRange: (_householdId?: string, startDate?: string) => ({
    data: mockEntries.map((entry) => ({ ...entry, entry_date: startDate ?? entry.entry_date })),
  }),
  useEnsureMealPlanMutation: () => ({
    mutate: mockEnsureMutate,
    mutateAsync: mockEnsureMutateAsync,
  }),
  useAddEntryMutation: () => ({ mutate: mockAddMutate }),
  useUpdateEntryMutation: () => ({ mutate: mockUpdateMutate }),
  useDeleteEntryMutation: () => ({ mutate: mockDeleteMutate }),
  useReuseLastWeekMutation: () => ({ mutate: mockReuseMutate }),
}));

beforeEach(() => {
  mockEnsureMutate.mockClear();
  mockEnsureMutateAsync.mockClear();
  mockReuseMutate.mockClear();
  mockAddMutate.mockClear();
  mockUpdateMutate.mockClear();
  mockDeleteMutate.mockClear();
  jest.mocked(router.push).mockClear();
  mockRecipesPreference = true;
  mockRecipesFeatureFlag = true;
  mockRecipesFeatureFlagOverride = undefined;
  mockHasPlus = true;
  mockRecipes = [{ id: 'r1', title: 'Spaghetti Bolognese', cover_image_path: null }];
  mockRecipeCoverUrl = null;
  mockEntries = [
    {
      id: 'entry-1',
      meal_plan_id: 'plan-1',
      household_id: 'hh-1',
      recipe_id: 'r1',
      custom_title: null,
      custom_ingredients: [],
      entry_date: '2026-08-17',
      meal_slot: 'dinner',
      servings_mode: 'portions',
      portions: 4,
      people_count: null,
      recipe_title: 'Spaghetti Bolognese',
      recipe_cover_image_path: null,
    },
  ];
});

afterEach(async () => {
  jest.restoreAllMocks();
  await i18n.changeLanguage('de');
});

describe('MealPlannerScreen', () => {
  it('zeigt den Titel und den zugeordneten Wochenplan-Eintrag', async () => {
    await renderScreen();

    expect(screen.getByRole('header', { name: 'Essensplan' })).toBeOnTheScreen();
    expect(screen.getAllByText('Spaghetti Bolognese')[0]).toBeOnTheScreen();
  });

  it('renders the meal planner controls in English', async () => {
    await i18n.changeLanguage('en');
    await renderScreen();

    expect(screen.getByRole('header', { name: 'Meal plan' })).toBeOnTheScreen();
    expect(screen.getByRole('tab', { name: 'Day view' })).toBeOnTheScreen();
    expect(screen.getByRole('tab', { name: 'Week view', selected: true })).toBeOnTheScreen();
    expect(screen.getByRole('button', { name: 'Previous time range' })).toBeOnTheScreen();
    expect(screen.getByRole('button', { name: 'Next time range' })).toBeOnTheScreen();
  });

  it('saves a recipe through the picker and entry flow in English', async () => {
    await i18n.changeLanguage('en');
    const user = userEvent.setup();
    await renderScreen();

    await user.press(screen.getByRole('button', { name: 'Add a dish for Breakfast on Monday' }));
    expect(screen.getByRole('header', { name: 'Choose a recipe' })).toBeOnTheScreen();

    await user.press(screen.getByRole('button', { name: 'Add Spaghetti Bolognese' }));
    expect(screen.getByLabelText('Servings')).toBeOnTheScreen();
    expect(screen.getByRole('button', { name: 'Save' })).toBeOnTheScreen();

    await user.clear(screen.getByLabelText('Servings'));
    await user.type(screen.getByLabelText('Servings'), '5');
    await user.press(screen.getByRole('button', { name: 'Save' }));

    expect(mockEnsureMutateAsync).toHaveBeenCalledWith(
      expect.objectContaining({ household_id: 'hh-1', week_start_date: expect.any(String) }),
    );
    expect(mockAddMutate).toHaveBeenCalledWith(
      expect.objectContaining({
        meal_plan_id: 'plan-1',
        household_id: 'hh-1',
        recipe_id: 'r1',
        meal_slot: 'breakfast',
        servings_mode: 'portions',
        portions: 5,
        people_count: null,
        created_by: 'user-1',
      }),
      expect.anything(),
    );
  });

  it('zeigt die Ansichts-Umschalter Tag/Woche, Woche als Standard', async () => {
    await renderScreen();

    expect(screen.getByRole('tab', { name: 'Tag-Ansicht' })).toBeOnTheScreen();
    expect(screen.getByRole('tab', { name: 'Woche-Ansicht', selected: true })).toBeOnTheScreen();
  });

  // fam-7ndw: beide Perioden-Pfeile sind eigenständige Aktionen und tragen
  // ihre Mindestflaeche auf dem `containerStyle` von `Press`.
  it('haelt die Perioden-Navigation auf mindestens 44 Punkten Touchflaeche', async () => {
    await renderScreen();

    for (const label of ['Vorheriger Zeitraum', 'Nächster Zeitraum']) {
      expect(screen.getByRole('button', { name: label })).toHaveStyle({
        width: MIN_TOUCH_SIZE,
        height: MIN_TOUCH_SIZE,
      });
    }
    expect(MIN_TOUCH_SIZE).toBeGreaterThanOrEqual(44);
  });

  it('blendet die wochenweiten Aktionen in der Tagesansicht aus', async () => {
    const user = userEvent.setup();
    await renderScreen();

    expect(screen.getByRole('button', { name: 'Vorwoche übernehmen' })).toBeOnTheScreen();

    await user.press(screen.getByRole('tab', { name: 'Tag-Ansicht' }));

    expect(screen.queryByRole('button', { name: 'Vorwoche übernehmen' })).not.toBeOnTheScreen();
  });

  it('loest "letzte Woche erneut verwenden" ueber die Mutation aus', async () => {
    const user = userEvent.setup();
    const alertSpy = jest.spyOn(Alert, 'alert');
    await renderScreen();

    await user.press(screen.getByRole('button', { name: 'Vorwoche übernehmen' }));

    expect(mockReuseMutate).toHaveBeenCalledWith(
      expect.objectContaining({ household_id: 'hh-1', target_meal_plan_id: 'plan-1' }),
      expect.anything(),
    );
    expect(alertSpy).toHaveBeenCalledWith(
      'Keine Vorwoche',
      'Für die vorherige Woche gibt es keinen Wochenplan.',
    );
    alertSpy.mockRestore();
  });

  it('schließt den Rezept-Picker sowie neue Freitext- und Rezeptformulare', async () => {
    const user = userEvent.setup();
    await renderScreen();

    await user.press(
      screen.getByRole('button', { name: 'Frühstück am Montag, Gericht hinzufügen' }),
    );
    await user.press(screen.getByRole('button', { name: 'Schließen' }));
    expect(screen.queryByText('Rezept auswählen')).not.toBeOnTheScreen();

    await user.press(
      screen.getByRole('button', { name: 'Frühstück am Montag, Gericht hinzufügen' }),
    );
    await user.press(screen.getByRole('button', { name: 'Freies Gericht eintragen' }));
    await user.press(screen.getByRole('button', { name: 'Schließen' }));
    expect(screen.queryByLabelText('Gericht')).not.toBeOnTheScreen();

    await user.press(
      screen.getByRole('button', { name: 'Frühstück am Montag, Gericht hinzufügen' }),
    );
    await user.press(screen.getByRole('button', { name: 'Spaghetti Bolognese eintragen' }));
    await user.press(screen.getByRole('button', { name: 'Schließen' }));
    expect(screen.queryByRole('button', { name: 'Speichern' })).not.toBeOnTheScreen();
  });

  it('verschiebt den Zeitraum und springt zur aktuellen Woche zurück', async () => {
    const user = userEvent.setup();
    await renderScreen();
    const currentPeriod = () => screen.getByText(/–/).props.children;
    const initialPeriod = currentPeriod();

    await user.press(screen.getByRole('button', { name: 'Nächster Zeitraum' }));
    expect(currentPeriod()).not.toBe(initialPeriod);

    await user.press(screen.getByRole('button', { name: 'Vorheriger Zeitraum' }));
    expect(currentPeriod()).toBe(initialPeriod);

    await user.press(screen.getByRole('button', { name: 'Nächster Zeitraum' }));
    await user.press(screen.getByRole('button', { name: 'Aktuelle Woche anzeigen' }));
    expect(currentPeriod()).toBe(initialPeriod);
  });

  it('oeffnet beim Tippen auf eine leere Zelle den Rezept-Picker und traegt die Auswahl ein (#129-Nachtrag)', async () => {
    const user = userEvent.setup();
    await renderScreen();

    await user.press(
      screen.getByRole('button', { name: 'Frühstück am Montag, Gericht hinzufügen' }),
    );

    expect(screen.getByRole('header', { name: 'Rezept auswählen' })).toBeOnTheScreen();

    await user.press(screen.getByRole('button', { name: 'Spaghetti Bolognese eintragen' }));

    // Rezept-Picker schliesst sich, Portionen-/Personen-Formular oeffnet sich fuer die Auswahl.
    expect(screen.queryByRole('header', { name: 'Rezept auswählen' })).not.toBeOnTheScreen();
    expect(screen.getByRole('button', { name: 'Speichern' })).toBeOnTheScreen();
  });

  it('speichert ein Rezept mit Plan, Zelle und aufgelöster Portionswahl', async () => {
    const user = userEvent.setup();
    await renderScreen();

    await user.press(
      screen.getByRole('button', { name: 'Frühstück am Montag, Gericht hinzufügen' }),
    );
    await user.press(screen.getByRole('button', { name: 'Spaghetti Bolognese eintragen' }));
    await user.clear(screen.getByLabelText('Portionen'));
    await user.type(screen.getByLabelText('Portionen'), '5');
    await user.press(screen.getByRole('button', { name: 'Speichern' }));

    expect(mockEnsureMutateAsync).toHaveBeenCalledWith(
      expect.objectContaining({ household_id: 'hh-1', week_start_date: expect.any(String) }),
    );
    expect(mockAddMutate).toHaveBeenCalledWith(
      expect.objectContaining({
        meal_plan_id: 'plan-1',
        household_id: 'hh-1',
        recipe_id: 'r1',
        meal_slot: 'breakfast',
        servings_mode: 'portions',
        portions: 5,
        people_count: null,
        created_by: 'user-1',
      }),
      expect.anything(),
    );
  });

  it('aktualisiert oder entfernt einen bestehenden Rezept-Eintrag', async () => {
    const user = userEvent.setup();
    await renderScreen();

    await user.press(screen.getByRole('button', { name: 'Spaghetti Bolognese, 4 Portionen' }));
    await user.clear(screen.getByLabelText('Portionen'));
    await user.type(screen.getByLabelText('Portionen'), '6');
    await user.press(screen.getByRole('button', { name: 'Speichern' }));

    expect(mockUpdateMutate).toHaveBeenCalledWith(
      expect.objectContaining({
        id: 'entry-1',
        meal_plan_id: 'plan-1',
        household_id: 'hh-1',
        portions: 6,
      }),
      expect.anything(),
    );

    await user.press(screen.getByRole('button', { name: 'Spaghetti Bolognese, 4 Portionen' }));
    await user.press(screen.getByRole('button', { name: 'Eintrag entfernen' }));

    expect(mockDeleteMutate).toHaveBeenCalledWith(
      expect.objectContaining({ id: 'entry-1', meal_plan_id: 'plan-1', household_id: 'hh-1' }),
      expect.anything(),
    );
  });

  it('aktualisiert oder entfernt einen bestehenden Freitext-Eintrag', async () => {
    mockEntries = [
      {
        id: 'entry-1',
        meal_plan_id: 'plan-1',
        household_id: 'hh-1',
        recipe_id: null,
        custom_title: 'Gemüsepfanne',
        custom_ingredients: [{ name: 'Paprika', quantity: 2, unit: 'piece' }],
        entry_date: '2026-08-17',
        meal_slot: 'dinner',
        servings_mode: 'portions',
        portions: 4,
        people_count: null,
        recipe_title: 'Gemüsepfanne',
        recipe_cover_image_path: null,
      },
    ];
    const user = userEvent.setup();
    await renderScreen();

    await user.press(screen.getByRole('button', { name: 'Gemüsepfanne, 4 Portionen' }));
    await user.clear(screen.getByLabelText('Gericht'));
    await user.type(screen.getByLabelText('Gericht'), 'Ofengemüse');
    await user.clear(screen.getByLabelText('Portionen'));
    await user.type(screen.getByLabelText('Portionen'), '3');
    await user.press(screen.getByRole('button', { name: 'Speichern' }));

    expect(mockUpdateMutate).toHaveBeenCalledWith(
      expect.objectContaining({
        id: 'entry-1',
        custom_title: 'Ofengemüse',
        custom_ingredients: [{ name: 'Paprika', quantity: 2, unit: 'piece' }],
        servings_mode: 'portions',
        portions: 3,
        people_count: null,
      }),
      expect.anything(),
    );

    await user.press(screen.getByRole('button', { name: 'Gemüsepfanne, 4 Portionen' }));
    await user.press(screen.getByRole('button', { name: 'Eintrag entfernen' }));

    expect(mockDeleteMutate).toHaveBeenCalledWith(
      expect.objectContaining({ id: 'entry-1', meal_plan_id: 'plan-1', household_id: 'hh-1' }),
      expect.anything(),
    );
  });

  it('öffnet die Einkaufsvorbereitung für den aktuellen Wochenplan', async () => {
    const user = userEvent.setup();
    await renderScreen();

    await user.press(screen.getByRole('button', { name: 'Einkauf vorbereiten' }));

    expect(router.push).toHaveBeenCalledWith({
      pathname: '/meal-planner/shopping-needs',
      params: { mealPlanId: 'plan-1' },
    });
  });

  it('bietet Freitext zusätzlich zur Rezeptwahl an, wenn Rezepte verfügbar sind', async () => {
    const user = userEvent.setup();
    await renderScreen();

    await user.press(
      screen.getByRole('button', { name: 'Frühstück am Montag, Gericht hinzufügen' }),
    );

    expect(screen.getByRole('header', { name: 'Rezept auswählen' })).toBeOnTheScreen();
    await user.press(screen.getByRole('button', { name: 'Freies Gericht eintragen' }));

    expect(screen.queryByRole('header', { name: 'Rezept auswählen' })).not.toBeOnTheScreen();
    expect(screen.getByRole('header', { name: 'Freies Gericht' })).toBeOnTheScreen();
  });

  it('lässt den Rezept-Picker offen, solange module-recipes noch nicht bestätigt ist', async () => {
    mockRecipesFeatureFlag = undefined;
    const user = userEvent.setup();
    await renderScreen();

    const addButton = screen.getByRole('button', {
      name: 'Frühstück am Montag, Gericht hinzufügen',
    });
    expect(addButton).toBeEnabled();

    await user.press(addButton);

    expect(screen.getByRole('header', { name: 'Rezept auswählen' })).toBeOnTheScreen();
  });

  it('berücksichtigt den Entwickler-Override für das Rezepte-Feature', async () => {
    mockRecipesFeatureFlag = false;
    mockRecipesFeatureFlagOverride = true;
    const user = userEvent.setup();
    await renderScreen();

    const addButton = screen.getByRole('button', {
      name: 'Frühstück am Montag, Gericht hinzufügen',
    });
    expect(addButton).toBeEnabled();

    await user.press(addButton);

    expect(screen.getByRole('header', { name: 'Rezept auswählen' })).toBeOnTheScreen();
  });

  it('stellt den Portionen-Modus als fachliche Radio-Auswahl dar', async () => {
    const user = userEvent.setup();
    await renderScreen();

    await user.press(
      screen.getByRole('button', { name: 'Frühstück am Montag, Gericht hinzufügen' }),
    );
    await user.press(screen.getByRole('button', { name: 'Spaghetti Bolognese eintragen' }));

    expect(
      screen.getByRole('radio', { name: 'Portionen-Modus', selected: true }),
    ).toBeOnTheScreen();
    expect(
      screen.getByRole('radio', { name: 'Personen-Modus', selected: false }),
    ).toBeOnTheScreen();

    await user.press(screen.getByRole('radio', { name: 'Personen-Modus' }));

    expect(screen.getByRole('radio', { name: 'Personen-Modus', selected: true })).toBeOnTheScreen();
    expect(
      screen.getByRole('radio', { name: 'Portionen-Modus', selected: false }),
    ).toBeOnTheScreen();
  });

  it('zeigt im Rezept-Picker den echten Leerzustand ohne Rezepte', async () => {
    mockRecipes = [];
    const user = userEvent.setup();
    await renderScreen();

    await user.press(
      screen.getByRole('button', { name: 'Frühstück am Montag, Gericht hinzufügen' }),
    );

    expect(
      screen.getByText('Noch keine Rezepte vorhanden. Lege zuerst ein Rezept an.'),
    ).toBeOnTheScreen();
  });

  it('zeigt Rezeptname und Coverbild im Picker ohne Rezept-Tray', async () => {
    mockRecipeCoverUrl = 'https://example.com/spaghetti-bolognese.jpg';
    const user = userEvent.setup();

    await renderScreen();

    expect(screen.queryByText('Rezepte zum Ziehen')).not.toBeOnTheScreen();

    await user.press(
      screen.getByRole('button', { name: 'Frühstück am Montag, Gericht hinzufügen' }),
    );

    expect(screen.getByRole('button', { name: 'Spaghetti Bolognese eintragen' })).toBeOnTheScreen();
    expect(screen.getByLabelText('Bild von Spaghetti Bolognese')).toBeOnTheScreen();
  });

  it('bietet Freitext an, wenn module-recipes deaktiviert ist', async () => {
    mockRecipesFeatureFlag = false;
    const user = userEvent.setup();

    await renderScreen();

    expect(screen.getAllByText('Spaghetti Bolognese')[0]).toBeOnTheScreen();
    const addButton = screen.getByRole('button', {
      name: 'Frühstück am Montag, Gericht hinzufügen',
    });
    expect(addButton).toBeEnabled();

    await user.press(addButton);
    expect(screen.queryByRole('header', { name: 'Rezept auswählen' })).not.toBeOnTheScreen();
    expect(screen.getByRole('header', { name: 'Freies Gericht' })).toBeOnTheScreen();
  });

  it('speichert ein Freitextgericht mit Zutat aus dem bestehenden Mealplanner-Modal', async () => {
    mockRecipesFeatureFlag = false;
    const user = userEvent.setup();
    await renderScreen();

    await user.press(
      screen.getByRole('button', { name: 'Frühstück am Montag, Gericht hinzufügen' }),
    );
    await user.press(screen.getByText('+ Zutat hinzufügen'));
    await user.type(screen.getByLabelText('Gericht'), 'Paprika-Reis');
    await user.clear(screen.getByLabelText('Portionen'));
    await user.type(screen.getByLabelText('Portionen'), '3');
    await user.type(screen.getByLabelText('Zutat 1'), 'Paprika');
    await user.clear(screen.getByLabelText('Menge'));
    await user.type(screen.getByLabelText('Menge'), '2');
    await user.press(screen.getByRole('button', { name: 'Einheit: Gramm (g)' }));
    await user.press(screen.getByRole('button', { name: 'Speichern' }));

    expect(mockAddMutate).toHaveBeenCalledWith(
      expect.objectContaining({
        recipe_id: null,
        custom_title: 'Paprika-Reis',
        custom_ingredients: [{ name: 'Paprika', quantity: 2, unit: 'g' }],
        portions: 3,
      }),
      expect.anything(),
    );
  });

  it('bietet Freitext an, wenn das Rezepte-Modul in den Einstellungen deaktiviert ist', async () => {
    mockRecipesPreference = false;
    const user = userEvent.setup();

    await renderScreen();

    expect(screen.getAllByText('Spaghetti Bolognese')[0]).toBeOnTheScreen();
    const addButton = screen.getByRole('button', {
      name: 'Frühstück am Montag, Gericht hinzufügen',
    });
    expect(addButton).toBeEnabled();

    await user.press(addButton);
    expect(screen.getByRole('header', { name: 'Freies Gericht' })).toBeOnTheScreen();
  });

  it('bietet Rezeptwahl und Freitext unabhängig vom Plus-Zugriff an', async () => {
    mockHasPlus = false;
    const user = userEvent.setup();

    await renderScreen();

    const addButton = screen.getByRole('button', {
      name: 'Frühstück am Montag, Gericht hinzufügen',
    });
    expect(addButton).toBeEnabled();

    await user.press(addButton);
    expect(screen.getByRole('header', { name: 'Rezept auswählen' })).toBeOnTheScreen();
    expect(screen.getByRole('button', { name: 'Spaghetti Bolognese eintragen' })).toBeOnTheScreen();
    expect(screen.getByRole('button', { name: 'Freies Gericht eintragen' })).toBeOnTheScreen();
  });
});
