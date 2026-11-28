import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen } from '@testing-library/react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { GamificationScreen } from './gamification-screen';

const mockGetFirstAsync = jest.fn();
const mockGetAllAsync = jest.fn();
const mockCelebrate = jest.fn();
const mockListCandidates = jest.fn();

jest.mock('@/features/gamification/celebration', () => ({
  celebrate: (...args: unknown[]) => mockCelebrate(...args),
}));

jest.mock('@/features/auth/session-provider', () => ({
  useSession: () => ({ session: { user: { id: 'account-1' } } }),
}));

jest.mock('@/features/household/active-household-provider', () => ({
  useOptionalActiveHousehold: () => null,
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
  claimCompletionFeedbackByDigest: jest.fn(async () => false),
  listCompletionFeedbackCandidates: (...args: unknown[]) => mockListCandidates(...args),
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
      queries: { retry: false, gcTime: Number.POSITIVE_INFINITY },
      mutations: { retry: false, gcTime: Number.POSITIVE_INFINITY },
    },
  });
}

function mockDatabaseFor(role: 'setup' | 'hub' | 'error') {
  if (role === 'error') {
    mockGetFirstAsync.mockRejectedValue(new Error('store unreadable'));
    mockGetAllAsync.mockRejectedValue(new Error('store unreadable'));
    return;
  }
  mockGetAllAsync.mockResolvedValue([]);
  mockGetFirstAsync.mockImplementation(async (sql: string) => {
    if (role === 'setup') return null;
    if (sql.includes('gamification_personal_participation')) {
      return { state: 'enabled', participation_revision: 1 };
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
});
