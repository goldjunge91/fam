import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { createElement, type ReactNode, useRef } from 'react';
import { Platform, Text, View } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { I18nextProvider } from 'react-i18next';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { UnistylesRuntime } from 'react-native-unistyles';
import { beforeEach, describe, expect, it, mock, render } from 'react-native-harness';
import { screen, userEvent } from '@react-native-harness/ui';

import { ThemeProvider } from '@/components/theme/ThemeProvider';
import type { CatalogDetail } from '@/features/recipes/catalog/use-recipe-catalog';
import { i18n } from '@/i18n';

const routeCalls: Array<{ action: 'push' | 'replace'; target: unknown }> = [];

const catalogDetail: CatalogDetail = {
  recipe: {
    id: 'catalog-1',
    external_id: 'template:catalog-1',
    slug: 'ofen-gemuese',
    title: 'Ofengemüse',
    instructions: 'Alles würzen und backen.',
    cook_time_minutes: 25,
    difficulty: 'easy',
    dish_types: ['dinner'],
    dietary_tags: ['vegetarian'],
    hashtags: [],
    default_servings: 2,
    status: 'published',
    sort_order: 1,
    source_url: null,
    cover_image_path: null,
  },
  components: [],
  items: [],
  steps: Array.from({ length: 10 }, (_, index) => ({
    id: `step-${index + 1}`,
    recipe_id: 'catalog-1',
    position: index,
    text: `Schritt ${index + 1}: Gemüse sorgfältig vorbereiten und würzen.`,
    timer_minutes: null,
  })),
  stepIngredients: [],
  images: [],
  stepImages: [],
  productsById: new Map(),
  nutrition: { grams: 0, kcal: 0, protein_g: 0, carbs_g: 0, fat_g: 0 },
};

mock('expo-router', () => ({
  router: {
    push: (target: unknown) => routeCalls.push({ action: 'push', target }),
    replace: (target: unknown) => routeCalls.push({ action: 'replace', target }),
    back: () => undefined,
  },
  useLocalSearchParams: () => ({ slug: 'ofen-gemuese' }),
}));

mock('expo-image', () => ({
  Image: ({ accessibilityLabel }: { accessibilityLabel?: string }) =>
    createElement(Text, { accessibilityLabel }, 'Rezeptbild'),
}));

mock('@/components/ui/sync-status-banner', () => ({
  useSyncBannerVisible: () => false,
}));

mock('@/features/auth/session-provider', () => ({
  useSession: () => ({ session: { user: { id: 'user-1' } } }),
}));

mock('@/features/household/active-household-provider', () => ({
  useActiveHousehold: () => ({ activeHouseholdId: 'household-1' }),
}));

mock('@/features/navigation/navigation-chrome-provider', () => ({
  useNavigationChrome: () => ({ openProfile: () => undefined }),
}));

mock('@/features/navigation/use-profile-initials', () => ({
  useProfileAvatar: () => ({ initials: 'TT', avatarUrl: null }),
}));

mock('@/features/recipes/components/recipe-detail-primitives', () => ({
  HeartGlyph: () => createElement(Text, null, 'Favorit'),
  HeroArtwork: ({ title }: { title: string }) => createElement(Text, null, title),
}));

mock('@/features/recipes/domain/recipe-favorites', () => ({
  useRecipeFavorites: () => ({ isFavorite: () => false, toggleFavorite: () => undefined }),
}));

mock('@/features/recipes/catalog/use-recipe-catalog', () => ({
  useCatalogRecipe: () => ({ data: catalogDetail, isLoading: false }),
  useCatalogImageUrl: () => ({ data: null }),
  useCopyCatalogRecipeMutation: () => ({
    mutateAsync: async () => ({ id: 'copied-recipe' }),
    isPending: false,
  }),
}));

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

const { RecipeCatalogDetailScreen } =
  require('@/features/recipes/catalog/recipe-catalog-detail-screen') as typeof import('@/features/recipes/catalog/recipe-catalog-detail-screen');

function Providers({ children }: { children: ReactNode }) {
  const queryClient = new QueryClient({
    defaultOptions: {
      queries: { retry: false, gcTime: Number.POSITIVE_INFINITY },
      mutations: { retry: false, gcTime: Number.POSITIVE_INFINITY },
    },
  });

  return (
    <SafeAreaProvider>
      <GestureHandlerRootView style={{ flex: 1 }}>
        <I18nextProvider i18n={i18n}>
          <ThemeProvider>
            <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
          </ThemeProvider>
        </I18nextProvider>
      </GestureHandlerRootView>
    </SafeAreaProvider>
  );
}

describe('large-text recipe catalog footer reachability', () => {
  beforeEach(async () => {
    expect(Platform.OS).toBe('ios');
    expect(UnistylesRuntime.contentSizeCategory).toBe('accessibilityLarge');
    routeCalls.length = 0;
    await i18n.changeLanguage('de');
  });

  it('keeps the cooking action tappable at the bottom of the recipe detail', async () => {
    await render(<RecipeCatalogDetailScreen />, { wrapper: Providers });

    await userEvent.press(await screen.findByAccessibilityLabel('Kochmodus starten'));

    expect(routeCalls).toContainEqual({
      action: 'push',
      target: { pathname: '/recipe/cook', params: { slug: 'ofen-gemuese' } },
    });
  });

  it('keeps the archive action tappable at the bottom of the recipe detail', async () => {
    await render(<RecipeCatalogDetailScreen />, { wrapper: Providers });

    await userEvent.press(await screen.findByAccessibilityLabel('In meine Rezepte übernehmen'));

    expect(routeCalls).toContainEqual({
      action: 'replace',
      target: { pathname: '/recipe/[id]', params: { id: 'copied-recipe' } },
    });
  });
});
