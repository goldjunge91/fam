import { act, render, screen, userEvent, waitFor } from '@testing-library/react-native';
import { router } from 'expo-router';
import { Alert, Linking } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import PlusAndAiRoute from '@/app/settings/plus-and-ai';
import { rs } from '@/components/theme/index';
import { pollHouseholdUntilEntitlementActive } from '@/features/premium/household-entitlement-sync';
import { presentCustomerCenter } from '@/features/premium/paywall';
import { syncRevenueCatAiEntitlement } from '@/features/premium/revenuecat-entitlement-sync';
import { buyPackage, packagesForEntitlement, restorePurchases } from '@/lib/backend/revenuecat';

let mockHasPlus = false;
let mockHasAI = false;
const mockRefresh = jest.fn().mockResolvedValue(undefined);
const mockSyncAiEntitlement = jest.mocked(syncRevenueCatAiEntitlement);
const mockPollHousehold = jest.mocked(pollHouseholdUntilEntitlementActive);
const mockPresentCustomerCenter = jest.mocked(presentCustomerCenter);

jest.mock('@/features/navigation/navigation-chrome-provider', () => ({
  useNavigationChrome: () => ({ openProfile: jest.fn() }),
}));

jest.mock('@/features/navigation/use-profile-initials', () => ({
  useProfileAvatar: () => ({ initials: 'MM', avatarUrl: null }),
}));

jest.mock('@/features/premium/premium-provider', () => ({
  usePremium: () => ({
    hasPlus: mockHasPlus,
    hasAI: mockHasAI,
    isForced: false,
    customerInfo: null,
    loading: false,
    refresh: mockRefresh,
  }),
}));

jest.mock('@/features/auth/session-provider', () => ({
  useSession: () => ({ session: { user: { id: 'user-123' } } }),
}));

jest.mock('@/features/household/active-household-provider', () => ({
  useOptionalActiveHousehold: () => ({ activeHouseholdId: 'hh-abc' }),
}));

jest.mock('@/features/premium/paywall', () => ({
  presentCustomerCenter: jest.fn(),
}));

jest.mock('@/features/premium/household-entitlement-sync', () => ({
  pollHouseholdUntilEntitlementActive: jest.fn().mockResolvedValue(true),
}));

jest.mock('@/features/premium/revenuecat-entitlement-sync', () => ({
  syncRevenueCatAiEntitlement: jest.fn().mockResolvedValue(true),
}));

jest.mock('@/lib/backend/revenuecat', () => ({
  ENTITLEMENT_IDS: { PLUS: 'Plus', AI: 'AI' },
  hasEntitlement: (info: { entitlements?: { active?: Record<string, unknown> } }, id: string) =>
    Boolean(info.entitlements?.active?.[id]),
  restorePurchases: jest.fn(),
  packagesForEntitlement: jest.fn().mockResolvedValue([]),
  isPurchasesConfigured: () => false,
  buyPackage: jest.fn(),
}));

let mockTier: string | undefined;
jest.mock('expo-router', () => ({
  useLocalSearchParams: () => ({ tier: mockTier }),
  router: {
    push: jest.fn(),
    replace: jest.fn(),
    back: jest.fn(),
    canGoBack: () => true,
    setParams: jest.fn(({ tier }: { tier: string }) => {
      mockTier = tier;
    }),
  },
}));

function PremiumRoute() {
  return (
    <SafeAreaProvider
      initialMetrics={{
        frame: { x: 0, y: 0, width: 390, height: 844 },
        insets: { top: 47, left: 0, right: 0, bottom: 34 },
      }}>
      <PlusAndAiRoute />
    </SafeAreaProvider>
  );
}

function renderScreen(initialTier: 'plus' | 'ai' = 'plus') {
  mockTier = initialTier;
  return render(<PremiumRoute />);
}

describe('PlusAndAiScreen', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockHasPlus = false;
    mockHasAI = false;
    mockSyncAiEntitlement.mockResolvedValue(true);
    mockPollHousehold.mockResolvedValue(true);
    mockPresentCustomerCenter.mockResolvedValue(undefined);
    mockRefresh.mockResolvedValue(undefined);
    (packagesForEntitlement as jest.Mock).mockReset();
    (packagesForEntitlement as jest.Mock).mockResolvedValue([
      {
        identifier: '$rc_annual',
        product: { price: 44.99, priceString: '44,99 €', currencyCode: 'EUR' },
      },
      {
        identifier: '$rc_monthly',
        product: { price: 4.99, priceString: '4,99 €', currencyCode: 'EUR' },
      },
    ]);
    (buyPackage as jest.Mock).mockReset();
    (restorePurchases as jest.Mock).mockReset();
  });

  it('zeigt die Segmented Tabs Plus/KI', async () => {
    await renderScreen('plus');

    expect(screen.getByRole('tab', { name: 'Plus' })).toBeOnTheScreen();
    expect(screen.getByRole('tab', { name: 'KI' })).toBeOnTheScreen();
  });

  it('zeigt ohne Abo im Plus-Tab den Kauf-Einstieg ohne Upgrade-Banner', async () => {
    await renderScreen('plus');

    expect(screen.getByRole('header', { name: 'Mehr für euren Haushalt' })).toBeOnTheScreen();
    expect(screen.getByText(/Ein Abo schaltet Plus/)).toHaveStyle({ maxWidth: rs(320) });
    expect(screen.queryByText('✦')).not.toBeOnTheScreen();
    expect(screen.getByText('Geführter Kochmodus')).toBeOnTheScreen();
    expect(screen.getByText('Fehlendes direkt einkaufen')).toBeOnTheScreen();
    expect(screen.getByText('Bestände automatisch ergänzen')).toBeOnTheScreen();
    expect(screen.getByRole('radio', { name: /Jahresabo/ })).toHaveStyle({
      flexDirection: 'row',
      minHeight: 76,
    });
    expect(screen.getByRole('button', { name: 'Jahresabo für 44,99 € starten' })).toBeOnTheScreen();
    expect(screen.queryByText('Auf KI upgraden')).not.toBeOnTheScreen();
  });

  it('wechselt zwischen Jahres- und Monatsabo', async () => {
    const user = userEvent.setup();
    await renderScreen('plus');

    await user.press(screen.getByRole('radio', { name: /Monatsabo/ }));

    expect(screen.getByRole('button', { name: 'Monatsabo für 4,99 € starten' })).toBeOnTheScreen();
  });

  it('zeigt beide fehlenden Laufzeiten und lädt nur echte Preise nach', async () => {
    (packagesForEntitlement as jest.Mock).mockResolvedValueOnce([]);
    const user = userEvent.setup();
    await renderScreen('plus');
    for (const title of ['Jahresabo', 'Monatsabo']) {
      expect(screen.getByRole('radio', { name: `${title}, Nicht verfügbar` })).toBeDisabled();
    }
    expect(screen.queryByText(/€|Ersparnis/)).toBeNull();
    expect(screen.getByRole('button', { name: 'Käufe wiederherstellen' })).toBeEnabled();
    await user.press(screen.getByRole('button', { name: 'Preise erneut laden' }));
    expect(screen.getByRole('button', { name: 'Jahresabo für 44,99 € starten' })).toBeEnabled();
    expect(buyPackage).not.toHaveBeenCalled();
  });

  it('bietet bei nur einem Monatsprodukt keinen Jahresrabatt an', async () => {
    (packagesForEntitlement as jest.Mock).mockResolvedValueOnce([
      {
        identifier: '$rc_monthly',
        product: { price: 8.99, priceString: '8,99 €', currencyCode: 'EUR' },
      },
    ]);
    await renderScreen('ai');
    expect(screen.getByRole('radio', { name: 'Jahresabo, Nicht verfügbar' })).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Monatsabo für 8,99 € starten' })).toBeEnabled();
    expect(screen.queryByText(/Ersparnis/)).toBeNull();
  });

  it('verwirft eine verspätete Antwort des vorherigen Tabs', async () => {
    let finishPlus: () => void = () => {
      throw new Error('Plus did not load');
    };
    (packagesForEntitlement as jest.Mock).mockImplementationOnce(
      () =>
        new Promise((resolve) => {
          finishPlus = () =>
            resolve([
              {
                identifier: '$rc_annual',
                product: { price: 44.99, priceString: '44,99 €', currencyCode: 'EUR' },
              },
            ]);
        }),
    );
    (packagesForEntitlement as jest.Mock).mockResolvedValueOnce([
      {
        identifier: '$rc_annual',
        product: { price: 74.99, priceString: '74,99 €', currencyCode: 'EUR' },
      },
    ]);
    const user = userEvent.setup();
    await renderScreen('plus');
    await user.press(screen.getByRole('tab', { name: 'KI' }));
    await screen.rerender(<PremiumRoute />);
    await act(async () => finishPlus());
    expect(screen.getByRole('button', { name: 'Jahresabo für 74,99 € starten' })).toBeEnabled();
    expect(screen.queryByText('44,99 €')).toBeNull();
  });

  it('zeigt mit aktivem Plus die Verwalten-Variante und einen KI-Upgrade-Hinweis', async () => {
    mockHasPlus = true;
    await renderScreen('plus');

    expect(screen.getByRole('header', { name: 'Plus ist aktiv' })).toBeOnTheScreen();
    expect(screen.getByRole('button', { name: 'Abo verwalten' })).toBeOnTheScreen();
    expect(screen.queryByText('Jahresabo')).not.toBeOnTheScreen();
    expect(screen.getByText('Auf KI upgraden')).toBeOnTheScreen();
    expect(screen.getByRole('button', { name: 'Zum KI-Tab wechseln' })).toBeOnTheScreen();
  });

  it('öffnet das Customer Center und aktualisiert den Premium-Status danach', async () => {
    mockHasPlus = true;
    const user = userEvent.setup();
    await renderScreen('plus');

    await user.press(screen.getByRole('button', { name: 'Abo verwalten' }));

    await waitFor(() => expect(mockPresentCustomerCenter).toHaveBeenCalledTimes(1));
    expect(mockRefresh).toHaveBeenCalledTimes(1);
  });

  it('blendet den Upgrade-Hinweis aus, sobald beide Tiers aktiv sind', async () => {
    mockHasPlus = true;
    mockHasAI = true;
    await renderScreen('plus');

    expect(screen.getByRole('header', { name: 'Plus ist aktiv' })).toBeOnTheScreen();
    expect(screen.queryByText('Auf KI upgraden')).not.toBeOnTheScreen();
  });

  it('startet im KI-Tab, wenn ueber tier=ai geoeffnet', async () => {
    await renderScreen('ai');

    expect(screen.getByRole('tab', { name: 'KI', selected: true })).toBeOnTheScreen();
    expect(screen.getByRole('header', { name: 'Kochen mit KI' })).toBeOnTheScreen();
    expect(screen.getByText('KI-Rezeptvorschläge')).toBeOnTheScreen();
  });

  it('folgt Direktlinks in der geöffneten Ansicht und verwendet ohne Angabe Plus', async () => {
    await renderScreen('plus');
    mockTier = 'ai';
    await screen.rerender(<PremiumRoute />);
    expect(screen.getByRole('tab', { name: 'KI' })).toBeSelected();
    expect(screen.getByText('KI-Rezeptvorschläge')).toBeOnTheScreen();

    mockTier = undefined;
    await screen.rerender(<PremiumRoute />);
    expect(screen.getByRole('tab', { name: 'Plus' })).toBeSelected();
    expect(screen.getByText('Geführter Kochmodus')).toBeOnTheScreen();
  });

  it('wechselt per Segmented Tab das aktive Tier', async () => {
    const user = userEvent.setup();
    await renderScreen('plus');

    await user.press(screen.getByRole('tab', { name: 'KI' }));
    expect(router.setParams).toHaveBeenCalledWith({ tier: 'ai' });
    await screen.rerender(<PremiumRoute />);
    expect(screen.getByRole('header', { name: 'Kochen mit KI' })).toBeOnTheScreen();
    expect(screen.queryByText('Geführter Kochmodus')).not.toBeOnTheScreen();

    await user.press(screen.getByRole('tab', { name: 'Plus' }));
    expect(router.setParams).toHaveBeenLastCalledWith({ tier: 'plus' });
    await screen.rerender(<PremiumRoute />);
    expect(screen.getByText('Geführter Kochmodus')).toBeOnTheScreen();
  });

  it('wechselt per Upgrade-Button das aktive Tier', async () => {
    mockHasPlus = true;
    const user = userEvent.setup();
    await renderScreen('plus');

    await user.press(screen.getByRole('button', { name: 'Zum KI-Tab wechseln' }));
    await screen.rerender(<PremiumRoute />);

    expect(screen.getByRole('tab', { name: 'KI', selected: true })).toBeOnTheScreen();
    expect(screen.getByRole('header', { name: 'Kochen mit KI' })).toBeOnTheScreen();
  });

  it('zeigt nach erfolgreichem Plus-Kauf eine Erfolgsmeldung per Alert', async () => {
    const alertSpy = jest.spyOn(Alert, 'alert');
    const mockPkg = {
      identifier: '$rc_annual',
      product: { price: 44.99, priceString: '44,99 €', currencyCode: 'EUR' },
    };
    (packagesForEntitlement as jest.Mock).mockResolvedValue([mockPkg]);
    (buyPackage as jest.Mock).mockResolvedValue({
      kind: 'purchased',
      customerInfo: {},
    });

    const user = userEvent.setup();
    await renderScreen('plus');

    const buyButton = await screen.findByRole('button', {
      name: 'Jahresabo für 44,99 € starten',
    });
    await user.press(buyButton);

    expect(alertSpy).toHaveBeenCalledWith(
      'Erfolgreich',
      'Scrappy Plus ist jetzt für deinen Haushalt aktiv!',
      [{ text: 'Fertig', onPress: expect.any(Function) }],
    );
    const buttons = alertSpy.mock.calls.at(-1)?.[2];
    await buttons?.find((button) => button.text === 'Fertig')?.onPress?.();
    expect(router.back).toHaveBeenCalledTimes(1);
  });

  it('zeigt nach erfolgreichem KI-Kauf eine Erfolgsmeldung per Alert', async () => {
    const alertSpy = jest.spyOn(Alert, 'alert');
    const mockPkg = {
      identifier: '$rc_annual',
      product: { price: 74.99, priceString: '74,99 €', currencyCode: 'EUR' },
    };
    (packagesForEntitlement as jest.Mock).mockResolvedValue([mockPkg]);
    (buyPackage as jest.Mock).mockResolvedValue({
      kind: 'purchased',
      customerInfo: {},
    });

    const user = userEvent.setup();
    await renderScreen('ai');

    const buyButton = await screen.findByRole('button', {
      name: 'Jahresabo für 74,99 € starten',
    });
    await user.press(buyButton);

    expect(alertSpy).toHaveBeenCalledWith(
      'Erfolgreich',
      'Scrappy AI ist jetzt für deinen Haushalt aktiv!',
      [{ text: 'Fertig', onPress: expect.any(Function) }],
    );
    const buttons = alertSpy.mock.calls.at(-1)?.[2];
    await buttons?.find((button) => button.text === 'Fertig')?.onPress?.();
    expect(router.back).toHaveBeenCalledTimes(1);
  });

  it('bietet nach einem Kauf einen erneuten Haushaltsabgleich über Restore an', async () => {
    const alertSpy = jest.spyOn(Alert, 'alert');
    const mockPkg = {
      identifier: '$rc_annual',
      product: { price: 44.99, priceString: '44,99 €', currencyCode: 'EUR' },
    };
    (packagesForEntitlement as jest.Mock).mockResolvedValue([mockPkg]);
    (buyPackage as jest.Mock).mockResolvedValue({
      kind: 'purchased',
      customerInfo: {},
    });
    (restorePurchases as jest.Mock).mockResolvedValue({
      ok: true,
      customerInfo: { entitlements: { active: { Plus: {} } } },
    });
    mockPollHousehold.mockResolvedValueOnce(false).mockResolvedValueOnce(true);

    const user = userEvent.setup();
    await renderScreen('plus');
    await user.press(await screen.findByRole('button', { name: 'Jahresabo für 44,99 € starten' }));

    await waitFor(() =>
      expect(alertSpy).toHaveBeenCalledWith(
        'Haushaltsfreigabe noch nicht aktiv',
        'Dein Abo für Scrappy Plus wurde gefunden, aber die Freigabe für den Haushalt ist noch nicht aktiv. Du kannst es jetzt erneut versuchen.',
        [
          { text: 'Später', style: 'cancel' },
          { text: 'Erneut versuchen', onPress: expect.any(Function) },
        ],
      ),
    );

    const buttons = alertSpy.mock.calls.at(-1)?.[2];
    const retryButton = buttons?.find((button) => button.text === 'Erneut versuchen');
    expect(retryButton?.onPress).toEqual(expect.any(Function));

    await act(async () => {
      retryButton?.onPress?.();
    });
    await waitFor(() => expect(restorePurchases).toHaveBeenCalledTimes(1));
    await waitFor(() =>
      expect(alertSpy).toHaveBeenLastCalledWith(
        'Erfolgreich',
        'Scrappy Plus ist jetzt für deinen Haushalt aktiv!',
        [{ text: 'Fertig', onPress: expect.any(Function) }],
      ),
    );
  });

  it('meldet beim AI-Restore eine noch ausstehende Haushaltsfreigabe', async () => {
    const alertSpy = jest.spyOn(Alert, 'alert');
    (restorePurchases as jest.Mock).mockResolvedValueOnce({
      ok: true,
      customerInfo: { entitlements: { active: { AI: {} } } },
    });
    mockPollHousehold.mockResolvedValueOnce(false);

    const user = userEvent.setup();
    await renderScreen('ai');

    await user.press(screen.getByRole('button', { name: 'Käufe wiederherstellen' }));

    await waitFor(() =>
      expect(alertSpy).toHaveBeenCalledWith(
        'Haushaltsfreigabe noch nicht aktiv',
        'Dein KI-Abo wurde gefunden, aber die Freigabe für den Haushalt ist noch nicht aktiv. Du kannst es jetzt erneut versuchen.',
        [
          { text: 'Später', style: 'cancel' },
          { text: 'Erneut versuchen', onPress: expect.any(Function) },
        ],
      ),
    );
  });

  it('meldet keine Käufe, wenn Restore keine passende aktive Berechtigung findet', async () => {
    const alertSpy = jest.spyOn(Alert, 'alert');
    (restorePurchases as jest.Mock).mockResolvedValueOnce({
      ok: true,
      customerInfo: { entitlements: { active: { Plus: {} } } },
    });
    const user = userEvent.setup();
    await renderScreen('ai');

    await user.press(screen.getByRole('button', { name: 'Käufe wiederherstellen' }));

    await waitFor(() =>
      expect(alertSpy).toHaveBeenCalledWith(
        'Wiederherstellen fehlgeschlagen',
        'Keine aktiven Käufe gefunden.',
      ),
    );
    expect(mockPollHousehold).not.toHaveBeenCalled();
  });

  it('meldet Laden als busy und blockiert den Kauf-CTA', async () => {
    (packagesForEntitlement as jest.Mock).mockImplementationOnce(
      () => new Promise(() => undefined),
    );

    await renderScreen('plus');

    const buyButton = screen.getByRole('button', { name: 'Preise werden geladen' });
    expect(buyButton).toBeDisabled();
    expect(buyButton).toBeBusy();
  });

  it('meldet Wiederherstellen als busy und blockiert Auswahl und Kauf', async () => {
    (restorePurchases as jest.Mock).mockImplementationOnce(() => new Promise(() => undefined));
    const user = userEvent.setup();
    await renderScreen('plus');

    await user.press(screen.getByRole('button', { name: 'Käufe wiederherstellen' }));

    expect(screen.getByRole('button', { name: 'Käufe wiederherstellen' })).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Käufe wiederherstellen' })).toBeBusy();
    expect(screen.getByRole('button', { name: 'Jahresabo für 44,99 € starten' })).toBeDisabled();
    expect(screen.getByRole('radio', { name: /Jahresabo/ })).toBeDisabled();
    expect(screen.getByRole('radio', { name: /Monatsabo/ })).toBeDisabled();
  });

  it('lädt nach einem Preiswechsel beide Preisanzeigen neu und wartet auf eine neue Auswahl', async () => {
    const alertSpy = jest.spyOn(Alert, 'alert');
    (packagesForEntitlement as jest.Mock).mockResolvedValueOnce([
      {
        identifier: '$rc_annual',
        product: { price: 39.99, priceString: '39,99 €', currencyCode: 'EUR' },
      },
    ]);
    jest.mocked(buyPackage).mockResolvedValueOnce({ kind: 'priceChanged' });
    const user = userEvent.setup();
    await renderScreen('plus');
    await user.press(await screen.findByRole('button', { name: 'Jahresabo für 39,99 € starten' }));
    expect(
      await screen.findByRole('button', { name: 'Jahresabo für 44,99 € starten' }),
    ).toBeEnabled();
    expect(screen.getByRole('radio', { name: /Jahresabo, 44,99 €/ })).toBeEnabled();
    expect(screen.queryByText('39,99 €')).toBeNull();
    expect(alertSpy).toHaveBeenCalledWith('Bitte prüfe die aktuellen Preise vor dem Kauf.');
    expect(buyPackage).toHaveBeenCalledTimes(1);
    expect(mockRefresh).not.toHaveBeenCalled();
  });

  it('zeigt einen Kauf-Fehler als Alert an', async () => {
    const alertSpy = jest.spyOn(Alert, 'alert');
    const mockPkg = {
      identifier: '$rc_annual',
      product: { price: 44.99, priceString: '44,99 €', currencyCode: 'EUR' },
    };
    (packagesForEntitlement as jest.Mock).mockResolvedValueOnce([mockPkg]);
    (buyPackage as jest.Mock).mockResolvedValueOnce({
      kind: 'failed',
      error: { code: 'STORE_ERROR', message: 'Storefehler' },
    });
    const user = userEvent.setup();
    await renderScreen('plus');

    await user.press(await screen.findByRole('button', { name: 'Jahresabo für 44,99 € starten' }));

    await waitFor(() => {
      expect(alertSpy).toHaveBeenCalledWith('Kauf fehlgeschlagen', 'Storefehler');
    });
  });

  it('zeigt einen Fehler beim Wiederherstellen als Alert an', async () => {
    const alertSpy = jest.spyOn(Alert, 'alert');
    (restorePurchases as jest.Mock).mockResolvedValueOnce({
      ok: false,
      error: new Error('Restorefehler'),
    });
    const user = userEvent.setup();
    await renderScreen('plus');

    await user.press(screen.getByRole('button', { name: 'Käufe wiederherstellen' }));

    await waitFor(() => {
      expect(alertSpy).toHaveBeenCalledWith('Wiederherstellen fehlgeschlagen', 'Restorefehler');
    });
  });

  it('zeigt Abo-Verlängerungshinweise und öffnet Datenschutz- sowie Nutzungsbedingungen-Links', async () => {
    const openUrlSpy = jest.spyOn(Linking, 'openURL').mockResolvedValue(undefined);
    const user = userEvent.setup();
    await renderScreen('plus');

    expect(screen.getByText(/verlängert sich automatisch/i)).toBeOnTheScreen();

    await user.press(screen.getByRole('button', { name: 'Datenschutz' }));
    expect(openUrlSpy).toHaveBeenCalledWith(expect.stringMatching(/^https:\/\/.+\/datenschutz$/));

    await user.press(screen.getByRole('button', { name: 'Nutzungsbedingungen' }));
    expect(openUrlSpy).toHaveBeenCalledWith(expect.stringMatching(/^https:\/\/.+\/agb$/));

    openUrlSpy.mockRestore();
  });

  it('fängt Fehler beim Öffnen des Customer Centers ab und zeigt eine Meldung an', async () => {
    const alertSpy = jest.spyOn(Alert, 'alert');
    mockHasPlus = true;
    mockPresentCustomerCenter.mockRejectedValueOnce(new Error('Center nicht verfügbar'));
    const user = userEvent.setup();
    await renderScreen('plus');

    await user.press(screen.getByRole('button', { name: 'Abo verwalten' }));

    await waitFor(() => {
      expect(alertSpy).toHaveBeenCalledWith(
        'Abo-Verwaltung fehlgeschlagen',
        'Center nicht verfügbar',
      );
    });
    expect(mockRefresh).toHaveBeenCalledTimes(1);
    expect(screen.getByRole('button', { name: 'Abo verwalten' })).toBeEnabled();
  });
});
