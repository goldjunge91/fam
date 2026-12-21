import React from 'react';
import { View } from 'react-native';
import { Gesture, GestureDetector, type TapGesture } from 'react-native-gesture-handler';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withRepeat,
  withSequence,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import { StyleSheet } from 'react-native-unistyles';
import { borderWidth, radius, space, withAlpha } from '@/components/theme/index';
import { useTheme } from '@/components/theme/ThemeProvider';
import { motion } from '@/constants/motion';
import { Txt } from '@/constants/ui';
import { light } from '@/lib/platform/haptics';
import type { Hotspot } from '../types';

interface BrochureHotspotProps {
  doubleTap: TapGesture;
  hotspot: Hotspot;
  onPress: (hotspot: Hotspot) => void;
  isActive: boolean;
  isVisible: boolean;
}

export function BrochureHotspot({
  hotspot,
  onPress,
  isActive,
  isVisible,
  doubleTap,
}: BrochureHotspotProps) {
  const { colors } = useTheme();
  const isLinkout = hotspot.kind === 'linkout';
  const scale = useSharedValue(1);
  const glow = useSharedValue(isLinkout ? 0.35 : 0.72);

  React.useEffect(() => {
    scale.value = withSpring(isActive ? 1.05 : 1, motion.spring.interactive);
    glow.value = isLinkout
      ? withRepeat(
          withSequence(
            withTiming(0.62, { duration: motion.attentionPulse }),
            withTiming(0.28, { duration: motion.attentionPulse }),
          ),
          -1,
          true,
        )
      : withDelay(
          motion.progress,
          withSequence(
            withTiming(1, { duration: motion.navigation }),
            withTiming(0.72, { duration: motion.progress }),
          ),
        );
  }, [glow, isActive, isLinkout, scale]);

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
  }));
  const auraStyle = useAnimatedStyle(() => ({
    opacity: isLinkout ? glow.value : 0,
    transform: [{ scale: 1 + glow.value * 0.35 }],
  }));

  if (!isVisible) return null;

  function activate() {
    void light();
    onPress(hotspot);
  }

  const singleTap = Gesture.Tap()
    .maxDistance(10)
    .requireExternalGestureToFail(doubleTap)
    .runOnJS(true)
    .onEnd((_event, success) => {
      if (success) activate();
    });

  return (
    <GestureDetector gesture={singleTap}>
      <Animated.View
        accessible
        accessibilityRole="button"
        accessibilityLabel={`${hotspot.title}${hotspot.discount ? `, ${hotspot.discount}` : ''}`}
        onAccessibilityTap={activate}
        accessibilityActions={[{ name: 'activate' }]}
        onAccessibilityAction={({ nativeEvent }) => {
          if (nativeEvent.actionName === 'activate') activate();
        }}
        style={[
          styles.hotspotContainer,
          {
            left: `${hotspot.x + hotspot.width / 2}%`,
            top: `${hotspot.y + hotspot.height / 2}%`,
            backgroundColor: isLinkout ? colors.accent : colors.onAccent,
            borderColor: isActive ? colors.accent : withAlpha(colors.onAccent, 0.86),
            zIndex: isActive ? 100 : 1,
          },
          animatedStyle,
        ]}>
        <Animated.View
          pointerEvents="none"
          style={[StyleSheet.absoluteFill, styles.aura, { borderColor: colors.accent }, auraStyle]}
        />
        {isActive && (
          <View
            style={[StyleSheet.absoluteFill, styles.activeBorder, { borderColor: colors.accent }]}
          />
        )}
        {isLinkout ? (
          <Txt variant="glyphSmall" tone="onAccent" weight="800" center>
            ↗
          </Txt>
        ) : null}
      </Animated.View>
    </GestureDetector>
  );
}

const styles = StyleSheet.create({
  hotspotContainer: {
    position: 'absolute',
    width: 18,
    height: 18,
    marginLeft: -space.md,
    marginTop: -space.md,
    borderRadius: radius.sm,
    borderWidth: borderWidth.base,
  },
  aura: {
    margin: -space.sm,
    borderRadius: radius.lg,
    borderWidth: 8,
  },
  activeBorder: {
    borderWidth: borderWidth.strong,
    borderRadius: radius.sm,
  },
});
