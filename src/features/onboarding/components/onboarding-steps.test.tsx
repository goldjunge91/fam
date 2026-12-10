import { act, fireEvent, render, screen, userEvent, waitFor } from '@testing-library/react-native';
import { AppState, type AppStateStatus, Linking } from 'react-native';

import { ModuleSelectorForm } from '@/features/onboarding/components/module-selector';
import { PermissionsStepForm } from '@/features/onboarding/components/permissions-step';
import { WelcomeCarousel } from '@/features/onboarding/components/welcome-carousel';

type MockPermission = { granted: boolean; canAskAgain: boolean } | null;

let mockCameraPermission: MockPermission = null;
let mockLocationPermission: MockPermission = null;
const mockGetCameraPermission = jest.fn();
const mockRequestCameraPermission = jest.fn();
const mockGetMicrophonePermission = jest.fn();
const mockRequestMicrophonePermission = jest.fn();
const mockGetLocationPermission = jest.fn();
const mockRequestLocationPermission = jest.fn();
const mockGetNotificationPermissionStatus = jest.fn();
const mockRequestNotificationPermissions = jest.fn();
const mockUpdatePermissionsData = jest.fn();
const mockUseForegroundPermissions = jest.fn();

const mockFeatureFlags: Record<string, boolean> = {
  'module-recipes': true,
  'module-meal-planner': true,
  'module-calories': true,
};

jest.mock('@/features/onboarding/onboarding-store', () => ({
  useOnboarding: () => ({
    state: {
      modules: {
        fridge: true,
        shoppingList: true,
        recipes: true,
        mealPlanner: true,
        calories: true,
      },
      permissions: {
        notificationsRequested: true,
        cameraRequested: true,
        microphoneRequested: true,
        locationRequested: true,
      },
    },
    updateModulesData: jest.fn(),
    updatePermissionsData: mockUpdatePermissionsData,
  }),
}));

jest.mock('expo-camera', () => ({
  useCameraPermissions: () => [
    mockCameraPermission,
    mockRequestCameraPermission,
    mockGetCameraPermission,
  ],
}));

jest.mock('expo-location', () => ({
  useForegroundPermissions: () => mockUseForegroundPermissions(),
}));

jest.mock('expo-speech-recognition', () => ({
  ExpoSpeechRecognitionModule: {
    getMicrophonePermissionsAsync: (...args: unknown[]) => mockGetMicrophonePermission(...args),
    requestMicrophonePermissionsAsync: (...args: unknown[]) =>
      mockRequestMicrophonePermission(...args),
  },
}));

jest.mock('@/lib/platform/notifications', () => ({
  getNotificationPermissionStatus: (...args: unknown[]) =>
    mockGetNotificationPermissionStatus(...args),
  requestNotificationPermissions: (...args: unknown[]) =>
    mockRequestNotificationPermissions(...args),
}));

jest.mock('@/features/auth/session-provider', () => ({
  useSession: () => ({ session: { user: { id: 'user-1' } } }),
}));

jest.mock('@/features/settings/module-preferences', () => ({
  useModulePreferences: () => ({
    data: {
      fridge: true,
      shoppingList: true,
      recipes: true,
      mealPlanner: true,
      calories: true,
    },
    isLoading: false,
  }),
}));

// Diese Komponententests pruefen die Onboarding-Schritte, nicht die
// PostHog-Anbindung. Alle optionalen Module sind hier bewusst freigeschaltet.
jest.mock('@/lib/observability/providers/posthog', () => ({
  useFeatureFlags: () => mockFeatureFlags,
  useFeatureFlag: (key: string | undefined, defaultValue: boolean) =>
    key ? (mockFeatureFlags[key] ?? defaultValue) : defaultValue,
}));

describe('Onboarding Components', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockCameraPermission = null;
    mockLocationPermission = null;
    mockUseForegroundPermissions.mockReturnValue([
      mockLocationPermission,
      mockRequestLocationPermission,
      mockGetLocationPermission,
    ]);
    mockGetNotificationPermissionStatus.mockResolvedValue({
      granted: false,
      canAskAgain: true,
    });
    mockRequestNotificationPermissions.mockResolvedValue(false);
    mockGetMicrophonePermission.mockResolvedValue({ granted: false, canAskAgain: true });
    mockRequestMicrophonePermission.mockResolvedValue({ granted: false, canAskAgain: true });
  });

  describe('WelcomeCarousel', () => {
    it('rendert Willkommens-Folien und wechselt Folien beim Klick auf Weiter', async () => {
      const onStart = jest.fn();
      await render(<WelcomeCarousel onStart={onStart} />);

      expect(screen.getByRole('header', { name: 'Haushalt & Vorrat an einem Ort' })).toBeTruthy();

      const nextBtn = screen.getByRole('button', { name: 'Weiter' });
      await fireEvent.press(nextBtn);

      expect(await screen.findByRole('header', { name: 'Geteilte Einkaufsliste' })).toBeTruthy();
    });
  });

  describe('ModuleSelectorForm', () => {
    it('rendert Modulauswahl-Toggles', async () => {
      const onNext = jest.fn();
      const onSkip = jest.fn();
      await render(<ModuleSelectorForm onNext={onNext} onSkip={onSkip} />);

      expect(
        screen.getByRole('header', { name: 'Welche Module möchtest du nutzen?' }),
      ).toBeTruthy();
      expect(screen.getByText(/Kühlschrank & Vorrat/)).toBeTruthy();
      expect(screen.getByText(/Geteilte Einkaufsliste/)).toBeTruthy();
      expect(screen.getByText(/Rezepte/)).toBeTruthy();
      expect(screen.getByText(/Essensplan/)).toBeTruthy();
      expect(screen.getByText(/Kalorienzähler & Tagebuch/)).toBeTruthy();
    });
  });

  describe('PermissionsStepForm', () => {
    it('stellt genau einen zugänglichen Switch pro Berechtigung bereit und toggelt per Karte', async () => {
      const user = userEvent.setup();
      mockRequestNotificationPermissions.mockResolvedValue(true);
      mockGetNotificationPermissionStatus
        .mockResolvedValueOnce({ granted: false, canAskAgain: true })
        .mockResolvedValue({ granted: true, canAskAgain: false });

      await render(<PermissionsStepForm onNext={jest.fn()} onSkip={jest.fn()} />);

      expect(screen.getAllByRole('switch')).toHaveLength(4);
      const notifications = screen.getByRole('switch', { name: 'Benachrichtigungen' });
      expect(notifications).not.toBeChecked();

      await user.press(notifications);

      expect(screen.getByRole('switch', { name: 'Benachrichtigungen' })).toBeChecked();
    });

    it('fragt den Mikrofonzugriff über den nativen Speech-Permission-Flow an', async () => {
      const user = userEvent.setup();
      mockRequestMicrophonePermission.mockResolvedValue({ granted: true, canAskAgain: false });

      await render(<PermissionsStepForm onNext={jest.fn()} onSkip={jest.fn()} />);

      await user.press(screen.getByRole('switch', { name: 'Mikrofon-Zugriff' }));

      expect(mockRequestMicrophonePermission).toHaveBeenCalledTimes(1);
      await screen.findByRole('switch', { name: 'Mikrofon-Zugriff', checked: true });
    });

    it('startet alle Toggles aus, solange der native Status noch unbekannt ist', async () => {
      mockGetNotificationPermissionStatus.mockReturnValue(new Promise(() => {}));

      await render(<PermissionsStepForm onNext={jest.fn()} onSkip={jest.fn()} />);

      expect(screen.getByLabelText('Benachrichtigungen').props.accessibilityState).toEqual({
        checked: false,
      });
      expect(screen.getByLabelText('Kamera-Zugriff').props.accessibilityState).toEqual({
        checked: false,
      });
      expect(screen.getByLabelText('Mikrofon-Zugriff').props.accessibilityState).toEqual({
        checked: false,
      });
      expect(screen.getByLabelText('Standort-Zugriff').props.accessibilityState).toEqual({
        checked: false,
      });
    });

    it('spiegelt die gelesenen nativen Permission-Zustaende wider', async () => {
      mockCameraPermission = { granted: true, canAskAgain: false };
      mockLocationPermission = { granted: true, canAskAgain: false };
      mockUseForegroundPermissions.mockReturnValue([
        mockLocationPermission,
        mockRequestLocationPermission,
        mockGetLocationPermission,
      ]);
      mockGetNotificationPermissionStatus.mockResolvedValue({
        granted: true,
        canAskAgain: false,
      });
      mockGetMicrophonePermission.mockResolvedValue({ granted: true, canAskAgain: false });

      await render(<PermissionsStepForm onNext={jest.fn()} onSkip={jest.fn()} />);

      await waitFor(() => {
        expect(screen.getByLabelText('Benachrichtigungen').props.accessibilityState).toEqual({
          checked: true,
        });
      });
      expect(screen.getByLabelText('Kamera-Zugriff').props.accessibilityState).toEqual({
        checked: true,
      });
      expect(screen.getByLabelText('Mikrofon-Zugriff').props.accessibilityState).toEqual({
        checked: true,
      });
      expect(screen.getByLabelText('Standort-Zugriff').props.accessibilityState).toEqual({
        checked: true,
      });
    });

    it('aktualisiert den Toggle nach einer erfolgreichen Berechtigungsanfrage', async () => {
      mockGetNotificationPermissionStatus
        .mockResolvedValueOnce({ granted: false, canAskAgain: true })
        .mockResolvedValue({ granted: true, canAskAgain: false });
      mockRequestNotificationPermissions.mockResolvedValue(true);

      await render(<PermissionsStepForm onNext={jest.fn()} onSkip={jest.fn()} />);
      await fireEvent.press(screen.getByLabelText('Benachrichtigungen'));

      await waitFor(() => {
        expect(screen.getByLabelText('Benachrichtigungen').props.accessibilityState).toEqual({
          checked: true,
        });
      });
    });

    it('fragt Kamera und Standort bei eingeschalteten Toggles an', async () => {
      const user = userEvent.setup();
      mockRequestCameraPermission.mockResolvedValue({ granted: true, canAskAgain: false });
      mockRequestLocationPermission.mockResolvedValue({ granted: true, canAskAgain: false });

      await render(<PermissionsStepForm onNext={jest.fn()} onSkip={jest.fn()} />);

      await user.press(screen.getByRole('switch', { name: 'Kamera-Zugriff' }));
      await user.press(screen.getByRole('switch', { name: 'Standort-Zugriff' }));

      expect(mockRequestCameraPermission).toHaveBeenCalledTimes(1);
      expect(mockRequestLocationPermission).toHaveBeenCalledTimes(1);
    });

    it('öffnet Systemeinstellungen, wenn eine Berechtigung nicht erneut angefragt werden kann', async () => {
      const openSettings = jest.spyOn(Linking, 'openSettings').mockResolvedValue();
      mockCameraPermission = { granted: false, canAskAgain: false };
      mockLocationPermission = { granted: false, canAskAgain: false };
      mockUseForegroundPermissions.mockReturnValue([
        mockLocationPermission,
        mockRequestLocationPermission,
        mockGetLocationPermission,
      ]);
      mockGetNotificationPermissionStatus.mockResolvedValue({
        granted: false,
        canAskAgain: false,
      });
      mockGetMicrophonePermission.mockResolvedValue({ granted: false, canAskAgain: false });

      await render(<PermissionsStepForm onNext={jest.fn()} onSkip={jest.fn()} />);
      const user = userEvent.setup();

      for (const label of [
        'Benachrichtigungen',
        'Kamera-Zugriff',
        'Mikrofon-Zugriff',
        'Standort-Zugriff',
      ]) {
        await user.press(screen.getByRole('switch', { name: label }));
      }

      expect(openSettings).toHaveBeenCalledTimes(4);
      expect(mockRequestNotificationPermissions).not.toHaveBeenCalled();
      expect(mockRequestCameraPermission).not.toHaveBeenCalled();
      expect(mockRequestMicrophonePermission).not.toHaveBeenCalled();
      expect(mockRequestLocationPermission).not.toHaveBeenCalled();
      openSettings.mockRestore();
    });

    it('öffnet Einstellungen statt eine erteilte Berechtigung direkt auszuschalten', async () => {
      const openSettings = jest.spyOn(Linking, 'openSettings').mockResolvedValue();
      mockCameraPermission = { granted: true, canAskAgain: true };
      mockLocationPermission = { granted: true, canAskAgain: true };
      mockUseForegroundPermissions.mockReturnValue([
        mockLocationPermission,
        mockRequestLocationPermission,
        mockGetLocationPermission,
      ]);
      mockGetNotificationPermissionStatus.mockResolvedValue({ granted: true, canAskAgain: true });
      mockGetMicrophonePermission.mockResolvedValue({ granted: true, canAskAgain: true });

      await render(<PermissionsStepForm onNext={jest.fn()} onSkip={jest.fn()} />);
      const user = userEvent.setup();

      for (const label of [
        'Benachrichtigungen',
        'Kamera-Zugriff',
        'Mikrofon-Zugriff',
        'Standort-Zugriff',
      ]) {
        await user.press(screen.getByRole('switch', { name: label }));
      }

      expect(openSettings).toHaveBeenCalledTimes(4);
      openSettings.mockRestore();
    });

    it('speichert den Status beim Fortfahren und kann ohne Speichern übersprungen werden', async () => {
      const onNext = jest.fn();
      const onSkip = jest.fn();
      const user = userEvent.setup();
      mockCameraPermission = { granted: true, canAskAgain: true };
      mockLocationPermission = { granted: false, canAskAgain: true };
      mockUseForegroundPermissions.mockReturnValue([
        mockLocationPermission,
        mockRequestLocationPermission,
        mockGetLocationPermission,
      ]);
      mockGetNotificationPermissionStatus.mockResolvedValue({ granted: true, canAskAgain: true });
      mockGetMicrophonePermission.mockResolvedValue({ granted: false, canAskAgain: true });

      await render(<PermissionsStepForm onNext={onNext} onSkip={onSkip} />);
      await waitFor(() =>
        expect(screen.getByRole('switch', { name: 'Benachrichtigungen' })).toBeChecked(),
      );
      await user.press(screen.getByRole('button', { name: 'Weiter' }));

      expect(mockUpdatePermissionsData).toHaveBeenCalledWith({
        notificationsRequested: true,
        cameraRequested: true,
        microphoneRequested: false,
        locationRequested: false,
      });
      expect(onNext).toHaveBeenCalledTimes(1);

      await user.press(screen.getByRole('button', { name: 'Jetzt nicht' }));
      expect(onSkip).toHaveBeenCalledTimes(1);
      expect(mockUpdatePermissionsData).toHaveBeenCalledTimes(1);
    });

    it('fragt Kamera und Standort bei erneuter Aktivierung der App nach dem Status', async () => {
      let listener: ((state: AppStateStatus) => void) | undefined;
      const addListener = jest
        .spyOn(AppState, 'addEventListener')
        .mockImplementation((event, callback) => {
          if (event === 'change') listener = callback;
          return { remove: jest.fn() };
        });

      await render(<PermissionsStepForm onNext={jest.fn()} onSkip={jest.fn()} />);
      const onAppStateChange = listener;
      if (!onAppStateChange) throw new Error('Expected the AppState change listener');
      await act(async () => onAppStateChange('active'));

      expect(mockGetCameraPermission).toHaveBeenCalledTimes(1);
      expect(mockGetLocationPermission).toHaveBeenCalledTimes(1);
      addListener.mockRestore();
    });
  });
});
