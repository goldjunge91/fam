import { I18nextProvider } from 'react-i18next';
import { createElement, type ComponentProps, type ReactNode } from 'react';
import { Platform, View } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { describe, expect, it, mock, render, requireActual, waitFor } from 'react-native-harness';
import { screen, userEvent } from '@react-native-harness/ui';

import { ThemeProvider } from '@/components/theme/ThemeProvider';
import { font } from '@/components/theme/index';
import { i18n } from '@/i18n';
import type { MealPlanEntry } from '@/features/meal-planner/use-meal-plans';

const VIEWPORT_WIDTH = 320;
const LONG_FOOD_NAME = 'Kichererbsen mit gebratenem Gemüse und gerösteten Sonnenblumenkernen';
const LONG_RECIPE_TITLE = 'Kartoffelauflauf mit Spinat und gerösteten Pinienkernen';
const textHeights = new Map<string, number>();
const routerPushes: unknown[] = [];

mock('expo-router', () => ({ router: { push: (target: unknown) => routerPushes.push(target), back: () => undefined } }));
mock('@/constants/ui', () => {
  const ui = requireActual<typeof import('@/constants/ui')>('@/constants/ui');
  return {
    ...ui,
    Txt: ({ children, onLayout, ...props }: ComponentProps<typeof ui.Txt>) =>
      createElement(
        ui.Txt,
        {
          ...props,
          onLayout: (event: Parameters<NonNullable<typeof onLayout>>[0]) => {
            if (typeof children === 'string') {
              textHeights.set(children, event.nativeEvent.layout.height);
            }
            onLayout?.(event);
          },
        },
        children,
      ),
  };
});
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
    data: [{
      id: 'food-1', meal_type: 'breakfast', name: LONG_FOOD_NAME,
      quantity: 250, unit: 'g', kcal: 390, protein_g: 18, carbs_g: 42, fat_g: 12,
    }],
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
const { DiaryScreen } = require('@/features/calorie-tracking/diary-screen') as typeof import('@/features/calorie-tracking/diary-screen');
const { WeekGrid } = require('@/features/meal-planner/components/week-grid') as typeof import('@/features/meal-planner/components/week-grid');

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

async function renderAt320(children: ReactNode) {
  await i18n.changeLanguage('de');
  await render(
    <View testID="typography-320-viewport" style={{ width: VIEWPORT_WIDTH, flex: 1 }}>
      {children}
    </View>,
    { wrapper: Providers },
  );
  const viewport = await screen.findByTestId('typography-320-viewport');
  const image = await screen.screenshot(viewport);
  expect(image?.width).toBe(VIEWPORT_WIDTH);
}

describe('320-point native text layout', () => {
  it('wraps the diary food name and keeps its edit action reachable', async () => {
    expect(Platform.OS).toBe('ios');
    textHeights.clear();
    routerPushes.length = 0;
    await renderAt320(<DiaryScreen />);

    await screen.findByAccessibilityLabel(LONG_FOOD_NAME);
    await waitFor(() => expect(textHeights.get(LONG_FOOD_NAME)).toBeGreaterThan(font.lineHeights.body));
    await userEvent.press(await screen.findByAccessibilityLabel(`${LONG_FOOD_NAME} bearbeiten`));
    expect(routerPushes.length).toBe(1);
  });

  it('wraps the week recipe title and keeps both cell actions reachable', async () => {
    expect(Platform.OS).toBe('ios');
    textHeights.clear();
    let tappedEntry = 0;
    let tappedEmptyCell = 0;
    const entry: MealPlanEntry = {
      id: 'entry-1', meal_plan_id: 'plan-1', household_id: 'household-1',
      recipe_id: 'recipe-1', entry_date: '2026-08-17', meal_slot: 'breakfast',
      servings_mode: 'portions', portions: 4, people_count: null,
      recipe_title: LONG_RECIPE_TITLE, recipe_cover_image_path: null,
    };
    await renderAt320(
      <WeekGrid
        dates={['2026-08-17']}
        entries={[entry]}
        onTapEntry={() => { tappedEntry += 1; }}
        onTapEmptyCell={() => { tappedEmptyCell += 1; }}
      />,
    );

    await screen.findByAccessibilityLabel(LONG_RECIPE_TITLE);
    await waitFor(() => expect(textHeights.get(LONG_RECIPE_TITLE)).toBeGreaterThan(font.lineHeights.body));
    await userEvent.press(await screen.findByAccessibilityLabel(`${LONG_RECIPE_TITLE}, 4 Portionen`));
    await userEvent.press(await screen.findByAccessibilityLabel('Frühstück am Montag, Gericht hinzufügen'));
    expect(tappedEntry).toBe(1);
    expect(tappedEmptyCell).toBe(1);
  });
});
