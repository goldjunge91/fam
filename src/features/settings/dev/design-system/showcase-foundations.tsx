import { useTranslation } from 'react-i18next';
import { View } from 'react-native';
import { StyleSheet } from 'react-native-unistyles';

import {
  CONTENT_MAX_WIDTH,
  Colors,
  Fonts,
  font,
  IS_TABLET,
  radius,
  SCREEN_W,
  space,
} from '@/components/theme/index';
import { useTheme } from '@/components/theme/ThemeProvider';
import { Button, Txt, type TxtTone, type TxtVariant } from '@/constants/ui';
import {
  CodeSample,
  ContractIntro,
  ExamplePair,
  Subsection,
  TokenGrid,
  TokenItem,
} from './showcase-shared';

export type FoundationCategory = 'theme' | 'colors' | 'typography' | 'tokens';

const TYPOGRAPHY_VARIANTS = [
  'display',
  'title',
  'heading',
  'subheading',
  'body',
  'label',
  'caption',
] as const satisfies readonly TxtVariant[];

const TEXT_TONES = [
  'primary',
  'secondary',
  'accent',
  'onAccent',
  'success',
  'warning',
  'danger',
  'inverse',
] as const satisfies readonly TxtTone[];

const FONT_SIZE_PREVIEW_LINE_HEIGHTS = {
  micro: 'micro',
  xs: 'caption',
  sm: 'label',
  base: 'body',
  md: 'subheading',
  lg: 'heading',
  xl: 'heading',
  xxl: 'title',
  brand: 'brand',
  xxxl: 'display',
  glyph: 'glyph',
} as const satisfies Record<keyof typeof font.sizes, keyof typeof font.lineHeights>;

function entries<T extends object>(value: T) {
  return Object.entries(value) as [keyof T, T[keyof T]][];
}

export function FoundationsShowcase({ category }: { category: FoundationCategory }) {
  if (category === 'theme') return <ThemeShowcase />;
  if (category === 'colors') return <ColorShowcase />;
  if (category === 'typography') return <TypographyShowcase />;
  return <TokenShowcase />;
}

function ThemeShowcase() {
  const { mode, pref, setPref, colors } = useTheme();
  const { t } = useTranslation();

  return (
    <View style={styles.page}>
      <ContractIntro
        title={t('settings.developer.designSystem.foundations.theme.title')}
        contract={t('settings.developer.designSystem.foundations.theme.contract')}
        source={t('settings.developer.designSystem.foundations.theme.source')}
      />
      <Subsection title={t('settings.developer.designSystem.foundations.theme.activeState')}>
        <TokenGrid>
          <TokenItem name="pref" value={pref} />
          <TokenItem name="mode" value={mode} />
        </TokenGrid>
        <View style={styles.buttonStack}>
          <Button
            title={t('settings.developer.designSystem.foundations.theme.system')}
            variant={pref === 'system' ? 'primary' : 'secondary'}
            onPress={() => setPref('system')}
          />
          <Button
            title={t('settings.developer.designSystem.foundations.theme.light')}
            variant={pref === 'light' ? 'primary' : 'secondary'}
            onPress={() => setPref('light')}
          />
          <Button
            title={t('settings.developer.designSystem.foundations.theme.dark')}
            variant={pref === 'dark' ? 'primary' : 'secondary'}
            onPress={() => setPref('dark')}
          />
        </View>
      </Subsection>
      <ExamplePair
        correct={
          <View
            style={[
              styles.themePreview,
              { backgroundColor: colors.backgroundElement, borderColor: colors.border },
            ]}>
            <Txt variant="heading">
              {t('settings.developer.designSystem.foundations.theme.semanticSurface')}
            </Txt>
            <Txt tone="secondary">
              {t('settings.developer.designSystem.foundations.theme.themeChanges')}
            </Txt>
          </View>
        }
        incorrect={
          <View style={[styles.themePreview, styles.hardcodedPreview]}>
            <Txt color="#20C776" style={styles.badText}>
              {t('settings.developer.designSystem.foundations.theme.hardcodedGreen')}
            </Txt>
            <Txt color="#666666">
              {t('settings.developer.designSystem.foundations.theme.fixedTheme')}
            </Txt>
          </View>
        }
        correctCode={t('settings.developer.designSystem.foundations.theme.correctCode')}
        incorrectCode={t('settings.developer.designSystem.foundations.theme.incorrectCode')}
      />
    </View>
  );
}

function ColorShowcase() {
  const { colors, accent } = useTheme();
  const { t } = useTranslation();

  return (
    <View style={styles.page}>
      <ContractIntro
        title={t('settings.developer.designSystem.foundations.colors.title')}
        contract={t('settings.developer.designSystem.foundations.colors.contract')}
        source={t('settings.developer.designSystem.foundations.colors.source')}
      />
      <Subsection title={t('settings.developer.designSystem.foundations.colors.activePalette')}>
        <TokenGrid>
          {entries(colors).map(([name, value]) => (
            <TokenItem
              key={String(name)}
              name={String(name)}
              value={String(value)}
              color={String(value)}
            />
          ))}
        </TokenGrid>
      </Subsection>
      <Subsection title={t('settings.developer.designSystem.foundations.colors.corePalette')}>
        <TokenGrid>
          {entries(Colors.light).map(([name, lightValue]) => {
            const darkValue = Colors.dark[name];
            return (
              <TokenItem
                key={String(name)}
                name={String(name)}
                value={`${lightValue} · ${darkValue}`}
                preview={
                  <View style={styles.colorPair}>
                    <View style={[styles.colorHalf, { backgroundColor: lightValue }]} />
                    <View style={[styles.colorHalf, { backgroundColor: darkValue }]} />
                  </View>
                }
              />
            );
          })}
        </TokenGrid>
      </Subsection>
      <Subsection title={t('settings.developer.designSystem.foundations.colors.domainAccents')}>
        <TokenGrid>
          {entries(accent).map(([name, value]) => (
            <TokenItem
              key={String(name)}
              name={String(name)}
              value={`${value.main} · ${value.tint}`}
              color={value.main}
            />
          ))}
        </TokenGrid>
      </Subsection>
      <ExamplePair
        correct={
          <Txt tone="success">
            {t('settings.developer.designSystem.foundations.colors.successMessage')}
          </Txt>
        }
        incorrect={
          <Txt color="#2FBF71">
            {t('settings.developer.designSystem.foundations.colors.misusedColor')}
          </Txt>
        }
        correctCode={t('settings.developer.designSystem.foundations.colors.correctCode')}
        incorrectCode={t('settings.developer.designSystem.foundations.colors.incorrectCode')}
      />
    </View>
  );
}

function TypographyShowcase() {
  const { colors } = useTheme();
  const { t } = useTranslation();

  return (
    <View style={styles.page}>
      <ContractIntro
        title={t('settings.developer.designSystem.foundations.typography.title')}
        contract={t('settings.developer.designSystem.foundations.typography.contract')}
        source={t('settings.developer.designSystem.foundations.typography.source')}
      />
      <Subsection title={t('settings.developer.designSystem.foundations.typography.allVariants')}>
        <View style={styles.typeList}>
          {TYPOGRAPHY_VARIANTS.map((variant) => (
            <View key={variant} style={[styles.typeRow, { borderBottomColor: colors.border }]}>
              <Txt variant="caption" tone="secondary">
                {variant}
              </Txt>
              <Txt variant={variant}>
                {t('settings.developer.designSystem.foundations.typography.pangram')}
              </Txt>
            </View>
          ))}
        </View>
      </Subsection>
      <Subsection title={t('settings.developer.designSystem.foundations.typography.allTones')}>
        <View style={[styles.toneBox, { backgroundColor: colors.accent }]}>
          {TEXT_TONES.map((tone) => (
            <Txt key={tone} tone={tone} variant="body" weight="600">
              {tone}
            </Txt>
          ))}
        </View>
      </Subsection>
      <ExamplePair
        correct={
          <View>
            <Txt variant="subheading">
              {t('settings.developer.designSystem.foundations.typography.meal')}
            </Txt>
            <Txt variant="body" tone="secondary">
              {t('settings.developer.designSystem.foundations.typography.calorieSample')}
            </Txt>
          </View>
        }
        incorrect={
          <View>
            <Txt
              style={{
                fontSize: font.sizes.lg,
                lineHeight: font.lineHeights.label,
                fontWeight: '700',
              }}>
              {t('settings.developer.designSystem.foundations.typography.clippedHeading')}
            </Txt>
            <Txt color="#777" style={{ fontSize: font.sizes.xs }}>
              {t('settings.developer.designSystem.foundations.typography.calorieSample')}
            </Txt>
          </View>
        }
        correctCode={t('settings.developer.designSystem.foundations.typography.correctCode')}
        incorrectCode={t('settings.developer.designSystem.foundations.typography.incorrectCode')}
      />
    </View>
  );
}

function TokenShowcase() {
  const { colors } = useTheme();
  const { t } = useTranslation();

  return (
    <View style={styles.page}>
      <ContractIntro
        title={t('settings.developer.designSystem.foundations.tokens.title')}
        contract={t('settings.developer.designSystem.foundations.tokens.contract')}
        source={t('settings.developer.designSystem.foundations.tokens.source')}
      />
      <Subsection title={t('settings.developer.designSystem.foundations.tokens.spacing')}>
        <TokenGrid>
          {entries(space).map(([name, value]) => (
            <TokenItem
              key={String(name)}
              name={`space.${String(name)}`}
              value={`${value}px`}
              preview={
                <View
                  style={[
                    styles.spacePreview,
                    { width: Math.max(4, value), backgroundColor: colors.accent },
                  ]}
                />
              }
            />
          ))}
        </TokenGrid>
      </Subsection>
      <Subsection title={t('settings.developer.designSystem.foundations.tokens.radii')}>
        <TokenGrid>
          {entries(radius).map(([name, value]) => (
            <TokenItem
              key={String(name)}
              name={`radius.${String(name)}`}
              value={`${value}`}
              preview={
                <View
                  style={[
                    styles.radiusPreview,
                    { borderRadius: value, backgroundColor: colors.backgroundSoft },
                  ]}
                />
              }
            />
          ))}
        </TokenGrid>
      </Subsection>
      <Subsection title={t('settings.developer.designSystem.foundations.tokens.platformFonts')}>
        <TokenGrid>
          {entries(Fonts ?? {}).map(([name, value]) => (
            <TokenItem key={String(name)} name={`Fonts.${String(name)}`} value={String(value)} />
          ))}
        </TokenGrid>
      </Subsection>
      <Subsection title={t('settings.developer.designSystem.foundations.tokens.responsiveValues')}>
        <CodeSample>{`SCREEN_W = ${SCREEN_W}\nIS_TABLET = ${IS_TABLET}\nCONTENT_MAX_WIDTH = ${CONTENT_MAX_WIDTH}\nfont.sizes.base = ${font.sizes.base}`}</CodeSample>
      </Subsection>
      <Subsection title={t('settings.developer.designSystem.foundations.tokens.fontSizes')}>
        <TokenGrid>
          {entries(font.sizes).map(([name, value]) => (
            <TokenItem
              key={String(name)}
              name={`font.sizes.${String(name)}`}
              value={`${value}px`}
              preview={
                <View style={[styles.fontPreview, { backgroundColor: colors.backgroundSoft }]}>
                  <Txt
                    style={{
                      fontSize: value,
                      lineHeight: font.lineHeights[FONT_SIZE_PREVIEW_LINE_HEIGHTS[name]],
                    }}>
                    {t('settings.developer.designSystem.foundations.tokens.alphabetSample')}
                  </Txt>
                </View>
              }
            />
          ))}
        </TokenGrid>
      </Subsection>
      <Subsection title={t('settings.developer.designSystem.foundations.tokens.lineHeights')}>
        <TokenGrid>
          {entries(font.lineHeights).map(([name, value]) => (
            <TokenItem
              key={String(name)}
              name={`font.lineHeights.${String(name)}`}
              value={`${value}px`}
              preview={
                <View
                  style={[styles.lineHeightPreview, { backgroundColor: colors.backgroundSoft }]}>
                  <Txt style={{ fontSize: font.sizes.xs, lineHeight: value }}>{'Aa\nBb'}</Txt>
                </View>
              }
            />
          ))}
        </TokenGrid>
      </Subsection>
      <Subsection title={t('settings.developer.designSystem.foundations.tokens.fontWeights')}>
        <TokenGrid>
          {entries(font.weight).map(([name, value]) => (
            <TokenItem
              key={String(name)}
              name={`font.weight.${String(name)}`}
              value={value}
              preview={
                <View style={[styles.fontPreview, { backgroundColor: colors.backgroundSoft }]}>
                  <Txt
                    style={{
                      fontSize: font.sizes.lg,
                      lineHeight: font.lineHeights.heading,
                      fontWeight: value,
                    }}>
                    {t('settings.developer.designSystem.foundations.tokens.alphabetSample')}
                  </Txt>
                </View>
              }
            />
          ))}
        </TokenGrid>
      </Subsection>
      <ExamplePair
        correct={
          <View style={{ gap: space.md }}>
            <Txt>{t('settings.developer.designSystem.foundations.tokens.firstLine')}</Txt>
            <Txt>{t('settings.developer.designSystem.foundations.tokens.secondLine')}</Txt>
          </View>
        }
        incorrect={
          <View style={{ gap: 11 }}>
            <Txt>{t('settings.developer.designSystem.foundations.tokens.firstLine')}</Txt>
            <Txt>{t('settings.developer.designSystem.foundations.tokens.randomSpacing')}</Txt>
          </View>
        }
        correctCode={'<View style={{ gap: space.md }}>…</View>'}
        incorrectCode={'<View style={{ gap: 11 }}>…</View>'}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  page: { gap: space.xxl },
  buttonStack: { gap: space.sm },
  themePreview: { borderWidth: 1, borderRadius: radius.md, padding: space.lg, gap: space.xs },
  hardcodedPreview: { backgroundColor: '#FFFFFF', borderColor: '#DDDDDD' },
  badText: { fontWeight: '700' },
  colorPair: {
    height: 48,
    flexDirection: 'row',
    overflow: 'hidden',
    borderRadius: radius.sm,
  },
  colorHalf: { flex: 1 },
  fontPreview: {
    minHeight: 72,
    borderRadius: radius.sm,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  lineHeightPreview: {
    minHeight: 120,
    borderRadius: radius.sm,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  typeList: { gap: 0 },
  typeRow: {
    gap: space.xs,
    paddingVertical: space.md,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  toneBox: { borderRadius: radius.md, padding: space.lg, gap: space.sm },
  spacePreview: { height: 28, minWidth: 4, borderRadius: radius.sm },
  radiusPreview: { height: 48, width: '100%' },
  shadowPreview: { height: 48, width: '100%', borderRadius: radius.md },
  depthPreview: { height: 48, width: '100%', borderRadius: radius.md },
});
