import { render, screen, userEvent } from '@testing-library/react-native';
import * as ReactNative from 'react-native';
import { useReducedMotion } from 'react-native-reanimated';

import { ThemeProvider } from '@/components/theme/ThemeProvider';

import { AuthProviderIconButton } from './auth-provider-icon-button';

describe('AuthProviderIconButton', () => {
  beforeEach(() => {
    jest.mocked(useReducedMotion).mockReturnValue(false);
    jest.spyOn(ReactNative, 'useColorScheme').mockReturnValue('light');
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  it('renders and activates the Google provider', async () => {
    const user = userEvent.setup();
    const onPress = jest.fn();
    await render(
      <AuthProviderIconButton accessibilityLabel="Google" onPress={onPress} provider="google" />,
    );

    await user.press(screen.getByRole('button', { name: 'Google' }));
    expect(onPress).toHaveBeenCalledTimes(1);
  });

  it('renders Apple and honors reduced motion while pressing', async () => {
    jest.mocked(useReducedMotion).mockReturnValue(true);
    const user = userEvent.setup();
    const onPress = jest.fn();
    await render(
      <AuthProviderIconButton accessibilityLabel="Apple" onPress={onPress} provider="apple" />,
    );

    await user.press(screen.getByRole('button', { name: 'Apple' }));
    expect(onPress).toHaveBeenCalledTimes(1);
  });

  it('renders a 1:1 Apple HIG logo-only button in light mode (Black)', async () => {
    await render(
      <ThemeProvider>
        <AuthProviderIconButton
          accessibilityLabel="Apple"
          onPress={jest.fn()}
          provider="apple"
          testID="apple-btn-light"
        />
      </ThemeProvider>,
    );

    const lightButton = screen.getByTestId('apple-btn-light');
    expect(ReactNative.StyleSheet.flatten(lightButton.props.style)).toMatchObject({
      width: 52,
      height: 52,
      backgroundColor: '#000000',
      borderColor: '#000000',
    });
    expect(screen.getByTestId('apple-provider-logo-path').props.fill).toEqual({
      type: 0,
      payload: 0xffffffff,
    });
  });

  it('renders a 1:1 Apple HIG logo-only button in dark mode (White)', async () => {
    jest.spyOn(ReactNative, 'useColorScheme').mockReturnValue('dark');
    await render(
      <ThemeProvider>
        <AuthProviderIconButton
          accessibilityLabel="Apple Dark"
          onPress={jest.fn()}
          provider="apple"
          testID="apple-btn-dark"
        />
      </ThemeProvider>,
    );

    const darkButton = screen.getByTestId('apple-btn-dark');
    expect(ReactNative.StyleSheet.flatten(darkButton.props.style)).toMatchObject({
      width: 52,
      height: 52,
      backgroundColor: '#FFFFFF',
    });
    expect(screen.getByTestId('apple-provider-logo-path').props.fill).toEqual({
      type: 0,
      payload: 0xff000000,
    });
  });
});
