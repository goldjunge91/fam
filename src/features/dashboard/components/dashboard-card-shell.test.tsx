import { fireEvent, render, screen } from '@testing-library/react-native';
import type { ReactNode } from 'react';
import type { AccessibilityRole, StyleProp, ViewStyle } from 'react-native';
import { Pressable } from 'react-native';

import { borderWidth, colorsLight, dashboardCardSizes, font, withAlpha } from '@/components/theme';

import { DashboardCardShell } from './dashboard-card-shell';

let mockFontScale = 1;

jest.mock('react-native/Libraries/Utilities/useWindowDimensions', () => ({
  __esModule: true,
  default: () => ({ width: 390, height: 844, scale: 1, fontScale: mockFontScale }),
}));

type MockGlassCardProps = {
  children: ReactNode;
  glassStyle: StyleProp<ViewStyle>;
  outerStyle?: StyleProp<ViewStyle>;
  tinted?: boolean;
  onPress?: () => void;
  onLongPress?: () => void;
  disabled?: boolean;
  accessibilityRole?: AccessibilityRole;
  accessibilityLabel?: string;
};

jest.mock('@/components/ui/glass-card', () => {
  const React = require('react');
  const { Pressable: NativePressable } = require('react-native');

  return {
    GlassCard: ({
      children,
      glassStyle,
      outerStyle,
      tinted,
      onPress,
      onLongPress,
      disabled,
      accessibilityRole,
      accessibilityLabel,
    }: MockGlassCardProps) =>
      React.createElement(
        NativePressable,
        {
          testID: 'dashboard-card-shell',
          style: [
            outerStyle,
            glassStyle,
            tinted
              ? {
                  backgroundColor: require('@/components/theme').withAlpha(
                    require('@/components/theme').colorsLight.accent,
                    0.08,
                  ),
                }
              : undefined,
          ],
          onPress,
          onLongPress,
          disabled,
          accessibilityRole,
          accessibilityLabel,
        },
        children,
      ),
  };
});

describe('DashboardCardShell', () => {
  beforeEach(() => {
    mockFontScale = 1;
  });

  it.each([
    ['small', dashboardCardSizes.small.height],
    ['large', dashboardCardSizes.large.height],
  ] as const)('setzt die feste %s-Widgetgröße aus dem zentralen Token', async (size, height) => {
    await render(
      <DashboardCardShell size={size} accessibilityLabel={`${size} widget`} onLongPress={jest.fn()}>
        <Pressable />
      </DashboardCardShell>,
    );

    expect(screen.getByTestId('dashboard-card-shell')).toHaveStyle({
      height,
      padding: dashboardCardSizes[size].padding,
      overflow: 'hidden',
      borderWidth: borderWidth.base,
      borderColor: colorsLight.border,
      backgroundColor: withAlpha(colorsLight.accent, 0.08),
    });
  });

  it('lets dashboard cards grow when the system text needs more space', async () => {
    mockFontScale = font.reflowAtScale;

    await render(
      <DashboardCardShell size="small" accessibilityLabel="Widget">
        <Pressable />
      </DashboardCardShell>,
    );

    const card = screen.getByTestId('dashboard-card-shell');
    expect(card).toHaveStyle({ minHeight: dashboardCardSizes.large.height });
    expect(card).not.toHaveStyle({ height: dashboardCardSizes.small.height });
  });

  it('behält Dashboard-Rahmen und Tönung ohne Schattenauswahl', async () => {
    await render(
      <DashboardCardShell size="small" accessibilityLabel="Widget">
        <Pressable />
      </DashboardCardShell>,
    );

    const card = screen.getByTestId('dashboard-card-shell');
    expect(card).toHaveStyle({
      borderColor: colorsLight.border,
      borderWidth: borderWidth.base,
      backgroundColor: withAlpha(colorsLight.accent, 0.08),
    });
  });

  it('reicht die Interaktion an die gemeinsame Card-Basis weiter', async () => {
    const onPress = jest.fn();
    const onLongPress = jest.fn();

    await render(
      <DashboardCardShell
        size="small"
        accessibilityLabel="Widget"
        onPress={onPress}
        onLongPress={onLongPress}>
        <Pressable />
      </DashboardCardShell>,
    );

    const card = screen.getByTestId('dashboard-card-shell');
    await fireEvent.press(card);
    await fireEvent(card, 'longPress');

    expect(onPress).toHaveBeenCalledTimes(1);
    expect(onLongPress).toHaveBeenCalledTimes(1);
  });
});
