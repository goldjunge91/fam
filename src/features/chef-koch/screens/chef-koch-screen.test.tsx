import { act, render, screen, userEvent } from '@testing-library/react-native';
import type { ReactNode } from 'react';
import { Alert } from 'react-native';

import { ChefKochScreen } from './chef-koch-screen';

const mockRouterPush = jest.fn();
let mockHasAI = true;
let mockHouseholdId: string | null = 'household-1';

let mockInventory = [
  {
    id: 'lot-tomato',
    household_id: 'household-1',
    location_id: null,
    product_id: null,
    name: 'Tomate',
    quantity: 2,
    unit: 'Stück',
    package_size: null,
    package_size_unit: null,
    expiry_date: '2099-01-01',
    added_by: null,
    created_at: '2026-01-01T00:00:00.000Z',
    location_kind: 'fridge',
    location_name: 'Kühlschrank',
  },
];

jest.mock('@shopify/flash-list', () => {
  const React = jest.requireActual<typeof import('react')>('react');
  const native = jest.requireActual<typeof import('react-native')>('react-native');
  return {
    FlashList: ({
      data,
      renderItem,
      ListHeaderComponent,
      ListEmptyComponent,
      ListFooterComponent,
    }: {
      data: typeof mockInventory;
      renderItem: (input: { item: (typeof mockInventory)[number] }) => ReactNode;
      ListHeaderComponent?: ReactNode;
      ListEmptyComponent?: ReactNode;
      ListFooterComponent?: ReactNode;
    }) =>
      React.createElement(
        native.View,
        null,
        ListHeaderComponent,
        data.length === 0
          ? ListEmptyComponent
          : data.map((item) =>
              React.createElement(React.Fragment, { key: item.id }, renderItem({ item })),
            ),
        ListFooterComponent,
      ),
  };
});

jest.mock('expo-router', () => ({
  router: {
    push: (...args: unknown[]) => mockRouterPush(...args),
  },
}));

jest.mock('react-i18next', () => ({
  useTranslation: () => ({
    i18n: { language: 'de-DE' },
    t: (
      key: string,
      options?: {
        count?: number;
        items?: string;
        name?: string;
        quantity?: number;
        unit?: string;
        date?: string;
      },
    ) => {
      const values: Record<string, string> = {
        'aiAssistant.recipeChoice.title': 'Dürfen Zutaten eingekauft werden?',
        'aiAssistant.recipeChoice.inventoryOnly': 'Nein, nur aus dem Vorrat',
        'aiAssistant.recipeChoice.shoppingAllowed': 'Ja, Einkauf ist okay',
        'dashboard.chefKoch.title': 'Aus Vorrat kochen',
        'dashboard.chefKoch.entry': 'Aus Vorrat kochen',
        'dashboard.chefKoch.intro': 'Finde passende Mahlzeiten aus eurem Bestand.',
        'dashboard.chefKoch.select': 'Lebensmittel auswählen',
        'dashboard.chefKoch.submit': 'An Chef-Koch übergeben',
        'dashboard.chefKoch.empty': 'Keine passenden Lebensmittel im Vorrat.',
        'dashboard.chefKoch.noHousehold': 'Wähle zuerst einen Haushalt aus.',
        'dashboard.chefKoch.noAi': 'Für Chef-Koch ist ein aktives Abo für Scrappy AI erforderlich.',
        'dashboard.chefKoch.expiredWarning.title': 'MHD überschritten',
        'dashboard.chefKoch.expiredWarning.cancel': 'Zurück',
        'dashboard.chefKoch.expiredWarning.continue': 'Trotzdem fortfahren',
        'dashboard.chefKoch.expiredWarning.acknowledgement':
          'Ich möchte trotz des Hinweises damit kochen.',
        'dashboard.chefKoch.handover.question': 'Erstelle ein Rezept aus diesen Vorräten.',
      };
      if (key === 'dashboard.chefKoch.expiredWarning.message') {
        return `Das MHD dieser Artikel ist überschritten: ${options?.items}. Ein überschrittenes MHD bedeutet nicht automatisch, dass Lebensmittel verdorben sind. Prüfe Aussehen, Geruch und Konsistenz. Du kannst trotzdem fortfahren.`;
      }
      if (key === 'dashboard.chefKoch.handover.items') {
        return options?.items ?? '';
      }
      if (key === 'dashboard.chefKoch.selected') return `${String(options?.count ?? 0)} ausgewählt`;
      return values[key] ?? key;
    },
  }),
}));

jest.mock('@/components/layout/back-button', () => ({ BackButton: () => null }));
jest.mock('@/components/layout/hub-screen', () => {
  const React = require('react') as typeof import('react');
  const { View } = require('react-native') as typeof import('react-native');
  return {
    HubScreen: ({ children }: { children: ReactNode }) => React.createElement(View, null, children),
  };
});
jest.mock('@/components/theme/ThemeProvider', () => ({
  useTheme: () => ({ colors: { accent: '#8B5E63' } }),
}));
jest.mock('@/constants/ui', () => {
  const React = require('react') as typeof import('react');
  const { Pressable, Text, View } = require('react-native') as typeof import('react-native');
  return {
    Button: ({
      title,
      onPress,
      disabled,
    }: {
      title: string;
      onPress?: () => void;
      disabled?: boolean;
    }) =>
      React.createElement(
        Pressable,
        {
          accessibilityRole: 'button',
          accessibilityLabel: title,
          accessibilityState: { disabled },
          disabled,
          onPress,
        },
        React.createElement(Text, null, title),
      ),
    Press: ({
      children,
      accessibilityRole,
      accessibilityLabel,
      accessibilityState,
      onPress,
    }: {
      children: ReactNode;
      accessibilityRole?: 'checkbox';
      accessibilityLabel?: string;
      accessibilityState?: { checked?: boolean };
      onPress?: () => void;
    }) =>
      React.createElement(
        Pressable,
        { accessibilityRole, accessibilityLabel, accessibilityState, onPress },
        children,
      ),
    Surface: ({ children }: { children: ReactNode }) => React.createElement(View, null, children),
    Txt: ({ children, accessibilityRole }: { children: ReactNode; accessibilityRole?: 'alert' }) =>
      React.createElement(Text, { accessibilityRole }, children),
  };
});
jest.mock('@/features/household/active-household-provider', () => ({
  useActiveHousehold: () => ({ activeHouseholdId: mockHouseholdId }),
}));
jest.mock('@/features/inventory/use-inventory-items', () => ({
  useInventoryItems: () => ({ data: mockInventory, isLoading: false }),
}));
jest.mock('@/features/premium/premium-provider', () => ({
  usePremium: () => ({ hasAI: mockHasAI }),
}));

describe('ChefKochScreen', () => {
  beforeEach(() => {
    mockHasAI = true;
    mockHouseholdId = 'household-1';
    mockInventory = [
      {
        id: 'lot-tomato',
        household_id: 'household-1',
        location_id: null,
        product_id: null,
        name: 'Tomate',
        quantity: 2,
        unit: 'Stück',
        package_size: null,
        package_size_unit: null,
        expiry_date: '2099-01-01',
        added_by: null,
        created_at: '2026-01-01T00:00:00.000Z',
        location_kind: 'fridge',
        location_name: 'Kühlschrank',
      },
    ];
    mockRouterPush.mockClear();
  });

  it.each([
    ['Nein, nur aus dem Vorrat', 'inventory_only'],
    ['Ja, Einkauf ist okay', 'shopping_allowed'],
  ])('fragt vor der Übergabe kostenlos nach der Einkaufswahl: %s', async (label, mode) => {
    const alertSpy = jest.spyOn(Alert, 'alert').mockImplementation(() => {});
    const user = userEvent.setup();
    await render(<ChefKochScreen />);

    await user.press(screen.getByRole('checkbox', { name: /Tomate/ }));
    await user.press(screen.getByRole('button', { name: 'An Chef-Koch übergeben' }));
    expect(mockRouterPush).not.toHaveBeenCalled();
    expect(alertSpy.mock.calls.at(-1)?.[0]).toBe('Dürfen Zutaten eingekauft werden?');
    const choice = alertSpy.mock.calls.at(-1)?.[2]?.find((button) => button.text === label);
    expect(choice).toBeDefined();
    await act(async () => choice?.onPress?.());

    expect(mockRouterPush).toHaveBeenCalledWith({
      pathname: '/assistant',
      params: {
        initialMessage: 'Erstelle ein Rezept aus diesen Vorräten.\nTomate',
        newThread: '1',
        focusedInventoryLotIds: 'lot-tomato',
        recipeShoppingMode: mode,
      },
    });
    alertSpy.mockRestore();
  });

  it('warnt lokalisiert bei überschrittenem MHD und übergibt nach Bestätigung', async () => {
    mockInventory = mockInventory.map((item) => ({ ...item, expiry_date: '2000-01-01' }));
    const alertSpy = jest.spyOn(Alert, 'alert').mockImplementation(() => {});
    const user = userEvent.setup();
    await render(<ChefKochScreen />);

    await user.press(screen.getByRole('checkbox', { name: /Tomate/ }));
    await user.press(screen.getByRole('button', { name: 'An Chef-Koch übergeben' }));

    const [title, message, buttons] = alertSpy.mock.calls.at(-1) ?? [];
    expect(title).toBe('MHD überschritten');
    expect(message).toContain('Das MHD dieser Artikel ist überschritten: Tomate (2000-01-01).');
    expect(mockRouterPush).not.toHaveBeenCalled();

    const continueButton = buttons?.find((button) => button.text === 'Trotzdem fortfahren');
    await act(async () => continueButton?.onPress?.());
    expect(mockRouterPush).not.toHaveBeenCalled();
    const choice = alertSpy.mock.calls
      .at(-1)?.[2]
      ?.find((button) => button.text === 'Nein, nur aus dem Vorrat');
    await act(async () => choice?.onPress?.());

    expect(mockRouterPush).toHaveBeenCalledWith({
      pathname: '/assistant',
      params: expect.objectContaining({
        focusedInventoryLotIds: 'lot-tomato',
        initialMessage: expect.stringContaining('Ich möchte trotz des Hinweises damit kochen.'),
      }),
    });
    alertSpy.mockRestore();
  });

  it('hält die Übergabe ohne Auswahl deaktiviert', async () => {
    const user = userEvent.setup();
    await render(<ChefKochScreen />);

    const handover = screen.getByRole('button', { name: 'An Chef-Koch übergeben' });
    expect(handover).toBeDisabled();

    await user.press(handover);

    expect(mockRouterPush).not.toHaveBeenCalled();
  });

  it('keeps the screen behind the current AI entitlement gate', async () => {
    mockHasAI = false;
    await render(<ChefKochScreen />);

    expect(screen.getByRole('alert')).toHaveTextContent(/aktives Abo für Scrappy AI/);
    expect(screen.queryByRole('button', { name: 'An Chef-Koch übergeben' })).not.toBeOnTheScreen();
  });

  it('shows the no-household state before the inventory list', async () => {
    mockHouseholdId = null;
    await render(<ChefKochScreen />);

    expect(screen.getByText('Wähle zuerst einen Haushalt aus.')).toBeOnTheScreen();
  });

  it('shows the empty message and expired inventory copy', async () => {
    mockInventory = [];
    const user = userEvent.setup();
    await render(<ChefKochScreen />);
    expect(screen.getByText('Keine passenden Lebensmittel im Vorrat.')).toBeOnTheScreen();

    mockInventory = [
      {
        id: 'lot-expired',
        household_id: 'household-1',
        location_id: null,
        product_id: null,
        name: 'Alte Tomate',
        quantity: 1,
        unit: 'Stück',
        package_size: null,
        package_size_unit: null,
        expiry_date: '2026-01-01',
        added_by: null,
        created_at: '2026-01-01T00:00:00.000Z',
        location_kind: 'fridge',
        location_name: 'Kühlschrank',
      },
    ];
    await render(<ChefKochScreen />);
    await user.press(screen.getByRole('checkbox', { name: /Alte Tomate/ }));
    expect(screen.getByText(/expiry\.expired/)).toBeOnTheScreen();
  });
});
