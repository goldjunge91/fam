import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, fireEvent, render, screen, userEvent } from '@testing-library/react-native';
import { Alert, Platform } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { font } from '@/components/theme/index';
import { InventoryScreen } from '@/features/inventory/inventory-screen';
import type { LocalInventoryItem } from '@/features/inventory/use-inventory-items';
import type { LocalInventoryTransaction } from '@/features/inventory/use-inventory-transactions';
import type { StorageLocation } from '@/features/inventory/use-storage-locations';
import { i18n } from '@/i18n';
import type { SyncStatusView } from '@/lib/sync/sync-status';

const mockUpdateQtyMutate = jest.fn();
const mockUpdateExpiryMutate = jest.fn();
const mockUpdateItemMutateAsync = jest.fn().mockResolvedValue({});
const mockOpenMutate = jest.fn();
const mockConsumeMutate = jest.fn();
const mockDeleteMutate = jest.fn();
const mockWasteMutate = jest.fn();
const mockUndoMutate = jest.fn();
const mockRedoMutate = jest.fn();
const mockDiscardConflictMutate = jest.fn();
const mockReconfirmConflictMutate = jest.fn();

let mockItems: LocalInventoryItem[] = [];
let mockItemsLoading = false;
let mockLocations: StorageLocation[] = [];
let mockTransactions: LocalInventoryTransaction[] = [];
let mockTransactionsLoading = false;
let mockTransactionsError = false;
const mockTransactionsRefetch = jest.fn();
let mockUndoPending = false;
let mockSyncStatus: SyncStatusView = { kind: 'hidden' };
let mockParams: Record<string, string> = {};
let mockHouseholdId: string | null = 'hh-1';
const originalPlatformOSDescriptor = Object.getOwnPropertyDescriptor(Platform, 'OS');

jest.mock('react-native-gesture-handler/ReanimatedSwipeable', () => {
  return {
    __esModule: true,
    default: ({ children, renderRightActions }: Record<string, unknown>) => {
      const actions =
        typeof renderRightActions === 'function'
          ? renderRightActions(
              { value: 0 },
              { value: 0 },
              { close: jest.fn(), openLeft: jest.fn(), openRight: jest.fn(), reset: jest.fn() },
            )
          : null;
      return (
        <>
          {children}
          {actions}
        </>
      );
    },
  };
});

jest.mock('@/components/forms/date-wheel-field', () => {
  const { Pressable, Text } = require('react-native');

  return {
    DateWheelField: ({
      label,
      value,
      onChange,
    }: {
      label?: string;
      value: string;
      onChange: (value: string) => void;
    }) => (
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={value ? `${label} ${value} ändern` : `${label} auswählen`}
        onPress={() => onChange('2026-10-31')}>
        <Text>{value}</Text>
      </Pressable>
    ),
  };
});

jest.mock('expo-router', () => ({
  router: { push: jest.fn(), back: jest.fn(), canGoBack: () => false },
  useNavigation: () => ({ canGoBack: () => false, addListener: () => () => {} }),
  useLocalSearchParams: () => mockParams,
}));

jest.mock('@/features/household/active-household-provider', () => ({
  useActiveHousehold: () => ({ activeHouseholdId: mockHouseholdId }),
  useOptionalActiveHousehold: () => ({ activeHouseholdId: mockHouseholdId }),
}));

jest.mock('@/features/inventory/use-storage-locations', () => ({
  useStorageLocations: () => ({ data: mockLocations }),
}));

jest.mock('@/features/inventory/use-inventory-items', () => ({
  useInventoryItems: () => ({ data: mockItems, isLoading: mockItemsLoading }),
}));

jest.mock('@/features/inventory/use-inventory-transactions', () => ({
  ...jest.requireActual('@/features/inventory/use-inventory-transactions'),
  useInventoryTransactions: () => ({
    data: mockTransactions,
    isLoading: mockTransactionsLoading,
    isError: mockTransactionsError,
    refetch: mockTransactionsRefetch,
  }),
}));

jest.mock('@/features/inventory/use-inventory-mutations', () => ({
  useConsumeInventoryItemMutation: () => ({ mutate: mockConsumeMutate, isPending: false }),
  useDeleteInventoryItemMutation: () => ({ mutate: mockDeleteMutate, isPending: false }),
  useUpdateInventoryItemQuantityMutation: () => ({ mutate: mockUpdateQtyMutate, isPending: false }),
  useUpdateFridgeItemMutation: () => ({
    mutate: mockUpdateExpiryMutate,
    mutateAsync: mockUpdateItemMutateAsync,
    isPending: false,
  }),
  useOpenInventoryItemMutation: () => ({ mutate: mockOpenMutate, isPending: false }),
  useWasteInventoryItemMutation: () => ({ mutate: mockWasteMutate, isPending: false }),
  useUndoInventoryTransactionMutation: () => ({
    mutate: mockUndoMutate,
    isPending: mockUndoPending,
  }),
  useRedoInventoryTransactionMutation: () => ({
    mutate: mockRedoMutate,
    isPending: false,
  }),
  useDiscardInventoryConflictMutation: () => ({
    mutate: mockDiscardConflictMutate,
    isPending: false,
    variables: undefined,
  }),
  useReconfirmInventoryConflictMutation: () => ({
    mutate: mockReconfirmConflictMutate,
    isPending: false,
    variables: undefined,
  }),
}));

jest.mock('@/features/inventory/use-inventory-conflicts', () => ({
  useInventoryConflicts: () => new Map(),
}));

jest.mock('@/features/inventory/use-product', () => ({
  useProduct: () => ({ data: null, isLoading: false }),
}));

jest.mock('@/features/navigation/navigation-chrome-provider', () => ({
  useNavigationChrome: () => ({ openDrawer: jest.fn(), openProfile: jest.fn() }),
}));

jest.mock('@/features/navigation/use-profile-initials', () => ({
  useProfileAvatar: () => ({ initials: 'MM', avatarUrl: null }),
}));

jest.mock('@/hooks/use-sync-status', () => ({
  useSyncStatus: () => mockSyncStatus,
}));

async function renderScreen() {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false, gcTime: Number.POSITIVE_INFINITY } },
  });
  const result = await render(
    <QueryClientProvider client={queryClient}>
      <SafeAreaProvider
        initialMetrics={{
          frame: { x: 0, y: 0, width: 390, height: 844 },
          insets: { top: 47, left: 0, right: 0, bottom: 34 },
        }}>
        <InventoryScreen />
      </SafeAreaProvider>
    </QueryClientProvider>,
  );

  // FlashList plant beim Mount ein setTimeout fuers erste Layout (useOnLoad).
  // RNTLs user-event wait()
  // wrapt diesen Schritt selbst NICHT in act() (nur die Event-Dispatches),
  // daher hier explizit VOR der ersten Interaktion abfliessen lassen, statt
  // spaeter unkontrolliert waehrend user.press() zu feuern.
  await act(() => {
    jest.advanceTimersByTime(60);
  });

  return result;
}

async function openLotActions(
  user: ReturnType<typeof userEvent.setup>,
  groupLabel = 'Milch, 2 L',
  lotLabel = 'Milch, 2 L, MHD ohne MHD, Kein Lagerort',
) {
  await user.press(screen.getByRole('button', { name: groupLabel }));
  const groupModal = screen.container.queryAll(
    (instance) =>
      instance.props.visible === true && typeof instance.props.onRequestClose === 'function',
  )[0];
  expect(groupModal).toBeDefined();
  await user.press(screen.getByRole('button', { name: lotLabel }));
  await act(() => groupModal?.props.onDismiss());
}

function makeTransaction(
  overrides: Partial<LocalInventoryTransaction> = {},
): LocalInventoryTransaction {
  return {
    id: 'transaction-1',
    household_id: 'hh-1',
    fridge_item_id: 'item-1',
    product_id: null,
    actor: 'user-1',
    type: 'in',
    quantity: 1,
    location_id: null,
    reason: null,
    previous_expiry_date: null,
    notes: null,
    undone: false,
    created_at: new Date(Date.now() - 60_000).toISOString(),
    item_name: 'Milch',
    item_unit: 'l',
    location_name: null,
    ...overrides,
  };
}

// FlashList plant beim Mount intern ein setTimeout fuers erste Layout,
// das ausserhalb jeder act()-Kontrolle feuert
// ("The current testing environment is not configured to support act(...)")
// und je nach Systemlast mit Interaktionen des Tests kollidiert (siehe
// test/examples/act-and-real-timers-demo/). Fake Timers machen das
// deterministisch statt wall-clock-abhaengig.
beforeEach(() => {
  jest.useFakeTimers();
  jest.setSystemTime(new Date(2026, 9, 29, 12, 0, 0));
});

afterEach(async () => {
  // testing-library.com/docs/using-fake-timers: vor dem Zurueckschalten auf
  // echte Timer noch ausstehende Tasks innerhalb von act() abarbeiten.
  await act(() => {
    jest.runOnlyPendingTimers();
  });
  jest.useRealTimers();
  jest.restoreAllMocks();
  if (originalPlatformOSDescriptor) {
    Object.defineProperty(Platform, 'OS', originalPlatformOSDescriptor);
  }
  await i18n.changeLanguage('de');
});

beforeEach(() => {
  mockParams = {};
  mockHouseholdId = 'hh-1';
  mockItemsLoading = false;
  mockLocations = [];
  mockTransactions = [];
  mockTransactionsLoading = false;
  mockTransactionsError = false;
  mockUndoPending = false;
  mockSyncStatus = { kind: 'hidden' };
  mockItems = [
    {
      id: 'item-1',
      household_id: 'hh-1',
      location_id: null,
      product_id: null,
      name: 'Milch',
      quantity: 2,
      unit: 'l',
      package_size: null,
      package_size_unit: null,
      expiry_date: null,
      added_by: null,
      created_at: '',
      location_kind: null,
      location_name: null,
    },
  ];
  mockUpdateQtyMutate.mockClear();
  mockUpdateExpiryMutate.mockClear();
  mockUpdateItemMutateAsync.mockClear();
  mockOpenMutate.mockClear();
  mockConsumeMutate.mockClear();
  mockDeleteMutate.mockClear();
  mockWasteMutate.mockClear();
  mockUndoMutate.mockClear();
  mockRedoMutate.mockClear();
  mockTransactionsRefetch.mockClear();
});

it('renders inventory controls in English', async () => {
  await i18n.changeLanguage('en');
  await renderScreen();

  expect(screen.getByRole('header', { name: 'Pantry' })).toBeOnTheScreen();
  expect(screen.getByRole('button', { name: 'Search items' })).toBeOnTheScreen();
  expect(screen.queryByText('By shelf life')).not.toBeOnTheScreen();
  expect(
    screen.getByRole('button', { name: 'Change sorting, currently by shelf life' }),
  ).toBeOnTheScreen();
  expect(screen.getByRole('button', { name: 'Milch, 2 L' })).toBeOnTheScreen();
});

it('öffnet beim kurzen Tap die MHD-Auswahl und ändert danach die Losmenge', async () => {
  const user = userEvent.setup();

  await renderScreen();
  await openLotActions(user);

  expect(screen.getByRole('button', { name: 'Bearbeiten' })).toBeOnTheScreen();
  expect(
    screen.getByRole('button', { name: 'Mindesthaltbarkeitsdatum auswählen' }),
  ).toBeOnTheScreen();

  await user.press(screen.getByRole('button', { name: 'Aktuelle Menge erhöhen' }));
  expect(mockUpdateQtyMutate).toHaveBeenCalledWith({
    id: 'item-1',
    household_id: 'hh-1',
    delta: 1,
  });
});

it('setzt den Schutzstatus beim manuellen MHD-Schnellzugriff', async () => {
  const user = userEvent.setup();

  await renderScreen();
  await openLotActions(user);
  await user.press(screen.getByRole('button', { name: 'Mindesthaltbarkeitsdatum auswählen' }));

  expect(mockUpdateExpiryMutate).toHaveBeenCalledWith(
    expect.objectContaining({
      patch: {
        expiry_date: '2026-10-31',
        expiry_user_set: true,
      },
    }),
  );
});

it('öffnet den Option-C-Flow und protokolliert die gewählte Menge', async () => {
  const user = userEvent.setup();

  await renderScreen();
  await openLotActions(user);
  await user.press(screen.getByRole('button', { name: 'Öffnen' }));

  expect(screen.getByRole('header', { name: 'Milch öffnen' })).toBeOnTheScreen();
  expect(screen.getByText('Geöffnete Menge')).toBeOnTheScreen();
  expect(screen.getByText('Versiegelt bleibt')).toBeOnTheScreen();
  expect(screen.getByText('Neu: geöffnet')).toBeOnTheScreen();
  await user.press(screen.getByRole('button', { name: '1 L öffnen' }));

  expect(mockOpenMutate).toHaveBeenCalledWith(
    expect.objectContaining({ item: expect.objectContaining({ id: 'item-1' }), quantity: 1 }),
    expect.any(Object),
  );
  expect(screen.getByRole('header', { name: 'Milch öffnen' })).toBeOnTheScreen();

  const onSuccess = mockOpenMutate.mock.calls[0]?.[1]?.onSuccess;
  expect(onSuccess).toEqual(expect.any(Function));
  await act(() => onSuccess?.());
  expect(screen.queryByRole('header', { name: 'Milch öffnen' })).not.toBeOnTheScreen();
  expect(screen.getByRole('button', { name: 'Milch Verlauf öffnen' })).toBeOnTheScreen();
});

it('bucht Verschwendung mit dem ausgewählten Grund', async () => {
  const user = userEvent.setup();
  mockItems = [
    { ...mockItems[0], id: 'item-1', quantity: 2, expiry_date: '2030-09-03' },
    { ...mockItems[0], id: 'item-2', quantity: 1, expiry_date: '2030-09-12' },
  ];

  await renderScreen();
  await openLotActions(
    user,
    'Milch, 3 L, 2 MHD-Einträge',
    'Milch, 2 L, MHD 03.09.2030, Kein Lagerort',
  );
  await user.press(screen.getByRole('button', { name: 'Wegwerfen' }));
  await user.press(screen.getByRole('radio', { name: 'Schlecht geworden' }));
  await user.press(screen.getByRole('button', { name: 'Als Verschwendung buchen' }));

  expect(mockWasteMutate).toHaveBeenCalledWith(
    expect.objectContaining({ item: expect.objectContaining({ id: 'item-1' }), reason: 'spoiled' }),
    expect.any(Object),
  );

  const onSuccess = mockWasteMutate.mock.calls[0]?.[1]?.onSuccess;
  expect(onSuccess).toEqual(expect.any(Function));
  await act(() => onSuccess?.());
  expect(screen.queryByText('Milch wegwerfen')).not.toBeOnTheScreen();
  expect(screen.getByRole('button', { name: 'Milch Verlauf öffnen' })).toBeOnTheScreen();
});

it('verbraucht ein Los und kehrt nach Erfolg zur Gruppe mit verbleibenden Losen zurück', async () => {
  const user = userEvent.setup();
  mockItems = [
    { ...mockItems[0], id: 'item-1', quantity: 2, expiry_date: '2030-09-03' },
    { ...mockItems[0], id: 'item-2', quantity: 1, expiry_date: '2030-09-12' },
  ];
  mockConsumeMutate.mockImplementationOnce((_input, callbacks) => callbacks.onSuccess?.());

  await renderScreen();
  await openLotActions(
    user,
    'Milch, 3 L, 2 MHD-Einträge',
    'Milch, 2 L, MHD 03.09.2030, Kein Lagerort',
  );
  await user.press(screen.getByRole('button', { name: 'Verbrauchen' }));

  expect(mockConsumeMutate).toHaveBeenCalledWith(
    { id: 'item-1', household_id: 'hh-1' },
    expect.any(Object),
  );
  expect(screen.getByRole('button', { name: 'Milch Verlauf öffnen' })).toBeOnTheScreen();
});

it('kehrt beim Schließen des Öffnen- und Wegwerfen-Sheets ohne Buchung zu den Losaktionen zurück', async () => {
  const user = userEvent.setup();

  await renderScreen();
  await openLotActions(user);
  await user.press(screen.getByRole('button', { name: 'Öffnen' }));
  await user.press(screen.getByRole('button', { name: 'Öffnen schließen' }));
  expect(screen.getByRole('button', { name: 'Bearbeiten' })).toBeOnTheScreen();

  await user.press(screen.getByRole('button', { name: 'Wegwerfen' }));
  await user.press(screen.getByRole('button', { name: 'Verschwendung schließen' }));
  expect(screen.getByRole('button', { name: 'Bearbeiten' })).toBeOnTheScreen();
  expect(mockOpenMutate).not.toHaveBeenCalled();
  expect(mockWasteMutate).not.toHaveBeenCalled();
});

it('kehrt beim Schließen der Losaktionen zur Gruppe mit den MHD-Einträgen zurück', async () => {
  const user = userEvent.setup();
  mockItems = [
    { ...mockItems[0], id: 'item-1', quantity: 2, expiry_date: '2030-09-03' },
    { ...mockItems[0], id: 'item-2', quantity: 1, expiry_date: '2030-09-12' },
  ];

  await renderScreen();
  await openLotActions(
    user,
    'Milch, 3 L, 2 MHD-Einträge',
    'Milch, 2 L, MHD 03.09.2030, Kein Lagerort',
  );
  await user.press(screen.getByRole('button', { name: 'Artikelaktionen schließen' }));

  expect(screen.getByRole('button', { name: 'Milch, 3 L, 2 MHD-Einträge' })).toBeOnTheScreen();
  expect(
    screen.getByRole('button', { name: 'Milch, 1 L, MHD 12.09.2030, Kein Lagerort' }),
  ).toBeOnTheScreen();
});

it('öffnet die Losdetails über die Entfernen-Aktion bei mehreren Losen', async () => {
  const user = userEvent.setup();
  mockItems = [
    { ...mockItems[0], id: 'item-1', quantity: 2, expiry_date: '2030-09-03' },
    { ...mockItems[0], id: 'item-2', quantity: 1, expiry_date: '2030-09-12' },
  ];

  await renderScreen();
  await user.press(screen.getByRole('button', { name: 'Milch mhds anzeigen' }));

  expect(screen.getByRole('button', { name: 'Milch Verlauf öffnen' })).toBeOnTheScreen();
});

it.each([
  { openedAt: undefined, actionLabel: '1 L öffnen', action: 'open' },
  { openedAt: '2026-10-29T12:00:00.000Z', actionLabel: '1 L verbrauchen', action: 'consume' },
] as const)(
  'führt die iOS-Schnellaktion für $action aus',
  async ({ openedAt, actionLabel, action }) => {
    Object.defineProperty(Platform, 'OS', { configurable: true, value: 'ios' });
    mockItems = [{ ...mockItems[0], opened_at: openedAt }];
    const user = userEvent.setup();

    await renderScreen();
    await user.press(screen.getByRole('button', { name: 'Milch, 2 L' }));
    await user.press(screen.getByRole('button', { name: actionLabel }));

    if (action === 'open') {
      expect(mockOpenMutate).toHaveBeenCalledWith({
        item: expect.objectContaining({ id: 'item-1' }),
        quantity: 1,
      });
      expect(mockUpdateQtyMutate).not.toHaveBeenCalled();
    } else {
      expect(mockConsumeMutate).toHaveBeenCalledWith({
        id: 'item-1',
        household_id: 'hh-1',
        quantity: 1,
      });
      expect(mockOpenMutate).not.toHaveBeenCalled();
    }
  },
);

it('öffnet das iOS-Bearbeitungssheet erst nach dem Losaktionen-Sheet und kann es schließen', async () => {
  Object.defineProperty(Platform, 'OS', { configurable: true, value: 'ios' });
  const user = userEvent.setup();

  await renderScreen();
  await openLotActions(user);
  const actionSheetModal = screen.container.queryAll(
    (instance) =>
      typeof instance.props.onRequestClose === 'function' &&
      typeof instance.props.onDismiss === 'function',
  )[0];
  expect(actionSheetModal).toBeDefined();
  await user.press(screen.getByRole('button', { name: 'Bearbeiten' }));

  expect(screen.queryByRole('header', { name: 'Artikel bearbeiten' })).not.toBeOnTheScreen();
  await act(() => actionSheetModal?.props.onDismiss());
  expect(screen.getByRole('header', { name: 'Artikel bearbeiten' })).toBeOnTheScreen();
  await user.press(screen.getByRole('button', { name: 'Artikel bearbeiten schließen' }));

  expect(screen.getByRole('button', { name: 'Bearbeiten' })).toBeOnTheScreen();
  expect(mockUpdateItemMutateAsync).not.toHaveBeenCalled();
});

it('öffnet unter Android die Losaktionen und direkt danach die Artikelbearbeitung', async () => {
  Object.defineProperty(Platform, 'OS', { configurable: true, value: 'android' });
  const user = userEvent.setup();

  await renderScreen();
  await user.press(screen.getByRole('button', { name: 'Milch, 2 L' }));
  await user.press(screen.getByRole('button', { name: 'Milch, 2 L, MHD ohne MHD, Kein Lagerort' }));

  expect(screen.getByRole('button', { name: 'Bearbeiten' })).toBeOnTheScreen();
  await user.press(screen.getByRole('button', { name: 'Bearbeiten' }));

  expect(screen.getByRole('header', { name: 'Artikel bearbeiten' })).toBeOnTheScreen();
});

it('zeigt den leeren Vorratszustand wenn kein Haushalt ausgewählt ist und schreibt nichts', async () => {
  mockHouseholdId = null;

  await renderScreen();

  expect(screen.getByText('Noch kein Haushalt')).toBeOnTheScreen();
  expect(screen.queryByRole('button', { name: 'Artikel suchen' })).not.toBeOnTheScreen();
  expect(mockUpdateQtyMutate).not.toHaveBeenCalled();
  expect(mockOpenMutate).not.toHaveBeenCalled();
});

it('zeigt den leeren Vorrat und Suchhinweis, wenn die Suche keine Artikel trifft', async () => {
  const user = userEvent.setup();
  mockItems = [];

  await renderScreen();
  expect(screen.getByText('Noch keine Artikel hinzugefügt')).toBeOnTheScreen();

  await user.press(screen.getByRole('button', { name: 'Artikel suchen' }));
  await user.type(screen.getByPlaceholderText('Artikel suchen'), 'Käse');
  expect(screen.getByText('Keine Treffer für "Käse"')).toBeOnTheScreen();
  expect(screen.getByText('Prüfe die Schreibweise oder setze die Suche zurück.')).toBeOnTheScreen();

  await user.clear(screen.getByPlaceholderText('Artikel suchen'));
  expect(screen.getByText('Noch keine Artikel hinzugefügt')).toBeOnTheScreen();
  await user.press(screen.getByRole('button', { name: 'Artikel suchen' }));
  expect(screen.queryByPlaceholderText('Artikel suchen')).not.toBeOnTheScreen();
});

it('zeigt bei noch ladendem Vorrat keinen endgültigen Leerzustand', async () => {
  mockItems = [];
  mockItemsLoading = true;

  await renderScreen();

  expect(screen.queryByText('Noch keine Artikel hinzugefügt')).not.toBeOnTheScreen();
});

it('zählt bald fällige Artikel separat von den bald ablaufenden', async () => {
  const dueSoon = new Date();
  dueSoon.setDate(dueSoon.getDate() + 4);
  mockItems = [{ ...mockItems[0], expiry_date: dueSoon.toISOString().split('T')[0] ?? null }];

  await renderScreen();

  expect(
    screen.getByLabelText('0 Artikel laufen bald ab, 1 bald fällig, 1 insgesamt im Vorrat'),
  ).toBeOnTheScreen();
});

it('zeigt den Lagerortzustand und dessen Namen, wenn dort keine Artikel liegen', async () => {
  const user = userEvent.setup();
  mockLocations = [
    {
      id: 'loc-freezer',
      household_id: 'hh-1',
      name: 'Gefrierfach',
      kind: 'freezer',
      sort_order: 0,
    },
  ];

  await renderScreen();
  await user.press(screen.getByRole('button', { name: 'Lagerort auswählen, aktuell Alle' }));
  await user.press(screen.getByRole('menuitem', { name: 'Gefrierfach' }));

  expect(screen.getByText('Gefrierfach ist leer')).toBeOnTheScreen();
  expect(
    screen.getByText('Schließe einen Einkauf ab oder füge Artikel manuell hinzu.'),
  ).toBeOnTheScreen();
});

it('fragt vor dem Entfernen aus dem Aktions-Sheet nach Bestaetigung', async () => {
  const alertSpy = jest.spyOn(Alert, 'alert').mockImplementation(() => {});
  const user = userEvent.setup();

  await renderScreen();
  await user.press(screen.getByRole('button', { name: 'Milch, 2 L' }));
  await user.press(screen.getByRole('button', { name: 'Milch, 2 L, MHD ohne MHD, Kein Lagerort' }));
  await user.press(screen.getByRole('button', { name: 'Milch entfernen' }));

  expect(alertSpy).toHaveBeenCalledWith(
    'Artikel löschen',
    '"Milch" aus dem Vorrat entfernen?',
    expect.arrayContaining([
      expect.objectContaining({ text: 'Abbrechen', style: 'cancel' }),
      expect.objectContaining({ text: 'Löschen', style: 'destructive' }),
    ]),
  );
  expect(mockUpdateQtyMutate).not.toHaveBeenCalled();
  expect(mockDeleteMutate).not.toHaveBeenCalled();

  const buttons = alertSpy.mock.calls[0][2] as { text: string; onPress?: () => void }[];
  buttons.find((b) => b.text === 'Löschen')?.onPress?.();

  expect(mockDeleteMutate).toHaveBeenCalledWith({
    item: expect.objectContaining({ id: 'item-1' }),
  });

  alertSpy.mockRestore();
});

it('fragt auch über die Linkswisch-Aktion vor dem Entfernen nach', async () => {
  const alertSpy = jest.spyOn(Alert, 'alert').mockImplementation(() => {});
  const user = userEvent.setup();

  await renderScreen();
  await user.press(screen.getByRole('button', { name: 'Milch entfernen' }));

  expect(alertSpy).toHaveBeenCalledWith(
    'Artikel löschen',
    '"Milch" aus dem Vorrat entfernen?',
    expect.any(Array),
  );
  alertSpy.mockRestore();
});

it('öffnet Produktinformationen weiterhin per Long Press', async () => {
  const user = userEvent.setup();

  await renderScreen();
  const row = screen.getByRole('button', { name: 'Milch, 2 L' });

  await user.longPress(row);
  expect(screen.getByText('Produktdaten von Open Food Facts')).toBeOnTheScreen();
});

it('bearbeitet einen Vorratsartikel im eigenen Bottom Sheet', async () => {
  const user = userEvent.setup();

  await renderScreen();
  await user.press(screen.getByRole('button', { name: 'Milch, 2 L' }));
  const groupModal = screen.container.queryAll(
    (instance) =>
      instance.props.visible === true && typeof instance.props.onRequestClose === 'function',
  )[0];
  expect(groupModal).toBeDefined();
  expect(groupModal?.props.onDismiss).toEqual(expect.any(Function));
  await user.press(screen.getByRole('button', { name: 'Milch, 2 L, MHD ohne MHD, Kein Lagerort' }));
  expect(screen.queryByRole('button', { name: 'Bearbeiten' })).not.toBeOnTheScreen();
  await act(() => groupModal?.props.onDismiss());
  expect(screen.getByRole('button', { name: 'Bearbeiten' })).toBeOnTheScreen();
  const actionSheetModal = screen.container.queryAll(
    (instance) =>
      typeof instance.props.onRequestClose === 'function' &&
      typeof instance.props.onDismiss === 'function',
  )[0];
  expect(actionSheetModal).toBeDefined();
  await user.press(screen.getByRole('button', { name: 'Bearbeiten' }));

  expect(screen.queryByRole('header', { name: 'Artikel bearbeiten' })).not.toBeOnTheScreen();
  await act(() => actionSheetModal?.props.onDismiss());
  expect(screen.getByRole('header', { name: 'Artikel bearbeiten' })).toBeOnTheScreen();
  await fireEvent.changeText(screen.getByLabelText('Artikelname'), 'Haferdrink');
  await user.press(screen.getByRole('button', { name: 'Menge erhöhen' }));
  await user.press(screen.getByRole('button', { name: 'Änderungen speichern' }));

  expect(mockUpdateItemMutateAsync).toHaveBeenCalledWith(
    expect.objectContaining({
      id: 'item-1',
      household_id: 'hh-1',
      patch: { name: 'Haferdrink' },
      quantityCorrection: { expectedQuantity: 2, newQuantity: 3 },
    }),
  );
});

it('bietet im Vorrat keine Lagerort-Verwaltung an', async () => {
  await renderScreen();
  expect(screen.queryByRole('button', { name: 'Lagerorte verwalten' })).not.toBeOnTheScreen();
});

it('zeigt die Ablauf-Ringe über der kompakten Arbeitsliste', async () => {
  await renderScreen();

  const summaryRow = screen.getByLabelText(
    '0 Artikel laufen bald ab, 0 bald fällig, 1 insgesamt im Vorrat',
  );
  expect(summaryRow).toBeOnTheScreen();
  expect(summaryRow).toHaveStyle({ flexDirection: 'row' });
  expect(screen.getByTestId('inventory-summary-critical')).toHaveStyle({
    overflow: 'visible',
  });
  expect(screen.getByTestId('inventory-summary-soon')).toHaveStyle({
    overflow: 'visible',
  });
  expect(screen.getByText('Läuft bald ab')).toBeTruthy();
  expect(screen.getByText('Bald fällig')).toBeTruthy();
  expect(screen.getByRole('button', { name: 'Milch, 2 L' })).toBeTruthy();
});

it('addiert gleiche Artikel in der Zeile und zeigt jedes MHD im Detail-Sheet', async () => {
  const user = userEvent.setup();
  mockItems = [
    {
      ...mockItems[0],
      id: 'item-1',
      quantity: 2,
      expiry_date: '2026-09-03',
    },
    {
      ...mockItems[0],
      id: 'item-2',
      name: ' milch ',
      quantity: 1,
      expiry_date: '2026-09-12',
    },
  ];

  await renderScreen();
  expect(screen.getByRole('button', { name: 'Milch, 3 L, 2 MHD-Einträge' })).toBeOnTheScreen();
  expect(screen.queryByText(' milch ')).not.toBeOnTheScreen();

  await user.press(screen.getByRole('button', { name: 'Milch, 3 L, 2 MHD-Einträge' }));
  expect(
    screen.getByRole('button', {
      name: 'Milch, 1 L, MHD 12.09.2026, Kein Lagerort',
    }),
  ).toBeOnTheScreen();
  expect(
    screen.getByRole('button', {
      name: 'Milch, 2 L, MHD 03.09.2026, Kein Lagerort',
    }),
  ).toBeOnTheScreen();
});

it('öffnet den Produktverlauf als Vollansicht ohne Gesamtverlaufs-Link', async () => {
  const user = userEvent.setup();

  await renderScreen();
  await user.press(screen.getByRole('button', { name: 'Milch, 2 L' }));
  await user.press(screen.getByRole('button', { name: 'Milch Verlauf öffnen' }));

  expect(screen.getByText('Verlauf zu Milch')).toBeOnTheScreen();
  expect(screen.queryByRole('button', { name: 'Gesamten Verlauf öffnen' })).not.toBeOnTheScreen();
  expect(screen.getByRole('button', { name: 'Milch' })).toBeOnTheScreen();

  await user.press(screen.getByRole('button', { name: 'Milch' }));
  expect(screen.getByRole('button', { name: 'Milch, 2 L' })).toBeOnTheScreen();
  expect(screen.queryByText('Verlauf zu Milch')).not.toBeOnTheScreen();

  await user.press(screen.getByRole('button', { name: 'Milch, 2 L' }));
  await user.press(screen.getByRole('button', { name: 'Milch Verlauf öffnen' }));
  await user.press(screen.getByRole('button', { name: 'Schließen' }));
  expect(screen.queryByText('Verlauf zu Milch')).not.toBeOnTheScreen();
  expect(screen.getByRole('button', { name: 'Milch, 2 L' })).toBeOnTheScreen();
});

it('zeigt den Hinweis bei einem einzelnen Produktverlauf und führt Zurück zur Artikelgruppe', async () => {
  const user = userEvent.setup();
  mockTransactions = [makeTransaction()];

  await renderScreen();
  await user.press(screen.getByRole('button', { name: 'Milch, 2 L' }));
  await user.press(screen.getByRole('button', { name: 'Milch Verlauf öffnen' }));

  expect(
    screen.getByText(
      'Nur ein Eintrag. Dieses Los wurde noch nicht geöffnet, verbraucht oder korrigiert.',
    ),
  ).toBeOnTheScreen();

  await user.press(screen.getByRole('button', { name: 'Milch' }));

  expect(screen.getByRole('button', { name: 'Milch, 2 L' })).toBeOnTheScreen();
  expect(screen.queryByText('Verlauf zu Milch')).not.toBeOnTheScreen();
});

it('zeigt für alle erlaubten Transaktionstypen genau eine Undo-Aktion', async () => {
  const user = userEvent.setup();
  const moveIn = makeTransaction({
    id: 'move-in',
    operation_id: 'move-1',
    operation_legs: 2,
    type: 'in',
  });
  mockTransactions = [
    makeTransaction({ id: 'in', type: 'in' }),
    makeTransaction({ id: 'out', type: 'out' }),
    makeTransaction({ id: 'waste', type: 'waste', reason: 'spoiled' }),
    makeTransaction({ id: 'move-out', operation_id: 'move-1', operation_legs: 2, type: 'out' }),
    moveIn,
  ];

  await renderScreen();
  await user.press(screen.getByRole('button', { name: 'Gesamten Vorratsverlauf öffnen' }));

  expect(screen.getByRole('button', { name: 'Einkauf rückgängig machen' })).toBeOnTheScreen();
  expect(screen.getByRole('button', { name: 'Verbrauch rückgängig machen' })).toBeOnTheScreen();
  expect(screen.getByRole('button', { name: 'Verschwendung rückgängig machen' })).toBeOnTheScreen();
  expect(screen.getByRole('button', { name: 'Verschiebung rückgängig machen' })).toBeOnTheScreen();
  expect(screen.getAllByRole('button', { name: /rückgängig machen/ })).toHaveLength(4);

  await user.press(screen.getByRole('button', { name: 'Verschiebung rückgängig machen' }));
  expect(mockUndoMutate).toHaveBeenCalledWith({ transaction: moveIn }, expect.any(Object));
});

it('blendet eine bereits reversierte Buchung aus dem Undo-Verlauf aus', async () => {
  const user = userEvent.setup();
  mockTransactions = [makeTransaction({ has_reversal: true })];

  await renderScreen();
  await user.press(screen.getByRole('button', { name: 'Gesamten Vorratsverlauf öffnen' }));

  expect(screen.queryByRole('button', { name: /rückgängig machen/ })).not.toBeOnTheScreen();
});

it('deaktiviert alle Undo-Aktionen während eine Gegenbuchung läuft', async () => {
  const user = userEvent.setup();
  mockTransactions = [makeTransaction({ type: 'out' })];
  mockUndoPending = true;

  await renderScreen();
  await user.press(screen.getByRole('button', { name: 'Gesamten Vorratsverlauf öffnen' }));

  const undoButton = screen.getByRole('button', { name: 'Verbrauch rückgängig machen' });
  expect(undoButton.props.accessibilityState).toEqual({ disabled: true });
  await user.press(undoButton);
  expect(mockUndoMutate).not.toHaveBeenCalled();
});

it('zeigt den Ladezustand des Verlaufs', async () => {
  const user = userEvent.setup();
  mockTransactionsLoading = true;

  await renderScreen();
  await user.press(screen.getByRole('button', { name: 'Gesamten Vorratsverlauf öffnen' }));

  expect(screen.getByText('Verlauf wird geladen…')).toBeOnTheScreen();
});

it('zeigt den Fehlerzustand und kann den Verlauf erneut laden', async () => {
  const user = userEvent.setup();
  mockTransactionsError = true;

  await renderScreen();
  await user.press(screen.getByRole('button', { name: 'Gesamten Vorratsverlauf öffnen' }));
  expect(screen.getByText('Verlauf konnte nicht geladen werden.')).toBeOnTheScreen();

  await user.press(screen.getByRole('button', { name: 'Erneut versuchen' }));
  expect(mockTransactionsRefetch).toHaveBeenCalledTimes(1);
});

it('meldet Undo-Fehler mit Details oder einem allgemeinen Hinweis', async () => {
  const alertSpy = jest.spyOn(Alert, 'alert').mockImplementation(() => {});
  const user = userEvent.setup();
  mockTransactions = [makeTransaction({ type: 'out' })];
  mockUndoMutate
    .mockImplementationOnce((_input, callbacks) =>
      callbacks.onError?.(new Error('Eintrag wurde zwischenzeitlich geändert.')),
    )
    .mockImplementationOnce((_input, callbacks) => callbacks.onError?.('offline'));

  await renderScreen();
  await user.press(screen.getByRole('button', { name: 'Gesamten Vorratsverlauf öffnen' }));
  const undoButton = screen.getByRole('button', { name: 'Verbrauch rückgängig machen' });
  await user.press(undoButton);
  await user.press(undoButton);

  expect(alertSpy).toHaveBeenNthCalledWith(
    1,
    'Undo nicht möglich',
    'Eintrag wurde zwischenzeitlich geändert.',
  );
  expect(alertSpy).toHaveBeenNthCalledWith(
    2,
    'Undo nicht möglich',
    'Bitte später erneut versuchen.',
  );
  expect(mockUpdateQtyMutate).not.toHaveBeenCalled();
  alertSpy.mockRestore();
});

it('kennzeichnet den Verlauf bei Offline-Betrieb als lokale Daten', async () => {
  const user = userEvent.setup();
  mockSyncStatus = { kind: 'offline', pendingCount: 2 };

  await renderScreen();
  await user.press(screen.getByRole('button', { name: 'Gesamten Vorratsverlauf öffnen' }));

  expect(screen.getByText('Offline: lokale Daten werden angezeigt.')).toBeOnTheScreen();
});

describe('Sortier-Toggle MHD/Name (#71)', () => {
  beforeEach(() => {
    const soon = new Date();
    soon.setDate(soon.getDate() + 2);
    mockItems = [
      {
        id: 'item-apfel',
        household_id: 'hh-1',
        location_id: null,
        product_id: null,
        name: 'Apfel',
        quantity: 1,
        unit: 'piece',
        package_size: null,
        package_size_unit: null,
        expiry_date: null, // bucket 'none' -> steht bei MHD-Sortierung hinten
        added_by: null,
        created_at: '',
        location_kind: null,
        location_name: null,
      },
      {
        id: 'item-zwiebel',
        household_id: 'hh-1',
        location_id: null,
        product_id: null,
        name: 'Zwiebel',
        quantity: 1,
        unit: 'piece',
        package_size: null,
        package_size_unit: null,
        expiry_date: soon.toISOString().split('T')[0], // bucket 'soon' -> steht bei MHD-Sortierung vorn
        added_by: null,
        created_at: '',
        location_kind: null,
        location_name: null,
      },
    ];
  });

  function itemOrder() {
    return screen.getAllByLabelText(/Stück$/).map((el) => el.props.accessibilityLabel as string);
  }

  it('sortiert standardmaessig nach MHD (bald ablaufend zuerst)', async () => {
    await renderScreen();
    expect(itemOrder()).toEqual(['Zwiebel, 1 Stück', 'Apfel, 1 Stück']);
  });

  // Die umsortierte Reihenfolge selbst prueft visible-items.test.ts: FlashList
  // recycelt Zeilen-Views, dadurch bleibt die Reihenfolge im Testbaum nach einem
  // Re-Sort auf dem Mount-Stand stehen (visuell wird ueber Layout positioniert).
  // Am Screen bleibt pruefbar, dass der Toggle den Sortiermodus umschaltet.
  it('schaltet den Sortiermodus per Toggle auf alphabetisch um', async () => {
    const user = userEvent.setup();
    await renderScreen();
    expect(screen.queryByText('Nach Haltbarkeit')).not.toBeOnTheScreen();
    expect(screen.getByText('Sortieren')).toHaveStyle({
      fontSize: font.sizes.base,
      lineHeight: font.lineHeights.body,
      fontWeight: '600',
    });
    await user.press(
      screen.getByRole('button', {
        name: 'Sortierung ändern, aktuell nach Haltbarkeit',
      }),
    );
    expect(
      screen.getByRole('button', { name: 'Sortierung ändern, aktuell alphabetisch' }),
    ).toBeOnTheScreen();
    await user.press(
      screen.getByRole('button', { name: 'Sortierung ändern, aktuell alphabetisch' }),
    );
    expect(
      screen.getByRole('button', { name: 'Sortierung ändern, aktuell nach Haltbarkeit' }),
    ).toBeOnTheScreen();
  });
});

describe('filter=expiring vom Dashboard-Widget (#73)', () => {
  beforeEach(() => {
    mockParams = { filter: 'expiring' };
    const soon = new Date();
    soon.setDate(soon.getDate() + 1);
    const farAway = new Date();
    farAway.setDate(farAway.getDate() + 30);
    mockItems = [
      {
        id: 'item-critical',
        household_id: 'hh-1',
        location_id: 'loc-1',
        product_id: null,
        name: 'Bald abgelaufen',
        quantity: 1,
        unit: 'piece',
        package_size: null,
        package_size_unit: null,
        expiry_date: soon.toISOString().split('T')[0],
        added_by: null,
        created_at: '',
        location_kind: null,
        location_name: null,
      },
      {
        id: 'item-ok',
        household_id: 'hh-1',
        location_id: 'loc-2',
        product_id: null,
        name: 'Noch lange haltbar',
        quantity: 1,
        unit: 'piece',
        package_size: null,
        package_size_unit: null,
        expiry_date: farAway.toISOString().split('T')[0],
        added_by: null,
        created_at: '',
        location_kind: null,
        location_name: null,
      },
    ];
  });

  it('zeigt nur bald ablaufende/abgelaufene Artikel, unabhaengig vom Lagerort-Tab', async () => {
    await renderScreen();
    expect(screen.getByText('Bald abgelaufen')).toBeTruthy();
    expect(screen.queryByText('Noch lange haltbar')).not.toBeOnTheScreen();
  });

  it('zeigt den leeren Hinweis, wenn aus dem Dashboard keine bald fälligen Artikel mehr übrig sind', async () => {
    const notExpiringSoon = new Date();
    notExpiringSoon.setDate(notExpiringSoon.getDate() + 30);
    mockItems = [
      {
        ...mockItems[0],
        expiry_date: notExpiringSoon.toISOString().split('T')[0] ?? null,
      },
    ];

    await renderScreen();

    expect(screen.getByText('Vorrat ist leer')).toBeOnTheScreen();
    expect(
      screen.getByText('Schließe einen Einkauf ab oder füge Artikel manuell hinzu.'),
    ).toBeOnTheScreen();
  });
});
