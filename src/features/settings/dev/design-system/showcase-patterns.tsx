import { useTranslation } from 'react-i18next';
import { View } from 'react-native';
import { StyleSheet } from 'react-native-unistyles';
import { BackButton } from '@/components/layout/back-button';
import { ProfileButton } from '@/components/layout/profile-button';
import { font, withAlpha } from '@/components/theme/index';
import { useTheme } from '@/components/theme/ThemeProvider';
import { MenuButton } from '@/components/ui/menu-button';
import { Button, Pill, Press, Surface, Txt } from '@/constants/ui';
import { CodeSample, ContractIntro, ExamplePair, Subsection } from './showcase-shared';

export type PatternCategory = 'screens' | 'hybrid' | 'accessibility';

export function PatternsShowcase({ category }: { category: PatternCategory }) {
  if (category === 'screens') return <ScreenShowcase />;
  if (category === 'hybrid') return <HybridShowcase />;
  return <AccessibilityShowcase />;
}

function ScreenShowcase() {
  const { t } = useTranslation();

  return (
    <View style={styles.page}>
      <ContractIntro
        title={t('settings.developer.designSystem.patterns.screens.title')}
        contract={t('settings.developer.designSystem.patterns.screens.contract')}
        source={t('settings.developer.designSystem.patterns.screens.source')}
      />
      <Subsection title={t('settings.developer.designSystem.patterns.screens.mainArea')}>
        <Surface tone="surface" style={styles.phoneFrame}>
          <View style={styles.chromeRow}>
            <MenuButton onPress={() => undefined} />
            <View style={styles.chromeTitle}>
              <Txt variant="caption" tone="secondary" center>
                {t('settings.developer.designSystem.patterns.screens.household')}
              </Txt>
              <Txt variant="title" center>
                {t('settings.developer.designSystem.patterns.screens.inventory')}
              </Txt>
            </View>
            <ProfileButton initials="MF" onPress={() => undefined} />
          </View>
          <Txt tone="secondary">
            {t('settings.developer.designSystem.patterns.screens.safeAreaHint')}
          </Txt>
        </Surface>
      </Subsection>
      <Subsection title={t('settings.developer.designSystem.patterns.screens.subpage')}>
        <Surface tone="surface" style={styles.phoneFrame}>
          <BackButton
            label={t('settings.developer.designSystem.patterns.screens.inventory')}
            href="/fridge"
            variant="arrow"
            onPress={() => undefined}
          />
          <View>
            <Txt variant="title">
              {t('settings.developer.designSystem.patterns.screens.editProduct')}
            </Txt>
            <Txt tone="secondary">
              {t('settings.developer.designSystem.patterns.screens.editProductHint')}
            </Txt>
          </View>
        </Surface>
      </Subsection>
      <ExamplePair
        correct={
          <View style={styles.stack}>
            <Txt variant="subheading">
              {t('settings.developer.designSystem.patterns.screens.headerRule')}
            </Txt>
            <Txt tone="secondary">
              {t('settings.developer.designSystem.patterns.screens.headerRuleHint')}
            </Txt>
          </View>
        }
        incorrect={
          <View style={styles.fakeHeader}>
            <Txt color="#00B86B">‹</Txt>
            <Txt color="#111111" style={{ fontSize: font.sizes.brand }}>
              {t('settings.developer.designSystem.patterns.screens.inventory')}
            </Txt>
            <Txt color="#00B86B">+</Txt>
          </View>
        }
        correctCode={t('settings.developer.designSystem.patterns.screens.correctCode')}
        incorrectCode={t('settings.developer.designSystem.patterns.screens.incorrectCode')}
      />
      <CodeSample>
        {t('settings.developer.designSystem.patterns.screens.navigationRuleCode')}
      </CodeSample>
    </View>
  );
}

function HybridShowcase() {
  const { colors } = useTheme();
  const { t } = useTranslation();
  const overlay = withAlpha(colors.shadowSheet, 0.45);

  return (
    <View style={styles.page}>
      <ContractIntro
        title={t('settings.developer.designSystem.patterns.hybrid.title')}
        contract={t('settings.developer.designSystem.patterns.hybrid.contract')}
        source={t('settings.developer.designSystem.patterns.hybrid.source')}
      />
      <Subsection title={t('settings.developer.designSystem.patterns.hybrid.responsibilities')}>
        <ExamplePair
          correct={
            <Surface tone="soft" style={styles.hybridCorrect}>
              <View style={styles.hybridDot} />
              <Txt variant="body">
                {t('settings.developer.designSystem.patterns.hybrid.correctExample')}
              </Txt>
            </Surface>
          }
          incorrect={
            <View style={styles.conflictBox}>
              <Txt tone="danger">
                {t('settings.developer.designSystem.patterns.hybrid.incorrectExample')}
              </Txt>
            </View>
          }
          correctCode={'<Surface tone="soft" style={styles.row} />'}
          incorrectCode={'<View style={{ backgroundColor: dynamicColor }}>…</View>'}
        />
      </Subsection>
      <Subsection title={t('settings.developer.designSystem.patterns.hybrid.alphaFromTheme')}>
        <View style={[styles.overlayBase, { backgroundColor: colors.backgroundSoft }]}>
          <View style={[styles.overlay, { backgroundColor: overlay }]}>
            <Txt tone="inverse" weight="700">
              {t('settings.developer.designSystem.patterns.hybrid.alphaCodeSample')}
            </Txt>
          </View>
        </View>
        <CodeSample>{'const overlay = withAlpha(colors.shadowSheet, 0.45);'}</CodeSample>
      </Subsection>
      <Subsection title={t('settings.developer.designSystem.patterns.hybrid.decisionRule')}>
        <View style={styles.ruleList}>
          <Rule number="1" text={t('settings.developer.designSystem.patterns.hybrid.ruleStatic')} />
          <Rule
            number="2"
            text={t('settings.developer.designSystem.patterns.hybrid.ruleDynamic')}
          />
          <Rule
            number="3"
            text={t('settings.developer.designSystem.patterns.hybrid.ruleRepeated')}
          />
        </View>
      </Subsection>
    </View>
  );
}

function AccessibilityShowcase() {
  const { t } = useTranslation();

  return (
    <View style={styles.page}>
      <ContractIntro
        title={t('settings.developer.designSystem.patterns.accessibility.title')}
        contract={t('settings.developer.designSystem.patterns.accessibility.contract')}
        source={t('settings.developer.designSystem.patterns.accessibility.source')}
      />
      <Subsection title={t('settings.developer.designSystem.patterns.accessibility.states')}>
        <View style={styles.stack}>
          <Button
            title={t('settings.developer.designSystem.patterns.accessibility.ready')}
            onPress={() => undefined}
          />
          <Button
            title={t('settings.developer.designSystem.patterns.accessibility.saving')}
            loading
            onPress={() => undefined}
          />
          <Button
            title={t('settings.developer.designSystem.patterns.accessibility.unavailable')}
            disabled
            onPress={() => undefined}
          />
          <View style={styles.wrap}>
            <Pill
              label={t('settings.developer.designSystem.patterns.accessibility.selected')}
              selected
              onPress={() => undefined}
            />
            <Pill
              label={t('settings.developer.designSystem.patterns.accessibility.disabled')}
              disabled
              onPress={() => undefined}
            />
          </View>
        </View>
      </Subsection>
      <ExamplePair
        correct={
          <Press
            accessibilityRole="button"
            accessibilityLabel={t('settings.developer.designSystem.patterns.accessibility.addItem')}
            accessibilityState={{ disabled: false }}
            style={styles.goodTarget}>
            <Txt tone="onAccent" weight="700">
              {t('settings.developer.designSystem.patterns.accessibility.addItem')}
            </Txt>
          </Press>
        }
        incorrect={
          <View style={styles.badA11yRow}>
            <Press
              accessibilityLabel={t(
                'settings.developer.designSystem.patterns.accessibility.smallTarget',
              )}
              style={styles.tinyTarget}>
              <Txt color="#20C776">+</Txt>
            </Press>
            <View style={[styles.colorOnlyState, { backgroundColor: '#20C776' }]} />
            <Txt color="#777777">
              {t('settings.developer.designSystem.patterns.accessibility.colorOnly')}
            </Txt>
          </View>
        }
        correctCode={t('settings.developer.designSystem.patterns.accessibility.correctCode')}
        incorrectCode={t('settings.developer.designSystem.patterns.accessibility.incorrectCode')}
      />
      <Subsection title={t('settings.developer.designSystem.patterns.accessibility.textScaling')}>
        <Surface tone="soft" style={styles.readableText}>
          <Txt variant="body">
            {t('settings.developer.designSystem.patterns.accessibility.textScalingHint')}
          </Txt>
        </Surface>
      </Subsection>
    </View>
  );
}

function Rule({ number, text }: { number: string; text: string }) {
  return (
    <View style={styles.rule}>
      <View style={styles.ruleNumber}>
        <Txt variant="label" tone="onAccent">
          {number}
        </Txt>
      </View>
      <Txt style={styles.ruleText}>{text}</Txt>
    </View>
  );
}

const styles = StyleSheet.create((theme) => ({
  page: { gap: theme.space.xxl },
  stack: { gap: theme.space.md },
  wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: theme.space.sm },
  phoneFrame: {
    borderWidth: theme.borderWidth.base,
    borderColor: theme.border,
    borderRadius: theme.radius.lg,
    padding: theme.space.lg,
    gap: theme.space.lg,
  },
  chromeRow: {
    minHeight: 64,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: theme.space.sm,
  },
  chromeTitle: { flex: 1 },
  fakeHeader: {
    minHeight: 40,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 5,
  },
  hybridCorrect: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.space.sm,
    padding: theme.space.lg,
    borderRadius: theme.radius.md,
  },
  hybridDot: {
    width: theme.space.md,
    height: theme.space.md,
    borderRadius: theme.radius.pill,
    backgroundColor: theme.accent,
  },
  conflictBox: {
    borderWidth: 3,
    borderColor: theme.danger,
    borderRadius: 3,
    padding: 11,
    backgroundColor: '#FFFFFF',
  },
  overlayBase: {
    height: 120,
    borderRadius: theme.radius.lg,
    overflow: 'hidden',
    justifyContent: 'flex-end',
  },
  overlay: { padding: theme.space.lg },
  ruleList: { gap: theme.space.md },
  rule: { flexDirection: 'row', alignItems: 'flex-start', gap: theme.space.md },
  ruleNumber: {
    width: 28,
    height: 28,
    borderRadius: theme.radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: theme.accent,
  },
  ruleText: { flex: 1 },
  goodTarget: {
    minHeight: 44,
    borderRadius: theme.radius.md,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: theme.space.lg,
    backgroundColor: theme.accent,
  },
  badA11yRow: { flexDirection: 'row', alignItems: 'center', gap: theme.space.sm },
  tinyTarget: { width: 20, height: 20, alignItems: 'center', justifyContent: 'center' },
  colorOnlyState: { width: 14, height: 14, borderRadius: theme.radius.pill },
  readableText: { borderRadius: theme.radius.md, padding: theme.space.lg },
}));
