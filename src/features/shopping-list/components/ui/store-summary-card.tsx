import { useTranslation } from 'react-i18next';
import { useWindowDimensions, View } from 'react-native';
import { StyleSheet } from 'react-native-unistyles';
import { font } from '@/components/theme';
import { useTheme } from '@/components/theme/ThemeProvider';
import { ProgressBar } from '@/components/ui/progress-bar';
import { Press, Txt } from '@/constants/ui';
import { formatEuro } from '@/lib/format/format-currency';

interface StoreSummaryCardProps {
  name: string;
  color: string;
  totalCount: number;
  checkedCount: number;
  totalEstimate: number;
  /** Farben der Kategorien mit offenen Artikeln. */
  openCategoryColors: string[];
  onPress: () => void;
}

const MAX_CATEGORY_DOTS = 4;

const styles = StyleSheet.create((theme) => ({
  card: {
    minHeight: 92,
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.space.md,
    paddingHorizontal: theme.space.lg,
    paddingVertical: theme.space.md,
    borderRadius: theme.radius.lg,
    borderWidth: theme.borderWidth.base,
    overflow: 'hidden',
  },
  cardStacked: {
    flexDirection: 'column',
    alignItems: 'stretch',
  },
  stripe: {
    width: 8,
    alignSelf: 'stretch',
    marginVertical: theme.space.md,
    borderRadius: theme.radius.sm,
  },
  stripeStacked: {
    width: '100%',
    height: theme.space.xs,
    alignSelf: 'stretch',
    marginVertical: 0,
  },
  main: {
    flex: 1,
    minWidth: 0,
    gap: theme.space.xs,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    justifyContent: 'space-between',
    gap: theme.space.sm,
  },
  titleRowStacked: {
    flexDirection: 'column',
    alignItems: 'flex-start',
  },
  title: {
    flex: 1,
    minWidth: 0,
  },
  statusRow: {
    minHeight: 18,
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.space.xs,
  },
  dot: {
    width: 7,
    height: 7,
    borderRadius: theme.radius.pill,
  },
  trailing: {
    flexShrink: 0,
    alignItems: 'flex-end',
    gap: theme.space.md,
  },
  trailingStacked: {
    flexDirection: 'row',
    alignSelf: 'stretch',
    justifyContent: 'space-between',
    alignItems: 'baseline',
  },
}));

function withColorAlpha(color: string, alpha: string): string {
  return /^#[0-9a-f]{6}$/i.test(color) ? `${color}${alpha}` : color;
}

export function StoreSummaryCard({
  name,
  color,
  totalCount,
  checkedCount,
  totalEstimate,
  openCategoryColors,
  onPress,
}: StoreSummaryCardProps) {
  const { t } = useTranslation();
  const { fontScale } = useWindowDimensions();
  const { colors: theme } = useTheme();
  const stacked = fontScale >= font.reflowAtScale;
  const progress = totalCount > 0 ? checkedCount / totalCount : 0;
  const isComplete = totalCount > 0 && checkedCount === totalCount;
  const visibleDots = openCategoryColors.slice(0, MAX_CATEGORY_DOTS);

  return (
    <Press
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={t('shoppingList.storeSummaryCard.accessibility', {
        name,
        checked: checkedCount,
        total: totalCount,
        estimate: formatEuro(totalEstimate),
      })}
      style={[
        styles.card,
        stacked && styles.cardStacked,
        {
          backgroundColor: withColorAlpha(color, '16'),
          borderColor: withColorAlpha(color, '66'),
        },
      ]}
      haptic="light">
      {/* Dynamische Markt-Farbe aus der Datenbank */}
      <View style={[styles.stripe, stacked && styles.stripeStacked, { backgroundColor: color }]} />

      <View style={styles.main}>
        <View style={[styles.titleRow, stacked && styles.titleRowStacked]}>
          <Txt variant="body" weight="700" style={styles.title}>
            {name}
          </Txt>
          <Txt variant="caption" tone="secondary">
            {checkedCount} / {totalCount}
          </Txt>
        </View>
        <ProgressBar height={4} value={progress} color={isComplete ? theme.success : color} />
        <View style={styles.statusRow}>
          {totalCount === 0 ? (
            <Txt variant="caption" tone="secondary">
              {t('shoppingList.storeSummaryCard.noItems')}
            </Txt>
          ) : isComplete ? (
            <Txt variant="caption" tone="success" weight="600">
              {t('shoppingList.storeSummaryCard.allDone')}
            </Txt>
          ) : (
            <>
              {visibleDots.map((dotColor) => (
                // Farben sind bereits dedupliziert und daher eindeutige Keys.
                <View key={dotColor} style={[styles.dot, { backgroundColor: dotColor }]} />
              ))}
              <Txt variant="caption" tone="secondary">
                {t('shoppingList.storeSummaryCard.open')}
              </Txt>
            </>
          )}
        </View>
      </View>

      <View style={[styles.trailing, stacked && styles.trailingStacked]}>
        <Txt variant="body" weight="700">
          {formatEuro(totalEstimate)}
        </Txt>
        <Txt variant="body" tone="secondary">
          {t('shoppingList.storeSummaryCard.estimated')}
        </Txt>
      </View>
    </Press>
  );
}
