import { act, render, screen, userEvent } from '@testing-library/react-native';
import { router } from 'expo-router';
import type { ReactNode } from 'react';
import type { StyleProp, ViewStyle } from 'react-native';
import { font } from '@/components/theme';
import type { CardSize, DashboardCardProps } from '@/features/dashboard/registry';
import { getCards } from '@/features/dashboard/registry';
import { i18n } from '@/i18n';
import { getDailyMealPlanEmptyMessageKey } from './dashboard-meals';
import './dashboard-card';

let mockMealEntries: {
  id: string;
  entry_date: string;
  meal_slot: 'breakfast' | 'lunch' | 'dinner';
  recipe_title: string;
  recipe_cover_image_path: string | null;
  portions: number;
}[] = [];
let mockFontScale = 1;

jest.mock('react-native/Libraries/Utilities/useWindowDimensions', () => ({
  __esModule: true,
  default: () => ({ width: 320, height: 780, scale: 1, fontScale: mockFontScale }),
}));

jest.mock('expo-router', () => ({ router: { push: jest.fn() } }));

jest.mock('@/features/household/active-household-provider', () => ({
  useActiveHousehold: () => ({ activeHouseholdId: 'hh-1' }),
}));

jest.mock('@/features/meal-planner/use-meal-plans', () => ({
  useMealPlanEntriesInRange: () => ({ data: mockMealEntries }),
}));

jest.mock('@/features/recipes/data/household-recipe-images', () => ({
  useRecipeCoverUrl: () => ({ data: 'https://example.com/meal.jpg' }),
}));

jest.mock('@/features/recipes/components/recipe-preview-card', () => {
  const { Text } = jest.requireActual<typeof import('react-native')>('react-native');
  return {
    RecipeArtwork: ({ title }: { title: string }) => <Text>{title}</Text>,
  };
});

jest.mock('@/features/dashboard/components/dashboard-card-shell', () => {
  const { Pressable } = jest.requireActual<typeof import('react-native')>('react-native');
  return {
    DashboardCardShell: ({
      onPress,
      onLongPress,
      disabled,
      accessibilityRole,
      accessibilityLabel,
      style,
      children,
    }: {
      onPress?: () => void;
      onLongPress?: () => void;
      disabled?: boolean;
      accessibilityRole?: 'button';
      accessibilityLabel: string;
      style?: StyleProp<ViewStyle>;
      children: ReactNode;
    }) => (
      <Pressable
        accessibilityRole={accessibilityRole}
        accessibilityLabel={accessibilityLabel}
        style={style}
        disabled={disabled}
        onPress={onPress}
        onLongPress={onLongPress}>
        {children}
      </Pressable>
    ),
  };
});

const mealPlannerCard = getCards().find((card) => card.id === 'mealPlanner')?.component;

function renderCard(size: CardSize, props: Partial<DashboardCardProps> = {}) {
  if (!mealPlannerCard) throw new Error('Meal planner card was not registered');
  const Card = mealPlannerCard;
  return render(<Card size={size} {...props} />);
}

function localDateString(date: Date) {
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${date.getFullYear()}-${month}-${day}`;
}

describe('MealPlanDashboardCard', () => {
  beforeEach(async () => {
    jest.mocked(router.push).mockClear();
    mockMealEntries = [];
    mockFontScale = 1;
    jest.useRealTimers();
    await i18n.changeLanguage('de');
  });

  afterEach(() => {
    jest.useRealTimers();
    jest.restoreAllMocks();
  });

  it('zeigt die Wochenstreifen-Illustration in der kleinen leeren Karte und öffnet den Plan', async () => {
    const user = userEvent.setup();
    const onLongPress = jest.fn();
    await renderCard('small', { onLongPress });

    expect(screen.getByTestId('meal-plan-weekly-strip')).toBeOnTheScreen();
    const card = screen.getByRole('button', { name: /Essensplan/ });
    await user.longPress(card);
    expect(onLongPress).toHaveBeenCalledTimes(1);
    await user.press(card);

    expect(router.push).toHaveBeenCalledWith('/meal-planner');
  });

  it('allows the small empty message to wrap beyond two lines', async () => {
    await renderCard('small');

    const emptyMessage = screen.getByText(i18n.t(getDailyMealPlanEmptyMessageKey(new Date())));
    expect(emptyMessage.props.numberOfLines).not.toBe(2);
  });

  it('uses the full card width for text when the system font is large', async () => {
    mockFontScale = font.reflowAtScale;
    await renderCard('large');

    const emptyMessage = screen.getByText(i18n.t(getDailyMealPlanEmptyMessageKey(new Date())));
    expect(emptyMessage.props.numberOfLines).toBeUndefined();
    expect(screen.getByRole('button', { name: /Essensplan/ })).toHaveStyle({
      flexDirection: 'column',
      alignItems: 'stretch',
    });
  });

  it('lets a long recipe title wrap in the small card at large system text', async () => {
    const now = new Date(2026, 9, 29, 10);
    const title = 'Kartoffelgratin mit geröstetem Gemüse';
    mockMealEntries = [
      {
        id: 'meal-lunch',
        entry_date: localDateString(now),
        meal_slot: 'lunch',
        recipe_title: title,
        recipe_cover_image_path: null,
        portions: 2,
      },
    ];
    mockFontScale = font.reflowAtScale;
    jest.useFakeTimers({ now });
    await renderCard('small');

    expect(screen.getAllByText(title).every((text) => text.props.numberOfLines === undefined)).toBe(
      true,
    );
  });

  it('zeigt das passende Tagesmotiv in der großen leeren Karte', async () => {
    jest.useFakeTimers({ now: new Date(2026, 0, 1, 12) });
    await renderCard('large');

    expect(screen.getByTestId('meal-plan-kitchen-note')).toBeOnTheScreen();
    expect(screen.getByTestId('meal-plan-kitchen-note-sheet')).toBeOnTheScreen();
  });

  it('zeigt die nächste Mahlzeit und rotiert bei mehreren anstehenden Gerichten', async () => {
    const today = new Date(2026, 9, 29, 10);
    const date = localDateString(today);
    mockMealEntries = [
      {
        id: 'meal-breakfast',
        entry_date: date,
        meal_slot: 'breakfast',
        recipe_title: 'Apfelpfannkuchen',
        recipe_cover_image_path: 'covers/apfelpfannkuchen.jpg',
        portions: 2,
      },
      {
        id: 'meal-lunch',
        entry_date: date,
        meal_slot: 'lunch',
        recipe_title: 'Linsensuppe',
        recipe_cover_image_path: null,
        portions: 4,
      },
    ];
    jest.useFakeTimers({ now: today });
    const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime });
    await renderCard('large');

    expect(screen.getAllByText('Apfelpfannkuchen')).toHaveLength(2);
    expect(screen.getByText('HEUTE GEPLANT')).toBeOnTheScreen();
    await act(async () => {
      jest.advanceTimersByTime(5000);
    });
    expect(screen.getAllByText('Linsensuppe')).toHaveLength(2);

    await user.press(screen.getByRole('button', { name: /Essensplan/ }));
    expect(router.push).toHaveBeenCalledWith('/meal-planner');
  });
});
