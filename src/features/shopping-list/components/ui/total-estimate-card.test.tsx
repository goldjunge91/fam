import { render, screen } from '@testing-library/react-native';

import { i18n } from '@/i18n';
import { TotalEstimateCard } from './total-estimate-card';

describe('TotalEstimateCard', () => {
  it.each([
    [1, 0, '1 item in 0 stores'],
    [1, 1, '1 item in 1 store'],
    [2, 1, '2 items in 1 store'],
    [2, 2, '2 items in 2 stores'],
    [0, 0, '0 items in 0 stores'],
  ] as const)('pluralizes %i items and %i stores independently', async (items, stores, label) => {
    await i18n.changeLanguage('en');
    await render(<TotalEstimateCard totalEstimate={0} itemCount={items} storeCount={stores} />);
    expect(screen.getByText(label)).toBeOnTheScreen();
  });

  it('zeigt Gesamtsumme und Artikelzusammenfassung', async () => {
    await render(<TotalEstimateCard totalEstimate={12.5} itemCount={3} storeCount={2} />);

    expect(screen.getByText('Gesamtschätzung')).toBeOnTheScreen();
    expect(screen.getByText('12,50 €')).toBeOnTheScreen();
    expect(screen.getByText('3 Artikel in 2 Geschäften')).toBeOnTheScreen();
  });
});
