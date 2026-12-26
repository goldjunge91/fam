import { fireEvent, render, screen, userEvent } from '@testing-library/react-native';
import { i18n } from '@/i18n';

jest.mock('@/components/theme/ThemeProvider', () => ({
  useTheme: () => ({ colors: require('@/components/theme/index').colorsLight }),
  useThemedStyles: (factory: (c: object) => unknown) =>
    factory(require('@/components/theme/index').colorsLight),
}));

import { QuantityStepper } from './quantity-stepper';

describe('QuantityStepper', () => {
  it('uses English labels for all quantity controls and direct input', async () => {
    await i18n.changeLanguage('en');
    const user = userEvent.setup();
    await render(<QuantityStepper value={2} onChange={jest.fn()} />);
    expect(screen.getByRole('button', { name: 'Decrease quantity' })).toBeOnTheScreen();
    expect(screen.getByRole('button', { name: 'Increase quantity' })).toBeOnTheScreen();
    await user.press(screen.getByRole('button', { name: 'Enter quantity directly' }));
    expect(screen.getByLabelText('Enter quantity')).toBeOnTheScreen();
  });

  it('hält im festen Modus für alle drei Segmente mindestens 44 Punkte Breite', async () => {
    await render(<QuantityStepper value={2} onChange={jest.fn()} label="Einkaufsmenge" />);

    expect(screen.getByRole('button', { name: 'Einkaufsmenge verringern' })).toHaveStyle({
      width: 44,
      height: '100%',
    });
    expect(screen.getByRole('button', { name: 'Einkaufsmenge direkt eingeben' })).toHaveStyle({
      width: 44,
      height: '100%',
    });
    expect(screen.getByRole('button', { name: 'Einkaufsmenge erhöhen' })).toHaveStyle({
      width: 44,
      height: '100%',
    });
    expect(screen.getByLabelText('Einkaufsmenge')).toHaveStyle({
      alignSelf: 'flex-start',
    });
  });

  it('verteilt im Full-Width-Modus alle drei Segmente über die verfügbare Breite', async () => {
    await render(
      <QuantityStepper value={1} onChange={jest.fn()} label="Einkaufsmenge" fullWidth />,
    );

    expect(screen.getByLabelText('Einkaufsmenge')).toHaveStyle({
      width: '100%',
    });
    expect(screen.getByRole('button', { name: 'Einkaufsmenge verringern' })).toHaveStyle({
      flex: 1,
    });
    expect(screen.getByRole('button', { name: 'Einkaufsmenge direkt eingeben' })).toHaveStyle({
      flex: 1,
    });
    expect(screen.getByRole('button', { name: 'Einkaufsmenge erhöhen' })).toHaveStyle({ flex: 1 });
  });

  it('zeigt die deaktivierte Grenzaktion sichtbar abgeschwächt an', async () => {
    await render(
      <QuantityStepper value={1} min={1} max={3} onChange={jest.fn()} label="Einkaufsmenge" />,
    );

    expect(screen.getByRole('button', { name: 'Einkaufsmenge verringern' })).toHaveStyle({
      opacity: 0.45,
    });
    expect(screen.getByRole('button', { name: 'Einkaufsmenge erhöhen' })).toHaveStyle({
      opacity: 1,
    });
  });

  it('ruft den Callback beim Pressen der aktiven Segmente mit der begrenzten Menge auf', async () => {
    const onChange = jest.fn();
    await render(
      <QuantityStepper value={2} min={1} max={3} onChange={onChange} label="Einkaufsmenge" />,
    );

    await fireEvent.press(screen.getByRole('button', { name: 'Einkaufsmenge erhöhen' }));
    await fireEvent.press(screen.getByRole('button', { name: 'Einkaufsmenge verringern' }));

    expect(onChange).toHaveBeenNthCalledWith(1, 3);
    expect(onChange).toHaveBeenNthCalledWith(2, 1);
  });

  it('aktiviert ein deaktiviertes Grenzsegment nicht', async () => {
    const onChange = jest.fn();
    await render(
      <QuantityStepper value={1} min={1} max={3} onChange={onChange} label="Einkaufsmenge" />,
    );

    await fireEvent.press(screen.getByRole('button', { name: 'Einkaufsmenge verringern' }));

    expect(onChange).not.toHaveBeenCalled();
  });
});
