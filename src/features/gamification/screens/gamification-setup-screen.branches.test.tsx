// Branch-Abdeckung fuer GamificationSetupScreen mit gemocktem
// Participation-Hook: Haushalt-Toggle, Ohne-Haushalt-Fall, Fehlerzustand,
// Zeitzone-Fallback und die Abbruch-Aktion. Die Integration mit echtem
// Outbox-Pfad bleibt in gamification-setup-screen.test.tsx.
// Reihenfolge: passive Renders zuerst, Interaktionen zuletzt — nach einer
// Switch-Interaktion reagiert der Reanimated-Animierungsbaum im Gemock auf
// Folge-Renders nicht mehr reproduzierbar.
const mockParticipation = {
  mutateAsync: jest.fn(() => Promise.resolve()),
  isPending: false,
  isError: false as boolean,
  error: null as unknown,
};

jest.mock('@/features/gamification/hooks/use-gamification-commands', () => ({
  useGamificationParticipationCommands: () => mockParticipation,
  useGamificationChallengeCommands: () => ({ mutate: jest.fn() }),
  useGamificationPersonalReset: () => ({ mutate: jest.fn() }),
}));

import { fireEvent, render, screen, userEvent } from '@testing-library/react-native';
import type { ReactNode } from 'react';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { GamificationSetupScreen } from './gamification-setup-screen';

const SAFE_AREA_METRICS = {
  frame: { x: 0, y: 0, width: 390, height: 844 },
  insets: { top: 0, left: 0, right: 0, bottom: 0 },
};

function wrapper({ children }: { children: ReactNode }) {
  return <SafeAreaProvider initialMetrics={SAFE_AREA_METRICS}>{children}</SafeAreaProvider>;
}

function resetParticipation() {
  mockParticipation.mutateAsync.mockImplementation(() => Promise.resolve());
  mockParticipation.isPending = false;
  mockParticipation.isError = false;
  mockParticipation.error = null;
}

describe('GamificationSetupScreen Zweige', () => {
  beforeEach(() => {
    resetParticipation();
    mockParticipation.mutateAsync.mockClear();
  });

  it('zeigt den Fehler des Participation-Hooks', async () => {
    mockParticipation.isError = true;
    mockParticipation.error = new Error('Kein aktiver Account.');

    await render(
      <GamificationSetupScreen accountId="account-1" timezoneName="UTC" onActivated={jest.fn()} />,
      { wrapper },
    );

    expect(screen.getByText('Kein aktiver Account.')).toBeOnTheScreen();
  });

  it('fuehrt Später direkt aus, ohne Teilnahme zu aktivieren', async () => {
    const user = userEvent.setup();
    const onActivated = jest.fn();
    await render(
      <GamificationSetupScreen
        accountId="account-1"
        timezoneName="UTC"
        onActivated={onActivated}
      />,
      { wrapper },
    );

    await user.press(screen.getByRole('button', { name: 'Später' }));

    expect(mockParticipation.mutateAsync).not.toHaveBeenCalled();
    expect(onActivated).toHaveBeenCalledTimes(1);
  });

  it('laesst den Haushalt-Switch weg und nutzt ohne Zeitzone den Geraet-Fallback', async () => {
    await render(
      <GamificationSetupScreen accountId="account-1" timezoneName={null} onActivated={jest.fn()} />,
      { wrapper },
    );

    expect(screen.queryByRole('switch', { name: 'Haushalt' })).toBeNull();
    expect(screen.getByText('Zeitzone Gerät wird für deine Tage verwendet.')).toBeOnTheScreen();
  });

  it('aktiviert persönlich und Haushalt, wenn der Haushalt-Switch an ist', async () => {
    const user = userEvent.setup();
    const onActivated = jest.fn();
    await render(
      <GamificationSetupScreen
        accountId="account-1"
        householdId="household-1"
        timezoneName="Europe/Berlin"
        onActivated={onActivated}
      />,
      { wrapper },
    );

    const switches = screen.getAllByRole('switch');
    expect(switches).toHaveLength(2);
    // RN-Switch aendert den Wert ueber onValueChange, nicht ueber press.
    fireEvent(switches[1], 'valueChange', true);
    await user.press(screen.getByRole('button', { name: 'Aktivieren' }));

    expect(mockParticipation.mutateAsync).toHaveBeenCalledTimes(2);
    expect(mockParticipation.mutateAsync).toHaveBeenNthCalledWith(1, {
      action: 'enable',
      target: { scope: 'personal' },
    });
    expect(mockParticipation.mutateAsync).toHaveBeenNthCalledWith(2, {
      action: 'enable',
      target: { scope: 'household', householdId: 'household-1' },
    });
    expect(onActivated).toHaveBeenCalledTimes(1);
    expect(
      screen.getByText('Zeitzone Europe/Berlin wird für deine Tage verwendet.'),
    ).toBeOnTheScreen();
  });

  it('schaltet die persoenliche Teilnahme ab und aktiviert dann nur den Haushalt', async () => {
    const user = userEvent.setup();
    await render(
      <GamificationSetupScreen
        accountId="account-1"
        householdId="household-1"
        timezoneName="UTC"
        onActivated={jest.fn()}
      />,
      { wrapper },
    );

    fireEvent(screen.getAllByRole('switch')[0], 'valueChange', false);
    fireEvent(screen.getAllByRole('switch')[1], 'valueChange', true);
    await user.press(screen.getByRole('button', { name: 'Aktivieren' }));

    expect(mockParticipation.mutateAsync).toHaveBeenCalledTimes(1);
    expect(mockParticipation.mutateAsync).toHaveBeenCalledWith({
      action: 'enable',
      target: { scope: 'household', householdId: 'household-1' },
    });
  });
});
