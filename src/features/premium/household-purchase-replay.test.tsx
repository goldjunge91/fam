import { QueryClientProvider } from '@tanstack/react-query';
import { act, render, screen, userEvent } from '@testing-library/react-native';
import { Alert } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import PlusAndAiRoute from '@/app/settings/plus-and-ai';
import type { Household } from '@/features/household/api';
import { householdsQueryKey } from '@/features/household/query-keys';
import { buyPackage, restorePurchases } from '@/lib/backend/revenuecat';
import { queryClient } from '@/lib/data/query-client';
import { PremiumProvider } from './premium-provider';

let mockTier: 'plus' | 'ai';
const mockRead = jest.fn();
const mockKey = householdsQueryKey('buyer');

// Die Kaufansicht, der Abgleich und der PremiumProvider teilen denselben QueryClient.
jest.mock('@/lib/data/query-client', () => {
  const { QueryClient } =
    jest.requireActual<typeof import('@tanstack/react-query')>('@tanstack/react-query');
  return { queryClient: new QueryClient({ defaultOptions: { queries: { gcTime: Infinity } } }) };
});
jest.mock('@/features/household/active-household-provider', () => {
  const reactQuery =
    jest.requireActual<typeof import('@tanstack/react-query')>('@tanstack/react-query');
  function useHousehold() {
    const { data } = reactQuery.useQuery<Household[]>({
      queryKey: mockKey,
      queryFn: reactQuery.skipToken,
    });
    return { activeHouseholdId: 'home', activeHousehold: data?.[0] };
  }
  return { useActiveHousehold: useHousehold, useOptionalActiveHousehold: useHousehold };
});
jest.mock('@/features/auth/session-provider', () => ({
  useSession: () => ({ session: { user: { id: 'buyer' } } }),
}));
jest.mock('@/features/navigation/navigation-chrome-provider', () => ({
  useNavigationChrome: () => ({ openProfile: jest.fn() }),
}));
jest.mock('@/features/navigation/use-profile-initials', () => ({
  useProfileAvatar: () => ({ initials: 'QA', avatarUrl: null }),
}));
jest.mock('expo-router', () => ({
  useLocalSearchParams: () => ({ tier: mockTier }),
  router: { canGoBack: () => true, back: jest.fn() },
}));
jest.mock('@/features/premium/paywall', () => ({ presentCustomerCenter: jest.fn() }));
jest.mock('@/features/premium/revenuecat-entitlement-sync', () => ({
  syncRevenueCatAiEntitlement: jest.fn().mockResolvedValue(true),
}));
jest.mock('@/lib/backend/revenuecat', () => ({
  ENTITLEMENT_IDS: { PLUS: 'Plus', AI: 'AI' },
  initPurchases: jest.fn(),
  isPurchasesConfigured: () => false,
  hasEntitlement: (_info: unknown, id: string) => id === (mockTier === 'ai' ? 'AI' : 'Plus'),
  packagesForEntitlement: async () => [
    {
      identifier: '$rc_annual',
      product:
        mockTier === 'ai'
          ? { price: 74.99, priceString: '74,99 €', currencyCode: 'EUR' }
          : { price: 44.99, priceString: '44,99 €', currencyCode: 'EUR' },
    },
  ],
  buyPackage: jest.fn().mockResolvedValue({ kind: 'purchased', customerInfo: {} }),
  restorePurchases: jest.fn().mockResolvedValue({ ok: true, customerInfo: {} }),
}));
jest.mock('@/lib/sync/household-bootstrap-sync', () => ({
  triggerHouseholdsPull: async () => [{ entity: 'households', rowsWritten: 0 }],
}));
jest.mock('@/lib/db/local-client', () => ({
  getActiveDatabaseAccount: () => ({ userId: 'buyer', generation: 1 }),
  getDatabase: async () => ({
    getAllAsync: async () => [{ id: 'home', plus_active: 0, ai_active: 0 }],
  }),
}));
jest.mock('@/lib/backend/supabase/remote-client', () => ({
  getSupabase: () => ({
    from: () => ({
      select: jest.fn().mockReturnThis(),
      eq: jest.fn().mockReturnThis(),
      setHeader: jest.fn().mockReturnThis(),
      abortSignal: jest.fn().mockReturnThis(),
      maybeSingle: mockRead,
    }),
  }),
}));

describe('fam-x6w7o · Kaufdialog ohne App-Wechsel', () => {
  beforeEach(() => {
    jest.useFakeTimers();
    jest.clearAllMocks();
    mockRead.mockReset();
    queryClient.setQueryData(mockKey, [{ id: 'home', plus_active: false, ai_active: false }]);
  });
  afterEach(() => {
    jest.restoreAllMocks();
    queryClient.clear();
    jest.useRealTimers();
  });

  it.each([
    ['plus', 'Plus', false],
    ['ai', 'KI', false],
    ['plus', 'Plus', true],
    ['ai', 'KI', true],
  ] as const)('zeigt %s als %s aktiv, erneuter Versuch %s', async (tier, label, retry) => {
    mockTier = tier;
    const alert = jest.spyOn(Alert, 'alert').mockImplementation(() => {});
    const user = userEvent.setup();
    const row = {
      id: 'home',
      plus_active: false,
      ai_active: false,
      plus_expires_at: null,
      ai_expires_at: null,
    };
    if (retry) mockRead.mockResolvedValueOnce({ data: row, error: null });
    mockRead.mockResolvedValueOnce({ data: { ...row, [`${tier}_active`]: true }, error: null });
    await render(
      <QueryClientProvider client={queryClient}>
        <SafeAreaProvider
          initialMetrics={{
            frame: { x: 0, y: 0, width: 390, height: 844 },
            insets: { top: 47, left: 0, right: 0, bottom: 34 },
          }}>
          <PremiumProvider>
            <PlusAndAiRoute />
          </PremiumProvider>
        </SafeAreaProvider>
      </QueryClientProvider>,
    );
    await user.press(await screen.findByRole('button', { name: /Jahresabo .* starten/ }));
    await act(async () => {
      await jest.advanceTimersByTimeAsync(9500);
    });
    if (retry) {
      expect(screen.queryByText(`${label} ist aktiv`)).not.toBeOnTheScreen();
      const button = alert.mock.calls[0]?.[2]?.find((b) => b.text === 'Erneut versuchen');
      expect(button?.onPress).toBeDefined();
      await act(async () => {
        button?.onPress?.();
        await jest.advanceTimersByTimeAsync(9500);
      });
    }
    expect(await screen.findByRole('header', { name: `${label} ist aktiv` })).toBeVisible();
    expect(screen.queryByRole('button', { name: /Jahresabo .* starten/ })).not.toBeOnTheScreen();
    expect(buyPackage).toHaveBeenCalledTimes(1);
    expect(restorePurchases).toHaveBeenCalledTimes(retry ? 1 : 0);
    expect(alert.mock.calls.at(-1)?.[0]).not.toBe('Haushaltsfreigabe noch nicht aktiv');
  });
});
