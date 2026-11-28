const listeners = new Set<(key: string) => void>();
const values = new Map<string, string>();

const mockStorage = {
  getString: (key: string) => values.get(key),
  set: (key: string, value: string) => {
    values.set(key, value);
    for (const listener of listeners) listener(key);
  },
  remove: (key: string) => {
    values.delete(key);
    for (const listener of listeners) listener(key);
  },
  addOnValueChangedListener: (listener: (key: string) => void) => {
    listeners.add(listener);
    return {
      remove: () => {
        listeners.delete(listener);
      },
    };
  },
};

jest.mock('@/lib/storage/local-device-storage', () => ({
  getDeviceStorage: () => mockStorage,
}));

jest.mock('@/components/theme/ThemeProvider', () => ({
  useTheme: () => ({ colors: require('@/components/theme/index').Colors.light }),
}));

import { act, render, screen } from '@testing-library/react-native';
import { i18n } from '@/i18n';
import { StreakDashboardCard } from './streak-dashboard-card';

describe('StreakDashboardCard Siegel', () => {
  beforeEach(async () => {
    await i18n.changeLanguage('de');
    listeners.clear();
    values.clear();
    jest.useFakeTimers();
    jest.setSystemTime(new Date('2026-09-04T12:00:00+02:00'));
    values.set('srf:cook-streak', JSON.stringify({ count: 5, lastDate: '2026-09-04', best: 5 }));
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  it('zeigt nach dem Siegel die Null-Sicht, solange die Karte gemountet ist', async () => {
    await render(<StreakDashboardCard size="small" />);
    expect(screen.getByText('5')).toBeOnTheScreen();

    await act(async () => {
      mockStorage.set('srf:cook-streak-decided', '1');
    });

    expect(screen.getByText('0')).toBeOnTheScreen();
    expect(screen.queryByText('5')).toBeNull();
  });
});
