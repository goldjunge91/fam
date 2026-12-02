import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen, userEvent } from '@testing-library/react-native';
import type { ReactNode } from 'react';
import type { GamificationHouseholdView } from '@/features/gamification/hooks/use-gamification-household';
import { GamificationHouseholdScreen } from './gamification-household-screen';

jest.mock('@/features/gamification/hooks/use-gamification-commands', () => ({
  useGamificationChallengeCommands: jest.fn(() => ({ mutate: jest.fn() })),
}));

import { useGamificationChallengeCommands } from '@/features/gamification/hooks/use-gamification-commands';

const mutate = jest.fn();

function wrapper({ children }: { children: ReactNode }) {
  const queryClient = new QueryClient({
    defaultOptions: {
      queries: { retry: false, gcTime: 0 },
      mutations: { retry: false, gcTime: 0 },
    },
  });
  return <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>;
}

function baseView(overrides: Partial<GamificationHouseholdView> = {}): GamificationHouseholdView {
  return {
    week: {
      weekStart: '2026-11-30',
      cooking: 2,
      shopping: 3,
      mealPlan: 1,
      consume: 4,
      recipes: 1,
      activeDays: 5,
    },
    challenges: [],
    ...overrides,
  };
}

describe('GamificationHouseholdScreen', () => {
  beforeEach(() => {
    mutate.mockClear();
    (useGamificationChallengeCommands as unknown as jest.Mock).mockReturnValue({ mutate });
  });

  it('zeigt nur Wochensummen und den leeren Challenge-Zustand', async () => {
    await render(
      <GamificationHouseholdScreen
        accountId="account-1"
        householdId="household-1"
        view={baseView()}
        isAdmin={false}
        provisional={false}
      />,
      { wrapper },
    );

    expect(screen.getByText('Woche 11-30')).toBeOnTheScreen();
    expect(screen.getByText('11')).toBeOnTheScreen();
    expect(screen.getByText('5')).toBeOnTheScreen();
    expect(screen.getByText('Keine aktiven Haushalts-Challenges.')).toBeOnTheScreen();
    expect(screen.getByText(/ohne Namen/)).toBeOnTheScreen();
    expect(screen.queryByText('Synchronisation läuft — Werte sind provisorisch.')).toBeNull();
  });

  it('zeigt Zustände, Fortschritt, provisorischen Hinweis und Admin-Aktionen', async () => {
    const user = userEvent.setup();
    await render(
      <GamificationHouseholdScreen
        accountId="account-1"
        householdId="household-1"
        view={baseView({
          challenges: [
            {
              id: 'available',
              definitionId: 'Wochenteam',
              state: 'available',
              progress: 0,
              target: 4,
              frozen: false,
            },
            {
              id: 'active',
              definitionId: 'Kochpool',
              state: 'active',
              progress: 2,
              target: 4,
              frozen: false,
            },
            {
              id: 'complete',
              definitionId: 'Einkaufsteam',
              state: 'completed',
              progress: 3,
              target: 3,
              frozen: false,
            },
            {
              id: 'cancelled',
              definitionId: 'Alt',
              state: 'cancelled',
              progress: 1,
              target: 3,
              frozen: true,
            },
            {
              id: 'expired',
              definitionId: 'Abgelaufen',
              state: 'expired',
              progress: 0,
              target: 3,
              frozen: true,
            },
          ],
        })}
        isAdmin
        provisional
      />,
      { wrapper },
    );

    expect(screen.getByText('Wochenteam')).toBeOnTheScreen();
    expect(screen.getByText('2 / 4')).toBeOnTheScreen();
    expect(screen.getByText('3 / 3')).toBeOnTheScreen();
    expect(screen.getAllByText('eingefroren')).toHaveLength(2);
    expect(screen.getAllByText('Beenden')).toHaveLength(2);
    expect(screen.getByText(/Synchronisation läuft/)).toBeOnTheScreen();

    await user.press(screen.getByText('Aktivieren'));
    await user.press(screen.getAllByText('Beenden')[0]);

    expect(mutate).toHaveBeenNthCalledWith(1, {
      kind: 'household_challenge.activate',
      instanceId: 'available',
      householdId: 'household-1',
    });
    expect(mutate).toHaveBeenNthCalledWith(2, {
      kind: 'household_challenge.cancel',
      instanceId: 'active',
      householdId: 'household-1',
    });
  });

  it('verbirgt Admin-Aktionen und rendert eine Woche ohne Projektion', async () => {
    await render(
      <GamificationHouseholdScreen
        accountId="account-1"
        householdId="household-1"
        view={baseView({
          week: null,
          challenges: [
            {
              id: 'available',
              definitionId: 'Wochenteam',
              state: 'available',
              progress: 0,
              target: 0,
              frozen: false,
            },
          ],
        })}
        isAdmin={false}
        provisional={false}
      />,
      { wrapper },
    );

    expect(screen.getByText('Woche')).toBeOnTheScreen();
    expect(screen.queryByText('Aktivieren')).toBeNull();
    expect(screen.queryByText('Beenden')).toBeNull();
  });
});
