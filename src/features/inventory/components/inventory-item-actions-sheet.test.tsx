import { fireEvent, render, screen } from '@testing-library/react-native';
import { Platform } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { i18n } from '@/i18n';

import type { LocalInventoryItem } from '../use-inventory-items';
import { InventoryItemActionsSheet } from './inventory-item-actions-sheet';

const ITEM: LocalInventoryItem = {
  id: 'item-1',
  household_id: 'household-1',
  location_id: null,
  product_id: null,
  name: 'Milch',
  quantity: 2,
  unit: 'l',
  package_size: null,
  package_size_unit: null,
  expiry_date: null,
  opened_at: null,
  vacuum_sealed: false,
  expiry_user_set: false,
  added_by: null,
  created_at: '',
  location_kind: null,
  location_name: null,
};

const CALLBACKS = {
  onClose: jest.fn(),
  onQuantityChange: jest.fn(),
  onEdit: jest.fn(),
  onConsume: jest.fn(),
  onOpen: jest.fn(),
  onWaste: jest.fn(),
  onExpiryChange: jest.fn(),
};

const originalPlatform = Platform.OS;

afterEach(async () => {
  if (i18n.language !== 'de') await i18n.changeLanguage('de');
  Object.defineProperty(Platform, 'OS', { configurable: true, value: originalPlatform });
});

it('meldet das Ende der nativen Schließanimation des Los-Aktions-Sheets', async () => {
  const onDismissFinished = jest.fn();
  const { container } = await render(
    <SafeAreaProvider
      initialMetrics={{
        frame: { x: 0, y: 0, width: 390, height: 844 },
        insets: { top: 47, left: 0, right: 0, bottom: 34 },
      }}>
      <InventoryItemActionsSheet
        visible
        item={ITEM}
        {...CALLBACKS}
        onDismissFinished={onDismissFinished}
      />
    </SafeAreaProvider>,
  );

  const modal = container.queryAll(
    (instance) => typeof instance.props.onRequestClose === 'function',
  )[0];
  expect(modal).toBeDefined();
  modal?.props.onDismiss();

  expect(onDismissFinished).toHaveBeenCalledTimes(1);
});

it('zeigt die Aktion „Öffnen“ für bereits geöffnete Artikel nicht an', async () => {
  await render(
    <SafeAreaProvider
      initialMetrics={{
        frame: { x: 0, y: 0, width: 390, height: 844 },
        insets: { top: 47, left: 0, right: 0, bottom: 34 },
      }}>
      <InventoryItemActionsSheet
        visible
        item={{ ...ITEM, opened_at: '2026-09-27T10:00:00.000Z' }}
        {...CALLBACKS}
      />
    </SafeAreaProvider>,
  );

  expect(screen.queryByRole('button', { name: 'Öffnen' })).not.toBeOnTheScreen();
});

it.each(['ios', 'android'] as const)(
  'zeigt fehlendes MHD im Los-Aktions-Sheet auf %s nur einmal',
  async (platform) => {
    Object.defineProperty(Platform, 'OS', { configurable: true, value: platform });
    await render(
      <SafeAreaProvider
        initialMetrics={{
          frame: { x: 0, y: 0, width: 390, height: 844 },
          insets: { top: 47, left: 0, right: 0, bottom: 34 },
        }}>
        <InventoryItemActionsSheet visible item={ITEM} {...CALLBACKS} />
      </SafeAreaProvider>,
    );

    if (platform === 'ios') {
      expect(screen.getByText('ohne MHD')).toBeOnTheScreen();
      expect(screen.queryByText(/ohne MHD · Kein Lagerort/)).not.toBeOnTheScreen();
      expect(screen.getByLabelText('ohne MHD, Kein Lagerort, 2 L')).toBeOnTheScreen();
    } else {
      expect(screen.getAllByText('ohne MHD')).toHaveLength(1);
    }
  },
);

it('zeigt bei versiegeltem Artikel die Aktionen und meldet Auswahl weiter', async () => {
  await render(
    <SafeAreaProvider
      initialMetrics={{
        frame: { x: 0, y: 0, width: 390, height: 844 },
        insets: { top: 47, left: 0, right: 0, bottom: 34 },
      }}>
      <InventoryItemActionsSheet
        visible
        item={{ ...ITEM, package_size: 1, package_size_unit: 'l', location_name: 'Kühlschrank' }}
        {...CALLBACKS}
      />
    </SafeAreaProvider>,
  );

  expect(screen.getByText('Milch')).toBeOnTheScreen();
  expect(screen.getByRole('button', { name: 'Öffnen' })).toBeOnTheScreen();
  expect(screen.getAllByText(/Kühlschrank/)).toHaveLength(2);
  expect(screen.getByText(/1 L/)).toBeOnTheScreen();

  await fireEvent.press(screen.getByRole('button', { name: 'Bearbeiten' }));
  await fireEvent.press(screen.getByRole('button', { name: 'Verbrauchen' }));
  await fireEvent.press(screen.getByRole('button', { name: 'Wegwerfen' }));

  expect(CALLBACKS.onEdit).toHaveBeenCalled();
  expect(CALLBACKS.onConsume).toHaveBeenCalled();
  expect(CALLBACKS.onWaste).toHaveBeenCalled();
});

it('renders lot actions and localized amounts in English', async () => {
  await i18n.changeLanguage('en');
  await render(
    <SafeAreaProvider
      initialMetrics={{
        frame: { x: 0, y: 0, width: 390, height: 844 },
        insets: { top: 47, left: 0, right: 0, bottom: 34 },
      }}>
      <InventoryItemActionsSheet
        visible
        item={{ ...ITEM, quantity: 2, unit: 'package', package_size: 1.5, package_size_unit: 'kg' }}
        {...CALLBACKS}
      />
    </SafeAreaProvider>,
  );

  expect(screen.getByRole('button', { name: 'Edit' })).toBeOnTheScreen();
  expect(screen.getByRole('button', { name: 'Open' })).toBeOnTheScreen();
  expect(screen.getByText('2 Packages')).toBeOnTheScreen();
  expect(screen.getByText('1.5 kg per package')).toBeOnTheScreen();
});

it('rendert ohne aktuellen oder zuvor gewählten Artikel kein Sheet', async () => {
  const wrapper = ({ children }: { children: React.ReactNode }) => (
    <SafeAreaProvider
      initialMetrics={{
        frame: { x: 0, y: 0, width: 390, height: 844 },
        insets: { top: 47, left: 0, right: 0, bottom: 34 },
      }}>
      {children}
    </SafeAreaProvider>
  );
  await render(<InventoryItemActionsSheet visible={false} item={null} {...CALLBACKS} />, {
    wrapper,
  });

  expect(screen.queryByText('Milch')).not.toBeOnTheScreen();
});
