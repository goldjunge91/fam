import { fireEvent, render, screen } from '@testing-library/react-native';
import { Text } from 'react-native';
import { useReducedMotion } from 'react-native-reanimated';
import { BrochuresLoadingSkeleton } from './brochures-loading-skeleton';

describe('BrochuresLoadingSkeleton', () => {
  beforeEach(() => {
    jest.mocked(useReducedMotion).mockReturnValue(false);
  });

  it('shows the sync status bar and keeps the postal code control visible', async () => {
    const view = await render(
      <BrochuresLoadingSkeleton
        postalCode="58135"
        isScanPending={false}
        postalCodeControl={<Text>PLZ 58135</Text>}
      />,
    );

    expect(screen.getByText('PLZ 58135')).toBeOnTheScreen();
    expect(screen.getByText('Prospekte für 58135 werden geladen...')).toBeOnTheScreen();
    expect(screen.queryByText('Wenige Min.')).not.toBeOnTheScreen();

    const progressbar = screen.getByRole('progressbar', {
      name: 'Prospekte für 58135 werden geladen...',
    });
    expect(progressbar).toBeOnTheScreen();
    expect(progressbar).toBeBusy();

    await fireEvent(progressbar, 'layout', {
      nativeEvent: { layout: { width: 320, height: 4 } },
    });
    await view.unmount();
  });

  it('shows the initial-scan label and duration hint while a scan is pending', async () => {
    await render(
      <BrochuresLoadingSkeleton
        postalCode="58135"
        isScanPending
        postalCodeControl={<Text>PLZ 58135</Text>}
      />,
    );

    expect(screen.getByText('Erstscan für 58135 läuft')).toBeOnTheScreen();
    expect(screen.getByText('Wenige Min.')).toBeOnTheScreen();
    expect(screen.getByRole('progressbar', { name: 'Erstscan für 58135 läuft' })).toBeBusy();
  });

  it('keeps the progress indicator accessible when reduced motion is enabled', async () => {
    jest.mocked(useReducedMotion).mockReturnValue(true);

    await render(
      <BrochuresLoadingSkeleton
        postalCode="10115"
        isScanPending={false}
        postalCodeControl={<Text>PLZ 10115</Text>}
      />,
    );

    expect(useReducedMotion).toHaveReturnedWith(true);
    expect(
      screen.getByRole('progressbar', { name: 'Prospekte für 10115 werden geladen...' }),
    ).toBeOnTheScreen();
  });
});
