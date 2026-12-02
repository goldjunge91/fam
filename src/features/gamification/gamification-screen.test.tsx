import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { GamificationScreen } from './gamification-screen';

const mockGetFirstAsync = jest.fn();
const mockGetAllAsync = jest.fn();
const mockCelebrate = jest.fn();
const mockListCandidates = jest.fn();
const mockClaim = jest.fn();
const mockMutate = jest.fn();
let mockSession: { user: { id: string } } | null = { user: { id: 'account-1' } };
let mockHouseholdId: string | null = null;
let mockHouseholdAdmin = false;
let mockChallengeRows: {
  id: string;
  definition_id: string;
  state: string;
  progress: number;
  target: number;
  frozen_at: string | null;
}[] = [];

jest.mock('@/features/gamification/celebration', () => ({
  celebrate: (...args: unknown[]) => mockCelebrate(...args),
}));

jest.mock('@/features/auth/session-provider', () => ({
  useSession: () => ({ session: mockSession }),
}));

jest.mock('@/features/household/active-household-provider', () => ({
  useOptionalActiveHousehold: () =>
    mockHouseholdId === null ? null : { activeHousehold: { id: mockHouseholdId } },
}));

jest.mock('@/features/household/api', () => ({
  useHouseholdMembers: () => ({
    data: mockHouseholdAdmin ? [{ user_id: 'account-1', role: 'admin' }] : [],
  }),
}));

jest.mock('@/features/navigation/navigation-chrome-provider', () => ({
  useNavigationChrome: () => ({ openDrawer: jest.fn() }),
}));

jest.mock('@/lib/db/local-client', () => ({
  getDatabase: jest.fn(async () => ({
    getFirstAsync: (...args: unknown[]) => mockGetFirstAsync(...args),
    getAllAsync: (...args: unknown[]) => mockGetAllAsync(...args),
  })),
}));

jest.mock('@/lib/storage/installation-feedback-store', () => ({
  claimCompletionFeedbackByDigest: (...args: unknown[]) => mockClaim(...args),
  listCompletionFeedbackCandidates: (...args: unknown[]) => mockListCandidates(...args),
}));

jest.mock('@/features/gamification/hooks/use-gamification-commands', () => ({
  useGamificationParticipationCommands: () => ({ mutate: mockMutate }),
  useGamificationPersonalReset: () => ({ mutate: mockMutate }),
  useGamificationChallengeCommands: () => ({ mutate: mockMutate }),
}));

jest.mock('@/components/theme/ThemeProvider', () => ({
  useTheme: () => {
    const theme = require('@/components/theme/index');
    return { colors: theme.colorsLight, accent: theme.makeAccent(theme.colorsLight) };
  },
  useThemedStyles: (
    factory: (colors: typeof import('@/components/theme/index').colorsLight) => unknown,
  ) => factory(require('@/components/theme/index').colorsLight),
}));

jest.mock('expo-router', () => ({
  router: { push: jest.fn(), replace: jest.fn(), back: jest.fn(), canGoBack: () => false },
}));

function renderScreen(queryClient: QueryClient) {
  return render(
    <SafeAreaProvider
      initialMetrics={{
        frame: { x: 0, y: 0, width: 390, height: 844 },
        insets: { top: 47, left: 0, right: 0, bottom: 34 },
      }}>
      <QueryClientProvider client={queryClient}>
        <GamificationScreen />
      </QueryClientProvider>
    </SafeAreaProvider>,
  );
}

function createQueryClient() {
  return new QueryClient({
    defaultOptions: {
      queries: { retry: false, gcTime: 0 },
      mutations: { retry: false, gcTime: 0 },
    },
  });
}

function mockDatabaseFor(role: 'setup' | 'hub' | 'error' | 'household' | 'personal-error') {
  if (role === 'error') {
    mockGetFirstAsync.mockRejectedValue(new Error('store unreadable'));
    mockGetAllAsync.mockRejectedValue(new Error('store unreadable'));
    return;
  }
  mockGetAllAsync.mockImplementation(async (sql: string) =>
    sql.includes('gamification_household_challenge_instances') ? mockChallengeRows : [],
  );
  mockGetFirstAsync.mockImplementation(async (sql: string) => {
    if (role === 'setup') return null;
    if (role === 'personal-error' && sql.includes('gamification_xp_grants')) {
      throw new Error('personal store unreadable');
    }
    if (sql.includes('gamification_personal_participation')) {
      return { state: 'enabled', participation_revision: 1 };
    }
    if (role === 'household' && sql.includes('from households')) return { id: 'household-1' };
    if (role === 'household' && sql.includes('gamification_household_participation')) {
      return { id: 'membership-1', state: 'enabled', participation_revision: 1 };
    }
    if (role === 'household' && sql.includes('gamification_household_progress_weeks')) {
      return {
        week_start: '2026-11-30',
        cooking_session_count: 2,
        shopping_run_count: 1,
        meal_plan_count: 0,
        inventory_consume_count: 3,
        recipe_contribution_count: 0,
        active_days: 4,
      };
    }
    if (sql.includes('gamification_account_timezone_versions')) {
      return { timezone_name: 'Europe/Berlin' };
    }
    if (sql.includes('gamification_xp_grants')) return { xp: 240 };
    if (sql.includes('gamification_personal_streaks')) {
      return { current_streak: 6, best_streak: 14 };
    }
    if (sql.includes('gamification_protection_days')) return { used: 0 };
    if (sql.includes('outbox')) return { count: 0 };
    return null;
  });
}

describe('GamificationScreen (Hub)', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockSession = { user: { id: 'account-1' } };
    mockHouseholdId = null;
    mockHouseholdAdmin = false;
    mockChallengeRows = [];
    mockClaim.mockResolvedValue(false);
    mockListCandidates.mockResolvedValue([]);
  });

  it('zeigt Fortschritt ohne Einwilligung, Opt-out oder Personenhinweise', async () => {
    mockDatabaseFor('setup');
    await renderScreen(createQueryClient());

    expect(await screen.findByText('Tage in Folge')).toBeOnTheScreen();
    expect(screen.getByText('Nächste Stufe')).toBeOnTheScreen();
    expect(screen.queryByText('Einwilligung')).not.toBeOnTheScreen();
    expect(screen.queryByText('Opt-out')).not.toBeOnTheScreen();
    expect(screen.queryByText(/Personenzuordnung/)).not.toBeOnTheScreen();
  });

  it('zeigt bei unlesbarem Speicher einen verständlichen Fehler', async () => {
    mockDatabaseFor('error');
    await renderScreen(createQueryClient());

    expect(await screen.findByText('Fortschritt konnte nicht geladen werden.')).toBeOnTheScreen();
  });

  it('zeigt den persoenlichen Hub bei enabled Participation', async () => {
    mockDatabaseFor('hub');
    await renderScreen(createQueryClient());

    expect(await screen.findByText('6')).toBeOnTheScreen();
    expect(screen.getByText('Tage in Folge')).toBeOnTheScreen();
    expect(screen.getByText('Nächste Stufe')).toBeOnTheScreen();
    expect(screen.getByText('Achievements')).toBeOnTheScreen();
  });

  it('zeigt den Gastzustand ohne aktiven Account', async () => {
    mockSession = null;
    await renderScreen(createQueryClient());

    expect(screen.getByText('Kein aktiver Account.')).toBeOnTheScreen();
  });

  it('zeigt einen persönlichen Speicherfehler im Hub', async () => {
    mockDatabaseFor('personal-error');
    await renderScreen(createQueryClient());

    expect(await screen.findByText('Fortschritt konnte nicht geladen werden.')).toBeOnTheScreen();
  });

  it('zeigt Haushaltswerte ohne Opt-out oder Zuordnungshinweise', async () => {
    mockHouseholdId = 'household-1';
    mockDatabaseFor('household');
    await renderScreen(createQueryClient());

    expect(await screen.findByText('Tage in Folge')).toBeOnTheScreen();
    await fireEvent.press(screen.getByText('Haushalt'));
    expect(await screen.findByText('Woche 11-30')).toBeOnTheScreen();
    expect(screen.queryByText('Opt-out')).not.toBeOnTheScreen();
    expect(screen.queryByText(/Personenzuordnung/)).not.toBeOnTheScreen();
  });

  it('öffnet alle Detailansichten über die Hauptansicht', async () => {
    mockHouseholdId = 'household-1';
    mockDatabaseFor('household');
    await renderScreen(createQueryClient());

    await screen.findByText('Nächste Stufe');
    await fireEvent.press(screen.getByText('Erster Vorgang'));
    expect(await screen.findByText('Zu erreichen')).toBeOnTheScreen();

    await fireEvent.press(screen.getByRole('button', { name: 'Zurück zu Fortschritt' }));
    await fireEvent.press(screen.getByText('Rekorde'));
    expect(await screen.findByText('Längste Streak')).toBeOnTheScreen();

    await fireEvent.press(screen.getByRole('button', { name: 'Zurück zu Fortschritt' }));
    await fireEvent.press(screen.getByRole('button', { name: /Challenges/ }));
    expect(await screen.findByText('Keine aktiven Challenges.')).toBeOnTheScreen();
  });

  it('verbirgt Challenge-Aktionen vor Nicht-Admins', async () => {
    mockHouseholdId = 'household-1';
    mockChallengeRows = [
      {
        id: 'challenge-1',
        definition_id: 'household-week-rescue',
        state: 'available',
        progress: 0,
        target: 2,
        frozen_at: null,
      },
    ];
    mockDatabaseFor('household');
    await renderScreen(createQueryClient());

    await screen.findByText('Nächste Stufe');
    await fireEvent.press(screen.getByText('Haushalt'));
    await screen.findByText('Woche 11-30');
    expect(await screen.findByText('Vorräte rechtzeitig retten')).toBeOnTheScreen();
    expect(screen.queryByText('Aktivieren')).not.toBeOnTheScreen();
  });

  it('sendet Admin-Aktivierung an den Challenge-Command', async () => {
    mockHouseholdId = 'household-1';
    mockHouseholdAdmin = true;
    mockChallengeRows = [
      {
        id: 'challenge-1',
        definition_id: 'household-week-rescue',
        state: 'available',
        progress: 0,
        target: 2,
        frozen_at: null,
      },
    ];
    mockDatabaseFor('household');
    await renderScreen(createQueryClient());

    await screen.findByText('Nächste Stufe');
    await fireEvent.press(screen.getByRole('button', { name: /Challenges/ }));
    await fireEvent.press(await screen.findByText('Aktivieren'));
    expect(mockMutate).toHaveBeenCalledWith({
      kind: 'household_challenge.activate',
      instanceId: 'challenge-1',
      householdId: 'household-1',
    });
  });

  it('verarbeitet einmaliges Completion-Feedback nach Claim', async () => {
    mockDatabaseFor('hub');
    mockListCandidates.mockResolvedValue(['digest-1', 'digest-2']);
    mockClaim.mockResolvedValue(true);
    await renderScreen(createQueryClient());

    await waitFor(() => {
      expect(mockCelebrate).toHaveBeenCalledTimes(1);
      expect(mockCelebrate).toHaveBeenCalledWith('✓ Fortschritt verbucht');
    });
  });
});
