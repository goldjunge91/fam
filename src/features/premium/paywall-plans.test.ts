import type { PurchasesPackage } from 'react-native-purchases';
import { i18n } from '@/i18n';
import {
  calculateMonthlyEquivalent,
  calculateSavingsPercent,
  extractPaywallPlans,
} from './paywall-plans';

describe('paywall-plans', () => {
  describe('calculateSavingsPercent', () => {
    it('berechnet 17% Ersparnis bei 49.99 € / Jahr vs 4.99 € / Monat', () => {
      // 4.99 * 12 = 59.88. (59.88 - 49.99) / 59.88 = 0.1651... -> 17%
      const savings = calculateSavingsPercent(49.99, 4.99);
      expect(savings).toBe(17);
    });

    it('berechnet 33% Ersparnis bei 79.99 € / Jahr vs 9.99 € / Monat', () => {
      // 9.99 * 12 = 119.88. (119.88 - 79.99) / 119.88 = 33.27% -> 33%
      const savings = calculateSavingsPercent(79.99, 9.99);
      expect(savings).toBe(33);
    });

    it('liefert null wenn der Jahrespreis teurer oder gleich ist', () => {
      expect(calculateSavingsPercent(120, 10)).toBeNull();
      expect(calculateSavingsPercent(130, 10)).toBeNull();
    });

    it('liefert null bei ungültigen Preisen (<= 0)', () => {
      expect(calculateSavingsPercent(0, 4.99)).toBeNull();
      expect(calculateSavingsPercent(49.99, 0)).toBeNull();
    });
  });

  describe('calculateMonthlyEquivalent', () => {
    it('formatiert den Monatsäquivalent-Preis korrekt', () => {
      const formatted = calculateMonthlyEquivalent(49.99, 'EUR');
      expect(formatted).toMatch(/4,1[67]/);
    });
  });

  describe('extractPaywallPlans', () => {
    it('zeigt ohne Store-Daten keine Preise und keinen Rabatt', () => {
      const result = extractPaywallPlans([], i18n.getFixedT('de'));
      expect(result.yearly.priceString).toBe('');
      expect(result.monthly.priceString).toBe('');
      expect(result.yearly.savingsBadge).toBeNull();
      expect(result.savingsPercent).toBeNull();
    });

    it('extrahiert echte Store-Packages und berechnet variable Ersparnis', () => {
      const mockPackages = [
        {
          identifier: '$rc_annual',
          packageType: 'ANNUAL',
          product: {
            identifier: 'fam_premium_yearly',
            price: 39.99,
            priceString: '39,99 €',
            currencyCode: 'EUR',
            title: 'fam Premium (Jährlich)',
            description: '1 Jahr unbegrenzter Zugriff',
          },
        },
        {
          identifier: '$rc_monthly',
          packageType: 'MONTHLY',
          product: {
            identifier: 'fam_premium_monthly',
            price: 4.99,
            priceString: '4,99 €',
            currencyCode: 'EUR',
            title: 'fam Premium (Monatlich)',
            description: '1 Monat unbegrenzter Zugriff',
          },
        },
      ] as unknown as PurchasesPackage[];

      const result = extractPaywallPlans(mockPackages, i18n.getFixedT('de'));
      // 4.99 * 12 = 59.88. (59.88 - 39.99) / 59.88 = ~33%
      expect(result.yearly.priceString).toBe('39,99 €');
      expect(result.yearly.savingsBadge).toBe('33 % Ersparnis');
      expect(result.monthly.priceString).toBe('4,99 €');

      const [annual, monthly] = mockPackages;
      const plans = (price: number, currencyCode: string, priceString = '9,99 €') =>
        extractPaywallPlans(
          [
            annual,
            { ...monthly, product: { ...monthly.product, price, priceString, currencyCode } },
          ],
          i18n.getFixedT('de'),
        );
      expect(plans(4.99, 'USD').yearly.savingsBadge).toBeNull();
      expect(plans(4.99, 'USD', '$4.99').monthly.package).toBeNull();
      expect(plans(4.99, 'EUR', 'US$4.99').monthly.package).toBeNull();
      expect(plans(4.99, 'CHF', '4.99 CHF').monthly.package).toBeNull();
      expect(plans(1, 'EUR').yearly.savingsBadge).toBeNull();
      expect(plans(Number.NaN, 'EUR').monthly.package).toBeNull();
      expect(plans(4.99, 'EUR', ' ').monthly.package).toBeNull();
    });
  });
});
