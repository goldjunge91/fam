import { Redirect } from 'expo-router';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';
import { KeyboardToolbar } from 'react-native-keyboard-controller';
import { StyleSheet } from 'react-native-unistyles';

import { Screen } from '@/components/layout/screen';
import { useTheme } from '@/components/theme/ThemeProvider';
import { FilterChipBar } from '@/components/ui/filter-chip-bar';
import { Badge, Txt } from '@/constants/ui';
import { useDevToolsAccess } from '@/hooks/use-dev-tools-access';
import { type ComponentCategory, ComponentsShowcase } from './showcase-components';
import { type FoundationCategory, FoundationsShowcase } from './showcase-foundations';
import { type ModalCategory, ModalsShowcase } from './showcase-modals';
import { type PatternCategory, PatternsShowcase } from './showcase-patterns';
import { type ReanimatedCategory, ReanimatedShowcase } from './showcase-reanimated';
import { ShadowsShowcase } from './showcase-shadows';

type ShowcaseCategory =
  | FoundationCategory
  | ComponentCategory
  | PatternCategory
  | ReanimatedCategory
  | ModalCategory
  | 'shadows';

const CATEGORIES = [
  'theme',
  'colors',
  'typography',
  'tokens',
  'shadows',
  'surfaces',
  'controls',
  'feedback',
  'screens',
  'hybrid',
  'accessibility',
  'reanimated',
  'modal-comparison',
] as const satisfies readonly ShowcaseCategory[];

const CATEGORY_LABEL_KEYS = {
  theme: 'settings.developer.designSystem.categoryTheme',
  colors: 'settings.developer.designSystem.categoryColors',
  typography: 'settings.developer.designSystem.categoryTypography',
  tokens: 'settings.developer.designSystem.categoryTokens',
  shadows: 'settings.developer.designSystem.categoryShadows',
  surfaces: 'settings.developer.designSystem.categorySurfaces',
  controls: 'settings.developer.designSystem.categoryControls',
  feedback: 'settings.developer.designSystem.categoryFeedback',
  screens: 'settings.developer.designSystem.categoryScreens',
  hybrid: 'settings.developer.designSystem.categoryHybrid',
  accessibility: 'settings.developer.designSystem.categoryAccessibility',
  reanimated: 'settings.developer.designSystem.categoryReanimated',
  'modal-comparison': 'settings.developer.designSystem.categoryModals',
} as const satisfies Record<ShowcaseCategory, string>;

const FOUNDATION_CATEGORIES: readonly ShowcaseCategory[] = [
  'theme',
  'colors',
  'typography',
  'tokens',
];

const COMPONENT_CATEGORIES: readonly ShowcaseCategory[] = ['surfaces', 'controls', 'feedback'];

const styles = StyleSheet.create((theme) => ({
  screenContent: {
    gap: theme.space.xl,
  },
  categoryRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: theme.space.sm,
  },
}));

function isFoundation(category: ShowcaseCategory): category is FoundationCategory {
  return FOUNDATION_CATEGORIES.includes(category);
}

function isComponent(category: ShowcaseCategory): category is ComponentCategory {
  return COMPONENT_CATEGORIES.includes(category);
}

export function DesignSystemScreen() {
  const hasAccess = useDevToolsAccess();
  const { t } = useTranslation();
  const [category, setCategory] = useState<ShowcaseCategory>('theme');
  const { mode } = useTheme();
  const categories = CATEGORIES.map((value) => ({
    value,
    label: t(CATEGORY_LABEL_KEYS[value]),
  }));
  const categoryIndex = CATEGORIES.indexOf(category) + 1;

  if (!hasAccess) {
    return <Redirect href="/settings" />;
  }

  return (
    <>
      <Screen
        title={t('settings.developer.designSystem.title')}
        subtitle={t('settings.developer.designSystem.subtitle')}
        back={{ label: t('settings.developer.title'), href: '/settings/dev' }}
        backStyle="icon"
        contentStyle={styles.screenContent}>
        <View style={styles.categoryRow}>
          <Txt variant="caption" tone="secondary">
            {t('settings.developer.designSystem.categoryPosition', {
              current: categoryIndex,
              total: CATEGORIES.length,
            })}
          </Txt>
          <Badge
            label={
              mode === 'dark'
                ? t('settings.developer.designSystem.dark')
                : t('settings.developer.designSystem.light')
            }
            tone="saved"
          />
        </View>

        <FilterChipBar
          label={t('settings.developer.designSystem.categoryLabel')}
          options={categories}
          selected={category}
          onSelect={setCategory}
        />

        {category === 'shadows' ? (
          <ShadowsShowcase />
        ) : category === 'modal-comparison' ? (
          <ModalsShowcase />
        ) : category === 'reanimated' ? (
          <ReanimatedShowcase />
        ) : isFoundation(category) ? (
          <FoundationsShowcase category={category} />
        ) : isComponent(category) ? (
          <ComponentsShowcase category={category} />
        ) : (
          <PatternsShowcase category={category} />
        )}
      </Screen>
      <KeyboardToolbar>
        <KeyboardToolbar.Done text={t('common.actions.done')} />
      </KeyboardToolbar>
    </>
  );
}
