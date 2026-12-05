import { type ReactNode, useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ScrollView, View } from 'react-native';
import Animated, {
  cancelAnimation,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withRepeat,
  withTiming,
} from 'react-native-reanimated';
import { StyleSheet } from 'react-native-unistyles';
import { borderWidth, radius, space } from '@/components/theme/index';
import { motion } from '@/constants/motion';
import { MIN_TOUCH_SIZE, Txt } from '@/constants/ui';

type BrochuresLoadingSkeletonProps = {
  postalCode: string;
  isScanPending: boolean;
  postalCodeControl: ReactNode;
};

const SKELETON_MARKET_ROWS = [
  { key: 'primary-market', showGroupTitle: true, showCardMeta: true },
  { key: 'secondary-market', showGroupTitle: false, showCardMeta: false },
] as const;

const SKELETON_CARDS = [0, 1] as const;

/**
 * Zeigt beim Laden oder aktiven Erstscan eine kompakte Fortschrittsleiste
 * über einem 1:1-Strukturskelett der Prospekte-Übersicht.
 */
export function BrochuresLoadingSkeleton({
  postalCode,
  isScanPending,
  postalCodeControl,
}: BrochuresLoadingSkeletonProps) {
  const { t } = useTranslation();
  const reducedMotion = useReducedMotion();
  const [trackWidth, setTrackWidth] = useState(0);
  const pulse = useSharedValue(1);
  const progress = useSharedValue(0);

  useEffect(() => {
    if (reducedMotion) {
      cancelAnimation(pulse);
      pulse.value = 1;
      return;
    }

    pulse.value = withRepeat(
      withTiming(0.48, {
        duration: motion.attentionPulse,
        easing: motion.easing.standard,
      }),
      -1,
      true,
    );

    return () => cancelAnimation(pulse);
  }, [pulse, reducedMotion]);

  useEffect(() => {
    if (reducedMotion || trackWidth <= 0) {
      cancelAnimation(progress);
      progress.value = 0;
      return;
    }

    progress.value = 0;
    progress.value = withRepeat(
      withTiming(1, {
        duration: motion.progressIndeterminate,
        easing: motion.easing.standard,
      }),
      -1,
      false,
    );

    return () => cancelAnimation(progress);
  }, [progress, reducedMotion, trackWidth]);

  const pulseStyle = useAnimatedStyle(() => ({
    opacity: pulse.value,
  }));

  const runnerWidth =
    trackWidth > 0 ? Math.min(trackWidth, Math.max(48, Math.round(trackWidth * 0.4))) : 0;
  const runnerStyle = useAnimatedStyle(() => {
    if (reducedMotion || trackWidth <= 0) {
      return {
        transform: [{ translateX: 0 }],
      };
    }

    return {
      transform: [{ translateX: -runnerWidth + progress.value * (trackWidth + runnerWidth) }],
    };
  });

  const statusTitle = isScanPending
    ? t('brochures.overview.scanPending', { postalCode })
    : t('brochures.overview.loading', { postalCode });

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
      showsVerticalScrollIndicator={false}>
      {postalCodeControl}

      <View style={styles.statusStrip}>
        <View style={styles.statusHeader}>
          <Txt variant="caption" tone="primary" weight="600">
            {statusTitle}
          </Txt>
          {isScanPending ? (
            <Txt variant="caption" tone="secondary">
              {t('brochures.overview.scanPendingEta')}
            </Txt>
          ) : null}
        </View>
        <View
          accessible
          accessibilityRole="progressbar"
          accessibilityLabel={statusTitle}
          accessibilityState={{ busy: true }}
          onLayout={(event) => setTrackWidth(event.nativeEvent.layout.width)}
          style={styles.progressTrack}>
          <Animated.View
            style={[
              styles.progressRunner,
              runnerWidth > 0 ? { width: runnerWidth } : styles.progressRunnerFallback,
              runnerStyle,
            ]}
          />
        </View>
      </View>

      <View
        accessible={false}
        importantForAccessibility="no-hide-descendants"
        accessibilityElementsHidden
        style={styles.skeletonBody}>
        <View style={styles.searchField}>
          <Animated.View style={[styles.searchIconBlock, pulseStyle]} />
          <Animated.View style={[styles.searchTextBlock, pulseStyle]} />
        </View>

        <View style={styles.controlsRow}>
          <View style={styles.segmentedControl}>
            <Animated.View style={[styles.segmentActive, pulseStyle]} />
            <Animated.View style={[styles.segmentIdle, pulseStyle]} />
          </View>
          <View style={styles.filterButton}>
            <Animated.View style={[styles.filterLabelBlock, pulseStyle]} />
          </View>
        </View>

        <View style={styles.sectionHeading}>
          <Animated.View style={[styles.sectionTitleBlock, pulseStyle]} />
          <Animated.View style={[styles.countBlock, pulseStyle]} />
        </View>

        {SKELETON_MARKET_ROWS.map((row) => (
          <View key={row.key} style={styles.groupSection}>
            {row.showGroupTitle ? (
              <Animated.View style={[styles.groupTitleBlock, pulseStyle]} />
            ) : null}
            <View style={styles.marketHeading}>
              <Animated.View style={[styles.marketNameBlock, pulseStyle]} />
              <Animated.View style={[styles.marketCountBlock, pulseStyle]} />
            </View>
            <View style={styles.brochureRow}>
              {SKELETON_CARDS.map((cardIndex) => (
                <View key={cardIndex} style={styles.brochureCard}>
                  <Animated.View style={[styles.brochureCover, pulseStyle]} />
                  {row.showCardMeta ? (
                    <View style={styles.brochureInfo}>
                      <Animated.View style={[styles.cardTitleBlock, pulseStyle]} />
                      <Animated.View style={[styles.cardDateBlock, pulseStyle]} />
                    </View>
                  ) : null}
                </View>
              ))}
            </View>
          </View>
        ))}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create((theme) => ({
  container: {
    flex: 1,
    backgroundColor: theme.background,
  },
  content: {
    padding: space.lg,
    paddingBottom: space.xxxl,
  },
  statusStrip: {
    gap: space.sm,
    marginBottom: space.lg,
  },
  statusHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: space.md,
  },
  progressTrack: {
    width: '100%',
    height: 4,
    borderRadius: radius.pill,
    backgroundColor: theme.backgroundSoft,
    overflow: 'hidden',
  },
  progressRunner: {
    height: '100%',
    borderRadius: radius.pill,
    backgroundColor: theme.accent,
  },
  progressRunnerFallback: {
    width: '40%',
  },
  skeletonBody: {
    gap: space.md,
  },
  searchField: {
    minHeight: MIN_TOUCH_SIZE,
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.md,
    backgroundColor: theme.backgroundElement,
    borderColor: theme.border,
    borderWidth: borderWidth.base,
    borderRadius: radius.sm,
    paddingHorizontal: space.md,
  },
  searchIconBlock: {
    width: 16,
    height: 16,
    borderRadius: radius.pill,
    backgroundColor: theme.backgroundSoft,
  },
  searchTextBlock: {
    width: 144,
    height: 12,
    borderRadius: radius.xs,
    backgroundColor: theme.backgroundSoft,
  },
  controlsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: space.md,
  },
  segmentedControl: {
    flex: 1,
    minHeight: MIN_TOUCH_SIZE,
    flexDirection: 'row',
    alignItems: 'stretch',
    backgroundColor: theme.backgroundElement,
    borderColor: theme.border,
    borderWidth: borderWidth.base,
    borderRadius: radius.sm,
    padding: space.xs,
    gap: space.xs,
  },
  segmentActive: {
    flex: 1,
    borderRadius: radius.xs,
    backgroundColor: theme.backgroundSoft,
  },
  segmentIdle: {
    flex: 1,
    borderRadius: radius.xs,
    backgroundColor: theme.backgroundSoft,
    opacity: 0.5,
  },
  filterButton: {
    width: 88,
    minHeight: MIN_TOUCH_SIZE,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: theme.backgroundElement,
    borderColor: theme.border,
    borderWidth: borderWidth.base,
    borderRadius: radius.sm,
    paddingHorizontal: space.md,
  },
  filterLabelBlock: {
    width: 44,
    height: 12,
    borderRadius: radius.xs,
    backgroundColor: theme.backgroundSoft,
  },
  sectionHeading: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: space.xs,
  },
  sectionTitleBlock: {
    width: 132,
    height: 14,
    borderRadius: radius.xs,
    backgroundColor: theme.backgroundSoft,
  },
  countBlock: {
    width: 24,
    height: 12,
    borderRadius: radius.xs,
    backgroundColor: theme.backgroundSoft,
  },
  groupSection: {
    gap: space.sm,
    marginTop: space.xs,
  },
  groupTitleBlock: {
    width: 112,
    height: 16,
    borderRadius: radius.xs,
    backgroundColor: theme.backgroundSoft,
  },
  marketHeading: {
    minHeight: 28,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: space.md,
  },
  marketNameBlock: {
    width: 84,
    height: 14,
    borderRadius: radius.xs,
    backgroundColor: theme.backgroundSoft,
  },
  marketCountBlock: {
    width: 64,
    height: 12,
    borderRadius: radius.xs,
    backgroundColor: theme.backgroundSoft,
  },
  brochureRow: {
    flexDirection: 'row',
    gap: space.md,
    overflow: 'hidden',
  },
  brochureCard: {
    width: 148,
    backgroundColor: theme.backgroundElement,
    borderColor: theme.border,
    borderWidth: borderWidth.base,
    borderRadius: radius.sm,
    overflow: 'hidden',
  },
  brochureCover: {
    width: '100%',
    aspectRatio: 3 / 4,
    backgroundColor: theme.backgroundSoft,
  },
  brochureInfo: {
    padding: space.md,
    gap: space.sm,
  },
  cardTitleBlock: {
    width: 96,
    height: 14,
    borderRadius: radius.xs,
    backgroundColor: theme.backgroundSoft,
  },
  cardDateBlock: {
    width: 68,
    height: 12,
    borderRadius: radius.xs,
    backgroundColor: theme.backgroundSoft,
  },
}));
