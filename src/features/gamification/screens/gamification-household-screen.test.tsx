import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen } from '@testing-library/react-native';
import type { ReactNode } from 'react';
import type { GamificationHouseholdView } from '@/features/gamification/hooks/use-gamification-household';
import { GamificationHouseholdScreen } from './gamification-household-screen';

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
  it('zeigt nur Wochensummen und den leeren Challenge-Zustand', async () => {
    await render(<GamificationHouseholdScreen view={baseView()} provisional={false} />, {
      wrapper,
    });

    expect(screen.getByText('Woche 11-30')).toBeOnTheScreen();
    expect(screen.getByText('11')).toBeOnTheScreen();
    expect(screen.getByText('5')).toBeOnTheScreen();
    expect(screen.getByText('Keine aktiven Haushalts-Challenges.')).toBeOnTheScreen();
    expect(screen.queryByText(/ohne Namen/)).toBeNull();
    expect(screen.queryByText(/Synchronisation läuft/)).toBeNull();
  });

  it('zeigt Fortschritt ohne manuelle Challenge-Aktionen', async () => {
    await render(
      <GamificationHouseholdScreen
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
        provisional
      />,
      { wrapper },
    );

    expect(screen.getByText('Wochenteam')).toBeOnTheScreen();
    expect(screen.getByText('2 / 4')).toBeOnTheScreen();
    expect(screen.getByText('3 / 3')).toBeOnTheScreen();
    expect(screen.getAllByText('eingefroren')).toHaveLength(2);
    expect(screen.queryByText('Beenden')).toBeNull();
    expect(screen.queryByText('Aktivieren')).toBeNull();
    expect(screen.getByText(/Synchronisation läuft/)).toBeOnTheScreen();
  });

  it('verbirgt Admin-Aktionen und rendert eine Woche ohne Projektion', async () => {
    await render(
      <GamificationHouseholdScreen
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
        provisional={false}
      />,
      { wrapper },
    );

    expect(screen.getByText('Woche')).toBeOnTheScreen();
    expect(screen.queryByText('Aktivieren')).toBeNull();
    expect(screen.queryByText('Beenden')).toBeNull();
  });
});
