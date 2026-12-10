import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen, userEvent } from '@testing-library/react-native';
import { router } from 'expo-router';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { useDevSettingsStore } from '@/constants/dev-settings';
import { useSession } from '@/features/auth/session-provider';
import {
  useCurrentGoal,
  useUpdateTrackingDayStartTimeMutation,
  useUpdateTrackingMethodMutation,
} from '@/features/calorie-tracking/api';
import { useProfile } from '@/features/profile/api';
import { TrackingScreen } from '@/features/profile/tracking-screen';

const mockInjectionPlanSection = jest.fn((_props: { userId: string | undefined }) => null);
const mockStorageData = new Map<string, string>();

jest.mock('expo-router', () => ({
  router: {
    push: jest.fn(),
    back: jest.fn(),
  },
}));

jest.mock('@/features/auth/session-provider', () => ({
  useSession: jest.fn(),
}));

jest.mock('@/features/profile/api', () => ({
  useProfile: jest.fn(),
}));

jest.mock('@/features/calorie-tracking/api', () => ({
  useCurrentGoal: jest.fn(),
  useUpdateTrackingMethodMutation: jest.fn(),
  useUpdateTrackingDayStartTimeMutation: jest.fn(),
}));

jest.mock('@/lib/storage/local-device-storage', () => ({
  getDeviceStorage: () => ({
    getString: (key: string) => mockStorageData.get(key),
    remove: (key: string) => mockStorageData.delete(key),
    set: (key: string, value: string) => mockStorageData.set(key, value),
  }),
}));

let mockFeatureFlags: Record<string, boolean> = {};

jest.mock('@/lib/observability/providers/posthog', () => ({
  useFeatureFlags: () => mockFeatureFlags,
}));

jest.mock('@/features/glp1/components/injection-plan-section', () => ({
  InjectionPlanSection: (props: { userId: string | undefined }) => mockInjectionPlanSection(props),
}));

const mockMutateMethod = jest.fn();
const mockMutateStartTime = jest.fn();

async function renderScreen({
  trackingDayStartTime = '00:00',
}: {
  trackingDayStartTime?: string;
} = {}) {
  const queryClient = new QueryClient({
    defaultOptions: {
      queries: { retry: false, gcTime: Number.POSITIVE_INFINITY },
      mutations: { retry: false, gcTime: Number.POSITIVE_INFINITY },
    },
  });

  (useSession as jest.Mock).mockReturnValue({
    session: {
      user: { id: 'user-1', email: 'max@example.com' },
    },
  });

  (useProfile as jest.Mock).mockReturnValue({
    data: {
      id: 'user-1',
      display_name: 'Max Mustermann',
      height_cm: 180,
      sex: 'male',
      birth_date: '1990-01-01',
      activity_level: 'moderate',
      tracking_method: 'standard',
      tracking_day_start_time: trackingDayStartTime,
    },
    isLoading: false,
  });

  (useCurrentGoal as jest.Mock).mockReturnValue({
    data: {
      id: 'goal-1',
      daily_kcal: 2200,
      protein_g: 160,
      carbs_g: 220,
      fat_g: 70,
      goal_type: 'maintain',
      valid_from: '2026-01-01',
    },
    isLoading: false,
  });

  (useUpdateTrackingMethodMutation as jest.Mock).mockReturnValue({
    mutate: mockMutateMethod,
    isPending: false,
  });

  (useUpdateTrackingDayStartTimeMutation as jest.Mock).mockReturnValue({
    mutate: mockMutateStartTime,
    isPending: false,
  });

  return render(
    <SafeAreaProvider
      initialMetrics={{
        frame: { x: 0, y: 0, width: 390, height: 844 },
        insets: { top: 47, left: 0, right: 0, bottom: 34 },
      }}>
      <QueryClientProvider client={queryClient}>
        <TrackingScreen />
      </QueryClientProvider>
    </SafeAreaProvider>,
  );
}

describe('TrackingScreen', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockFeatureFlags = {};
    mockStorageData.clear();
    useDevSettingsStore.getState().resetTrackingMethodOverrides();
  });

  it('rendert Tracking-Methode und Ernährung & Tagesziele', async () => {
    await renderScreen();

    expect(screen.getByRole('header', { name: 'Deine Tracking-Methode' })).toBeOnTheScreen();
    expect(screen.getByRole('header', { name: 'Ernährung & Tagesziele' })).toBeOnTheScreen();
    expect(screen.getByText('2.200 kcal')).toBeOnTheScreen();
    expect(screen.getByText('160g')).toBeOnTheScreen();
    expect(screen.queryByText('🎯')).toBeNull();
  });

  it('zeigt den Injektionsplan direkt nach Aktivierung der GLP-1-Methode', async () => {
    const user = userEvent.setup();
    await renderScreen();
    expect(mockInjectionPlanSection).not.toHaveBeenCalled();

    await user.press(screen.getByRole('radio', { name: /GLP-1 & Medikation/ }));

    expect(mockInjectionPlanSection.mock.calls.at(-1)?.[0]).toEqual({ userId: 'user-1' });
  });

  it('navigiert zur Ziel-Bearbeitung beim Klick auf Ziele & Makros bearbeiten', async () => {
    const user = userEvent.setup();
    await renderScreen();

    const editBtn = screen.getByText('Ziele & Makros bearbeiten');
    await user.press(editBtn);

    expect(router.push).toHaveBeenCalledWith('/settings/goals');
  });

  it('hält Körper- und Aktivitätsdaten außerhalb von Mein Tracking', async () => {
    await renderScreen();

    expect(screen.queryByText('Vitalwerte & Biometrie')).not.toBeOnTheScreen();
    expect(screen.queryByText('Biometrie bearbeiten')).not.toBeOnTheScreen();
    expect(screen.queryByText('Grundumsatz (BMR)')).not.toBeOnTheScreen();
    expect(screen.queryByText('180 cm')).not.toBeOnTheScreen();
  });

  it('aendert den individuellen Tagesstart per Stepper', async () => {
    const user = userEvent.setup();
    await renderScreen();

    const nextBtn = screen.getByLabelText('Eine Stunde später');
    await user.press(nextBtn);

    expect(mockMutateStartTime).toHaveBeenCalledWith({
      userId: 'user-1',
      time: '01:00',
    });
  });

  it('begrenzt den Stepper auf 24 Stunden und validiert manuelle Uhrzeiten', async () => {
    const user = userEvent.setup();
    await renderScreen();

    await user.press(screen.getByLabelText('Eine Stunde früher'));
    expect(mockMutateStartTime).toHaveBeenCalledWith({ userId: 'user-1', time: '23:00' });

    await user.press(screen.getByLabelText('Uhrzeit für Tagesstart manuell anpassen'));
    const timeField = screen.getByLabelText('Uhrzeit (HH:MM)');
    await user.clear(timeField);
    await user.type(timeField, '25:00');
    await user.press(screen.getByText('Uhrzeit übernehmen'));

    expect(
      screen.getByText(
        'Bitte gib eine gültige Uhrzeit im Format HH:MM ein (z. B. 06:00 oder 23:00).',
      ),
    ).toBeOnTheScreen();

    await user.clear(timeField);
    await user.type(timeField, '6:05');
    await user.press(screen.getByText('Uhrzeit übernehmen'));

    expect(mockMutateStartTime).toHaveBeenLastCalledWith({ userId: 'user-1', time: '06:05' });
  });

  it('erklaert die Wirkung auf alle Tracking-Bereiche ohne Bestandsdaten umzuschreiben', async () => {
    await renderScreen();

    expect(screen.getByText(/Mahlzeiten, Injektionen, Symptome und Gewicht/)).toBeOnTheScreen();
    expect(screen.getByText(/Bestehende Einträge bleiben unverändert/)).toBeOnTheScreen();
  });

  it('deaktiviert nicht freigeschaltete Tracking-Methoden standardmäßig', async () => {
    const user = userEvent.setup();
    await renderScreen();

    for (const label of [
      'Intervallfasten',
      'Low-Carb',
      'Keto (Ketogen)',
      'Kraftsport',
      'Blutzucker & CGM',
      'Volumetrics',
    ]) {
      expect(
        screen.getByRole('radio', {
          name: new RegExp(label.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')),
        }),
      ).toBeDisabled();
    }

    expect(screen.getByRole('radio', { name: /Klassisch \(CICO\)/ })).not.toBeDisabled();
    expect(screen.getByRole('radio', { name: /GLP-1 & Medikation/ })).not.toBeDisabled();

    await user.press(screen.getByRole('radio', { name: /Low-Carb/ }));
    expect(mockMutateMethod).not.toHaveBeenCalled();
  });

  it('wechselt die aktive Tracking-Methode auf per Feature-Flag freigeschaltete Varianten', async () => {
    mockFeatureFlags = {
      'low-carb-tracking': true,
      'tracking-method-keto': true,
    };
    const user = userEvent.setup();
    await renderScreen();

    const lowCarbBtn = screen.getByText('Low-Carb');
    await user.press(lowCarbBtn);

    expect(mockMutateMethod).toHaveBeenCalledWith({
      userId: 'user-1',
      method: 'low_carb',
    });

    const ketoBtn = screen.getByText('Keto (Ketogen)');
    await user.press(ketoBtn);

    expect(mockMutateMethod).toHaveBeenCalledWith({
      userId: 'user-1',
      method: 'keto',
    });
  });

  it('aktiviert eine Tracking-Methode über den lokalen Dev-Override', async () => {
    useDevSettingsStore.getState().setTrackingMethodOverride('volumetrics', true);
    const user = userEvent.setup();
    await renderScreen();

    const volumetricsButton = screen.getByRole('radio', { name: /Volumetrics/ });
    expect(volumetricsButton).not.toBeDisabled();

    await user.press(volumetricsButton);

    expect(mockMutateMethod).toHaveBeenCalledWith({
      userId: 'user-1',
      method: 'volumetrics',
    });
  });
});
