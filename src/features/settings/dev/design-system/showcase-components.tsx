import { FieldGroup, Host, Icon, ListItem } from '@expo/ui';
import ExpoSegmentedControl from '@expo/ui/community/segmented-control';
import {
  ConfirmationDialog,
  RNHostView,
  BottomSheet as SwiftUIBottomSheet,
  Button as SwiftUIButton,
  DatePicker as SwiftUIDatePicker,
  Group as SwiftUIGroup,
  Host as SwiftUIHost,
  Text as SwiftUIText,
  VStack as SwiftUIVStack,
} from '@expo/ui/swift-ui';
import {
  datePickerStyle,
  presentationDetents,
  presentationDragIndicator,
} from '@expo/ui/swift-ui/modifiers';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Modal, Pressable, View } from 'react-native';
import { StyleSheet } from 'react-native-unistyles';

import { font, radius, space, withAlpha } from '@/components/theme/index';
import { useTheme } from '@/components/theme/ThemeProvider';
import { CompactActionButton } from '@/components/ui/compact-action-button';
import { ContentCard } from '@/components/ui/content-card';
import { EmptyState } from '@/components/ui/empty-state';
import { FloatingActionButton } from '@/components/ui/floating-action-button';
import { HeaderIconButton } from '@/components/ui/header-icon-button';
import { ProgressBar } from '@/components/ui/progress-bar';
import { ProgressRing } from '@/components/ui/progress-ring';
import { QuantityStepper } from '@/components/ui/quantity-stepper';
import {
  Badge,
  Button,
  Divider,
  SegmentedControl as FamSegmentedControl,
  IconButton,
  Pill,
  Press,
  Button as PrimitiveButton,
  Card as PrimitiveCard,
  Row,
  SectionHeading,
  Spacer,
  Surface,
  TextField,
  Txt,
  type TxtVariant,
} from '@/constants/ui';
import { SettingsGroup, SettingsRow } from '@/features/settings/settings-menu';
import { useSheetShadowStyle } from '@/hooks/use-sheet-shadow-style';
import { PressableCallbackProbe } from './pressable-callback-probe';
import {
  CodeSample,
  ContractIntro,
  ExamplePair,
  ExamplePanel,
  Subsection,
} from './showcase-shared';

export type ComponentCategory = 'surfaces' | 'controls' | 'feedback';

type ShowcaseSegment = 'all' | 'soon';
type SettingsShowcaseRow = 'notifications' | 'permissions';
type SettingsShowcaseSource = 'fam' | 'expo';

const NATIVE_DESTRUCTIVE_ROLE = 'destructive';
const NATIVE_CANCEL_ROLE = 'cancel';

// Offizielles Expo-UI-Muster (docs.expo.dev/.../ui/universal/list): Icon.select
// statt {ios, android}-Objekt, damit Metro pro Plattform nur eine Seite bündelt.
const CHEVRON = Icon.select({
  ios: 'chevron.right',
  android: import('@expo/material-symbols/chevron_right.xml'),
});

// Referenz für die volle Typoskala, in Kartenform statt als flache Liste
// (die reine Token-Referenz lebt unter Foundations → Typografie).
type TypeScaleSample =
  | 'calories'
  | 'weeklyShop'
  | 'brand'
  | 'inventory'
  | 'storageLocations'
  | 'productCount'
  | 'settings'
  | 'status'
  | 'lastUpdated'
  | 'weeklyGoal'
  | 'star';

const TYPE_SCALE: { variant: TxtVariant; sampleKey: TypeScaleSample }[] = [
  { variant: 'display', sampleKey: 'calories' },
  { variant: 'title', sampleKey: 'weeklyShop' },
  { variant: 'brand', sampleKey: 'brand' },
  { variant: 'heading', sampleKey: 'inventory' },
  { variant: 'subheading', sampleKey: 'storageLocations' },
  { variant: 'body', sampleKey: 'productCount' },
  { variant: 'navigation', sampleKey: 'settings' },
  { variant: 'label', sampleKey: 'status' },
  { variant: 'caption', sampleKey: 'lastUpdated' },
  { variant: 'eyebrow', sampleKey: 'weeklyGoal' },
  { variant: 'glyph', sampleKey: 'star' },
];

// These examples render the shared app shadow styles without local geometry.
const SHADOW_STYLES = {
  card: { name: 'cardBottom' },
  floatingPanel: { name: 'floatingPanelBottom' },
  prominent: { name: 'prominentCard' },
} as const;

type ShadowVariant = keyof typeof SHADOW_STYLES;

type ToneKind = 'success' | 'warning' | 'danger';

const TONE_CARDS: { tone: ToneKind; icon: string; copyKey: ToneKind }[] = [
  { tone: 'success', icon: '✓', copyKey: 'success' },
  { tone: 'warning', icon: '!', copyKey: 'warning' },
  { tone: 'danger', icon: '✕', copyKey: 'danger' },
];

export function ComponentsShowcase({ category }: { category: ComponentCategory }) {
  if (category === 'surfaces') return <SurfaceShowcase />;
  if (category === 'controls') return <ControlShowcase />;
  return <FeedbackShowcase />;
}

function SurfaceShowcase() {
  const { colors } = useTheme();
  const { t } = useTranslation();
  const [tappedCard, setTappedCard] = useState<string | null>(null);

  return (
    <View style={styles.page}>
      <ContractIntro
        title={t('settings.developer.designSystem.components.surfaces.title')}
        contract={t('settings.developer.designSystem.components.surfaces.contract')}
        source={t('settings.developer.designSystem.components.surfaces.source')}
      />
      <Subsection title={t('settings.developer.designSystem.components.surfaces.tones')}>
        <View style={styles.stack}>
          {(['page', 'surface', 'soft', 'accent'] as const).map((tone) => (
            <Surface
              key={tone}
              tone={tone}
              style={[styles.surfaceSample, { borderColor: colors.border }]}>
              <Txt variant="label" tone={tone === 'accent' ? 'onAccent' : 'primary'}>
                {t('settings.developer.designSystem.components.surfaces.toneValue', { tone })}
              </Txt>
            </Surface>
          ))}
        </View>
      </Subsection>
      <Subsection title={t('settings.developer.designSystem.components.surfaces.featureCard')}>
        <ContentCard title={t('settings.developer.designSystem.components.surfaces.inventory')}>
          <Txt tone="secondary">
            {t('settings.developer.designSystem.components.surfaces.inventorySummary')}
          </Txt>
          <ProgressBar value={0.68} />
        </ContentCard>
      </Subsection>
      <Subsection title={t('settings.developer.designSystem.components.surfaces.progressCards')}>
        <PrimitiveCard style={styles.progressCard}>
          <View style={styles.progressCardRow}>
            <View style={styles.progressCardCopy}>
              <Txt variant="label" tone="secondary" style={styles.progressCardLabel}>
                {t('settings.developer.designSystem.components.surfaces.caloriesToday')}
              </Txt>
              <Txt variant="title">
                {t('settings.developer.designSystem.components.surfaces.calories')}
              </Txt>
              <Txt tone="secondary">
                {t('settings.developer.designSystem.components.surfaces.caloriesRemaining')}
              </Txt>
            </View>
            <ProgressRing
              value={1420}
              target={2000}
              preset="compact"
              label={t('settings.developer.designSystem.components.surfaces.caloriesLabel')}
              displayMode="percent"
              animated={false}
            />
          </View>
          <Txt variant="caption" tone="secondary">
            {t('settings.developer.designSystem.components.surfaces.progressPreset', {
              preset: 'compact',
              shadow: t('settings.developer.designSystem.components.surfaces.noShadow'),
            })}
          </Txt>
        </PrimitiveCard>
        <PrimitiveCard style={styles.progressCard}>
          <View style={styles.progressCardRow}>
            <ProgressRing
              value={7}
              target={10}
              preset="dashboard"
              label={t('settings.developer.designSystem.components.surfaces.tasks')}
              unit={t('settings.developer.designSystem.components.surfaces.tasks')}
              displayMode="percent"
              animated={false}
            />
            <View style={styles.progressCardCopy}>
              <Txt variant="label" tone="secondary" style={styles.progressCardLabel}>
                {t('settings.developer.designSystem.components.surfaces.weeklyGoal')}
              </Txt>
              <Txt variant="title">
                {t('settings.developer.designSystem.components.surfaces.taskProgress')}
              </Txt>
              <Txt tone="secondary">
                {t('settings.developer.designSystem.components.surfaces.tasksRemaining')}
              </Txt>
            </View>
          </View>
          <Txt variant="caption" tone="secondary">
            {t('settings.developer.designSystem.components.surfaces.progressPreset', {
              preset: 'dashboard',
              shadow: t('settings.developer.designSystem.components.surfaces.noShadow'),
            })}
          </Txt>
        </PrimitiveCard>
      </Subsection>
      <Subsection title={t('settings.developer.designSystem.components.surfaces.shadowRoles')}>
        <View style={styles.comparisonGroup}>
          <View style={styles.comparisonExample}>
            <Txt variant="label">
              {t('settings.developer.designSystem.components.surfaces.shadowCard')}
            </Txt>
            <ShadowProgressCard variant="card" />
          </View>
          <View style={styles.comparisonExample}>
            <Txt variant="label">
              {t('settings.developer.designSystem.components.surfaces.shadowPanel')}
            </Txt>
            <ShadowProgressCard variant="floatingPanel" />
          </View>
          <View style={styles.comparisonExample}>
            <Txt variant="label">
              {t('settings.developer.designSystem.components.surfaces.shadowDashboard')}
            </Txt>
            <ShadowProgressCard variant="prominent" />
          </View>
        </View>
        <CodeSample>
          {t('settings.developer.designSystem.components.surfaces.shadowCodeHint')}
        </CodeSample>
      </Subsection>
      <Subsection title={t('settings.developer.designSystem.components.surfaces.interactiveCards')}>
        <View style={styles.comparisonGroup}>
          <View style={styles.comparisonExample}>
            <Txt variant="label">
              {t('settings.developer.designSystem.components.surfaces.shadowCardInteractive')}
            </Txt>
            <ShadowProgressCard
              variant="card"
              interactive
              onPress={() => setTappedCard('cardBottom')}
            />
          </View>
          <View style={styles.comparisonExample}>
            <Txt variant="label">
              {t('settings.developer.designSystem.components.surfaces.shadowDashboardInteractive')}
            </Txt>
            <ShadowProgressCard
              variant="prominent"
              interactive
              onPress={() => setTappedCard('prominentCard')}
            />
          </View>
        </View>
        <Txt variant="caption" tone="secondary">
          {tappedCard
            ? t('settings.developer.designSystem.components.surfaces.lastTappedCard', {
                card: tappedCard,
              })
            : t('settings.developer.designSystem.components.surfaces.noCardTapped')}
        </Txt>
        <CodeSample>
          {t('settings.developer.designSystem.components.surfaces.interactiveCardCode')}
        </CodeSample>
      </Subsection>
      <Subsection title={t('settings.developer.designSystem.components.surfaces.typographyCards')}>
        <PrimitiveCard style={styles.typographyCard}>
          {TYPE_SCALE.map(({ variant, sampleKey }) => (
            <View key={variant} style={styles.typographyRow}>
              <Txt variant="caption" tone="secondary" style={styles.typographyVariantLabel}>
                {variant}
              </Txt>
              <Txt variant={variant} numberOfLines={1} style={styles.typographySample}>
                {t(`settings.developer.designSystem.components.surfaces.typeSamples.${sampleKey}`)}
              </Txt>
            </View>
          ))}
        </PrimitiveCard>
        <View style={styles.comparisonGroup}>
          <View style={styles.comparisonExample}>
            <Txt variant="label">
              {t('settings.developer.designSystem.components.surfaces.largeHierarchy')}
            </Txt>
            <PrimitiveCard style={styles.typographyCompositionCard}>
              <Txt variant="eyebrow">
                {t('settings.developer.designSystem.components.surfaces.weeklyGoal')}
              </Txt>
              <Txt variant="title">
                {t('settings.developer.designSystem.components.surfaces.tasksProgressTitle')}
              </Txt>
              <Txt variant="body" tone="secondary">
                {t('settings.developer.designSystem.components.surfaces.weeklyTasksRemaining')}
              </Txt>
            </PrimitiveCard>
          </View>
          <View style={styles.comparisonExample}>
            <Txt variant="label">
              {t('settings.developer.designSystem.components.surfaces.compactHierarchy')}
            </Txt>
            <PrimitiveCard style={styles.typographyCompositionCard}>
              <Txt variant="label" tone="secondary">
                {t('settings.developer.designSystem.components.surfaces.status')}
              </Txt>
              <Txt variant="heading">
                {t('settings.developer.designSystem.components.surfaces.inventoryUpdated')}
              </Txt>
              <Txt variant="caption" tone="secondary">
                {t('settings.developer.designSystem.components.surfaces.syncedAgo')}
              </Txt>
            </PrimitiveCard>
          </View>
        </View>
      </Subsection>
      <Subsection title={t('settings.developer.designSystem.components.surfaces.cardsByTone')}>
        <View style={styles.stack}>
          {TONE_CARDS.map((item) => (
            <ToneCard
              key={item.tone}
              tone={item.tone}
              icon={item.icon}
              title={t(
                `settings.developer.designSystem.components.surfaces.toneCards.${item.copyKey}.title`,
              )}
              caption={t(
                `settings.developer.designSystem.components.surfaces.toneCards.${item.copyKey}.caption`,
              )}
            />
          ))}
        </View>
      </Subsection>
      <Subsection title={t('settings.developer.designSystem.components.surfaces.layoutPrimitives')}>
        <PrimitiveCard>
          <Row justify="space-between">
            <Txt weight="700">
              {t('settings.developer.designSystem.components.surfaces.rowComponent')}
            </Txt>
            <Txt tone="secondary">
              {t('settings.developer.designSystem.components.surfaces.rowLayoutToken')}
            </Txt>
          </Row>
          <Spacer h={space.sm} />
          <Divider />
          <Spacer h={space.sm} />
          <Txt tone="secondary">
            {t('settings.developer.designSystem.components.surfaces.primitiveComponents')}
          </Txt>
        </PrimitiveCard>
      </Subsection>
      <ExamplePair
        correct={
          <Surface tone="surface" style={styles.correctGroup}>
            <Txt variant="subheading">
              {t('settings.developer.designSystem.components.surfaces.relatedContent')}
            </Txt>
            <Txt tone="secondary">
              {t('settings.developer.designSystem.components.surfaces.onePurpose')}
            </Txt>
          </Surface>
        }
        incorrect={
          <View style={styles.decorativeCards}>
            <View style={styles.randomCard}>
              <Txt color="#111111">
                {t('settings.developer.designSystem.components.surfaces.cardInsideCard')}
              </Txt>
            </View>
            <View style={styles.randomPill}>
              <Txt color="#111111">
                {t('settings.developer.designSystem.components.surfaces.decorationWithoutMeaning')}
              </Txt>
            </View>
          </View>
        }
        correctCode={'<Surface tone="surface">…</Surface>'}
        incorrectCode={"<View style={{ backgroundColor: '#fff', borderRadius: 37 }}>…</View>"}
      />
    </View>
  );
}

/** Identische Karte für den Schatten-Vergleich, optional per Press antippbar. */
function ShadowProgressCard({
  variant,
  interactive = false,
  onPress,
}: {
  variant: ShadowVariant;
  interactive?: boolean;
  onPress?: () => void;
}) {
  const { t } = useTranslation();
  const { name: shadowName } = SHADOW_STYLES[variant];
  const tokenName = `${shadowName} · ${t('settings.developer.designSystem.components.surfaces.noShadow')}`;

  const card = (
    <PrimitiveCard style={styles.progressCard}>
      <View style={styles.progressCardRow}>
        <View style={styles.progressCardCopy}>
          <Txt variant="label" tone="secondary" style={styles.progressCardLabel}>
            {t('settings.developer.designSystem.components.surfaces.caloriesToday')}
          </Txt>
          <Txt variant="title">
            {t('settings.developer.designSystem.components.surfaces.calories')}
          </Txt>
          <Txt tone="secondary">
            {t('settings.developer.designSystem.components.surfaces.caloriesRemaining')}
          </Txt>
        </View>
        <ProgressRing
          value={1420}
          target={2000}
          preset="compact"
          label={t('settings.developer.designSystem.components.surfaces.caloriesLabel')}
          displayMode="percent"
          animated={false}
        />
      </View>
      <Txt variant="caption" tone="secondary">
        {tokenName}
      </Txt>
    </PrimitiveCard>
  );

  if (!interactive) return card;

  return (
    <Press
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={t(
        'settings.developer.designSystem.components.surfaces.shadowCardAccessibility',
        { tokenName },
      )}>
      {card}
    </Press>
  );
}

/** Statuskarte mit tonfarbener Tönung — Vorbild: ExamplePanel-Farblogik. */
function ToneCard({
  tone,
  icon,
  title,
  caption,
}: {
  tone: ToneKind;
  icon: string;
  title: string;
  caption: string;
}) {
  const { colors } = useTheme();
  const toneColor = colors[tone];

  return (
    <View
      style={[
        styles.toneCard,
        { backgroundColor: withAlpha(toneColor, 0.12), borderColor: toneColor },
      ]}>
      <View style={styles.toneCardHeader}>
        <View style={[styles.toneCardIcon, { backgroundColor: toneColor }]}>
          <Txt tone="onAccent" weight="700">
            {icon}
          </Txt>
        </View>
        <Txt variant="label" tone={tone} weight="700">
          {tone.toUpperCase()}
        </Txt>
      </View>
      <Txt variant="subheading">{title}</Txt>
      <Txt tone="secondary">{caption}</Txt>
    </View>
  );
}

function ControlShowcase() {
  const { t } = useTranslation();
  const [selectedPill, setSelectedPill] = useState(false);
  const [segment, setSegment] = useState<ShowcaseSegment>('all');
  const [quantity, setQuantity] = useState(2);
  const [tappedRow, setTappedRow] = useState<{
    row: SettingsShowcaseRow;
    source: SettingsShowcaseSource;
  } | null>(null);
  const { colors } = useTheme();
  const segmentOptions: { label: string; value: ShowcaseSegment }[] = [
    { label: t('settings.developer.designSystem.components.controls.all'), value: 'all' },
    {
      label: t('settings.developer.designSystem.components.controls.expiringSoon'),
      value: 'soon',
    },
  ];
  const segmentValues = segmentOptions.map(({ label }) => label);
  const settingsRows: Record<SettingsShowcaseRow, string> = {
    notifications: t('settings.developer.designSystem.components.controls.notifications'),
    permissions: t('settings.developer.designSystem.components.controls.permissions'),
  };
  const settingsSources: Record<SettingsShowcaseSource, string> = {
    fam: t('settings.developer.designSystem.components.controls.famUi'),
    expo: t('settings.developer.designSystem.components.controls.expoUi'),
  };
  const selectedSegmentIndex = segmentOptions.findIndex((option) => option.value === segment);

  return (
    <View style={styles.page}>
      <ContractIntro
        title={t('settings.developer.designSystem.components.controls.title')}
        contract={t('settings.developer.designSystem.components.controls.contract')}
        source={t('settings.developer.designSystem.components.controls.source')}
      />
      <Subsection title={t('settings.developer.designSystem.components.controls.buttonVariants')}>
        <View style={styles.stack}>
          <Button
            title={t('settings.developer.designSystem.components.controls.primaryAction')}
            onPress={() => undefined}
          />
          <Button
            title={t('settings.developer.designSystem.components.controls.secondaryAction')}
            variant="secondary"
            onPress={() => undefined}
          />
          <Button
            title={t('settings.developer.designSystem.components.controls.dangerAction')}
            variant="danger"
            onPress={() => undefined}
          />
          <Button
            title={t('settings.developer.designSystem.components.controls.ghostAction')}
            variant="ghost"
            onPress={() => undefined}
          />
          <Button
            title={t('settings.developer.designSystem.components.controls.accentArea')}
            variant="accent"
            accentKey="nourish"
            onPress={() => undefined}
          />
          <Button
            title={t('settings.developer.designSystem.components.controls.asLink')}
            variant="link"
            onPress={() => undefined}
          />
          <Button
            title={t('settings.developer.designSystem.components.controls.largeButton')}
            size="lg"
            onPress={() => undefined}
          />
          <Button
            title={t('settings.developer.designSystem.components.controls.compactButton')}
            size="sm"
            variant="secondary"
            onPress={() => undefined}
          />
          <Button
            title={t('settings.developer.designSystem.components.controls.loading')}
            loading
            onPress={() => undefined}
          />
          <Button
            title={t('settings.developer.designSystem.components.controls.disabled')}
            disabled
            onPress={() => undefined}
          />
        </View>
      </Subsection>
      <Subsection
        title={t('settings.developer.designSystem.components.controls.pressedStyleTitle')}>
        <PressableCallbackProbe />
        <CodeSample>
          {t('settings.developer.designSystem.components.controls.pressedStyleCode')}
        </CodeSample>
      </Subsection>
      <Subsection title={t('settings.developer.designSystem.components.controls.compactActions')}>
        <View style={styles.stack}>
          <CompactActionButton
            label={t('settings.developer.designSystem.components.controls.sort')}
            expanded={false}
            onPress={() => undefined}
          />
          <View style={styles.iconActions}>
            <HeaderIconButton
              label={t('settings.developer.designSystem.components.controls.openFilter')}
              onPress={() => undefined}>
              <Txt variant="body">⌕</Txt>
            </HeaderIconButton>
            <FloatingActionButton
              label={t('settings.developer.designSystem.components.controls.addEntry')}
              onPress={() => undefined}>
              <Txt variant="subheading" tone="onAccent">
                +
              </Txt>
            </FloatingActionButton>
          </View>
        </View>
      </Subsection>
      <Subsection
        title={t('settings.developer.designSystem.components.controls.foundationActions')}>
        <View style={styles.stack}>
          <SectionHeading
            title={t('settings.developer.designSystem.components.controls.section')}
            action={t('settings.developer.designSystem.components.controls.showAll')}
            onAction={() => undefined}
          />
          <PrimitiveButton
            title={t('settings.developer.designSystem.components.controls.foundationButton')}
            icon="check"
            full
            onPress={() => undefined}
          />
          <Row>
            <IconButton
              icon="heart"
              accessibilityLabel={t('settings.developer.designSystem.components.controls.favorite')}
              onPress={() => undefined}
            />
            <Press
              accessibilityRole="button"
              accessibilityLabel={t(
                'settings.developer.designSystem.components.controls.pressPrimitive',
              )}
              onPress={() => undefined}
              style={[styles.pressPrimitive, { backgroundColor: colors.backgroundSoft }]}>
              <Txt weight="700">
                {t('settings.developer.designSystem.components.controls.press')}
              </Txt>
            </Press>
          </Row>
        </View>
      </Subsection>
      <Subsection
        title={t('settings.developer.designSystem.components.controls.inputAndSelection')}>
        <View style={styles.stack}>
          <TextField
            label={t('settings.developer.designSystem.components.controls.productName')}
            placeholder={t(
              'settings.developer.designSystem.components.controls.productPlaceholder',
            )}
          />
          <View style={styles.wrap}>
            <Pill
              label={t('settings.developer.designSystem.components.controls.all')}
              selected={selectedPill}
              onPress={() => setSelectedPill((value) => !value)}
            />
            <Badge
              label={t('settings.developer.designSystem.components.controls.pantry')}
              tone="pantry"
              icon="archive"
            />
            <Badge
              label={t('settings.developer.designSystem.components.controls.warning')}
              tone="nourish"
              icon="alert-circle"
              solid
            />
          </View>
          <QuantityStepper value={quantity} onChange={setQuantity} min={0} max={20} />
        </View>
      </Subsection>
      <Subsection title={t('settings.developer.designSystem.components.controls.nativeDatePicker')}>
        <View style={styles.stack}>
          <Txt variant="label">
            {t('settings.developer.designSystem.components.controls.controlledDateSelection')}
          </Txt>
          <NativeDatePickerExample />
        </View>
        <CodeSample>
          {t('settings.developer.designSystem.components.controls.datePickerCode')}
        </CodeSample>
      </Subsection>
      <Subsection
        title={t('settings.developer.designSystem.components.controls.segmentedControlVariants')}>
        <View style={styles.comparisonGroup}>
          <View style={styles.comparisonExample}>
            <Txt variant="label">
              {t('settings.developer.designSystem.components.controls.famSegmentedControl')}
            </Txt>
            <FamSegmentedControl
              label={t('settings.developer.designSystem.components.controls.view')}
              options={segmentOptions}
              selected={segment}
              onSelect={setSegment}
              selectionRole="tab"
            />
          </View>
          <View style={styles.comparisonExample}>
            <Txt variant="label">
              {t('settings.developer.designSystem.components.controls.expoSegmentedControl')}
            </Txt>
            <ExpoSegmentedControl
              values={segmentValues}
              selectedIndex={selectedSegmentIndex}
              onChange={(event) => {
                const next = segmentOptions[event.nativeEvent.selectedSegmentIndex];
                if (next) setSegment(next.value);
              }}
              style={styles.expoSegmentedControl}
            />
          </View>
        </View>
      </Subsection>
      <Subsection title={t('settings.developer.designSystem.components.controls.modalAndSheets')}>
        <View style={styles.comparisonGroup}>
          <View style={styles.comparisonExample}>
            <Txt variant="label">
              {t('settings.developer.designSystem.components.controls.centerDialog')}
            </Txt>
            <ClassicModalDemo />
          </View>
          <View style={styles.comparisonExample}>
            <Txt variant="label">
              {t('settings.developer.designSystem.components.controls.customBottomSheet')}
            </Txt>
            <ClassicBottomSheetDemo />
          </View>
          <View style={styles.comparisonExample}>
            <Txt variant="label">
              {t('settings.developer.designSystem.components.controls.nativeBottomSheet')}
            </Txt>
            <NativeBottomSheetExample />
          </View>
          <View style={styles.comparisonExample}>
            <Txt variant="label">
              {t('settings.developer.designSystem.components.controls.nativeActionSheet')}
            </Txt>
            <NativeActionSheetExample />
          </View>
        </View>
        <CodeSample>
          {t('settings.developer.designSystem.components.controls.modalCodeHint')}
        </CodeSample>
      </Subsection>
      <Subsection
        title={t('settings.developer.designSystem.components.controls.groupedSettingsList')}>
        <View style={styles.comparisonGroup}>
          <View style={styles.comparisonExample}>
            <Txt variant="label">
              {t('settings.developer.designSystem.components.controls.famSettingsMenu')}
            </Txt>
            <SettingsGroup
              title={t('settings.developer.designSystem.components.controls.exampleGroup')}>
              <SettingsRow
                icon="🔔"
                label={settingsRows.notifications}
                hint={t('settings.developer.designSystem.components.controls.pushEmail')}
                onPress={() => setTappedRow({ row: 'notifications', source: 'fam' })}
              />
              <SettingsRow
                icon="🔐"
                label={settingsRows.permissions}
                onPress={() => setTappedRow({ row: 'permissions', source: 'fam' })}
                last
              />
            </SettingsGroup>
          </View>
          <View style={styles.comparisonExample}>
            <Txt variant="label">
              {t('settings.developer.designSystem.components.controls.expoFieldGroup')}
            </Txt>
            <Host style={styles.expoFieldGroupHost}>
              <FieldGroup>
                <FieldGroup.Section
                  title={t('settings.developer.designSystem.components.controls.exampleGroup')}>
                  <ListItem
                    supportingText={t(
                      'settings.developer.designSystem.components.controls.pushEmail',
                    )}
                    trailing={<Icon name={CHEVRON} size={14} color={colors.textSecondary} />}
                    onPress={() => setTappedRow({ row: 'notifications', source: 'expo' })}>
                    {settingsRows.notifications}
                  </ListItem>
                  <ListItem
                    trailing={<Icon name={CHEVRON} size={14} color={colors.textSecondary} />}
                    onPress={() => setTappedRow({ row: 'permissions', source: 'expo' })}>
                    {settingsRows.permissions}
                  </ListItem>
                </FieldGroup.Section>
              </FieldGroup>
            </Host>
          </View>
        </View>
        <Txt variant="caption" tone="secondary">
          {tappedRow
            ? t('settings.developer.designSystem.components.controls.lastTappedRow', {
                row: settingsRows[tappedRow.row],
                source: settingsSources[tappedRow.source],
              })
            : t('settings.developer.designSystem.components.controls.noRowTapped')}
        </Txt>
        <CodeSample>
          {t('settings.developer.designSystem.components.controls.settingsListCodeHint')}
        </CodeSample>
      </Subsection>
      <ExamplePair
        correct={
          <Button
            title={t('settings.developer.designSystem.components.controls.save')}
            onPress={() => undefined}
          />
        }
        incorrect={
          <Pressable
            accessibilityLabel={t(
              'settings.developer.designSystem.components.controls.badButtonExample',
            )}
            style={[styles.fakeButton, { backgroundColor: '#2FBF71', borderColor: colors.border }]}>
            <Txt color="#FFFFFF" style={{ fontSize: font.sizes.sm }}>
              {t('settings.developer.designSystem.components.controls.save')}
            </Txt>
          </Pressable>
        }
        correctCode={t('settings.developer.designSystem.components.controls.saveButtonCode')}
        incorrectCode={t('settings.developer.designSystem.components.controls.badButtonCode')}
      />
    </View>
  );
}

/** Eigenbau-Sheet: Modal + Backdrop + Handle-Bar, wie in den meisten bestehenden `*-sheet.tsx`-Dateien. */
function ClassicModalDemo() {
  const { t } = useTranslation();
  const { colors } = useTheme();
  const modalStyle = useSheetShadowStyle();
  const [visible, setVisible] = useState(false);

  return (
    <View style={styles.sheetTrigger}>
      <Button
        title={t('settings.developer.designSystem.components.controls.openModal')}
        variant="secondary"
        size="sm"
        onPress={() => setVisible(true)}
      />
      <Modal
        visible={visible}
        transparent
        animationType="fade"
        onRequestClose={() => setVisible(false)}>
        <View style={styles.modalBackdrop}>
          <Pressable
            style={StyleSheet.absoluteFill}
            onPress={() => setVisible(false)}
            accessibilityRole="button"
            accessibilityLabel={t(
              'settings.developer.designSystem.components.controls.closeModalAccessibility',
            )}
          />
          <View style={[styles.classicModal, modalStyle, { backgroundColor: colors.background }]}>
            <Txt variant="heading" weight="700">
              {t('settings.developer.designSystem.components.controls.modalTitle')}
            </Txt>
            <Txt tone="secondary">
              {t('settings.developer.designSystem.components.controls.modalDescription')}
            </Txt>
            <Button
              title={t('settings.developer.designSystem.components.controls.closeModal')}
              onPress={() => setVisible(false)}
            />
          </View>
        </View>
      </Modal>
    </View>
  );
}

/** Eigenbau-Sheet: Modal + Backdrop + Handle-Bar, wie in den meisten bestehenden `*-sheet.tsx`-Dateien. */
function ClassicBottomSheetDemo() {
  const { t } = useTranslation();
  const { colors } = useTheme();
  const sheetStyle = useSheetShadowStyle();
  const [visible, setVisible] = useState(false);

  return (
    <View style={styles.sheetTrigger}>
      <Button
        title={t('settings.developer.designSystem.components.controls.openCustomSheet')}
        variant="secondary"
        size="sm"
        onPress={() => setVisible(true)}
      />
      <Modal
        visible={visible}
        transparent
        animationType="slide"
        onRequestClose={() => setVisible(false)}>
        <View style={StyleSheet.absoluteFill}>
          <Pressable
            style={[StyleSheet.absoluteFill, { backgroundColor: withAlpha(colors.text, 0.35) }]}
            onPress={() => setVisible(false)}
            accessibilityRole="button"
            accessibilityLabel={t(
              'settings.developer.designSystem.components.controls.closeSheetAccessibility',
            )}
          />
          <View style={[styles.classicSheet, sheetStyle, { backgroundColor: colors.background }]}>
            <View style={[styles.sheetHandle, { backgroundColor: colors.border }]} />
            <View style={styles.sheetHeaderRow}>
              <Txt variant="heading" weight="700">
                {t('settings.developer.designSystem.components.controls.sheetTitle')}
              </Txt>
              <Pressable
                onPress={() => setVisible(false)}
                accessibilityRole="button"
                accessibilityLabel={t('settings.developer.designSystem.components.controls.close')}>
                <Txt>✕</Txt>
              </Pressable>
            </View>
            <Txt tone="secondary">
              {t('settings.developer.designSystem.components.controls.customSheetDescription')}
            </Txt>
          </View>
        </View>
      </Modal>
    </View>
  );
}

function NativeBottomSheetExample() {
  const { t } = useTranslation();
  const { colors } = useTheme();
  const [isPresented, setIsPresented] = useState(false);

  return (
    <View style={styles.sheetTrigger}>
      <SwiftUIHost style={styles.nativeHost} seedColor={colors.accent}>
        <SwiftUIVStack>
          <SwiftUIBottomSheet
            isPresented={isPresented}
            onIsPresentedChange={setIsPresented}
            onDismiss={() => setIsPresented(false)}
            anchor={
              <RNHostView matchContents>
                <Button
                  title={t('settings.developer.designSystem.components.controls.openBottomSheet')}
                  variant="secondary"
                  size="sm"
                  onPress={() => setIsPresented(true)}
                />
              </RNHostView>
            }>
            <SwiftUIGroup
              modifiers={[
                presentationDetents([{ fraction: 0.5 }, { fraction: 0.9 }]),
                presentationDragIndicator('visible'),
              ]}>
              <SwiftUIText>
                {t('settings.developer.designSystem.components.controls.pantryDetails')}
              </SwiftUIText>
              <SwiftUIText>
                {t('settings.developer.designSystem.components.controls.nativeSheetDescription')}
              </SwiftUIText>
              <SwiftUIButton
                label={t('settings.developer.designSystem.components.controls.closeSheet')}
                onPress={() => setIsPresented(false)}
              />
            </SwiftUIGroup>
          </SwiftUIBottomSheet>
        </SwiftUIVStack>
      </SwiftUIHost>
    </View>
  );
}

function NativeActionSheetExample() {
  const { t } = useTranslation();
  const { colors } = useTheme();
  const [isPresented, setIsPresented] = useState(false);
  const [lastAction, setLastAction] = useState<'none' | 'edit' | 'share' | 'delete'>('none');

  const actionLabels = {
    edit: t('settings.developer.designSystem.components.controls.edit'),
    share: t('settings.developer.designSystem.components.controls.share'),
    delete: t('settings.developer.designSystem.components.controls.delete'),
  };

  function chooseAction(action: keyof typeof actionLabels) {
    setLastAction(action);
    setIsPresented(false);
  }

  return (
    <View style={styles.sheetTrigger}>
      <SwiftUIHost style={styles.nativeHost} seedColor={colors.accent}>
        <SwiftUIVStack>
          <ConfirmationDialog
            title={t('settings.developer.designSystem.components.controls.manageEntry')}
            isPresented={isPresented}
            onIsPresentedChange={setIsPresented}
            titleVisibility="visible">
            <ConfirmationDialog.Trigger>
              <RNHostView matchContents>
                <Button
                  title={t('settings.developer.designSystem.components.controls.openActionSheet')}
                  variant="secondary"
                  size="sm"
                  onPress={() => setIsPresented(true)}
                />
              </RNHostView>
            </ConfirmationDialog.Trigger>
            <ConfirmationDialog.Message>
              <SwiftUIText>
                {t('settings.developer.designSystem.components.controls.selectAction')}
              </SwiftUIText>
            </ConfirmationDialog.Message>
            <ConfirmationDialog.Actions>
              <SwiftUIButton label={actionLabels.edit} onPress={() => chooseAction('edit')} />
              <SwiftUIButton label={actionLabels.share} onPress={() => chooseAction('share')} />
              <SwiftUIButton
                label={actionLabels.delete}
                role={NATIVE_DESTRUCTIVE_ROLE}
                onPress={() => chooseAction('delete')}
              />
              <SwiftUIButton
                label={t('settings.developer.designSystem.components.controls.cancel')}
                role={NATIVE_CANCEL_ROLE}
              />
            </ConfirmationDialog.Actions>
          </ConfirmationDialog>
        </SwiftUIVStack>
      </SwiftUIHost>
      <Txt variant="caption" tone="secondary">
        {lastAction === 'none'
          ? t('settings.developer.designSystem.components.controls.noActionChosen')
          : t('settings.developer.designSystem.components.controls.actionChosen', {
              action: actionLabels[lastAction],
            })}
      </Txt>
    </View>
  );
}

function NativeDatePickerExample() {
  const { colors } = useTheme();
  const { t, i18n } = useTranslation();
  const [selectedDate, setSelectedDate] = useState(() => new Date(2026, 8, 15, 12));
  const formattedDate = new Intl.DateTimeFormat(i18n.language).format(selectedDate);

  return (
    <View style={styles.nativeDatePickerExample}>
      <SwiftUIHost style={styles.datePickerHost} seedColor={colors.accent}>
        <SwiftUIDatePicker
          title={t('settings.developer.designSystem.components.controls.datePickerTitle')}
          selection={selectedDate}
          displayedComponents={['date']}
          onDateChange={setSelectedDate}
          modifiers={[datePickerStyle('compact')]}
        />
      </SwiftUIHost>
      <Txt variant="caption" tone="secondary">
        {t('settings.developer.designSystem.components.controls.selectedDate', {
          date: formattedDate,
        })}
      </Txt>
    </View>
  );
}

function FeedbackShowcase() {
  const { t } = useTranslation();

  return (
    <View style={styles.page}>
      <ContractIntro
        title={t('settings.developer.designSystem.components.feedback.title')}
        contract={t('settings.developer.designSystem.components.feedback.contract')}
        source={t('settings.developer.designSystem.components.feedback.source')}
      />
      <Subsection title={t('settings.developer.designSystem.components.feedback.semanticStatus')}>
        <View style={styles.stack}>
          <Txt tone="success" weight="700">
            {t('settings.developer.designSystem.components.feedback.savedSuccessfully')}
          </Txt>
          <Txt tone="warning" weight="700">
            {t('settings.developer.designSystem.components.feedback.expiringInTwoDays')}
          </Txt>
          <Txt tone="danger" weight="700">
            {t('settings.developer.designSystem.components.feedback.syncFailed')}
          </Txt>
          <ProgressBar value={0.72} />
        </View>
      </Subsection>
      <Subsection title={t('settings.developer.designSystem.components.feedback.progress')}>
        <View style={styles.centered}>
          <ProgressRing
            value={1420}
            target={2000}
            preset="dashboard"
            displayMode="remaining"
            animated={false}
            label={t('settings.developer.designSystem.components.feedback.caloriesToday')}
          />
        </View>
      </Subsection>
      <Subsection title={t('settings.developer.designSystem.components.feedback.emptyState')}>
        <ExamplePanel
          kind="neutral"
          label={t('settings.developer.designSystem.components.feedback.emptyStateComponent')}>
          <EmptyState
            symbol="archivebox"
            title={t('settings.developer.designSystem.components.feedback.noPantryItems')}
            hint={t('settings.developer.designSystem.components.feedback.addFirstProduct')}
            action={
              <PrimitiveButton
                title={t('settings.developer.designSystem.components.feedback.createEntry')}
                size="sm"
                onPress={() => undefined}
              />
            }
          />
        </ExamplePanel>
      </Subsection>
      <ExamplePair
        correct={
          <View style={styles.stack}>
            <Txt variant="subheading">
              {t('settings.developer.designSystem.components.feedback.noResults')}
            </Txt>
            <Txt tone="secondary">
              {t('settings.developer.designSystem.components.feedback.adjustSearch')}
            </Txt>
            <Button
              title={t('settings.developer.designSystem.components.feedback.addProduct')}
              variant="secondary"
              onPress={() => undefined}
            />
          </View>
        }
        incorrect={
          <Txt color="#999999">
            {t('settings.developer.designSystem.components.feedback.emptyLabel')}
          </Txt>
        }
        correctCode={t('settings.developer.designSystem.components.feedback.emptyStateCode')}
        incorrectCode={t(
          'settings.developer.designSystem.components.feedback.emptyConditionalCode',
        )}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  page: { gap: space.xxl },
  stack: { gap: space.md },
  wrap: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: space.sm },
  progressCard: { gap: space.md },
  progressCardRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: space.lg,
  },
  progressCardCopy: { flex: 1, minWidth: 0, gap: space.xs },
  progressCardLabel: { letterSpacing: 0.6 },
  // Ein Paar für jeden "Fam UI vs. Alternative"-Vergleich in dieser Datei —
  // bewusst nicht pro Vergleich neu benannt, sonst vervielfachen sich
  // identische { gap } -Definitionen bei jedem neuen Beispiel.
  comparisonGroup: { gap: space.lg },
  comparisonExample: { gap: space.xs },
  expoSegmentedControl: { width: '100%', minHeight: 44 },
  sheetTrigger: { alignItems: 'flex-start' },
  nativeHost: { width: '100%' },
  datePickerHost: { width: '100%', minHeight: 48 },
  nativeDatePickerExample: { gap: space.sm },
  modalBackdrop: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: space.lg,
    backgroundColor: 'rgba(0, 0, 0, 0.35)',
  },
  classicModal: {
    width: '100%',
    maxWidth: 360,
    borderRadius: radius.xl,
    padding: space.lg,
    gap: space.sm,
  },
  classicSheet: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    borderTopLeftRadius: radius.xl,
    borderTopRightRadius: radius.xl,
    paddingHorizontal: space.lg,
    paddingTop: space.sm,
    gap: space.sm,
  },
  sheetHandle: {
    alignSelf: 'center',
    width: 42,
    height: 4,
    borderRadius: radius.pill,
    marginBottom: space.sm,
  },
  sheetHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  // FieldGroup ist ein scrollbarer Container (Form/LazyColumn) und hat daher
  // keine natürliche Inhaltshöhe — matchContents kollabiert hier auf 0.
  // In einem ohnehin scrollenden Screen braucht der Host eine feste Höhe.
  expoFieldGroupHost: { width: '100%', height: 220 },
  surfaceSample: {
    minHeight: 64,
    borderWidth: StyleSheet.hairlineWidth,
    borderRadius: radius.md,
    padding: space.md,
    justifyContent: 'center',
  },
  typographyCard: { gap: space.sm },
  typographyRow: { flexDirection: 'row', alignItems: 'baseline', gap: space.sm },
  typographyVariantLabel: { width: 88 },
  typographySample: { flex: 1, minWidth: 0 },
  typographyCompositionCard: { gap: space.xs },
  toneCard: {
    borderWidth: 1,
    borderRadius: radius.lg,
    padding: space.lg,
    gap: space.sm,
  },
  toneCardHeader: { flexDirection: 'row', alignItems: 'center', gap: space.sm },
  toneCardIcon: {
    width: 24,
    height: 24,
    borderRadius: radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  correctGroup: { borderRadius: radius.md, padding: space.lg, gap: space.sm },
  decorativeCards: {
    gap: space.sm,
    padding: space.sm,
    backgroundColor: '#EEEEEE',
    borderRadius: 32,
  },
  randomCard: { padding: 17, backgroundColor: '#FFFFFF', borderRadius: 25 },
  randomPill: { padding: 13, backgroundColor: '#FFF1D9', borderRadius: 999 },
  iconActions: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  fakeButton: {
    height: 37,
    borderWidth: 1,
    borderRadius: 7,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pressPrimitive: {
    minHeight: 44,
    borderRadius: radius.md,
    paddingHorizontal: space.lg,
    alignItems: 'center',
    justifyContent: 'center',
  },
  centered: { alignItems: 'center' },
});
