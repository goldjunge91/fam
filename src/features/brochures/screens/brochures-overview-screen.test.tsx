import { fireEvent, render, screen, userEvent } from '@testing-library/react-native';
import { Linking } from 'react-native';
import type { BrochurePostalCodeState } from '../hooks/use-brochure-postal-code';

const mockRouterPush = jest.fn();
const mockRetryLocation = jest.fn();
const mockSetManualPostalCode = jest.fn().mockResolvedValue(undefined);
const mockUseDeviceLocation = jest.fn();
const mockOpenDrawer = jest.fn();
const mockOpenProfile = jest.fn();
const mockToggleFavorite = jest.fn().mockResolvedValue(true);
let mockLocation: BrochurePostalCodeState;
let mockSync = {
  isSyncing: false,
  hasSynced: true,
  isScanPending: false,
  hasScanError: false,
};
let mockBrochureQuery: { data: typeof brochureData | undefined; isLoading: boolean };

const brochureData = {
  cacheZip: '10115',
  stores: [
    {
      id: 'rewe',
      name: 'REWE',
      logoUrl: 'https://content-media.bonial.biz/rewe.png',
      active: true,
      isFavorite: true,
    },
    { id: 'aldi', name: 'Aldi', logoUrl: null, active: true, isFavorite: true },
    { id: 'unused', name: 'Unused', logoUrl: null, active: true, isFavorite: false },
  ],
  favorites: [
    {
      id: 'rewe',
      name: 'REWE',
      logoUrl: 'https://content-media.bonial.biz/rewe.png',
      active: true,
      isFavorite: true,
    },
    { id: 'aldi', name: 'Aldi', logoUrl: null, active: true, isFavorite: true },
  ],
  brochures: [
    {
      id: 'brochure-rewe',
      storeId: 'rewe',
      sectorIds: ['DE-48'],
      title: 'REWE Angebote',
      validFrom: '2026-10-10',
      validUntil: '2026-10-16',
      coverImage: 'https://content-media.bonial.biz/rewe-cover.jpg',
    },
    {
      id: 'brochure-aldi',
      storeId: 'aldi',
      sectorIds: ['DE-22'],
      title: 'Aldi Angebote',
      validFrom: '2026-10-10',
      validUntil: '2026-10-16',
      coverImage: 'https://content-media.bonial.biz/aldi-cover.jpg',
    },
  ],
  imageReferences: [],
};

jest.mock('expo-router', () => ({
  useRouter: () => ({ push: (...args: unknown[]) => mockRouterPush(...args) }),
}));
jest.mock('react-native-safe-area-context', () => {
  const { View } = require('react-native');
  return {
    SafeAreaView: View,
    useSafeAreaInsets: () => ({ top: 0, right: 0, bottom: 0, left: 0 }),
  };
});
jest.mock('@/features/navigation/navigation-chrome-provider', () => ({
  useNavigationChrome: () => ({ openDrawer: mockOpenDrawer, openProfile: mockOpenProfile }),
}));
jest.mock('@/features/navigation/use-profile-initials', () => ({
  useProfileAvatar: () => ({ initials: 'MM', avatarUrl: null }),
}));
jest.mock('../hooks/use-brochure-postal-code', () => ({
  useBrochurePostalCode: () => mockLocation,
}));
jest.mock('../hooks/use-brochure-sync', () => ({ useBrochureSync: () => mockSync }));
jest.mock('../hooks/use-brochures', () => ({ useBrochures: () => mockBrochureQuery }));
jest.mock('../hooks/use-toggle-favorite-brochure-store', () => ({
  useToggleFavoriteBrochureStore: () => ({
    mutateAsync: mockToggleFavorite,
    isPending: false,
  }),
}));

const { default: SharedBrochuresOverviewScreen } = jest.requireActual(
  './brochures-overview-screen.tsx',
) as typeof import('./brochures-overview-screen');
const { default: AndroidBrochuresOverviewScreen } = jest.requireActual(
  './brochures-overview-screen.android.tsx',
) as typeof import('./brochures-overview-screen.android');

const screenVariants = [
  ['shared', SharedBrochuresOverviewScreen],
  ['Android', AndroidBrochuresOverviewScreen],
] as const;

describe.each(screenVariants)('BrochuresOverviewScreen (%s)', (_name, ScreenComponent) => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockLocation = {
      status: 'ready',
      postalCode: '10115',
      retry: mockRetryLocation,
      canAskAgain: true,
      isManual: false,
      setManualPostalCode: mockSetManualPostalCode,
      useDeviceLocation: mockUseDeviceLocation,
    };
    mockSync = {
      isSyncing: false,
      hasSynced: true,
      isScanPending: false,
      hasScanError: false,
    };
    mockBrochureQuery = { data: brochureData, isLoading: false };
  });

  it('shows locating, retryable denial and permanent denial states', async () => {
    mockLocation = { ...mockLocation, status: 'locating', postalCode: null };
    const locating = await render(<ScreenComponent />);
    expect(screen.getByText('Standort wird ermittelt…')).toBeOnTheScreen();
    await locating.unmount();

    mockLocation = { ...mockLocation, status: 'error', postalCode: null };
    const failed = await render(<ScreenComponent />);
    expect(screen.getByText('Deine PLZ konnte gerade nicht ermittelt werden.')).toBeOnTheScreen();
    await failed.unmount();

    mockLocation = { ...mockLocation, status: 'denied', postalCode: null, canAskAgain: true };
    const retryable = await render(<ScreenComponent />);
    await fireEvent.press(screen.getByRole('button', { name: 'Erneut versuchen' }));
    expect(mockRetryLocation).toHaveBeenCalledTimes(1);
    await retryable.unmount();

    const openSettings = jest.spyOn(Linking, 'openSettings').mockResolvedValue();
    mockLocation = { ...mockLocation, status: 'denied', postalCode: null, canAskAgain: false };
    await render(<ScreenComponent />);
    await fireEvent.press(screen.getByRole('button', { name: 'Einstellungen öffnen' }));
    expect(openSettings).toHaveBeenCalledTimes(1);
    openSettings.mockRestore();
  });

  it('offers manual postal-code entry for unavailable locations and saves it', async () => {
    const user = userEvent.setup();
    mockLocation = { ...mockLocation, status: 'unavailable', postalCode: null };
    await render(<ScreenComponent />);

    await user.press(screen.getByRole('button', { name: 'PLZ manuell eingeben' }));
    await user.type(screen.getByLabelText('PLZ'), '10117');
    await user.press(screen.getByRole('button', { name: 'Postleitzahl übernehmen' }));

    expect(mockSetManualPostalCode).toHaveBeenCalledWith('10117');
    expect(screen.getByRole('button', { name: 'PLZ manuell eingeben' })).toBeOnTheScreen();
  });

  it('shows synchronized offers with favorite stores, filters them and opens a brochure', async () => {
    const user = userEvent.setup();
    await render(<ScreenComponent />);

    expect(screen.getByText('PLZ 10115')).toBeOnTheScreen();
    expect(screen.getAllByText('1 Prospekt')).toHaveLength(2);
    expect(screen.getByRole('button', { name: 'REWE' })).toBeOnTheScreen();
    expect(screen.getByRole('button', { name: 'Aldi' })).toBeOnTheScreen();
    expect(screen.queryByText('Unused')).not.toBeOnTheScreen();

    await fireEvent.press(screen.getByText('REWE Angebote'));
    expect(mockRouterPush).toHaveBeenCalledWith('/brochures/brochure-rewe');

    await user.press(screen.getByRole('button', { name: 'Aldi' }));
    expect(screen.getByText('Aldi Angebote')).toBeOnTheScreen();
    expect(screen.queryByText('REWE Angebote')).not.toBeOnTheScreen();
  });

  it('shares each store selection between sectors without counting its brochures twice', async () => {
    mockBrochureQuery = {
      data: {
        ...brochureData,
        brochures: brochureData.brochures.map((b) => ({ ...b, sectorIds: ['DE-48', 'DE-22'] })),
      },
      isLoading: false,
    };
    const user = userEvent.setup();
    await render(<ScreenComponent />);
    expect(screen.getByRole('header', { name: 'Supermarkt' })).toHaveTextContent('Supermarkt');
    expect(screen.getByRole('header', { name: 'Discounter' })).toHaveTextContent('Discounter');
    expect(screen.getByText('Aldi Angebote')).toBeOnTheScreen();
    await user.press(screen.getByRole('button', { name: 'Filter öffnen' }));
    expect(screen.getByRole('button', { name: '2 Prospekte anzeigen' })).toBeOnTheScreen();
    const boxes = screen.getAllByRole('checkbox', { name: 'Aldi' });
    expect(boxes).toHaveLength(2);
    await user.press(boxes[0]);
    for (const box of screen.getAllByRole('checkbox', { name: 'Aldi' }))
      expect(box).not.toBeChecked();
    expect(screen.getByRole('button', { name: '1 Prospekte anzeigen' })).toBeOnTheScreen();
    await user.press(screen.getByRole('button', { name: '1 Prospekte anzeigen' }));
    expect(screen.queryByText('Discounter')).not.toBeOnTheScreen();
    expect(screen.getByText('Supermarkt')).toBeOnTheScreen();
    expect(screen.queryByText('Aldi Angebote')).not.toBeOnTheScreen();
    expect(screen.getByText('REWE Angebote')).toBeOnTheScreen();
  });

  it('applies a market filter and restores all markets after reset', async () => {
    const user = userEvent.setup();
    await render(<ScreenComponent />);

    await user.press(screen.getByRole('button', { name: 'Filter öffnen' }));
    await user.press(screen.getByRole('checkbox', { name: 'Aldi' }));
    expect(screen.getByRole('button', { name: '1 Prospekte anzeigen' })).toBeOnTheScreen();
    await user.press(screen.getByRole('button', { name: '1 Prospekte anzeigen' }));

    expect(screen.getByText('REWE Angebote')).toBeOnTheScreen();
    expect(screen.queryByText('Aldi Angebote')).not.toBeOnTheScreen();

    await user.press(screen.getByRole('button', { name: 'Filter öffnen, 1 ausgewählt' }));
    await user.press(screen.getByText('Zurücksetzen'));
    expect(screen.getByRole('button', { name: '2 Prospekte anzeigen' })).toBeOnTheScreen();
    await user.press(screen.getByRole('button', { name: '2 Prospekte anzeigen' }));

    expect(screen.getByText('REWE Angebote')).toBeOnTheScreen();
    expect(screen.getByText('Aldi Angebote')).toBeOnTheScreen();
  });

  it('exposes brochure scopes as accessible selected tabs', async () => {
    const user = userEvent.setup();
    await render(<ScreenComponent />);

    expect(screen.getByRole('tab', { name: 'Alle Märkte', selected: true })).toBeSelected();
    expect(screen.getByRole('tab', { name: 'Favoriten', selected: false })).not.toBeSelected();

    await user.press(screen.getByRole('tab', { name: 'Favoriten' }));

    expect(screen.getByRole('tab', { name: 'Favoriten', selected: true })).toBeSelected();
    expect(screen.getByRole('tab', { name: 'Alle Märkte', selected: false })).not.toBeSelected();
  });

  it('toggles store favorites, keeps the favorites tab visible, and resets market filter via Alle Märkte', async () => {
    const user = userEvent.setup();
    mockBrochureQuery = {
      data: {
        ...brochureData,
        stores: brochureData.stores.map((store) => ({ ...store, isFavorite: false })),
        favorites: [],
      },
      isLoading: false,
    };
    await render(<ScreenComponent />);

    await user.press(screen.getByRole('button', { name: 'REWE zu Favoriten hinzufügen' }));
    expect(mockToggleFavorite).toHaveBeenCalledWith('rewe');

    await user.press(screen.getByRole('tab', { name: 'Favoriten' }));
    expect(
      screen.getByText('Noch keine Favoriten. Tippe auf das Herz neben einem Markt.'),
    ).toBeOnTheScreen();

    await user.press(screen.getByRole('tab', { name: 'Alle Märkte' }));
    await user.press(screen.getByRole('button', { name: 'Aldi' }));
    expect(screen.queryByText('REWE Angebote')).not.toBeOnTheScreen();

    await user.press(screen.getByRole('tab', { name: 'Alle Märkte' }));
    expect(screen.getByText('REWE Angebote')).toBeOnTheScreen();
    expect(screen.getByText('Aldi Angebote')).toBeOnTheScreen();
  });

  it('keeps the active ZIP visible during a background refresh', async () => {
    mockSync = { ...mockSync, isSyncing: true, hasSynced: false };
    await render(<ScreenComponent />);
    expect(screen.getByText('Aldi Angebote')).toBeOnTheScreen();
    expect(screen.queryByRole('progressbar')).not.toBeOnTheScreen();
  });

  it('shows loading, an empty catalog and the manual-location switch', async () => {
    mockBrochureQuery = { data: { ...brochureData, cacheZip: '22043' }, isLoading: false };
    mockSync = {
      isSyncing: true,
      hasSynced: false,
      isScanPending: false,
      hasScanError: false,
    };
    const loading = await render(<ScreenComponent />);
    expect(
      screen.getByRole('progressbar', { name: 'Prospekte für 10115 werden geladen…' }),
    ).toBeBusy();
    expect(screen.getByRole('button', { name: 'PLZ ändern' })).toBeOnTheScreen();
    await loading.unmount();

    mockSync = {
      isSyncing: false,
      hasSynced: true,
      isScanPending: true,
      hasScanError: false,
    };
    mockBrochureQuery = {
      data: { ...brochureData, brochures: [], favorites: [], stores: [] },
      isLoading: false,
    };
    const pending = await render(<ScreenComponent />);
    expect(screen.getByRole('progressbar', { name: 'Erstscan für 10115 läuft' })).toBeBusy();
    expect(screen.getByText('Wenige Min.')).toBeOnTheScreen();
    await pending.unmount();

    mockSync = {
      isSyncing: false,
      hasSynced: true,
      isScanPending: false,
      hasScanError: false,
    };
    mockBrochureQuery = {
      data: { ...brochureData, cacheZip: '22043' },
      isLoading: false,
    };
    const wrongPostalCode = await render(<ScreenComponent />);
    expect(screen.getByRole('header', { name: 'Noch keine Prospekte' })).toBeOnTheScreen();
    await wrongPostalCode.unmount();

    mockSync = {
      isSyncing: false,
      hasSynced: true,
      isScanPending: false,
      hasScanError: true,
    };
    const failedScan = await render(<ScreenComponent />);
    expect(
      screen.getByRole('header', { name: 'Prospekte konnten nicht geladen werden' }),
    ).toBeOnTheScreen();
    await failedScan.unmount();

    mockSync = {
      isSyncing: false,
      hasSynced: true,
      isScanPending: false,
      hasScanError: false,
    };
    mockBrochureQuery = {
      data: { ...brochureData, brochures: [], favorites: [], stores: [] },
      isLoading: false,
    };
    const empty = await render(<ScreenComponent />);
    expect(screen.getByText('Keine Prospekte.')).toBeOnTheScreen();
    await empty.unmount();

    mockLocation = { ...mockLocation, isManual: true };
    await render(<ScreenComponent />);
    await fireEvent.press(screen.getByRole('button', { name: 'Standort verwenden' }));
    expect(mockUseDeviceLocation).toHaveBeenCalledTimes(1);
  });

  it('lets the user cancel postal-code editing', async () => {
    const user = userEvent.setup();
    await render(<ScreenComponent />);
    await user.press(screen.getByRole('button', { name: 'PLZ ändern' }));
    await user.press(screen.getByRole('button', { name: 'Postleitzahl-Eingabe abbrechen' }));
    expect(screen.queryByLabelText('PLZ')).not.toBeOnTheScreen();
  });
});
