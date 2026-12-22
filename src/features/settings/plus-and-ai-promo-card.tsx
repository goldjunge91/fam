import { router } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';
import { StyleSheet } from 'react-native-unistyles';
import { radius, space } from '@/components/theme/index';
import { useTheme } from '@/components/theme/ThemeProvider';
import { Card, Press, Txt } from '@/constants/ui';
import { usePremium } from '@/features/premium/premium-provider';

export function PlusAndAiPromoCard() {
  const { colors } = useTheme();
  const { hasPlus, hasAI, isForced } = usePremium();
  const { t } = useTranslation();

  const title =
    hasPlus && hasAI
      ? t('premium.promo.bothTitle')
      : hasPlus
        ? t('premium.promo.plusTitle')
        : hasAI
          ? t('premium.promo.aiTitle')
          : t('premium.promo.title');

  const subtitle =
    hasPlus && hasAI
      ? t('premium.promo.bothHint')
      : hasPlus
        ? t('premium.promo.plusHint')
        : hasAI
          ? t('premium.promo.aiHint')
          : t('premium.promo.hint');

  const actionLabel =
    hasPlus || hasAI
      ? isForced
        ? t('premium.promo.manageForced')
        : t('premium.promo.manage')
      : t('premium.promo.show');
  const accessibilityLabel =
    hasPlus || hasAI ? `${title}. ${actionLabel}` : `${title}. ${subtitle} ${actionLabel}`;

  return (
    <Press
      onPress={() => router.push('/settings/plus-and-ai')}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}>
      <Card padded={false} style={styles.card}>
        <View
          testID="plus-and-ai-promo-surface"
          style={[styles.cardSurface, { backgroundColor: colors.premiumGradientMid }]}>
          <View style={styles.content}>
            {hasPlus || hasAI ? (
              <Txt
                variant="body"
                weight="700"
                color={colors.premiumOnSurface}
                accessibilityRole="text">
                {title}
              </Txt>
            ) : null}
            <Txt variant="body" color={colors.premiumOnSurface}>
              {subtitle}
            </Txt>
            <View style={[styles.action, { backgroundColor: colors.premiumActionBackground }]}>
              <Txt variant="caption" color={colors.premiumActionText} weight="600">
                {actionLabel}
              </Txt>
            </View>
          </View>
        </View>
      </Card>
    </Press>
  );
}

const styles = StyleSheet.create({
  card: {
    flexShrink: 0,
    borderCurve: 'continuous',
  },
  cardSurface: {
    position: 'relative',
    overflow: 'hidden',
    flexShrink: 0,
    borderRadius: radius.lg,
    borderCurve: 'continuous',
  },
  content: {
    position: 'relative',
    zIndex: 1,
    padding: space.xl,
    gap: space.xs,
  },
  action: {
    alignSelf: 'flex-start',
    marginTop: space.sm,
    paddingHorizontal: space.md,
    paddingVertical: space.sm,
    borderRadius: radius.md,
    borderCurve: 'continuous',
  },
});
