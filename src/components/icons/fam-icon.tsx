import { Image } from 'expo-image';
import { View } from 'react-native';
import Svg, { Circle, Path } from 'react-native-svg';
import { StyleSheet } from 'react-native-unistyles';

import { space } from '@/components/theme/index';

const styles = StyleSheet.create({
  menu: {
    width: 26,
    height: 26,
    alignItems: 'center',
    justifyContent: 'center',
    gap: space.md,
  },
  menuLine: {
    width: 17,
    height: 2,
  },
  plus: {
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  plusHorizontal: {
    height: 2,
    position: 'absolute',
  },
  plusVertical: {
    width: 2,
    position: 'absolute',
  },
});

const ICONS = {
  overview: require('@/assets/images/figma/nav-overview.svg'),
  fridge: require('@/assets/images/figma/nav-fridge.svg'),
  shopping: require('@/assets/images/figma/nav-shopping.svg'),
  recipes: require('@/assets/images/figma/nav-recipes.svg'),
  assistant: require('@/assets/images/figma/nav-assistant.svg'),
  mealPlan: require('@/assets/images/figma/nav-meal-plan.svg'),
  diary: require('@/assets/images/figma/nav-diary.svg'),
  goals: require('@/assets/images/figma/nav-goals.svg'),
  settings: require('@/assets/images/figma/nav-settings.svg'),
  profile: require('@/assets/images/figma/profile-person.svg'),
  household: require('@/assets/images/figma/profile-house.svg'),
  members: require('@/assets/images/figma/profile-members.svg'),
  premium: require('@/assets/images/figma/profile-premium.svg'),
  chevron: require('@/assets/images/figma/chevron.svg'),
  arrow: require('@/assets/images/figma/arrow.svg'),
  camera: require('@/assets/images/figma/camera-1.svg'),
  receipt: require('@/assets/images/figma/receipt.svg'),
} as const;

export type FamIconName = keyof typeof ICONS;

export function FamIcon({
  name,
  size,
  color,
}: {
  name: FamIconName;
  size: number;
  color?: string;
}) {
  return (
    <Image
      source={ICONS[name]}
      contentFit="contain"
      tintColor={color}
      style={{ width: size, height: size }}
    />
  );
}

export function MenuIcon({ color }: { size?: number; color?: string }) {
  return (
    <View style={styles.menu}>
      <Image
        source={require('@/assets/images/figma/menu-line.svg')}
        contentFit="fill"
        tintColor={color}
        style={styles.menuLine}
      />
      <Image
        source={require('@/assets/images/figma/menu-line.svg')}
        contentFit="fill"
        tintColor={color}
        style={styles.menuLine}
      />
      <Image
        source={require('@/assets/images/figma/menu-line.svg')}
        contentFit="fill"
        tintColor={color}
        style={styles.menuLine}
      />
    </View>
  );
}

export function PlusIcon({ size = 28, color }: { size?: number; color?: string }) {
  const lineLength = Math.round(size * (16 / 28));

  return (
    <View style={[styles.plus, { width: size, height: size }]}>
      <Image
        source={require('@/assets/images/figma/plus-horizontal.svg')}
        contentFit="fill"
        tintColor={color}
        style={[styles.plusHorizontal, { width: lineLength }]}
      />
      <Image
        source={require('@/assets/images/figma/plus-vertical.svg')}
        contentFit="fill"
        tintColor={color}
        style={[styles.plusVertical, { height: lineLength }]}
      />
    </View>
  );
}

export function SearchIcon({ size = space.xl, color }: { size?: number; color?: string }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Circle cx={10.5} cy={10.5} r={6.5} stroke={color} strokeWidth={2} />
      <Path d="m15.5 15.5 5 5" stroke={color} strokeWidth={2} strokeLinecap="round" />
    </Svg>
  );
}

export function HistoryIcon({ size = space.xl, color }: { size?: number; color?: string }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Path
        d="M12 7.5v5l3 1.8"
        stroke={color}
        strokeWidth={1.8}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <Path
        d="M19.2 8.3A8.5 8.5 0 1 0 20 12"
        stroke={color}
        strokeWidth={1.8}
        strokeLinecap="round"
      />
      <Path
        d="M16.8 5.2h3.4v3.4"
        stroke={color}
        strokeWidth={1.8}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </Svg>
  );
}

export function FilterIcon({ size = space.xl, color }: { size?: number; color?: string }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Path d="M4 7h16M7 12h10M10 17h4" stroke={color} strokeWidth={2} strokeLinecap="round" />
    </Svg>
  );
}

export function FavoriteHeartIcon({
  size = space.lg,
  color,
  filled = false,
}: {
  size?: number;
  color?: string;
  filled?: boolean;
}) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Path
        d="M12 20.5s-7-4.5-9.2-8.7C1.1 8.5 2.9 4.5 6.8 4.5c2.2 0 3.9 1.2 5.2 2.9 1.3-1.7 3-2.9 5.2-2.9 3.9 0 5.7 4 4 7.3C19 16 12 20.5 12 20.5Z"
        fill={filled ? color : 'none'}
        stroke={color}
        strokeWidth={2}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </Svg>
  );
}
