import { Feather } from '@expo/vector-icons';
import type React from 'react';
import type { StyleProp, ViewProps, ViewStyle } from 'react-native';
import { View } from 'react-native';
import { StyleSheet } from 'react-native-unistyles';
import { type AccentKey, radius, space } from '@/components/theme/index';
import { useTheme } from '@/components/theme/ThemeProvider';
import { Txt } from '@/constants/txt';

const surfaceStyles = StyleSheet.create((theme) => ({
  page: { backgroundColor: theme.background },
  surface: { backgroundColor: theme.backgroundElement },
  soft: { backgroundColor: theme.backgroundSoft },
  accent: { backgroundColor: theme.accent },
}));

const dividerStyles = StyleSheet.create((theme) => ({
  root: { height: 1, backgroundColor: theme.border },
}));

const cardStyles = StyleSheet.create((theme) => ({
  base: {
    backgroundColor: theme.backgroundElement,
    borderRadius: radius.lg,
    borderCurve: 'continuous',
    borderWidth: theme.borderWidth.base,
    borderColor: theme.border,
  },
  soft: { backgroundColor: theme.backgroundSoft },
  padded: { padding: space.lg },
}));

type SurfaceTone = 'page' | 'surface' | 'soft' | 'accent';

/** A semantic themed container. */
export function Surface({
  tone = 'page',
  style,
  children,
  ...rest
}: ViewProps & {
  tone?: SurfaceTone;
}) {
  return (
    <View {...rest} style={[surfaceStyles[tone], style]}>
      {children}
    </View>
  );
}

export function Divider({ style }: { style?: StyleProp<ViewStyle> }) {
  return <View style={[dividerStyles.root, style]} />;
}

export function Card({
  style,
  padded = true,
  soft = false,
  children,
  ...rest
}: Omit<ViewProps, 'style'> & {
  padded?: boolean;
  soft?: boolean;
  style?: StyleProp<ViewStyle>;
}) {
  return (
    <View
      {...rest}
      style={[cardStyles.base, soft && cardStyles.soft, padded && cardStyles.padded, style]}>
      {children}
    </View>
  );
}

type FeatherName = React.ComponentProps<typeof Feather>['name'];

export function Badge({
  label,
  tone = 'pantry',
  icon,
  solid = false,
}: {
  label: string;
  tone?: AccentKey;
  icon?: FeatherName;
  solid?: boolean;
}) {
  const { accent, colors } = useTheme();
  const a = accent[tone];
  return (
    <View
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        gap: space.md,
        backgroundColor: solid ? a.main : a.tint,
        paddingHorizontal: space.md,
        paddingVertical: space.md,
        borderRadius: radius.pill,
      }}>
      {icon ? <Feather name={icon} size={12} color={solid ? a.on : colors.text} /> : null}
      <Txt variant="caption" color={solid ? a.on : colors.text} weight="700">
        {label}
      </Txt>
    </View>
  );
}
