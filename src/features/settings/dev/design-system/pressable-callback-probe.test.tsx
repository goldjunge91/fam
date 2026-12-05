import { act, render, screen, userEvent } from '@testing-library/react-native';
import { i18n } from '@/i18n';

import { PressableCallbackProbe } from './pressable-callback-probe';

describe('PressableCallbackProbe', () => {
  it('renders an accessible probe button and registers taps', async () => {
    const user = userEvent.setup();
    await render(<PressableCallbackProbe />);

    const button = screen.getByRole('button', { name: 'Pressed-State testen' });
    expect(button).toBeOnTheScreen();

    await user.press(button);

    expect(screen.getByText('Erkannte Tipps: 1')).toBeOnTheScreen();
  });
});

it('localizes the pressed state probe', async () => {
  await act(async () => {
    await i18n.changeLanguage('en');
  });
  try {
    await render(<PressableCallbackProbe />);

    expect(screen.getByRole('button', { name: 'Test pressed state' })).toBeOnTheScreen();
    expect(screen.getByText('Press and hold')).toBeOnTheScreen();
    expect(screen.getByText('Taps detected: 0')).toBeOnTheScreen();
  } finally {
    await act(async () => {
      await i18n.changeLanguage('de');
    });
  }
});
