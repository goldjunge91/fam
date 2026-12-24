import type { TFunction } from 'i18next';
import type { PurchasesPackage } from 'react-native-purchases';

export type PlanPeriod = 'yearly' | 'monthly';

export interface PaywallPlanDetails {
  period: PlanPeriod;
  package: PurchasesPackage | null;
  title: string;
  priceString: string;
  periodLabel: string;
  subtext: string;
  savingsBadge: string | null;
}

export interface ExtractedPaywallPlans {
  yearly: PaywallPlanDetails;
  monthly: PaywallPlanDetails;
  savingsPercent: number | null;
}

/**
 * Ermittelt die variable Ersparnis des Jahresabos gegenüber 12 einzelnen Monaten.
 * Liefert `null` oder 0, wenn kein valider Vergleich möglich ist.
 */
export function calculateSavingsPercent(annualPrice: number, monthlyPrice: number): number | null {
  if (annualPrice <= 0 || monthlyPrice <= 0) return null;
  const fullYearMonthlyCost = monthlyPrice * 12;
  if (annualPrice >= fullYearMonthlyCost) return null;

  const rawSavings = ((fullYearMonthlyCost - annualPrice) / fullYearMonthlyCost) * 100;
  const rounded = Math.round(rawSavings);
  return rounded > 0 ? rounded : null;
}

/**
 * Berechnet das monatliche Preis-Äquivalent für ein Jahresabo.
 */
export function calculateMonthlyEquivalent(
  annualPrice: number,
  currencyCode = 'EUR',
  locale = 'de-DE',
): string {
  if (annualPrice <= 0) {
    return new Intl.NumberFormat(locale, {
      style: 'currency',
      currency: currencyCode,
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }).format(0);
  }
  const monthlyVal = annualPrice / 12;
  try {
    return new Intl.NumberFormat(locale, {
      style: 'currency',
      currency: currencyCode,
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }).format(monthlyVal);
  } catch {
    return `${new Intl.NumberFormat(locale, { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(monthlyVal)} ${currencyCode}`;
  }
}

function pricedPackage(packages: PurchasesPackage[], period: PlanPeriod) {
  const annual = period === 'yearly';
  return (
    packages.find(
      ({ identifier, packageType, product }) =>
        (identifier === (annual ? '$rc_annual' : '$rc_monthly') ||
          packageType === (annual ? 'ANNUAL' : 'MONTHLY')) &&
        Number.isFinite(product?.price) &&
        product.price > 0 &&
        product.currencyCode === 'EUR' &&
        /€|EUR/.test(product.priceString) &&
        !/\$|USD/i.test(product.priceString),
    ) ?? null
  );
}

export function extractPaywallPlans(
  packages: PurchasesPackage[] = [],
  t: TFunction,
  locale = 'de-DE',
): ExtractedPaywallPlans {
  const annualPkg = pricedPackage(packages, 'yearly');
  const monthlyPkg = pricedPackage(packages, 'monthly');
  const savingsPercent =
    annualPkg && monthlyPkg && annualPkg.product.currencyCode === monthlyPkg.product.currencyCode
      ? calculateSavingsPercent(annualPkg.product.price, monthlyPkg.product.price)
      : null;

  const yearlyDetails: PaywallPlanDetails = {
    period: 'yearly',
    package: annualPkg,
    title: t('premium.plans.yearly.title'),
    priceString: annualPkg?.product.priceString ?? '',
    periodLabel: t('premium.plans.yearly.period'),
    subtext: annualPkg
      ? t('premium.plans.yearly.subtext', {
          price: calculateMonthlyEquivalent(
            annualPkg.product.price,
            annualPkg.product.currencyCode,
            locale,
          ),
        })
      : '',
    savingsBadge: savingsPercent
      ? t('premium.plans.yearly.savings', { percent: savingsPercent })
      : null,
  };

  const monthlyDetails: PaywallPlanDetails = {
    period: 'monthly',
    package: monthlyPkg,
    title: t('premium.plans.monthly.title'),
    priceString: monthlyPkg?.product.priceString ?? '',
    periodLabel: t('premium.plans.monthly.period'),
    subtext: t('premium.plans.monthly.subtext'),
    savingsBadge: null,
  };

  return {
    yearly: yearlyDetails,
    monthly: monthlyDetails,
    savingsPercent,
  };
}
