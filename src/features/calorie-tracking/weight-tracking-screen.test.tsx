import { fireEvent, render, screen, userEvent } from '@testing-library/react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { WeightTrackingScreen } from '@/features/calorie-tracking/weight-tracking-screen';

const mockUseWeightHistory = jest.fn();
let mockFontScale = 1;
jest.mock('react-native/Libraries/Utilities/useWindowDimensions', () => ({
  __esModule: true,
  default: () => ({ width: 320, height: 812, scale: 1, fontScale: mockFontScale }),
}));
const mockAddWeightEntry = jest.fn().mockResolvedValue({ id: 'weight-3' });
let mockSession: { user: { id: string } } | null = { user: { id: 'user-1' } };
let mockProfile: { tracking_day_start_time: string } | null = { tracking_day_start_time: '00:00' };

jest.mock('expo-router', () => ({
  router: {
    back: jest.fn(),
    canGoBack: jest.fn(() => false),
  },
  useNavigation: () => ({
    canGoBack: () => true,
    addListener: () => () => {},
  }),
}));

jest.mock('@/features/auth/session-provider', () => ({
  useSession: () => ({ session: mockSession }),
}));

jest.mock('@/features/profile/api', () => ({
  useProfile: () => ({ data: mockProfile, isLoading: false }),
}));

jest.mock('@/features/calorie-tracking/api', () => ({
  useWeightHistory: (...args: unknown[]) => mockUseWeightHistory(...args),
  useAddWeightEntryMutation: () => ({
    mutateAsync: mockAddWeightEntry,
    isPending: false,
  }),
}));

function renderScreen() {
  return render(
    <SafeAreaProvider
      initialMetrics={{
        frame: { x: 0, y: 0, width: 390, height: 844 },
        insets: { top: 47, left: 0, right: 0, bottom: 34 },
      }}>
      <WeightTrackingScreen />
    </SafeAreaProvider>,
  );
}

beforeEach(() => {
  mockFontScale = 1;
  mockUseWeightHistory.mockReset();
  mockAddWeightEntry.mockClear();
  mockSession = { user: { id: 'user-1' } };
  mockProfile = { tracking_day_start_time: '00:00' };
  mockUseWeightHistory.mockReturnValue({
    data: [
      {
        id: 'weight-2',
        measured_on: '2026-08-19',
        measured_at: '2026-08-19T08:30:00.000Z',
        weight_kg: 80.5,
      },
      {
        id: 'weight-1',
        measured_on: '2026-08-18',
        measured_at: '2026-08-18T08:30:00.000Z',
        weight_kg: 81,
      },
    ],
    isLoading: false,
  });
});

describe('WeightTrackingScreen', () => {
  it('zeigt Diagramm und Historie der persönlichen Messungen', async () => {
    await renderScreen();

    expect(screen.getByRole('button', { name: 'Zurück zu Tagebuch' })).toBeOnTheScreen();
    expect(screen.getByRole('header', { name: 'Verlauf' })).toBeOnTheScreen();
    expect(screen.getByRole('header', { name: 'Historie' })).toBeOnTheScreen();
    expect(screen.getAllByText('80,5 kg').length).toBeGreaterThan(0);
    expect(screen.getByText('Dienstag, 18. August 2026')).toBeOnTheScreen();
    expect(screen.getByTestId('weight-history-weight-1')).toHaveStyle({ flexDirection: 'row' });
  });

  it('stellt bei großer Schrift das Gewicht unter das Datum', async () => {
    mockFontScale = 1.8;
    await renderScreen();
    expect(screen.getByTestId('weight-history-weight-1')).toHaveStyle({ flexDirection: 'column' });
  });

  it('lässt die 14 letzten Tagesangaben horizontal scrollen, ohne die Spalten zu stauchen', async () => {
    mockUseWeightHistory.mockReturnValue({
      data: Array.from({ length: 15 }, (_, index) => ({
        id: String(index),
        measured_on: `2026-11-${28 - index}`,
        measured_at: null,
        weight_kg: 80 + index,
      })),
      isLoading: false,
    });

    await renderScreen();

    expect(screen.getByTestId('weight-chart')).toHaveProp('horizontal', true);
    expect(screen.getByText('15.')).toBeOnTheScreen();
    expect(screen.getByText('28.')).toBeOnTheScreen();
    expect(screen.queryByText('14.')).not.toBeOnTheScreen();
  });

  it('speichert einen neuen Eintrag aus dem Gewichtsscreen', async () => {
    jest.useFakeTimers().setSystemTime(new Date(2026, 7, 19, 12, 0));

    try {
      await renderScreen();
      await fireEvent.press(screen.getByRole('button', { name: 'Neuer Eintrag' }));
      await fireEvent.changeText(screen.getByLabelText('Gewicht (kg)'), '79,8');
      await fireEvent.press(screen.getByRole('button', { name: 'Speichern' }));

      expect(mockAddWeightEntry).toHaveBeenCalledWith({
        userId: 'user-1',
        weightKg: 79.8,
        measuredOn: '2026-08-19',
        dayStartTime: '00:00',
      });
    } finally {
      jest.useRealTimers();
    }
  });

  it('zeigt den leeren Verlauf ohne Profil', async () => {
    mockProfile = null;
    mockUseWeightHistory.mockReturnValue({ data: [], isLoading: false });

    await renderScreen();

    expect(screen.getByText('Noch kein Eintrag')).toBeOnTheScreen();
    expect(screen.getByText('Füge deine erste Messung hinzu.')).toBeOnTheScreen();
    expect(screen.getAllByText('Noch keine Messungen vorhanden')).toHaveLength(2);
  });

  it('zeigt den Ladezustand des Verlaufs', async () => {
    mockUseWeightHistory.mockReturnValue({ data: [], isLoading: true });

    await renderScreen();

    expect(screen.getByText('Lade Gewichtseinträge…')).toBeOnTheScreen();
    expect(screen.queryByText('Die letzten 2 Messungen')).not.toBeOnTheScreen();
  });

  it('validiert unbrauchbare Gewichte und erlaubt das Verwerfen des Formulars', async () => {
    await renderScreen();
    await userEvent.setup().press(screen.getByRole('button', { name: 'Neuer Eintrag' }));
    await userEvent.setup().type(screen.getByLabelText('Gewicht (kg)'), '700');
    await userEvent.setup().press(screen.getByRole('button', { name: 'Speichern' }));

    expect(screen.getByText('Bitte gib ein gültiges Gewicht unter 700 kg ein.')).toBeOnTheScreen();
    expect(mockAddWeightEntry).not.toHaveBeenCalled();

    await userEvent.setup().press(screen.getByRole('button', { name: 'Abbrechen' }));
    expect(screen.queryByLabelText('Gewicht (kg)')).not.toBeOnTheScreen();
  });

  it('zeigt einen Speicherfehler an und löscht ihn beim Ändern des Gewichts', async () => {
    mockAddWeightEntry.mockRejectedValueOnce(new Error('offline'));
    await renderScreen();
    const user = userEvent.setup();
    await user.press(screen.getByRole('button', { name: 'Neuer Eintrag' }));
    const weightInput = screen.getByLabelText('Gewicht (kg)');
    await user.type(weightInput, '79');
    await user.press(screen.getByRole('button', { name: 'Speichern' }));

    expect(
      await screen.findByText('Der Gewichtseintrag konnte nicht gespeichert werden.'),
    ).toBeOnTheScreen();

    await user.clear(weightInput);
    await user.type(weightInput, '79,1');
    expect(
      screen.queryByText('Der Gewichtseintrag konnte nicht gespeichert werden.'),
    ).not.toBeOnTheScreen();
  });
});
