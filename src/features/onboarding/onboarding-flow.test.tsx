import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, fireEvent, render, screen } from '@testing-library/react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { i18n } from '@/i18n';
import { OnboardingFlow } from './onboarding-flow';

const initialMetrics = {
  frame: { x: 0, y: 0, width: 320, height: 640 },
  insets: { top: 0, left: 0, right: 0, bottom: 0 },
};

const mockSignUp = jest.fn();
const mockSignIn = jest.fn();

// Faengt den Callback ein, den EmailVerificationPanel bei onAuthStateChange
// registriert, statt wie im Panel-Test nur ein leeres
// Unsubscribe-Objekt zurueckzugeben — der Test loest ihn gezielt aus.
let capturedAuthStateCallback: ((event: string, session: unknown) => void) | undefined;
const mockGetSession = jest.fn().mockResolvedValue({ data: { session: null } });

jest.mock('expo-router', () => ({
  router: { replace: jest.fn(), back: jest.fn(), canGoBack: jest.fn(() => false) },
}));

jest.mock('react-native-keyboard-controller', () => {
  const React = require('react');
  const { View } = require('react-native');

  return {
    KeyboardToolbar: () => React.createElement(View, { testID: 'onboarding-keyboard-toolbar' }),
    KeyboardAwareScrollView: (props: Record<string, unknown>) =>
      React.createElement(
        View,
        { ...props, testID: 'onboarding-account-keyboard-aware-scroll' },
        props.children,
      ),
  };
});

// Die Regression prueft den Schritt-Zustand im Flow. Die Inhalte der spaeteren
// Formulare sind dafuer irrelevant und wuerden nur deren Hooks mitladen.
jest.mock('./components/profile-step-form', () => ({ ProfileStepForm: () => null }));
jest.mock('./components/household-step', () => ({ HouseholdStepForm: () => null }));
jest.mock('./components/module-selector', () => ({ ModuleSelectorForm: () => null }));
jest.mock('./components/permissions-step', () => ({ PermissionsStepForm: () => null }));
jest.mock('./components/complete-step', () => ({ CompleteStepForm: () => null }));

jest.mock('@/features/auth/api', () => ({
  signIn: (...args: unknown[]) => mockSignIn(...args),
  signUp: (...args: unknown[]) => mockSignUp(...args),
  signOut: jest.fn().mockResolvedValue({ error: null }),
  resendConfirmationEmail: jest.fn().mockResolvedValue({ error: null }),
  confirmSignUpWithCode: jest.fn().mockResolvedValue({ data: { session: null }, error: null }),
}));

jest.mock('@/features/auth/domain/auth-error-message', () => ({
  authErrorMessage: jest.fn((error) => error?.message || 'Fehler'),
}));

jest.mock('@/features/onboarding/onboarding-completion', () => ({
  persistOnboardingCompleted: jest.fn().mockResolvedValue(undefined),
}));

jest.mock('@/features/auth/session-provider', () => ({
  useSession: () => ({ session: null }),
}));

jest.mock('@/lib/backend/supabase/remote-client', () => ({
  getSupabase: () => ({
    auth: {
      getSession: (...args: unknown[]) => mockGetSession(...args),
      onAuthStateChange: (callback: (event: string, session: unknown) => void) => {
        capturedAuthStateCallback = callback;
        return { data: { subscription: { unsubscribe: jest.fn() } } };
      },
    },
  }),
}));

async function renderFlow() {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false, gcTime: Number.POSITIVE_INFINITY } },
  });
  return render(
    <SafeAreaProvider initialMetrics={initialMetrics}>
      <QueryClientProvider client={queryClient}>
        <OnboardingFlow />
      </QueryClientProvider>
    </SafeAreaProvider>,
  );
}

async function advanceToPendingConfirmation() {
  await renderFlow();

  // WelcomeCarousel: drei Folien, "Jetzt starten" erst auf der letzten.
  await fireEvent.press(screen.getByRole('button', { name: 'Weiter' }));
  await fireEvent.press(screen.getByRole('button', { name: 'Weiter' }));
  await fireEvent.press(screen.getByRole('button', { name: 'Jetzt starten' }));

  expect(screen.getByTestId('onboarding-keyboard-toolbar')).toBeOnTheScreen();
  expect(screen.getByTestId('onboarding-account-keyboard-aware-scroll')).toBeOnTheScreen();

  await fireEvent.changeText(screen.getByLabelText('E-Mail'), 'family@example.com');
  await fireEvent.changeText(screen.getByLabelText('Passwort'), 'supersecret');
  await fireEvent.changeText(screen.getByLabelText('Passwort wiederholen'), 'supersecret');
  await fireEvent.press(screen.getByRole('button', { name: 'Konto erstellen' }));

  expect(await screen.findByText('Bestätigung ausstehend')).toBeTruthy();
}

describe('OnboardingFlow — Bestaetigung waehrend Schritt 2 (#Bruchteil-Sekunde-Bug)', () => {
  beforeEach(async () => {
    jest.clearAllMocks();
    capturedAuthStateCallback = undefined;
    mockGetSession.mockResolvedValue({ data: { session: null } });
    mockSignUp.mockResolvedValue({ data: { session: null }, error: null });
    await i18n.changeLanguage('de');
  });

  it('landet bei Schritt 3 (ProfileStepForm), wenn onAuthStateChange zweimal quasi gleichzeitig feuert', async () => {
    await advanceToPendingConfirmation();

    // Reproduziert den Bug-Report direkt: zwei Erkennungswege (hier zwei
    // onAuthStateChange-Aufrufe, stellvertretend fuer z. B. den Listener und
    // den 3s-Session-Poll) melden die Bestaetigung im selben Tick. Ohne den
    // Fix (relatives nextStep) laeuft der Schritt von 2 auf 4 durch.
    expect(capturedAuthStateCallback).toBeDefined();
    await act(async () => {
      capturedAuthStateCallback?.('SIGNED_IN', {
        user: { id: 'u1', email: 'family@example.com', email_confirmed_at: null },
      });
      capturedAuthStateCallback?.('SIGNED_IN', {
        user: {
          id: 'u2',
          email: 'other@example.com',
          email_confirmed_at: '2026-08-09T06:07:57Z',
        },
      });
    });
    expect(screen.getByText('Bestätigung ausstehend')).toBeOnTheScreen();

    const confirmedSession = {
      user: {
        id: 'u1',
        email: 'family@example.com',
        email_confirmed_at: '2026-08-09T06:07:57Z',
      },
    };
    await act(async () => {
      capturedAuthStateCallback?.('SIGNED_IN', confirmedSession);
      capturedAuthStateCallback?.('SIGNED_IN', confirmedSession);
    });

    expect(await screen.findByText('Schritt 3 von 7')).toBeTruthy();
    expect(screen.queryByText('Schritt 4 von 7')).toBeNull();
    expect(screen.queryByText('Schritt 5 von 7')).toBeNull();
  });
});

jest.mock('@/features/profile/diary-consent', () => ({
  useDiaryConsent: () => ({ data: true }),
  DiaryChoice: () => null,
}));
