import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen, userEvent, waitFor } from '@testing-library/react-native';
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
  useHouseholdMembers: () => ({ data: [] }),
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
  mockGetAllAsync.mockResolvedValue([]);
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
    mockClaim.mockResolvedValue(false);
    mockListCandidates.mockResolvedValue([]);
  });

  it('zeigt das Opt-in-Setup, solange die Teilnahme disabled ist', async () => {
    mockDatabaseFor('setup');
    await renderScreen(createQueryClient());

    expect(await screen.findByText('TEILNAHME')).toBeOnTheScreen();
    expect(screen.getByText('Aktivieren')).toBeOnTheScreen();
    expect(screen.getByText('Später')).toBeOnTheScreen();
    expect(screen.getByText('Mitgliedzuordnung')).toBeOnTheScreen();
  });

  it('zeigt bei unlesbarem Speicher den unavailable-Zustand ohne Source-Aenderung', async () => {
    mockDatabaseFor('error');
    await renderScreen(createQueryClient());

    expect(await screen.findByText(/nicht lesbar/)).toBeOnTheScreen();
  });

  it('zeigt den persoenlichen Hub bei enabled Participation', async () => {
    mockDatabaseFor('hub');
    await renderScreen(createQueryClient());

    expect(await screen.findByText('240 XP')).toBeOnTheScreen();
    expect(screen.getByText(/Streak 6/)).toBeOnTheScreen();
    expect(screen.getByText('Erster Vorgang')).toBeOnTheScreen();
    expect(screen.getByText('Haushaltshelfer')).toBeOnTheScreen();
    expect(screen.getByText('Meal Logger')).toBeOnTheScreen();
  });

  it('zeigt den Gastzustand ohne aktiven Account', async () => {
    mockSession = null;
    await renderScreen(createQueryClient());

    expect(screen.getByText('Kein aktiver Account.')).toBeOnTheScreen();
  });

  it('zeigt einen persönlichen Speicherfehler im Hub', async () => {
    mockDatabaseFor('personal-error');
    await renderScreen(createQueryClient());

    expect(
      await screen.findByText(/lokale Fortschritts-Speicher ist nicht lesbar/),
    ).toBeOnTheScreen();
  });

  it('zeigt den Haushalts-Hub und reiht Teilnahme- und Reset-Aktionen ein', async () => {
    const user = userEvent.setup();
    mockHouseholdId = 'household-1';
    mockDatabaseFor('household');
    await renderScreen(createQueryClient());

    expect(await screen.findByText('240 XP')).toBeOnTheScreen();
    await user.press(screen.getByRole('button', { name: 'Haushalt' }));
    expect(await screen.findByText('Haushalt · ohne Personenzuordnung')).toBeOnTheScreen();
    expect(screen.getByText('3')).toBeOnTheScreen();
    const optOutButtons = screen.getAllByText('Opt-out');
    await user.press(optOutButtons[0]);
    await user.press(optOutButtons[1]);
    await user.press(screen.getByText('Reset'));

    expect(mockMutate).toHaveBeenNthCalledWith(1, {
      action: 'disable',
      target: { scope: 'personal' },
    });
    expect(mockMutate).toHaveBeenNthCalledWith(2, {
      action: 'disable',
      target: { scope: 'household', householdId: 'household-1' },
    });
    expect(mockMutate).toHaveBeenNthCalledWith(3);
  });

  it('verarbeitet einmaliges Completion-Feedback nach Claim', async () => {
    mockDatabaseFor('hub');
    mockListCandidates.mockResolvedValue(['digest-1']);
    mockClaim.mockResolvedValue(true);
    await renderScreen(createQueryClient());

    await waitFor(() => expect(mockCelebrate).toHaveBeenCalledWith('✓ Verbucht · +10 XP'));
  });
});
