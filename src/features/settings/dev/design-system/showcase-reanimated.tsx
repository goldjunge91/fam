import { useCallback, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Animated, {
  interpolate,
  useAnimatedStyle,
  useDerivedValue,
  useReducedMotion,
  useSharedValue,
  withSequence,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import { StyleSheet } from 'react-native-unistyles';
import { scheduleOnRN } from 'react-native-worklets';

import { FilterChipBar } from '@/components/ui/filter-chip-bar';
import { Button, Surface, Txt } from '@/constants/ui';
import { CodeSample, ContractIntro, ExamplePair, Subsection } from './showcase-shared';

export type ReanimatedCategory = 'reanimated';
type MotionMode = 'spring' | 'timing' | 'sequence';

const MOTION_MODES = ['spring', 'timing', 'sequence'] as const satisfies readonly MotionMode[];

const FUNCTION_REFERENCE = [
  ['useSharedValue', 'sharedValue'],
  ['useAnimatedStyle', 'animatedStyle'],
  ['useDerivedValue', 'derivedValue'],
  ['withSpring / withTiming', 'springAndTiming'],
  ['Gesture.Pan', 'panGesture'],
  ['scheduleOnRN', 'scheduleOnRn'],
] as const;

const styles = StyleSheet.create((theme) => ({
  page: {
    gap: theme.space.xxl,
  },
  panel: {
    gap: theme.space.lg,
  },
  motionStage: {
    minHeight: 136,
    alignItems: 'center',
    justifyContent: 'center',
    gap: theme.space.md,
    padding: theme.space.lg,
    borderRadius: theme.radius.md,
    backgroundColor: theme.backgroundSoft,
  },
  motionTile: {
    minWidth: 168,
    minHeight: 80,
    alignItems: 'center',
    justifyContent: 'center',
    gap: theme.space.xs,
    paddingHorizontal: theme.space.lg,
    borderRadius: theme.radius.md,
    backgroundColor: theme.accent,
  },
  gestureStage: {
    height: 168,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
    borderRadius: theme.radius.md,
    backgroundColor: theme.backgroundSoft,
  },
  gestureTile: {
    width: 88,
    height: 88,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: theme.radius.lg,
    backgroundColor: theme.accent,
  },
  composedTile: {
    minHeight: 80,
    justifyContent: 'center',
    gap: theme.space.xs,
    padding: theme.space.lg,
    borderRadius: theme.radius.md,
    backgroundColor: theme.backgroundElement,
    borderWidth: theme.borderWidth.base,
    borderColor: theme.border,
  },
  incorrectTile: {
    minHeight: 80,
    justifyContent: 'center',
    gap: theme.space.xs,
    padding: theme.space.lg,
    borderRadius: theme.radius.md,
    backgroundColor: theme.backgroundSoft,
    borderWidth: theme.borderWidth.base,
    borderColor: theme.danger,
  },
  capability: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: theme.space.md,
  },
  capabilityMarker: {
    width: 8,
    height: 8,
    marginTop: 6,
    borderRadius: theme.radius.pill,
    backgroundColor: theme.accent,
  },
  capabilityCopy: {
    flex: 1,
    gap: theme.space.xs,
  },
  derivedTrack: {
    width: '100%',
    height: 8,
    overflow: 'hidden',
    borderRadius: theme.radius.pill,
    backgroundColor: theme.border,
  },
  derivedFill: {
    width: '100%',
    height: '100%',
    borderRadius: theme.radius.pill,
    backgroundColor: theme.accent,
  },
}));

function MotionBasicsDemo() {
  const { t } = useTranslation();
  const scale = useSharedValue(1);
  const [runs, setRuns] = useState(0);
  const [mode, setMode] = useState<MotionMode>('spring');
  const reducedMotion = useReducedMotion();

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
  }));

  const startAnimation = () => {
    setRuns((currentRuns) => currentRuns + 1);

    if (reducedMotion) {
      scale.value = 1;
      return;
    }

    if (mode === 'spring') {
      scale.value = withSequence(
        withSpring(1.18, { damping: 7, stiffness: 240, mass: 0.7 }),
        withSpring(1, { damping: 13, stiffness: 260, mass: 0.5 }),
      );
      return;
    }

    if (mode === 'timing') {
      scale.value = withSequence(
        withTiming(0.78, { duration: 180 }),
        withTiming(1.16, { duration: 520 }),
        withTiming(1, { duration: 180 }),
      );
      return;
    }

    scale.value = withSequence(
      withTiming(0.8, { duration: 90 }),
      withTiming(1.2, { duration: 90 }),
      withTiming(0.9, { duration: 90 }),
      withTiming(1, { duration: 90 }),
    );
  };

  return (
    <Subsection title={t('settings.developer.designSystem.reanimated.basics')}>
      <Txt variant="body" tone="secondary">
        {t('settings.developer.designSystem.reanimated.basicsHint')}
      </Txt>
      <Surface style={styles.panel}>
        <FilterChipBar
          label={t('settings.developer.designSystem.reanimated.modeLabel')}
          options={MOTION_MODES.map((value) => ({
            value,
            label: t(`settings.developer.designSystem.reanimated.modes.${value}`),
          }))}
          selected={mode}
          onSelect={setMode}
        />
        <View style={styles.motionStage}>
          <Animated.View style={[styles.motionTile, animatedStyle]}>
            <Txt variant="heading" tone="onAccent">
              {t('settings.developer.designSystem.reanimated.brandSample')}
            </Txt>
            <Txt variant="caption" tone="onAccent">
              {t('settings.developer.designSystem.reanimated.transientFeedback')}
            </Txt>
          </Animated.View>
        </View>
        <Button
          title={t('settings.developer.designSystem.reanimated.startAnimation')}
          onPress={startAnimation}
        />
        <Txt variant="caption" tone="secondary">
          {t('settings.developer.designSystem.reanimated.runs', { count: runs })}
        </Txt>
        <Txt variant="caption" tone="secondary">
          {reducedMotion
            ? t('settings.developer.designSystem.reanimated.reducedMotionHint')
            : t('settings.developer.designSystem.reanimated.activeMode', {
                mode,
              })}
        </Txt>
      </Surface>
      <CodeSample>
        {`Spring:   withSequence(withSpring(1.18), withSpring(1))
Timing:   withTiming(0.78, { duration: 180 }) → 1.16 → 1
Sequence: 0.8 → 1.2 → 0.9 → 1`}
      </CodeSample>
    </Subsection>
  );
}

function GestureDemo() {
  const { t } = useTranslation();
  const translateX = useSharedValue(0);
  const translateY = useSharedValue(0);
  const [dropProcessed, setDropProcessed] = useState(false);

  const reportDrop = useCallback(() => {
    setDropProcessed(true);
  }, []);

  const gesture = Gesture.Pan()
    .onUpdate((event) => {
      'worklet';
      translateX.value = event.translationX;
      translateY.value = event.translationY;
    })
    .onEnd(() => {
      'worklet';
      translateX.value = withSpring(0);
      translateY.value = withSpring(0);
      scheduleOnRN(reportDrop);
    });

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: translateX.value }, { translateY: translateY.value }],
  }));

  return (
    <Subsection title={t('settings.developer.designSystem.reanimated.gestures')}>
      <Txt variant="body" tone="secondary">
        {t('settings.developer.designSystem.reanimated.gesturesHint')}
      </Txt>
      <Surface style={styles.panel}>
        <View style={styles.gestureStage}>
          <GestureDetector gesture={gesture}>
            <Animated.View
              accessible
              accessibilityRole="button"
              accessibilityLabel={t('settings.developer.designSystem.reanimated.dragAccessibility')}
              style={[styles.gestureTile, animatedStyle]}>
              <Txt variant="label" tone="onAccent">
                {t('settings.developer.designSystem.reanimated.drag')}
              </Txt>
            </Animated.View>
          </GestureDetector>
        </View>
        <Txt variant="caption" tone="secondary">
          {t(
            dropProcessed
              ? 'settings.developer.designSystem.reanimated.dropProcessed'
              : 'settings.developer.designSystem.reanimated.dropPending',
          )}
        </Txt>
      </Surface>
      <CodeSample>
        {`const gesture = Gesture.Pan()
  .onEnd(() => {
    'worklet'
    scheduleOnRN(onDrop)
  })`}
      </CodeSample>
    </Subsection>
  );
}

function DerivedValuesDemo() {
  const { t } = useTranslation();
  const progress = useSharedValue(0);
  const derivedScale = useDerivedValue(() => interpolate(progress.value, [0, 1], [0.82, 1]));
  const [step, setStep] = useState(0);

  const fillStyle = useAnimatedStyle(() => ({
    transform: [{ scaleX: progress.value }],
  }));

  const tileStyle = useAnimatedStyle(() => ({
    transform: [{ scale: derivedScale.value }],
  }));

  const advanceProgress = () => {
    const nextStep = (step + 1) % 4;
    setStep(nextStep);
    progress.value = withTiming(nextStep / 3, { duration: 240 });
  };

  return (
    <Subsection title={t('settings.developer.designSystem.reanimated.derivedValues')}>
      <Txt variant="body" tone="secondary">
        {t('settings.developer.designSystem.reanimated.derivedValuesHint')}
      </Txt>
      <Surface style={styles.panel}>
        <View style={styles.motionStage}>
          <View style={styles.derivedTrack}>
            <Animated.View style={[styles.derivedFill, fillStyle]} />
          </View>
          <Animated.View style={[styles.composedTile, tileStyle]}>
            <Txt variant="label">
              {t('settings.developer.designSystem.reanimated.progress', {
                percent: [0, 33, 66, 100][step],
              })}
            </Txt>
          </Animated.View>
        </View>
        <Button
          title={t('settings.developer.designSystem.reanimated.advanceProgress')}
          onPress={advanceProgress}
        />
      </Surface>
      <CodeSample>
        {`const progress = useSharedValue(0)
const scale = useDerivedValue(() =>
  interpolate(progress.value, [0, 1], [0.82, 1]),
)`}
      </CodeSample>
    </Subsection>
  );
}

function UnistylesCompositionDemo() {
  const { t } = useTranslation();
  const translateY = useSharedValue(0);

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: translateY.value }],
  }));

  const animateComposition = () => {
    translateY.value = withSequence(
      withTiming(-8, { duration: 130 }),
      withSpring(0, { damping: 14, stiffness: 280 }),
    );
  };

  return (
    <Subsection title={t('settings.developer.designSystem.reanimated.composition')}>
      <Txt variant="body" tone="secondary">
        {t('settings.developer.designSystem.reanimated.compositionHint')}
      </Txt>
      <ExamplePair
        correct={
          <View style={styles.panel}>
            <Animated.View style={[styles.composedTile, animatedStyle]}>
              <Txt variant="label">
                {t('settings.developer.designSystem.reanimated.staticAndDynamic')}
              </Txt>
              <Txt variant="caption" tone="secondary">
                {t('settings.developer.designSystem.reanimated.themeStaysInUnistyles')}
              </Txt>
            </Animated.View>
            <Button
              title={t('settings.developer.designSystem.reanimated.animateComposition')}
              onPress={animateComposition}
            />
          </View>
        }
        incorrect={
          <View style={styles.incorrectTile}>
            <Txt variant="label" tone="danger">
              {t('settings.developer.designSystem.reanimated.noSpread')}
            </Txt>
            <Txt variant="caption" tone="secondary">
              {t('settings.developer.designSystem.reanimated.spreadWarning')}
            </Txt>
          </View>
        }
        correctCode="<Animated.View style={[styles.card, animatedStyle]} />"
        incorrectCode="<Animated.View style={{ ...styles.card, ...animatedStyle }} />"
      />
    </Subsection>
  );
}

function FunctionReference() {
  const { t } = useTranslation();

  return (
    <Subsection title={t('settings.developer.designSystem.reanimated.toolkit')}>
      <View style={styles.panel}>
        {FUNCTION_REFERENCE.map(([title, detailKey]) => (
          <CapabilityRow
            key={title}
            title={title}
            detail={t(`settings.developer.designSystem.reanimated.functionReference.${detailKey}`)}
          />
        ))}
      </View>
    </Subsection>
  );
}

function CapabilityRow({ detail, title }: { detail: string; title: string }) {
  return (
    <View style={styles.capability}>
      <View style={styles.capabilityMarker} />
      <View style={styles.capabilityCopy}>
        <Txt variant="label">{title}</Txt>
        <Txt variant="caption" tone="secondary">
          {detail}
        </Txt>
      </View>
    </View>
  );
}

export function ReanimatedShowcase() {
  const { t } = useTranslation();

  return (
    <View style={styles.page}>
      <ContractIntro
        title={t('settings.developer.designSystem.reanimated.title')}
        contract={t('settings.developer.designSystem.reanimated.contract')}
        source={t('settings.developer.designSystem.reanimated.source')}
      />
      <MotionBasicsDemo />
      <GestureDemo />
      <DerivedValuesDemo />
      <UnistylesCompositionDemo />
      <FunctionReference />
      <Subsection title={t('settings.developer.designSystem.reanimated.productUseCases')}>
        <Txt variant="body" tone="secondary">
          {t('settings.developer.designSystem.reanimated.productUseCasesHint')}
        </Txt>
        <View style={styles.panel}>
          <CapabilityRow
            title={t('settings.developer.designSystem.reanimated.pressFeedback')}
            detail={t('settings.developer.designSystem.reanimated.pressFeedbackHint')}
          />
          <CapabilityRow
            title={t('settings.developer.designSystem.reanimated.dragAndDrop')}
            detail={t('settings.developer.designSystem.reanimated.dragAndDropHint')}
          />
          <CapabilityRow
            title={t('settings.developer.designSystem.reanimated.swipeActions')}
            detail={t('settings.developer.designSystem.reanimated.swipeActionsHint')}
          />
          <CapabilityRow
            title={t('settings.developer.designSystem.reanimated.focusedTransitions')}
            detail={t('settings.developer.designSystem.reanimated.focusedTransitionsHint')}
          />
        </View>
      </Subsection>
    </View>
  );
}
