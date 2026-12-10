import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import { Alert } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { DeleteAccountScreen } from '@/features/settings/delete-account-screen';
import { i18n } from '@/i18n';

const mockInvoke = jest.fn().mockResolvedValue({
  data: { success: true, analyticsDeletion: 'verified' },
  error: null,
});
const mockReplace = jest.fn();
const mockSignOutAndClearLocalData = jest.fn();
const mockDisablePostHogCapture = jest.fn();

jest.mock('@/features/auth/sign-out', () => ({
  signOutAndClearLocalData: (...args: unknown[]) => mockSignOutAndClearLocalData(...args),
}));

jest.mock('expo-router', () => ({
  router: {
    push: jest.fn(),
    replace: (...args: unknown[]) => mockReplace(...args),
    back: jest.fn(),
  },
}));

jest.mock('@/lib/observability/providers/posthog', () => ({
  disablePostHogCapture: () => mockDisablePostHogCapture(),
}));

jest.mock('@/lib/backend/supabase/remote-client', () => ({
  getSupabase: () => ({
    functions: {
      invoke: (...args: unknown[]) => mockInvoke(...args),
    },
  }),
}));

jest.spyOn(Alert, 'alert');

describe('DeleteAccountScreen', () => {
  async function renderScreen() {
    const queryClient = new QueryClient({
      defaultOptions: {
        queries: { retry: false, gcTime: Number.POSITIVE_INFINITY },
        mutations: { retry: false, gcTime: Number.POSITIVE_INFINITY },
      },
    });
    return render(
      <SafeAreaProvider
        initialMetrics={{
          frame: { x: 0, y: 0, width: 390, height: 844 },
          insets: { top: 47, left: 0, right: 0, bottom: 34 },
        }}>
        <QueryClientProvider client={queryClient}>
          <DeleteAccountScreen />
        </QueryClientProvider>
      </SafeAreaProvider>,
    );
  }

  async function confirmAccountDeletion() {
    await renderScreen();
    await fireEvent.press(screen.getByRole('button', { name: 'Account löschen' }));
    const actions = jest.mocked(Alert.alert).mock.calls.at(-1)?.[2];
    const confirm = actions?.find((action) => action.text === 'Endgültig löschen');

    await act(async () => {
      await confirm?.onPress?.();
    });
  }

  beforeEach(async () => {
    jest.clearAllMocks();
    mockInvoke.mockResolvedValue({
      data: { success: true, analyticsDeletion: 'verified' },
      error: null,
    });
    mockSignOutAndClearLocalData.mockResolvedValue({ error: null });
    await i18n.changeLanguage('de');
  });

  it('rendert Warnhinweise und Lösch-Button', async () => {
    await renderScreen();

    expect(screen.getByRole('header', { name: 'Konto löschen' })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Account löschen' })).toBeTruthy();
  });

  it('öffnet Bestätigungs-Dialog vor der Ausführung', async () => {
    await renderScreen();

    const deleteBtn = screen.getByRole('button', { name: 'Account löschen' });
    await fireEvent.press(deleteBtn);

    expect(Alert.alert).toHaveBeenCalledWith(
      'Account wirklich löschen?',
      expect.any(String),
      expect.arrayContaining([
        expect.objectContaining({ text: 'Abbrechen' }),
        expect.objectContaining({ text: 'Endgültig löschen' }),
      ]),
    );
  });

  it('verwendet nach erfolgreicher Server-Löschung den zentralen Account-Cleanup', async () => {
    await renderScreen();
    await fireEvent.press(screen.getByRole('button', { name: 'Account löschen' }));
    const actions = jest.mocked(Alert.alert).mock.calls[0][2];
    const confirm = actions?.find((action) => action.text === 'Endgültig löschen');

    await act(async () => {
      await confirm?.onPress?.();
    });

    await waitFor(() => expect(mockSignOutAndClearLocalData).toHaveBeenCalled());
    expect(mockSignOutAndClearLocalData).toHaveBeenCalledWith(expect.any(QueryClient));
    expect(mockDisablePostHogCapture).toHaveBeenCalledTimes(1);
    expect(mockDisablePostHogCapture.mock.invocationCallOrder[0]).toBeLessThan(
      mockInvoke.mock.invocationCallOrder[0],
    );
    expect(mockInvoke.mock.invocationCallOrder[0]).toBeLessThan(
      mockSignOutAndClearLocalData.mock.invocationCallOrder[0],
    );
    expect(mockReplace).toHaveBeenCalledWith('/onboarding');
  });

  it('navigiert bei fehlgeschlagenem lokalen Wipe nicht weiter', async () => {
    mockSignOutAndClearLocalData.mockRejectedValue(new Error('local wipe failed'));
    await renderScreen();
    await fireEvent.press(screen.getByRole('button', { name: 'Account löschen' }));
    const actions = jest.mocked(Alert.alert).mock.calls[0][2];
    const confirm = actions?.find((action) => action.text === 'Endgültig löschen');

    await act(async () => {
      await confirm?.onPress?.();
    });

    expect(mockReplace).not.toHaveBeenCalled();
    expect(Alert.alert).toHaveBeenLastCalledWith('Löschen fehlgeschlagen', 'local wipe failed');
  });

  it('erklärt eine noch nicht mögliche Account-Löschung anhand des Serverstatus', async () => {
    mockInvoke.mockResolvedValue({
      data: null,
      error: { message: 'subscription remains active', context: { status: 409 } },
    });

    await confirmAccountDeletion();

    expect(Alert.alert).toHaveBeenLastCalledWith(
      i18n.t('settings.groups.data.deleteAccount.notYetPossibleTitle'),
      i18n.t('settings.groups.data.deleteAccount.notYetPossibleBody'),
    );
    expect(mockSignOutAndClearLocalData).not.toHaveBeenCalled();
    expect(mockReplace).not.toHaveBeenCalled();
  });

  it('behält den lokalen Account bei einer laufenden Analytics-Löschung und erklärt den Zwischenstand', async () => {
    mockInvoke.mockResolvedValueOnce({
      data: { error: 'analytics_delete_pending' },
      error: null,
    });

    await confirmAccountDeletion();

    expect(mockSignOutAndClearLocalData).not.toHaveBeenCalled();
    expect(mockReplace).not.toHaveBeenCalled();
    expect(Alert.alert).toHaveBeenLastCalledWith(
      i18n.t('settings.groups.data.deleteAccount.analyticsPendingTitle'),
      i18n.t('settings.groups.data.deleteAccount.analyticsPendingBody'),
    );
  });

  it('beendet den lokalen Account nicht bei einer nur angenommenen Analytics-Löschung', async () => {
    mockInvoke.mockResolvedValueOnce({
      data: { success: true, analyticsDeletion: 'accepted' },
      error: null,
    });

    await confirmAccountDeletion();

    expect(mockSignOutAndClearLocalData).not.toHaveBeenCalled();
    expect(mockReplace).not.toHaveBeenCalled();
    expect(Alert.alert).toHaveBeenLastCalledWith(
      i18n.t('settings.groups.data.deleteAccount.failedTitle'),
      i18n.t('settings.groups.data.deleteAccount.unknownError'),
    );
  });

  it('zeigt Serverfehler und Fehlerdetails aus der Antwort', async () => {
    mockInvoke.mockResolvedValueOnce({ data: null, error: { message: 'server unavailable' } });
    await confirmAccountDeletion();
    expect(Alert.alert).toHaveBeenLastCalledWith(
      i18n.t('settings.groups.data.deleteAccount.failedTitle'),
      'server unavailable',
    );

    mockInvoke.mockResolvedValueOnce({
      data: { error: 'deletion_failed', message: 'account is protected' },
      error: null,
    });
    await confirmAccountDeletion();
    expect(Alert.alert).toHaveBeenLastCalledWith(
      i18n.t('settings.groups.data.deleteAccount.failedTitle'),
      'account is protected',
    );

    mockInvoke.mockResolvedValueOnce({ data: { error: 'deletion_failed' }, error: null });
    await confirmAccountDeletion();
    expect(Alert.alert).toHaveBeenLastCalledWith(
      i18n.t('settings.groups.data.deleteAccount.failedTitle'),
      i18n.t('settings.groups.data.deleteAccount.unknownError'),
    );
  });

  it('meldet Ablehnungen beim Aufruf und beim lokalen Abmelden', async () => {
    mockInvoke.mockRejectedValueOnce(new Error('request failed'));
    await confirmAccountDeletion();
    expect(Alert.alert).toHaveBeenLastCalledWith('Löschen fehlgeschlagen', 'request failed');

    mockSignOutAndClearLocalData.mockResolvedValueOnce({ error: new Error('sign out failed') });
    await confirmAccountDeletion();
    expect(Alert.alert).toHaveBeenLastCalledWith('Löschen fehlgeschlagen', 'sign out failed');
    expect(mockReplace).not.toHaveBeenCalled();
  });
});
