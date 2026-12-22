import { useTranslation } from 'react-i18next';
import { View } from 'react-native';
import { StyleSheet } from 'react-native-unistyles';

import { Press, Txt } from '@/constants/ui';
import type { ExtractedPaywallPlans, PlanPeriod } from './paywall-plans';

const styles = StyleSheet.create((theme) => ({
  container: {
    width: '100%',
    gap: theme.space.md,
  },
  card: {
    position: 'relative',
    borderWidth: theme.borderWidth.base,
    borderRadius: theme.radius.lg,
    paddingHorizontal: theme.space.lg,
    paddingVertical: theme.space.lg,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    minHeight: 76,
    borderCurve: 'continuous',
    backgroundColor: theme.backgroundElement,
  },
  cardSelected: {
    borderColor: theme.accent,
  },
  cardIdle: {
    borderColor: theme.border,
  },
  cardDisabled: {
    opacity: 0.55,
  },
  savingsBadge: {
    position: 'absolute',
    top: -theme.space.sm,
    right: theme.space.lg,
    paddingHorizontal: theme.space.sm,
    paddingVertical: theme.space.xs,
    borderRadius: theme.radius.pill,
    zIndex: 1,
  },
  planLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.space.md,
    flex: 1,
    paddingRight: theme.space.sm,
  },
  radio: {
    width: 24,
    height: 24,
    borderRadius: theme.radius.pill,
    borderWidth: theme.borderWidth.strong,
    borderColor: theme.border,
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  radioSelected: {
    borderColor: theme.accent,
  },
  radioDot: {
    width: 12,
    height: 12,
    borderRadius: theme.radius.pill,
    backgroundColor: theme.accent,
  },
  planInfo: {
    flex: 1,
    minWidth: 0,
    gap: theme.space.xs,
  },
  priceBlock: {
    alignItems: 'flex-end',
    marginLeft: theme.space.sm,
    flexShrink: 0,
  },
  savingsBadgeBackground: {
    backgroundColor: theme.accent,
  },
}));

interface PaywallPlanCardProps {
  plans: ExtractedPaywallPlans;
  selectedPeriod: PlanPeriod;
  onSelectPeriod: (period: PlanPeriod) => void;
  disabled?: boolean;
  loading: boolean;
}

/**
 * Interaktive Plan-Karten (Variante 1 · Card Stack) zur Auswahl von Monats- oder Jahresabo
 * mit dynamischer %-Ersparnis und Monatsäquivalent.
 */
export function PaywallPlanCard({
  plans,
  selectedPeriod,
  onSelectPeriod,
  disabled = false,
  loading,
}: PaywallPlanCardProps) {
  const { t } = useTranslation();
  return (
    <View
      style={styles.container}
      accessibilityRole="radiogroup"
      accessibilityLabel={t('premium.screen.periodAccessibility')}>
      {(['yearly', 'monthly'] as const).map((period) => {
        const plan = plans[period];
        const available = !!plan.package;
        const selected = available && selectedPeriod === period;
        const locked = disabled || !available;
        const status = t(
          loading ? 'premium.screen.loadingPrices' : 'premium.screen.unavailableTitle',
        );

        return (
          <Press
            key={period}
            onPress={() => onSelectPeriod(period)}
            disabled={locked}
            accessibilityRole="radio"
            accessibilityState={{ selected, disabled: locked }}
            accessibilityLabel={
              available
                ? [plan.title, `${plan.priceString} ${plan.periodLabel}`, plan.savingsBadge]
                    .filter(Boolean)
                    .join(', ')
                : [plan.title, status].join(', ')
            }
            haptic="selection"
            scaleTo={0.98}
            style={[
              styles.card,
              selected ? styles.cardSelected : styles.cardIdle,
              disabled && styles.cardDisabled,
            ]}>
            {plan.savingsBadge ? (
              <View style={[styles.savingsBadge, styles.savingsBadgeBackground]}>
                <Txt variant="caption" tone="onAccent" weight="700">
                  {plan.savingsBadge}
                </Txt>
              </View>
            ) : null}
            <View style={styles.planLeft}>
              {available ? (
                <View style={[styles.radio, selected && styles.radioSelected]}>
                  {selected ? <View style={styles.radioDot} /> : null}
                </View>
              ) : null}
              <View style={styles.planInfo}>
                <Txt variant="body" weight="700">
                  {plan.title}
                </Txt>
                {available ? (
                  <Txt variant="body" tone="secondary">
                    {plan.subtext}
                  </Txt>
                ) : null}
              </View>
            </View>
            {available ? (
              <View style={styles.priceBlock}>
                <Txt variant="body" weight="700">
                  {plan.priceString}
                </Txt>
                <Txt variant="caption" tone="secondary">
                  {plan.periodLabel}
                </Txt>
              </View>
            ) : (
              <Txt variant="body" tone="secondary">
                {loading ? '…' : status}
              </Txt>
            )}
          </Press>
        );
      })}
    </View>
  );
}
