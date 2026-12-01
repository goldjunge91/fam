import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen, userEvent } from '@testing-library/react-native';
import type { ReactNode } from 'react';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import type { GamificationPersonalView } from '@/features/gamification/hooks/use-gamification-personal';
import { GamificationPersonalScreen } from './gamification-personal-screen';

jest.mock('@/features/gamification/hooks/use-gamification-commands', () => ({
  useGamificationChallengeCommands: jest.fn(() => ({
    mutate: jest.fn(),
  })),
}));

import { useGamificationChallengeCommands } from '@/features/gamification/hooks/use-gamification-commands';

const SAFE_AREA_METRICS = {
  frame: { x: 0, y: 0, width: 390, height: 844 },
  insets: { top: 0, left: 0, right: 0, bottom: 0 },
};

function wrapper({ children }: { children: ReactNode }) {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  });
  return (
    <SafeAreaProvider initialMetrics={SAFE_AREA_METRICS}>
      <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
    </SafeAreaProvider>
  );
}

const mutate = jest.fn();

function baseView(overrides: Partial<GamificationPersonalView> = {}): GamificationPersonalView {
  return {
    xp: 120,
    currentStreak: 3,
    bestStreak: 5,
    protectionAvailable: 2,
    achievements: [],
    privateChallenges: [],
    ...overrides,
  };
}

describe('GamificationPersonalScreen', () => {
  beforeEach(() => {
    mutate.mockClear();
    (useGamificationChallengeCommands as unknown as ReturnType<typeof jest.fn>).mockReturnValue({
      mutate,
    });
  });

  it('zeigt Kopf, KPI-Strip und Achievements nach Zustand', async () => {
    await render(
      <GamificationPersonalScreen
        accountId="account-1"
        provisional={false}
        view={baseView({
          achievements: [
            {
              definitionId: 'first-outcome',
              state: 'unlocked',
              threshold: 1,
              current: 1,
            },
            {
              definitionId: 'household-helper-10',
              state: 'locked',
              threshold: 10,
              current: 0,
            },
            {
              definitionId: 'meal-logger-7',
              state: 'locked',
              threshold: 7,
              current: 3,
            },
          ],
        })}
      />,
      { wrapper },
    );

    expect(screen.getByText('120 XP')).toBeOnTheScreen();
    expect(screen.getByText('Streak 3 🔥 · Best 5 · 2 Schutztage frei')).toBeOnTheScreen();
    expect(screen.getByText('Erster Vorgang')).toBeOnTheScreen();
    expect(screen.getByText('Haushaltshelfer')).toBeOnTheScreen();
    expect(screen.getByText('Meal Logger')).toBeOnTheScreen();
    expect(screen.getByText('gesperrt')).toBeOnTheScreen();
    expect(screen.getByText('0 / 10')).toBeOnTheScreen();
    expect(screen.getByText('3 / 7')).toBeOnTheScreen();
    expect(screen.queryByText('Synchronisation läuft — Werte sind provisorisch.')).toBeNull();
  });

  it('rendert Challenge-Zeilen je Zustand und startet verfügbare Challenges', async () => {
    const user = userEvent.setup();
    await render(
      <GamificationPersonalScreen
        accountId="account-1"
        provisional={true}
        view={baseView({
          privateChallenges: [
            {
              id: 'c-available',
              definitionId: 'Frühstarter',
              state: 'available',
              progress: 0,
              target: 4,
              frozen: false,
            },
            {
              id: 'c-active',
              definitionId: 'Kochpool',
              state: 'active',
              progress: 2,
              target: 4,
              frozen: false,
            },
            {
              id: 'c-completed',
              definitionId: 'Einkaufsprofi',
              state: 'completed',
              progress: 4,
              target: 4,
              frozen: false,
            },
            {
              id: 'c-left',
              definitionId: 'Resteretter',
              state: 'left',
              progress: 1,
              target: 5,
              frozen: true,
            },
            {
              id: 'c-expired',
              definitionId: 'Vorratsscan',
              state: 'expired',
              progress: 0,
              target: 3,
              frozen: true,
            },
          ],
        })}
      />,
      { wrapper },
    );

    expect(screen.getByText('Frühstarter')).toBeOnTheScreen();
    expect(screen.getByText('2 / 4')).toBeOnTheScreen();
    expect(screen.getByText('4 / 4')).toBeOnTheScreen();
    expect(screen.getByText('1 / 5')).toBeOnTheScreen();
    expect(screen.getAllByText('eingefroren')).toHaveLength(2);
    expect(screen.getByText('Starten')).toBeOnTheScreen();
    expect(screen.getByText('Synchronisation läuft — Werte sind provisorisch.')).toBeOnTheScreen();

    await user.press(screen.getByRole('button', { name: 'Starten' }));

    expect(mutate).toHaveBeenCalledWith({
      kind: 'private_challenge.start',
      instanceId: 'c-available',
    });
  });

  it('zeigt den Leerstand-Hinweis, wenn keine privaten Challenges existieren', async () => {
    await render(
      <GamificationPersonalScreen accountId="account-1" provisional={false} view={baseView()} />,
      { wrapper },
    );

    expect(screen.getByText('Noch keine privaten Challenges.')).toBeOnTheScreen();
  });

  it('zeigt unbekannte Definitions-Ids als Rohwert und fehlende Schwellen ohne Division', async () => {
    await render(
      <GamificationPersonalScreen
        accountId="account-1"
        provisional={false}
        view={baseView({
          achievements: [{ definitionId: 'custom-9', state: 'locked', threshold: 0, current: 0 }],
          privateChallenges: [
            {
              id: 'c-zero',
              definitionId: 'Nullziel',
              state: 'active',
              progress: 0,
              target: 0,
              frozen: false,
            },
          ],
        })}
      />,
      { wrapper },
    );

    expect(screen.getByText('custom-9')).toBeOnTheScreen();
    expect(screen.getByText('Nullziel')).toBeOnTheScreen();
    expect(screen.queryByText('Starten')).toBeNull();
  });
});
