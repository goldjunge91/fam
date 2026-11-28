const mockStorage = {
  getString: jest.fn((_key: string): string | undefined => undefined),
  set: jest.fn((_key: string, _value: string): void => undefined),
  remove: jest.fn((_key: string): void => undefined),
  addOnValueChangedListener: jest.fn(() => ({ remove: jest.fn() })),
};

jest.mock('@/lib/storage/local-device-storage', () => ({
  getDeviceStorage: () => mockStorage,
}));

const mockDbHolder: {
  current: import('../../../../test/node-sqlite-adapter').TestDatabase | null;
} = { current: null };

jest.mock('@/lib/db/local-client', () => ({
  getDatabase: async () => {
    if (mockDbHolder.current === null) throw new Error('keine Testdatenbank');
    return mockDbHolder.current;
  },
}));

jest.mock('@/lib/backend/supabase/remote-client', () => ({
  getSupabase: () => ({
    rpc: async () => ({ error: null }),
  }),
}));

jest.mock('expo-crypto', () => ({
  randomUUID: () => '11111111-1111-4111-8111-111111111111',
}));

import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen, userEvent } from '@testing-library/react-native';
import type { ReactNode } from 'react';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { applyLocalSchema, createTestDatabase } from '../../../../test/node-sqlite-adapter';
import { GamificationSetupScreen } from './gamification-setup-screen';

const SAFE_AREA_METRICS = {
  frame: { x: 0, y: 0, width: 390, height: 844 },
  insets: { top: 0, left: 0, right: 0, bottom: 0 },
};

function wrapper({ children }: { children: ReactNode }) {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  });
  return (
    <SafeAreaProvider initialMetrics={SAFE_AREA_METRICS}>
      <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
    </SafeAreaProvider>
  );
}

describe('GamificationSetupScreen', () => {
  beforeEach(async () => {
    mockStorage.getString.mockReturnValue(undefined);
    mockStorage.set.mockClear();
    mockDbHolder.current = createTestDatabase();
    await applyLocalSchema(mockDbHolder.current);
  });

  afterEach(() => {
    mockDbHolder.current?.close();
    mockDbHolder.current = null;
  });

  it('reiht beim Aktivieren die Legacy-Entscheidung ein', async () => {
    const user = userEvent.setup();
    await render(
      <GamificationSetupScreen accountId="account-1" timezoneName="UTC" onActivated={jest.fn()} />,
      { wrapper },
    );

    await user.press(screen.getByRole('button', { name: 'Aktivieren' }));

    const legacy = await mockDbHolder.current?.getFirstAsync<{ n: number }>(
      `select count(*) as n from outbox where entity = 'gamification_legacy_migrations'`,
    );
    expect(legacy?.n).toBe(1);
    expect(mockStorage.set).toHaveBeenCalledWith('srf:cook-streak-decided', '1');
  });
});
