import type { ReactNode } from 'react';
import {
  type AccessibilityRole,
  type StyleProp,
  useWindowDimensions,
  type ViewStyle,
} from 'react-native';
import { StyleSheet } from 'react-native-unistyles';

import { dashboardCardSizes, font } from '@/components/theme';
import { GlassCard } from '@/components/ui/glass-card';
import { uiShadowStyles } from '@/constants/ui-shadow';
import type { CardSize } from '@/features/dashboard/registry';

type DashboardCardShellProps = {
  size: CardSize;
  onPress?: () => void;
  onLongPress?: () => void;
  disabled?: boolean;
  accessibilityRole?: AccessibilityRole;
  accessibilityLabel: string;
  style?: StyleProp<ViewStyle>;
  children: ReactNode;
};

/** Gemeinsame sichtbare und interaktive Hülle für jedes Dashboard-Widget. */
export function DashboardCardShell({
  size,
  onPress,
  onLongPress,
  disabled = false,
  accessibilityRole,
  accessibilityLabel,
  style,
  children,
}: DashboardCardShellProps) {
  const { fontScale } = useWindowDimensions();
  const useFlexibleHeight = fontScale >= font.reflowAtScale;
  const sizeStyle = useFlexibleHeight
    ? {
        outer: styles.largeText,
        content: size === 'small' ? styles.smallLargeTextContent : styles.largeLargeTextContent,
      }
    : size === 'small'
      ? { outer: styles.small, content: styles.smallContent }
      : { outer: styles.large, content: styles.largeContent };

  return (
    <GlassCard
      onPress={onPress}
      onLongPress={onLongPress}
      disabled={disabled}
      accessibilityRole={accessibilityRole}
      accessibilityLabel={accessibilityLabel}
      tinted
      glassStyle={[styles.card, sizeStyle.content, style]}
      fallbackStyle={[styles.card, sizeStyle.outer, sizeStyle.content, style]}
      outerStyle={[styles.outer, sizeStyle.outer, uiShadowStyles.dashboardCard]}>
      {children}
    </GlassCard>
  );
}

const styles = StyleSheet.create({
  outer: {
    width: '100%',
    overflow: 'visible',
    borderWidth: 0,
  },
  card: {
    width: '100%',
    borderCurve: 'continuous',
    overflow: 'hidden',
  },
  small: {
    height: dashboardCardSizes.small.height,
  },
  smallContent: {
    padding: dashboardCardSizes.small.padding,
  },
  large: {
    height: dashboardCardSizes.large.height,
  },
  largeContent: {
    padding: dashboardCardSizes.large.padding,
  },
  largeText: {
    minHeight: dashboardCardSizes.large.height,
  },
  smallLargeTextContent: {
    flex: 0,
    minHeight: dashboardCardSizes.large.height,
    padding: dashboardCardSizes.small.padding,
  },
  largeLargeTextContent: {
    flex: 0,
    minHeight: dashboardCardSizes.large.height,
    padding: dashboardCardSizes.large.padding,
  },
});
