import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, fireEvent, render, screen, userEvent } from '@testing-library/react-native';
import { Alert } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { colorsLight } from '@/components/theme';
import { i18n } from '@/i18n';
import { categorySurfaceColors } from '../components/category-surface-colors';
import type { PurchaseMemory } from '../domain-logik/purchase-memory';
import type { GroupedShoppingItems, LocalShoppingItem } from '../hooks/use-shopping-list';
import type { TransferItem } from '../sheets/complete-run-sheet';
import { publishWatchShoppingSnapshot } from '../watch/watch-snapshot-publisher';
import { ShoppingListScreen } from './shopping-list-screen';

jest.mock('../watch/watch-snapshot-publisher', () => ({ publishWatchShoppingSnapshot: jest.fn() }));

const mockPurchaseAction = jest.fn();
const mockReloadHistory = jest.fn();
let mockHistoryReadError = false;
let mockMemory: PurchaseMemory | undefined;
jest.mock('../hooks/use-purchase-memory', () => ({
  usePurchaseMemory: () => ({
    data: mockMemory,
    isError: mockHistoryReadError,
    refetch: mockReloadHistory,
  }),
  usePurchaseAction: () => ({ mutate: mockPurchaseAction, isPending: false }),
}));
jest.mock('@/features/household/api', () => ({
  useHouseholdMembers: () => ({ data: [{ user_id: 'user-1', display_name: 'Lena' }] }),
}));

function purchaseFixture(): PurchaseMemory {
  const day = '2026-12-09';
  return {
    today: '2026-12-16',
    ready: true,
    failed: false,
    pending: false,
    count: 11,
    active: [
      {
        groupKey: 'text:reis',
        itemName: 'Reis',
        decision: 'hide',
        revision: 1,
        cycleId: null,
        untilDay: null,
      },
    ],
    needs: Array.from({ length: 11 }, (_, i) => ({
      key: `text:artikel${i}`,
      name: `Artikel ${i}`,
      kind: 'due',
      product_id: null,
      lastRunId: 'run',
      lastDay: day,
      intervalDays: 7,
      dueDay: '2026-12-16',
      quantity: 500,
      unit: 'g',
      usualQuantity: 500,
      stock: 0,
      expiryDay: null,
      wasteWarning: false,
      consumedAt: null,
    })),
    runs: [
      {
        id: 'run',
        day,
        actor: 'user-1',
        state: 'reversed',
        pending: false,
        positions: ['Milch', 'Brot'].map((name, i) => ({
          id: `id${i}`,
          household_id: 'hh-1',
          item_name: name,
          product_id: null,
          completed_at: `${day}T10:00:00Z`,
          domain_day: day,
          shopping_run_id: 'run',
          run_state: 'reversed',
          inventory_item_id: `lot${i}`,
          quantity: 1,
          unit: 'package',
          package_size: 500,
          package_size_unit: 'g',
          deleted_at: null,
          shopping_item_id: `item${i}`,
          transaction_id: `t${i}`,
          evidence_id: `e${i}`,
          completed_by: 'user-1',
          position_index: i,
          _dirty: 0,
          sync_sequence: i + 1,
        })),
      },
    ],
  };
}

let mockParams: { action?: string } = {};
let mockShoppingListEmpty = false;
let mockStableStores = false;
let mockShoppingListChecked = false;
let mockShoppingListError = false;
let mockShoppingListLoading = false;
let mockShoppingListDataUnavailable = false;
let mockActiveHouseholdId: string | undefined = 'hh-1';
const mockShoppingListRefetch = jest.fn().mockResolvedValue({});
const mockSession = { user: { id: 'user-1' } };
const mockRouterPush = jest.fn();
const mockRouterSetParams = jest.fn();

const mockShoppingListItems: LocalShoppingItem[] = [
  {
    id: 'item-1',
    household_id: 'hh-1',
    product_id: null,
    name: 'Bananen',
    quantity: 3,
    unit: 'Stk',
    package_size: null,
    package_size_unit: null,
    category_id: 'produce',
    category_source: 'name_fallback',
    category_classifier_version: null,
    category: 'Obst & Gemüse',
    store_id: 'store-1',
    price_estimate: null,
    recipe_names: [],
    checked_at: null,
    checked_by: null,
    sort_index: 0,
    created_at: '2026-03-29T10:00:00Z',
    updated_at: '2026-03-29T10:00:00Z',
  },
  {
    id: 'item-2',
    household_id: 'hh-1',
    product_id: null,
    name: 'Hafermilch',
    quantity: 1,
    unit: 'l',
    package_size: null,
    package_size_unit: null,
    category_id: 'beverages',
    category_source: 'name_fallback',
    category_classifier_version: null,
    category: 'Getränke',
    store_id: 'store-1',
    price_estimate: null,
    recipe_names: [],
    checked_at: null,
    checked_by: null,
    sort_index: 1,
    created_at: '2026-03-29T10:00:00Z',
    updated_at: '2026-03-29T10:00:00Z',
  },
];
const defaultShoppingListGroups: GroupedShoppingItems[] = [
  { category: 'Obst & Gemüse', items: mockShoppingListItems.slice(0, 1) },
  { category: 'Getränke', items: mockShoppingListItems.slice(1, 2) },
];
let mockShoppingListGroups = defaultShoppingListGroups;

function mockShoppingListData() {
  if (mockShoppingListDataUnavailable) return undefined;
  if (mockShoppingListEmpty) return [];
  if (!mockShoppingListChecked) return mockShoppingListGroups;
  return mockShoppingListGroups.map((group) => ({
    ...group,
    items: group.items.map((item) => ({
      ...item,
      checked_at: '2026-03-29T11:00:00Z',
      checked_by: 'user-1',
    })),
  }));
}

jest.mock('expo-router', () => ({
  useLocalSearchParams: () => mockParams,
  useRouter: () => ({ push: mockRouterPush, back: jest.fn(), setParams: mockRouterSetParams }),
  router: { push: mockRouterPush },
}));

jest.mock('@/features/settings/use-feature-access', () => ({
  useFeatureAccess: () => ({ isFeatureEnabled: () => false }),
}));

jest.mock('expo-speech-recognition', () => ({
  ExpoSpeechRecognitionModule: {
    requestMicrophonePermissionsAsync: jest.fn(async () => ({ granted: true })),
    isRecognitionAvailable: jest.fn(() => true),
    supportsOnDeviceRecognition: jest.fn(() => true),
    start: jest.fn(),
    stop: jest.fn(),
    abort: jest.fn(),
    addListener: jest.fn(() => ({ remove: jest.fn() })),
  },
}));

jest.mock('@/features/auth/session-provider', () => ({
  useSession: () => ({
    session: mockSession,
    accountReady: true,
    isLoading: false,
  }),
}));

jest.mock('@/features/household/active-household-provider', () => ({
  useActiveHousehold: () => ({ activeHouseholdId: mockActiveHouseholdId }),
  useOptionalActiveHousehold: () => ({ activeHouseholdId: mockActiveHouseholdId }),
}));

const mockToggleMutateAsync = jest.fn();
const mockDeleteMutateAsync = jest.fn();
const mockDeleteMutate = jest.fn();
const mockMoveMutateAsync = jest.fn().mockResolvedValue(undefined);
const mockCompleteRunMutateAsync = jest.fn().mockResolvedValue(undefined);

jest.mock('../hooks/use-shopping-list-mutations', () => ({
  useToggleShoppingItem: () => ({ mutateAsync: mockToggleMutateAsync }),
  useDeleteShoppingItem: () => ({ mutate: mockDeleteMutate, mutateAsync: mockDeleteMutateAsync }),
  useMoveShoppingItems: () => ({ mutateAsync: mockMoveMutateAsync }),
  useCompleteShoppingRun: () => ({ mutateAsync: mockCompleteRunMutateAsync }),
  useAddShoppingItem: () => ({ mutateAsync: jest.fn() }),
  // Zeile antippen oeffnet jetzt das Bearbeiten-Formular (statt abzuhaken),
  // das braucht diesen Hook.
  useUpdateShoppingItem: () => ({ mutateAsync: jest.fn() }),
}));

jest.mock('../hooks/use-complete-shopping-run', () => ({
  useCompleteShoppingRun: () => ({ mutateAsync: mockCompleteRunMutateAsync }),
}));

jest.mock('../sheets/complete-run-sheet', () => {
  const React = jest.requireActual<typeof import('react')>('react');
  const { Pressable: NativePressable, Text: NativeText } =
    jest.requireActual<typeof import('react-native')>('react-native');

  return {
    CompleteRunSheet: ({
      isOpen,
      onConfirm,
    }: {
      isOpen: boolean;
      onConfirm: (transfers: TransferItem[]) => Promise<void>;
    }) =>
      isOpen
        ? React.createElement(
            NativePressable,
            {
              accessibilityRole: 'button',
              accessibilityLabel: 'Testabschluss bestätigen',
              onPress: () => onConfirm([]),
            },
            React.createElement(NativeText, null, 'Testabschluss bestätigen'),
          )
        : null,
  };
});

jest.mock('../preferences/display-settings', () => ({
  useShowPriceInMarketView: () => ({ data: false }),
}));

jest.mock('../hooks/use-shopping-list', () => {
  const actual = jest.requireActual('../hooks/use-shopping-list');
  return {
    ...actual,
    useShoppingList: () => ({
      data: mockShoppingListData(),
      isLoading: mockShoppingListLoading,
      isError: mockShoppingListError,
      refetch: mockShoppingListRefetch,
    }),
  };
});

jest.mock('../hooks/use-stores', () => {
  const actual = jest.requireActual('../hooks/use-stores');
  const stores = [
    {
      id: 'store-1',
      name: 'Supermarkt',
      color: '#ff5500',
      icon: 'cart',
      household_id: 'hh-1',
    },
    {
      id: 'store-2',
      name: 'Discounter',
      color: '#0055ff',
      icon: 'cart',
      household_id: 'hh-1',
    },
  ];
  return {
    ...actual,
    // Der Router-Mock benachrichtigt den eingebetteten Sprachcontroller nicht selbst.
    useStores: () => ({ data: mockStableStores ? stores : [...stores] }),
    useSetStoreCategoryOrderMutation: () => ({
      mutateAsync: jest.fn(),
      isPending: false,
    }),
  };
});

jest.mock('../preferences/api', () => ({
  resolvePlacementForItem: jest.fn().mockResolvedValue({
    placementZoneId: 'other',
    categoryId: 'other',
    source: 'name_fallback',
    classifierVersion: 'placement-v2.0.0',
    globalClassification: {
      placementZoneId: 'other',
      productFamilyId: 'other_food',
      productFormId: 'ambient',
      classifierVersion: 'placement-v2.0.0',
    },
    barcode: null,
  }),
}));

jest.mock('@/features/navigation/navigation-chrome-provider', () => ({
  useNavigationChrome: () => ({ openDrawer: jest.fn(), openProfile: jest.fn() }),
}));

jest.mock('@/features/navigation/use-profile-initials', () => ({
  useProfileAvatar: () => ({ initials: 'M', avatarUrl: null }),
}));

jest.mock('@/features/inventory/barcode-scanner-modal', () => {
  const { Pressable: NativePressable, Text: NativeText } =
    jest.requireActual<typeof import('react-native')>('react-native');

  return {
    BarcodeScannerModal: ({
      visible,
      onBarcodeDetected,
      onClose,
    }: {
      visible: boolean;
      onBarcodeDetected: (barcode: string) => void;
      onClose: () => void;
    }) =>
      visible ? (
        <>
          <NativePressable
            accessibilityRole="button"
            accessibilityLabel="Testprodukt scannen"
            onPress={() => onBarcodeDetected('4001234567890')}>
            <NativeText>Barcode scanner geöffnet</NativeText>
          </NativePressable>
          <NativePressable
            accessibilityRole="button"
            accessibilityLabel="Scanner schließen"
            onPress={onClose}>
            <NativeText>Schließen</NativeText>
          </NativePressable>
        </>
      ) : null,
  };
});

// Der Screen kennt nur den Product Catalog; die Quellenreihenfolge ist am
// Katalog-Seam getestet.
jest.mock('@/features/product-search/product-catalog-instance', () => ({
  productCatalog: {
    search: async () => ({ products: [], hasMore: false, failed: false }),
    findByBarcode: async (barcode: string) => ({
      barcode,
      categoryTags: [],
      name: 'Hafermilch',
      quantity: 1,
      unit: 'l',
    }),
  },
}));

describe('ShoppingListScreen', () => {
  const queryClient = new QueryClient({
    defaultOptions: {
      queries: { retry: false, gcTime: Number.POSITIVE_INFINITY },
      mutations: { retry: false, gcTime: Number.POSITIVE_INFINITY },
    },
  });

  beforeEach(async () => {
    jest.useFakeTimers();
    mockMemory = undefined;
    mockHistoryReadError = false;
    mockParams = {};
    mockShoppingListEmpty = false;
    mockStableStores = false;
    mockShoppingListGroups = defaultShoppingListGroups;
    mockShoppingListChecked = false;
    mockShoppingListError = false;
    mockShoppingListLoading = false;
    mockShoppingListDataUnavailable = false;
    mockActiveHouseholdId = 'hh-1';
    jest.clearAllMocks();
    mockShoppingListRefetch.mockResolvedValue({});
    await i18n.changeLanguage('de');
  });

  afterEach(async () => {
    // Auch interne React-Native-Timer muessen vor dem Wechsel zurueck abgearbeitet werden.
    await act(() => {
      jest.runOnlyPendingTimers();
    });
    jest.useRealTimers();
    jest.restoreAllMocks();
  });

  async function renderScreen() {
    const tree = () => (
      <SafeAreaProvider
        initialMetrics={{
          frame: { x: 0, y: 0, width: 390, height: 844 },
          insets: { top: 47, left: 0, right: 0, bottom: 34 },
        }}>
        <QueryClientProvider client={queryClient}>
          <ShoppingListScreen />
        </QueryClientProvider>
      </SafeAreaProvider>
    );
    const rendered = await render(tree());
    return { ...rendered, rerenderScreen: () => rendered.rerender(tree()) };
  }

  it('macht Details, Auswahl und Mengenfehler über die Bedienhilfen erkennbar', async () => {
    mockMemory = purchaseFixture();
    mockMemory.needs.push({
      ...mockMemory.needs[0],
      key: 'text:quark',
      name: 'Quark',
      kind: 'useFirst',
    });
    const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime });
    await renderScreen();
    await user.press(screen.getByRole('tab', { name: 'Vorschläge (11)' }));
    expect(screen.getByRole('tab', { name: 'Vorschläge (11)' })).toBeSelected();
    const details = screen.getByRole('button', { name: 'Details zu Artikel 0' });
    expect(details).not.toBeExpanded();
    await user.press(details);
    expect(details).toBeExpanded();
    await user.press(details);
    expect(details).not.toBeExpanded();
    expect(screen.getByRole('button', { name: 'Details zu Quark' })).toBeVisible();
    expect(screen.queryByRole('button', { name: 'Quark hinzufügen' })).not.toBeOnTheScreen();

    const add = screen.getByRole('button', { name: 'Artikel 0 hinzufügen' });
    const amount = screen.getByLabelText('Menge für Artikel 0');
    await user.clear(amount);
    expect(add).toBeDisabled();
    await user.type(amount, '250');
    expect(add).toBeEnabled();
    await user.press(screen.getByRole('button', { name: 'Auswählen' }));
    const box = screen.getByRole('checkbox', { name: 'Artikel 0 auswählen' });
    expect(box).not.toBeChecked();
    await user.press(box);
    expect(box).toBeChecked();
    expect(screen.getByRole('button', { name: 'Auswahl übernehmen (1)' })).toBeEnabled();
    expect(screen.queryByRole('checkbox', { name: 'Quark auswählen' })).not.toBeOnTheScreen();
    await user.press(box);
    expect(box).not.toBeChecked();
    expect(screen.getByRole('button', { name: 'Auswahl übernehmen (0)' })).toBeDisabled();
    expect(mockPurchaseAction).not.toHaveBeenCalled();
  });

  it('Nachkauf zeigt zehn Vorschläge und übernimmt ausschließlich die Auswahl mit angepasster Menge', async () => {
    mockMemory = purchaseFixture();
    await renderScreen();
    await fireEvent.press(screen.getByText('Vorschläge (11)'));
    expect(screen.queryByText('Artikel 10')).toBeNull();
    expect(screen.getAllByText('g')).toHaveLength(10);
    await fireEvent.press(screen.getByText('Alle anzeigen'));
    expect(screen.getByText('Artikel 10')).toBeOnTheScreen();
    await fireEvent.press(screen.getByText('Auswählen'));
    await fireEvent.press(screen.getByLabelText('Artikel 10 auswählen'));
    const field = screen.getByLabelText('Menge für Artikel 10');
    await fireEvent.changeText(field, '0');
    expect(screen.getByRole('button', { name: 'Auswahl übernehmen (1)' })).toBeDisabled();
    await fireEvent.changeText(field, '250,5');
    await fireEvent.press(screen.getByText('Auswahl übernehmen (1)'));
    expect(mockPurchaseAction).toHaveBeenCalledWith(
      {
        kind: 'add',
        items: [expect.objectContaining({ name: 'Artikel 10', quantity: 250.5, unit: 'g' })],
      },
      expect.anything(),
    );
  });

  it('Nachkauf zeigt Liter ab 1000 ml und übernimmt die bearbeitete Literangabe', async () => {
    mockMemory = purchaseFixture();
    const { needs } = mockMemory;
    mockMemory.needs = [2000, 1750, 1000, 999].map((quantity, i) => ({
      ...needs[i],
      unit: 'ml',
      quantity,
      usualQuantity: quantity,
      stock: 500,
    }));
    mockMemory.count = 4;
    await renderScreen();
    await fireEvent.press(screen.getByText('Vorschläge (4)'));
    const field = screen.getByLabelText('Menge für Artikel 0');
    expect(field).toHaveDisplayValue('2');
    expect(screen.getByLabelText('Menge für Artikel 1')).toHaveDisplayValue('1,75');
    expect(screen.getByLabelText('Menge für Artikel 2')).toHaveDisplayValue('1');
    expect(screen.getByLabelText('Menge für Artikel 3')).toHaveDisplayValue('999');
    expect(screen.getAllByText('l')).toHaveLength(3);
    expect(screen.getByText('ml')).toBeOnTheScreen();
    await fireEvent.press(screen.getByLabelText('Details zu Artikel 1'));
    expect(screen.getByText('Übliche Menge 1,75 l')).toBeOnTheScreen();
    expect(screen.getByText('Vorrat 500 ml')).toBeOnTheScreen();
    await fireEvent.changeText(field, '1,75');
    await fireEvent.press(screen.getByLabelText('Artikel 0 hinzufügen'));
    expect(mockPurchaseAction).toHaveBeenCalledWith(
      {
        kind: 'add',
        items: [expect.objectContaining({ name: 'Artikel 0', quantity: 1.75, unit: 'l' })],
      },
      expect.anything(),
    );
  });

  it('bindet die dauerhafte Sperre an das Produkt der vorgeschlagenen Variante', async () => {
    mockMemory = purchaseFixture();
    mockMemory.needs[0].product_id = 'milk';
    mockMemory.needs[0].key = 'variant:milk:fixture';
    const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime });
    await renderScreen();
    await user.press(screen.getByText('Vorschläge (11)'));
    await user.press(screen.getByLabelText('Details zu Artikel 0'));
    await user.press(screen.getByRole('button', { name: 'Nicht mehr vorschlagen' }));
    expect(mockPurchaseAction).toHaveBeenCalledWith({
      kind: 'feedback',
      input: {
        decision: 'hide',
        householdId: 'hh-1',
        groupKey: 'product:milk',
        itemName: 'Artikel 0',
      },
    });
  });

  it('Nachkauf lässt Entscheidungen für den Haushalt aufheben', async () => {
    mockMemory = purchaseFixture();
    await renderScreen();
    await fireEvent.press(screen.getByText('Vorschläge (11)'));
    await fireEvent.press(screen.getByLabelText('Details zu Artikel 0'));
    expect(screen.getByText('Üblicher Abstand 7 Tage')).toBeOnTheScreen();
    await fireEvent.press(screen.getByText('Vorschläge verwalten (1)'));
    await fireEvent.press(screen.getByText('Wieder anzeigen'));
    expect(mockPurchaseAction).toHaveBeenCalledWith({
      kind: 'feedback',
      input: { decision: 'clear', householdId: 'hh-1', groupKey: 'text:reis', itemName: 'Reis' },
    });
  });

  it('lädt den Verlauf bei Lesefehlern lokal neu und zeigt den laufenden Abgleich', async () => {
    mockHistoryReadError = true;
    const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime });
    const { rerenderScreen } = await renderScreen();
    await user.press(screen.getByRole('tab', { name: 'Verlauf' }));
    expect(screen.getByText('Einkaufsdaten konnten nicht geladen werden.')).toBeOnTheScreen();
    await user.press(screen.getByRole('button', { name: 'Erneut versuchen' }));
    expect(mockReloadHistory).toHaveBeenCalledTimes(1);
    expect(mockPurchaseAction).not.toHaveBeenCalled();
    mockHistoryReadError = false;
    await rerenderScreen();
    expect(screen.getByText('Abgleich läuft …')).toBeOnTheScreen();
    expect(screen.queryByRole('button', { name: 'Erneut versuchen' })).not.toBeOnTheScreen();
  });

  it('trennt einen fehlgeschlagenen Abgleich vom leeren Verlauf und bietet einen erneuten Abgleich an', async () => {
    const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime });
    mockMemory = { ...purchaseFixture(), runs: [], ready: false, failed: true };
    const { rerenderScreen } = await renderScreen();
    await user.press(screen.getByRole('tab', { name: 'Verlauf' }));
    expect(screen.getByText('Der Abgleich ist fehlgeschlagen.')).toBeOnTheScreen();
    expect(screen.queryByText('Noch keine abgeschlossenen Einkäufe.')).not.toBeOnTheScreen();
    await user.press(screen.getByRole('button', { name: 'Erneut versuchen' }));
    expect(mockPurchaseAction).toHaveBeenCalledWith(
      { kind: 'retry' },
      { onSettled: expect.any(Function) },
    );
    mockMemory = { ...mockMemory, ready: true, failed: false };
    await rerenderScreen();
    expect(screen.getByText('Noch keine abgeschlossenen Einkäufe.')).toBeOnTheScreen();
  });

  it.each([
    ['active', 'Abgeschlossen', 'Einkauf zurücknehmen', 'reverse'],
    ['reversed', 'Zurückgenommen', 'Einkauf wiederherstellen', 'restore'],
  ] as const)(
    'ändert einen Einkauf mit Status %s erst nach Bestätigung',
    async (state, label, title, kind) => {
      const alert = jest.spyOn(Alert, 'alert').mockImplementation(() => {});
      const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime });
      mockMemory = purchaseFixture();
      mockMemory.runs[0].state = state;
      await renderScreen();
      await user.press(screen.getByRole('tab', { name: 'Verlauf' }));
      await user.press(screen.getByRole('button', { name: new RegExp(label) }));
      await user.press(screen.getByRole('button', { name: title }));
      expect(mockPurchaseAction).not.toHaveBeenCalled();
      const buttons = alert.mock.calls[0]?.[2];
      expect(buttons).toContainEqual({ text: 'Abbrechen', style: 'cancel' });
      buttons?.find((button) => button.text === title)?.onPress?.();
      expect(mockPurchaseAction).toHaveBeenCalledWith({ kind, runId: 'run' });
    },
  );

  it('erklärt den Bestandskonflikt nur am betroffenen Einkauf', async () => {
    mockMemory = purchaseFixture();
    mockMemory.runs[0].inventoryConflict = true;
    await renderScreen();
    await fireEvent.press(screen.getByText('Verlauf'));
    await fireEvent.press(screen.getByText('Zurückgenommen'));
    expect(screen.getByRole('alert')).toHaveTextContent(
      /Der Vorrat hat sich seit dem Einkauf geändert/,
    );
    expect(screen.queryByText('Einkauf wiederherstellen')).toBeNull();
    expect(screen.getByText('Vorschläge (11)')).toBeOnTheScreen();
  });

  it('erklärt einen bestätigten Offline-Konflikt im Verlauf und lässt Wiederholen zu', async () => {
    const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime });
    mockMemory = purchaseFixture();
    mockMemory.runs[0].competingDeviceConfirmed = true;
    await renderScreen();
    expect(
      screen.queryByText('Ein anderes Gerät hat diesen Einkauf bereits bestätigt.'),
    ).not.toBeOnTheScreen();

    await user.press(screen.getByRole('tab', { name: 'Verlauf' }));
    await user.press(screen.getByText('Zurückgenommen'));
    expect(screen.getByRole('alert')).toHaveTextContent(
      'Ein anderes Gerät hat diesen Einkauf bereits bestätigt.',
    );

    const repeat = screen.getByRole('button', { name: 'Erneut auf die Liste' });
    await user.press(screen.getByRole('checkbox', { name: /Milch.*500 g/ }));
    expect(repeat).toBeEnabled();
  });

  it('Verlauf zeigt stornierte Einkäufe und wiederholt nur ausgewählte Positionen', async () => {
    mockMemory = purchaseFixture();
    await renderScreen();
    await fireEvent.press(screen.getByText('Verlauf'));
    expect(screen.getByText(/Lena/)).toBeOnTheScreen();
    await fireEvent.press(screen.getByText('Zurückgenommen'));
    expect(screen.getByText('Einkauf wiederherstellen')).toBeOnTheScreen();
    expect(screen.getAllByText('1 × 500 g')).toHaveLength(2);
    const repeat = screen.getByRole('button', { name: 'Erneut auf die Liste' });
    expect(repeat).toBeDisabled();
    const milk = screen.getByRole('checkbox', { name: /Milch.*500 g/ });
    await fireEvent.press(milk);
    expect(milk).toBeChecked();
    expect(screen.getByRole('checkbox', { name: /Brot/ })).not.toBeChecked();
    expect(repeat).toBeEnabled();
    await fireEvent.press(repeat);
    expect(mockPurchaseAction).toHaveBeenCalledWith(
      {
        kind: 'repeat',
        items: [
          {
            name: 'Milch',
            quantity: 1,
            unit: 'package',
            product_id: null,
            package_size: 500,
            package_size_unit: 'g',
          },
        ],
      },
      expect.anything(),
    );
  });

  it('zeigt bei einem Lesefehler statt des Leerzustands einen Retry', async () => {
    mockShoppingListDataUnavailable = true;
    mockShoppingListError = true;
    await renderScreen();

    expect(screen.getByText('Einkaufsliste konnte nicht geladen werden.')).toBeOnTheScreen();
    expect(screen.getByRole('button', { name: 'Erneut versuchen' })).toBeEnabled();
    expect(screen.queryByText('Einkaufsliste ist leer')).not.toBeOnTheScreen();
  });

  it('zeigt den Lesefehler auch im Marktfilter, wenn keine Daten vorliegen', async () => {
    const rendered = await renderScreen();
    const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime });
    await user.press(screen.getByRole('button', { name: /Supermarkt/ }));
    await act(() => {
      jest.advanceTimersByTime(60);
    });
    expect(await screen.findByText('Bananen')).toBeOnTheScreen();

    mockShoppingListDataUnavailable = true;
    mockShoppingListError = true;
    await rendered.rerenderScreen();

    expect(screen.getByText('Einkaufsliste konnte nicht geladen werden.')).toBeOnTheScreen();
    expect(screen.getByRole('button', { name: 'Erneut versuchen' })).toBeEnabled();
    expect(screen.queryByText('Einkaufsliste ist leer')).not.toBeOnTheScreen();
  });

  it('zeigt Artikel nach einem erfolgreichen Retry', async () => {
    mockShoppingListDataUnavailable = true;
    mockShoppingListError = true;
    const rendered = await renderScreen();
    const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime });

    await user.press(screen.getByRole('button', { name: 'Erneut versuchen' }));
    expect(mockShoppingListRefetch).toHaveBeenCalledTimes(1);

    mockShoppingListDataUnavailable = false;
    mockShoppingListError = false;
    await rendered.rerenderScreen();

    expect(screen.queryByText('Einkaufsliste konnte nicht geladen werden.')).not.toBeOnTheScreen();
    await user.press(screen.getByRole('button', { name: /Supermarkt/ }));
    await act(() => {
      jest.advanceTimersByTime(60);
    });

    expect(await screen.findByText('Bananen')).toBeOnTheScreen();
  });

  it('zeigt den echten Leerzustand, wenn der Retry erfolgreich keine Artikel findet', async () => {
    mockShoppingListDataUnavailable = true;
    mockShoppingListError = true;
    const rendered = await renderScreen();
    const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime });

    await user.press(screen.getByRole('button', { name: 'Erneut versuchen' }));
    mockShoppingListDataUnavailable = false;
    mockShoppingListEmpty = true;
    mockShoppingListError = false;
    await rendered.rerenderScreen();

    expect(screen.getByText('Einkaufsliste ist leer')).toBeOnTheScreen();
    expect(screen.queryByText('Einkaufsliste konnte nicht geladen werden.')).not.toBeOnTheScreen();
    expect(screen.queryByRole('button', { name: 'Erneut versuchen' })).not.toBeOnTheScreen();
  });

  it('lässt einen erneuten Retry nach einem weiteren Lesefehler zu', async () => {
    mockShoppingListDataUnavailable = true;
    mockShoppingListError = true;
    const rendered = await renderScreen();
    const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime });

    await user.press(screen.getByRole('button', { name: 'Erneut versuchen' }));
    await rendered.rerenderScreen();

    expect(screen.getByText('Einkaufsliste konnte nicht geladen werden.')).toBeOnTheScreen();
    expect(screen.getByRole('button', { name: 'Erneut versuchen' })).toBeEnabled();
    expect(screen.queryByText('Einkaufsliste ist leer')).not.toBeOnTheScreen();

    await user.press(screen.getByRole('button', { name: 'Erneut versuchen' }));
    expect(mockShoppingListRefetch).toHaveBeenCalledTimes(2);
  });

  it('behält gecachte Artikel bei einem Refresh-Fehler und zeigt Retry', async () => {
    const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime });
    const rendered = await renderScreen();
    await user.press(screen.getByRole('button', { name: /Supermarkt/ }));
    await act(() => {
      jest.advanceTimersByTime(60);
    });
    expect(await screen.findByText('Bananen')).toBeOnTheScreen();

    mockShoppingListError = true;
    await rendered.rerenderScreen();

    expect(screen.getByText('Bananen')).toBeOnTheScreen();
    expect(screen.getByText('Einkaufsliste konnte nicht aktualisiert werden.')).toBeOnTheScreen();
    expect(screen.getByRole('button', { name: 'Erneut versuchen' })).toBeEnabled();
    expect(screen.queryByText('Einkaufsliste ist leer')).not.toBeOnTheScreen();

    await user.press(screen.getByRole('button', { name: 'Erneut versuchen' }));
    expect(mockShoppingListRefetch).toHaveBeenCalledTimes(1);
  });

  it('behält den bekannten Leerzustand bei einem Refresh-Fehler', async () => {
    mockShoppingListEmpty = true;
    const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime });
    const rendered = await renderScreen();

    expect(screen.getByText('Einkaufsliste ist leer')).toBeOnTheScreen();
    mockShoppingListError = true;
    await rendered.rerenderScreen();

    expect(screen.getByText('Einkaufsliste konnte nicht aktualisiert werden.')).toBeOnTheScreen();
    expect(screen.getByText('Einkaufsliste ist leer')).toBeOnTheScreen();
    await user.press(screen.getByRole('button', { name: 'Erneut versuchen' }));
    expect(mockShoppingListRefetch).toHaveBeenCalledTimes(1);
  });

  it('zeigt ohne Haushalt weder einen Listenfehler noch einen Retry', async () => {
    mockActiveHouseholdId = undefined;
    mockShoppingListDataUnavailable = true;
    await renderScreen();

    expect(screen.getByText('Noch kein Haushalt')).toBeOnTheScreen();
    expect(screen.queryByText('Einkaufsliste konnte nicht geladen werden.')).not.toBeOnTheScreen();
    expect(screen.queryByRole('button', { name: 'Erneut versuchen' })).not.toBeOnTheScreen();
  });

  it('rendert Markt-Übersicht in der Gesamtansicht', async () => {
    await renderScreen();

    expect(screen.getByText('Supermarkt')).toBeTruthy();
  });

  it('bietet in der leeren Gesamtansicht keine Marktaktionen an', async () => {
    mockShoppingListEmpty = true;
    await renderScreen();

    expect(screen.getByText('Einkaufsliste ist leer')).toBeOnTheScreen();
    expect(screen.queryByText('Einkaufsliste konnte nicht geladen werden.')).not.toBeOnTheScreen();
    expect(screen.queryByText('Einkaufen')).not.toBeOnTheScreen();
    expect(screen.queryByText('Abschließen')).not.toBeOnTheScreen();
    expect(screen.getAllByRole('button', { name: 'Artikel hinzufügen' })).toHaveLength(2);
  });

  it('zeigt auch im leeren Marktfilter die Hinzufügen-Aktion', async () => {
    await renderScreen();

    await fireEvent.press(screen.getByRole('button', { name: /Ohne Markt, 0 von 0 Artikeln/ }));
    await act(() => {
      jest.advanceTimersByTime(60);
    });

    expect(screen.getAllByRole('button', { name: 'Artikel hinzufügen' })).toHaveLength(2);
  });

  it('zeigt beide Marktaktionen und deaktiviert Einkaufen ohne offene Artikel', async () => {
    mockShoppingListChecked = true;
    await renderScreen();

    await fireEvent.press(screen.getByText('Supermarkt'));
    await act(() => {
      jest.advanceTimersByTime(60);
    });

    const startButton = await screen.findByRole('button', {
      name: 'Einkaufsmodus für Supermarkt starten',
    });
    const completeButton = await screen.findByRole('button', {
      name: /Einkaufsliste bei Supermarkt abschließen/,
    });

    expect(startButton).toBeDisabled();
    expect(completeButton).toBeEnabled();
    expect(startButton).toHaveTextContent('Einkaufen');
    expect(completeButton).toHaveTextContent('Abschließen');
    expect(startButton).toHaveStyle({ backgroundColor: colorsLight.accent, minHeight: 44 });
    expect(completeButton).toHaveStyle({ backgroundColor: colorsLight.accent, minHeight: 44 });
  });

  it('aktiviert Einkaufen und deaktiviert Abschließen bei offenen Artikeln', async () => {
    await renderScreen();

    await fireEvent.press(screen.getByText('Supermarkt'));
    await act(() => {
      jest.advanceTimersByTime(60);
    });

    const startButton = await screen.findByRole('button', {
      name: 'Einkaufsmodus für Supermarkt starten',
    });
    const completeButton = await screen.findByRole('button', {
      name: /Einkaufsliste bei Supermarkt abschließen/,
    });

    expect(startButton).toBeEnabled();
    expect(completeButton).toBeDisabled();
    expect(startButton).toHaveTextContent('Einkaufen');
    expect(completeButton).toHaveTextContent('Abschließen');
  });

  it('hakt Artikel in der Marktliste nicht mehr per Antippen ab — das passiert nur im Einkaufsmodus', async () => {
    await renderScreen();

    const storeCard = screen.getByText('Supermarkt');
    await fireEvent.press(storeCard);

    // SectionList plant ihr erstes Zellen-Layout nach 50 ms (VirtualizedList).
    await act(() => {
      jest.advanceTimersByTime(60);
    });

    expect(await screen.findByText('Bananen')).toBeTruthy();

    // Antippen der Zeile oeffnet jetzt das Bearbeiten-Formular statt abzuhaken.
    const row = screen.getByRole('button', { name: 'Bananen bearbeiten' });
    await fireEvent.press(row);

    expect(mockToggleMutateAsync).not.toHaveBeenCalled();
  });

  it('zeigt Artikel ohne Markt und Kategorie unter No store und Other', async () => {
    const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime });
    await i18n.changeLanguage('en');
    mockShoppingListGroups = [
      {
        category: 'Sonstiges',
        items: [{ ...mockShoppingListItems[0], category_id: null, category: null, store_id: null }],
      },
    ];
    await renderScreen();
    await user.press(screen.getByRole('button', { name: /No store/ }));

    expect(await screen.findByText('Other')).toBeOnTheScreen();
    expect(screen.getByText('Bananen')).toBeOnTheScreen();
    expect(screen.getByText('3 Pieces')).toBeOnTheScreen();
  });

  it('wechselt im geöffneten Markt die Sprache für Artikel, Kategorien und Watch', async () => {
    mockStableStores = true;
    const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime });
    await renderScreen();
    await user.press(screen.getByRole('button', { name: /Supermarkt/ }));
    expect(await screen.findByText('3 Stück')).toBeOnTheScreen();

    await act(async () => {
      await i18n.changeLanguage('en');
    });

    expect(screen.getByText('Fruit & vegetables')).toBeOnTheScreen();
    expect(screen.getByText('3 Pieces')).toBeOnTheScreen();
    expect(screen.getByText('Bananen')).toBeOnTheScreen();
    expect(publishWatchShoppingSnapshot).toHaveBeenLastCalledWith(
      expect.objectContaining({ language: 'en', storeName: 'Supermarkt' }),
    );
    expect(mockShoppingListRefetch).not.toHaveBeenCalled();
  });

  it('zeigt die Kategorie im Marktfilter mit der primaeren Textfarbe', async () => {
    await renderScreen();

    await fireEvent.press(screen.getByText('Supermarkt'));
    await act(() => {
      jest.advanceTimersByTime(60);
    });

    const categoryTexts = await screen.findAllByText('Obst & Gemüse');
    const categoryColors = categorySurfaceColors('#748C5B', colorsLight);
    expect(categoryTexts[0]).toHaveStyle({ color: categoryColors.text });
    expect(screen.getByTestId('shopping-list-category-Obst & Gemüse')).toHaveStyle({
      backgroundColor: categoryColors.background,
    });
  });

  it('öffnet den Barcode-Scanner direkt über den Icon-Button', async () => {
    await renderScreen();

    const scannerButton = screen.getByRole('button', { name: 'Barcode scannen' });
    await fireEvent.press(scannerButton);

    expect(await screen.findByText('Barcode scanner geöffnet')).toBeTruthy();
  });

  it('schließt den Scanner nach der Schließen-Aktion', async () => {
    const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime });
    await renderScreen();

    await user.press(screen.getByRole('button', { name: 'Barcode scannen' }));
    await user.press(await screen.findByRole('button', { name: 'Scanner schließen' }));

    expect(screen.queryByText('Barcode scanner geöffnet')).not.toBeOnTheScreen();
  });

  it('zeigt Barcode und Hinzufügen als Header-Aktionen', async () => {
    await renderScreen();

    const scannerButton = screen.getByRole('button', { name: 'Barcode scannen' });
    const addButton = screen.getByRole('button', { name: 'Artikel hinzufügen' });

    expect(scannerButton).toBeOnTheScreen();
    expect(addButton).toBeOnTheScreen();

    await fireEvent.press(addButton);

    expect(await screen.findByRole('header', { name: 'Artikel hinzufügen' })).toBeOnTheScreen();
  });

  it('öffnet den Beleg-Screen über die Kassenbon-Aktion', async () => {
    await renderScreen();
    const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime });

    await user.press(
      screen.getByRole('button', { name: 'Kassenbon fotografieren oder hochladen' }),
    );

    expect(mockRouterPush).toHaveBeenCalledWith('/household/receipt-scan');
  });

  it('verschiebt mehrere ausgewählte Artikel in eine andere Liste', async () => {
    const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime });
    await renderScreen();

    await user.press(screen.getByRole('button', { name: /Supermarkt/ }));
    await act(() => {
      jest.advanceTimersByTime(60);
    });

    expect(
      await screen.findByRole('button', { name: 'Mehrfachauswahl starten' }),
    ).toBeOnTheScreen();
    await user.press(screen.getByRole('button', { name: 'Mehrfachauswahl starten' }));
    await user.press(screen.getByRole('button', { name: 'Alle Artikel auswählen' }));
    expect(screen.getByRole('button', { name: 'Auswahl aufheben' })).toBeOnTheScreen();
    await user.press(screen.getByRole('button', { name: 'Auswahl aufheben' }));
    await user.press(screen.getByRole('button', { name: 'Bananen auswählen' }));
    await user.press(screen.getByRole('button', { name: 'Hafermilch auswählen' }));

    await user.press(screen.getByRole('button', { name: 'Verschieben' }));
    expect(await screen.findByRole('header', { name: 'Artikel verschieben' })).toBeOnTheScreen();

    await user.press(screen.getByRole('button', { name: 'Auf Discounter verschieben' }));

    expect(mockMoveMutateAsync).toHaveBeenCalledWith({
      household_id: 'hh-1',
      item_ids: ['item-1', 'item-2'],
      store_id: 'store-2',
    });
    expect(screen.queryByRole('header', { name: 'Artikel verschieben' })).not.toBeOnTheScreen();
  });

  it('hakt Artikel im Einkaufsmodus ab', async () => {
    const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime });
    await renderScreen();
    await user.press(screen.getByRole('button', { name: /Supermarkt/ }));
    await act(() => {
      jest.advanceTimersByTime(60);
    });
    await user.press(screen.getByRole('button', { name: 'Einkaufsmodus für Supermarkt starten' }));
    await user.press(await screen.findByRole('checkbox', { name: 'Bananen' }));

    expect(mockToggleMutateAsync).toHaveBeenCalledWith(
      expect.objectContaining({ id: 'item-1', household_id: 'hh-1', checked_by: 'user-1' }),
    );
    expect(mockCompleteRunMutateAsync).not.toHaveBeenCalled();
  });

  it('öffnet das Transfer-Sheet ohne einen Shopping-Run zu erzeugen', async () => {
    mockShoppingListChecked = true;
    const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime });
    await renderScreen();
    await user.press(screen.getByRole('button', { name: /Supermarkt/ }));
    await act(() => {
      jest.advanceTimersByTime(60);
    });
    await user.press(
      screen.getByRole('button', { name: /Einkaufsliste bei Supermarkt abschließen/ }),
    );

    expect(
      await screen.findByRole('button', { name: 'Testabschluss bestätigen' }),
    ).toBeOnTheScreen();
    expect(mockCompleteRunMutateAsync).not.toHaveBeenCalled();
  });

  it('bestätigt den Einkaufsabschluss mit den abgehakten Artikeln', async () => {
    mockShoppingListChecked = true;
    const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime });
    await renderScreen();
    await user.press(screen.getByRole('button', { name: /Supermarkt/ }));
    await act(() => {
      jest.advanceTimersByTime(60);
    });
    await user.press(
      screen.getByRole('button', { name: /Einkaufsliste bei Supermarkt abschließen/ }),
    );
    await user.press(await screen.findByRole('button', { name: 'Testabschluss bestätigen' }));

    expect(mockCompleteRunMutateAsync).toHaveBeenCalledWith(
      expect.objectContaining({ householdId: 'hh-1', userId: 'user-1', transfers: [] }),
    );
  });

  it('fragt vor dem Löschen eines Artikels nach Bestätigung', async () => {
    const alertSpy = jest.spyOn(Alert, 'alert').mockImplementation(() => {});
    const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime });
    await renderScreen();
    await user.press(screen.getByRole('button', { name: /Supermarkt/ }));
    await act(() => {
      jest.advanceTimersByTime(60);
    });
    await user.longPress(screen.getByRole('button', { name: 'Bananen bearbeiten' }));

    expect(alertSpy).toHaveBeenCalled();
    alertSpy.mock.calls[0]?.[2]?.find((button) => button.style === 'destructive')?.onPress?.();
    expect(mockDeleteMutate).toHaveBeenCalledWith({ id: 'item-1', household_id: 'hh-1' });
  });

  it('öffnet nach einem erfolgreichen Scan das Hinzufügen-Modal mit dem Produkt', async () => {
    await renderScreen();

    await fireEvent.press(screen.getByRole('button', { name: 'Barcode scannen' }));
    await fireEvent.press(screen.getByRole('button', { name: 'Testprodukt scannen' }));

    expect(await screen.findByRole('header', { name: 'Artikel hinzufügen' })).toBeOnTheScreen();
    expect(screen.getByDisplayValue('Hafermilch')).toBeTruthy();
  });

  it('öffnet das AddItemModal automatisch, wenn action=add gesetzt ist', async () => {
    mockParams = { action: 'add' };
    await renderScreen();

    expect(await screen.findByRole('header', { name: 'Artikel hinzufügen' })).toBeOnTheScreen();
  });

  it('erhält den Add-Entwurf und den Sprachcontroller beim Übergang von Laden zu Fehler', async () => {
    mockParams = { action: 'add' };
    mockShoppingListDataUnavailable = true;
    mockShoppingListLoading = true;
    const rendered = await renderScreen();
    const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime });
    const nameInput = await screen.findByPlaceholderText('Artikel suchen');

    await user.type(nameInput, 'Hafermilch entkoffeiniert');
    expect(nameInput).toHaveDisplayValue('Hafermilch entkoffeiniert');

    mockShoppingListLoading = false;
    mockShoppingListError = true;
    await rendered.rerenderScreen();

    expect(screen.getByText('Einkaufsliste konnte nicht geladen werden.')).toBeOnTheScreen();
    expect(screen.getByRole('header', { name: 'Artikel hinzufügen' })).toBeOnTheScreen();
    expect(screen.getByPlaceholderText('Artikel suchen')).toHaveDisplayValue(
      'Hafermilch entkoffeiniert',
    );

    mockParams = { action: 'voice' };
    await rendered.rerenderScreen();

    expect(mockRouterSetParams).toHaveBeenCalledWith({ action: undefined });
  });
});
