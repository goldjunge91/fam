import { I18nextProvider } from 'react-i18next';
import { Component, createElement, type ComponentType, type ReactNode, useRef } from 'react';
import { PixelRatio, Platform, type ScrollViewProps, View } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import {
  describe,
  expect,
  it,
  mock,
  render,
  requireActual,
  waitFor,
} from 'react-native-harness';
import { screen, userEvent } from '@react-native-harness/ui';

import { ThemeProvider } from '@/components/theme/ThemeProvider';
import { font } from '@/components/theme/index';
import { i18n } from '@/i18n';
import type { MealPlanEntry } from '@/features/meal-planner/use-meal-plans';

const VIEWPORT_WIDTH = 320;
const DIARY_SCROLL_OFFSET = 250;
const LONG_FOOD_NAME = 'Kichererbsen mit gebratenem Gemüse und gerösteten Sonnenblumenkernen';
const LONG_RECIPE_TITLE = 'Kartoffelauflauf mit Spinat und gerösteten Pinienkernen';
const routerPushes: unknown[] = [];

mock('expo-router', () => ({
  router: { push: (target: unknown) => routerPushes.push(target), back: () => undefined },
}));
mock('@/features/auth/session-provider', () => ({
  useSession: () => ({ session: { user: { id: 'typography-test-user' } } }),
}));
mock('@/features/profile/api', () => ({
  useProfile: () => ({
    data: { tracking_day_start_time: '00:00', tracking_method: 'standard' },
    isLoading: false,
  }),
}));
mock('@/features/settings/module-preferences', () => ({
  useModulePreferences: () => ({ data: { glp1: false, fasting: false }, isLoading: false }),
}));
mock('@/features/calorie-tracking/api', () => ({
  useCurrentGoal: () => ({ data: { daily_kcal: 2000, protein_g: 150, carbs_g: 200, fat_g: 67 } }),
  useFoodEntries: () => ({
    data: [
      {
        id: 'food-1',
        meal_type: 'breakfast',
        name: LONG_FOOD_NAME,
        quantity: 250,
        unit: 'g',
        kcal: 390,
        protein_g: 18,
        carbs_g: 42,
        fat_g: 12,
      },
    ],
    isLoading: false,
  }),
  useFoodEntriesForDateRange: () => ({ data: [] }),
}));
mock('@/features/navigation/navigation-chrome-provider', () => ({
  useNavigationChrome: () => ({ openDrawer: () => undefined, openProfile: () => undefined }),
}));
mock('@/features/navigation/use-profile-initials', () => ({
  useProfileInitials: () => 'TT',
  useProfileAvatar: () => ({ initials: 'TT', avatarUrl: null }),
}));

// Der Harness bietet keine Wischgeste. Dieser Startoffset bildet das Erreichen des Eintrags nach dem Scrollen ab.
mock('react-native/Libraries/Components/ScrollView/ScrollView', () => {
  const nativeScrollView = requireActual<{
    default: ComponentType<ScrollViewProps>;
  }>('react-native/Libraries/Components/ScrollView/ScrollView');
  return {
    ...nativeScrollView,
    default: (props: ScrollViewProps) =>
      createElement(nativeScrollView.default, {
        ...props,
        contentOffset:
          props.testID === 'diary-scroll-view'
            ? { x: 0, y: DIARY_SCROLL_OFFSET }
            : props.contentOffset,
      }),
  };
});

// Text layout needs native views, but no animation worklets.
mock('react-native-reanimated', () => ({
  __esModule: true,
  default: { View, createAnimatedComponent: (component: unknown) => component },
  Easing: {
    cubic: (value: number) => value,
    ease: (value: number) => value,
    elastic: (_factor: number) => (value: number) => value,
    in: (easing: (value: number) => number) => easing,
    inOut: (easing: (value: number) => number) => easing,
    linear: (value: number) => value,
    out: (easing: (value: number) => number) => easing,
    quad: (value: number) => value,
    sin: (value: number) => value,
  },
  useAnimatedStyle: (updater: () => object) => updater(),
  useReducedMotion: () => true,
  useSharedValue: (value: unknown) => useRef({ value }).current,
  withSpring: (value: unknown) => value,
  withTiming: (value: unknown) => value,
}));

const { DiaryScreen } =
  require('@/features/calorie-tracking/diary-screen') as typeof import('@/features/calorie-tracking/diary-screen');
const { WeekGrid } =
  require('@/features/meal-planner/components/week-grid') as typeof import('@/features/meal-planner/components/week-grid');

function Providers({ children }: { children: ReactNode }) {
  return (
    <SafeAreaProvider
      initialMetrics={{
        frame: { x: 0, y: 0, width: VIEWPORT_WIDTH, height: 812 },
        insets: { top: 0, left: 0, right: 0, bottom: 0 },
      }}>
      <I18nextProvider i18n={i18n}>
        <ThemeProvider>{children}</ThemeProvider>
      </I18nextProvider>
    </SafeAreaProvider>
  );
}

class FixtureErrorBoundary extends Component<
  { children: ReactNode; onError: (error: Error) => void },
  { error: Error | null }
> {
  state = { error: null };

  static getDerivedStateFromError(error: Error) {
    return { error };
  }

  componentDidCatch(error: Error) {
    this.props.onError(error);
  }

  render() {
    return this.state.error ? null : this.props.children;
  }
}

function screenshotHeightInPoints(png: Uint8Array): number {
  // PNG stores its image height in the IHDR header at byte offset 20.
  const image = new DataView(png.buffer, png.byteOffset, png.byteLength);
  return image.getUint32(20, false) / PixelRatio.get();
}

async function renderAt320(children: ReactNode) {
  await i18n.changeLanguage('de');
  let layoutWidth: number | null = null;
  let renderError: Error | null = null;
  await render(
    <View
      collapsable={false}
      onLayout={(event) => {
        layoutWidth = event.nativeEvent.layout.width;
      }}
      style={{ width: VIEWPORT_WIDTH, flex: 1 }}>
      <FixtureErrorBoundary
        onError={(error) => {
          renderError = error;
        }}>
        <Providers>{children}</Providers>
      </FixtureErrorBoundary>
    </View>,
  );
  if (renderError) throw renderError;
  await waitFor(() => expect(layoutWidth).toBe(VIEWPORT_WIDTH));
}

describe('320-point native text layout', () => {
  it('wraps the diary food name and opens its editor after scrolling', async () => {
    expect(Platform.OS).toBe('ios');
    routerPushes.length = 0;
    await renderAt320(<DiaryScreen />);

    const name = await screen.findByAccessibilityLabel(LONG_FOOD_NAME);
    const image = await screen.screenshot(name);
    expect(image).not.toBeNull();
    if (!image) throw new Error('Das Tagebuch-Textbild fehlt.');
    expect(screenshotHeightInPoints(image.data)).toBeGreaterThan(font.lineHeights.body);
    const editAction = await screen.findByAccessibilityLabel(`${LONG_FOOD_NAME} bearbeiten`);
    expect(editAction).toBeDefined();
    await userEvent.press(editAction);
    await waitFor(() =>
      expect(routerPushes).toContainEqual(
        expect.objectContaining({
          pathname: '/add-food-entry',
          params: expect.objectContaining({ mealType: 'breakfast', entryId: 'food-1' }),
        }),
      ),
    );
  });

  it('wraps the week recipe title and keeps both cell actions reachable', async () => {
    expect(Platform.OS).toBe('ios');
    let tappedEntry = 0;
    let tappedEmptyCell = 0;
    const entry: MealPlanEntry = {
      id: 'entry-1',
      meal_plan_id: 'plan-1',
      household_id: 'household-1',
      recipe_id: 'recipe-1',
      entry_date: '2026-08-17',
      meal_slot: 'breakfast',
      servings_mode: 'portions',
      portions: 4,
      people_count: null,
      recipe_title: LONG_RECIPE_TITLE,
      recipe_cover_image_path: null,
    };
    await renderAt320(
      <WeekGrid
        dates={['2026-08-17']}
        entries={[entry]}
        onTapEntry={() => {
          tappedEntry += 1;
        }}
        onTapEmptyCell={() => {
          tappedEmptyCell += 1;
        }}
      />,
    );

    const title = await screen.findByAccessibilityLabel(LONG_RECIPE_TITLE);
    const image = await screen.screenshot(title);
    expect(image).not.toBeNull();
    if (!image) throw new Error('Das Wochenplan-Textbild fehlt.');
    expect(screenshotHeightInPoints(image.data)).toBeGreaterThan(font.lineHeights.body);
    await userEvent.press(
      await screen.findByAccessibilityLabel(`${LONG_RECIPE_TITLE}, 4 Portionen`),
    );
    await userEvent.press(
      await screen.findByAccessibilityLabel('Frühstück am Montag, Gericht hinzufügen'),
    );
    expect(tappedEntry).toBe(1);
    expect(tappedEmptyCell).toBe(1);
  });
});
