import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, render, screen, userEvent, waitFor } from '@testing-library/react-native';
import type { ReactNode } from 'react';
import { Alert, Text } from 'react-native';
import CorrelationRoute from '@/app/(app)/glp1/correlation';
import { DiaryChoice, DiaryGate } from './diary-consent';

const mockRead = jest.fn();
const mockWrite = jest.fn();
const mockAnalysis = jest.fn();

jest.mock('@/features/auth/session-provider', () => ({
  useSession: () => ({ session: { user: { id: 'adult' } } }),
}));
jest.mock('@/lib/backend/supabase/remote-client', () => ({
  getSupabase: () => ({
    from: () => ({
      select: () => ({ eq: () => ({ maybeSingle: mockRead }) }),
      upsert: mockWrite,
    }),
  }),
}));
jest.mock('@/components/layout/screen', () => ({
  Screen: ({ children }: { children: ReactNode }) => children,
}));
jest.mock('@/features/glp1/screens/correlation-screen', () => ({
  CorrelationScreen: () => {
    mockAnalysis();
    return null;
  },
}));

const key = ['diary-consent', 'adult'];
const decision = (granted: boolean) => ({ data: { granted, version: 1 }, error: null });
let client: QueryClient;

beforeEach(() => {
  client = new QueryClient({
    defaultOptions: {
      queries: { retryDelay: 0, gcTime: Infinity },
      mutations: { gcTime: Infinity },
    },
  });
  mockRead.mockReset();
  mockWrite.mockReset();
  mockAnalysis.mockClear();
});
afterEach(() => {
  jest.restoreAllMocks();
  client.clear();
});

it('widerruft die Tagebucheinwilligung erst nach Bestätigung in den Einstellungen', async () => {
  const user = userEvent.setup();
  const alert = jest.spyOn(Alert, 'alert').mockImplementation(() => {});
  mockRead.mockResolvedValue(decision(true));
  mockWrite.mockResolvedValue({ error: null });
  await render(
    <QueryClientProvider client={client}>
      <DiaryChoice />
    </QueryClientProvider>,
  );
  await user.press(await screen.findByRole('button', { name: 'Einwilligung widerrufen' }));
  expect(mockWrite).not.toHaveBeenCalled();
  const buttons = alert.mock.calls[0][2];
  await act(async () => buttons?.find((button) => button.style === 'destructive')?.onPress?.());
  expect(mockWrite).toHaveBeenCalledWith({ user_id: 'adult', granted: false, version: 1 });
  expect(
    await screen.findByRole('button', { name: /Einwilligen und Tagebuch aktivieren/ }),
  ).toBeEnabled();
});

it('startet die GLP-1-Auswertung beim Direktaufruf erst nach der Einwilligung', async () => {
  const user = userEvent.setup();
  mockRead.mockResolvedValue(decision(false));
  mockWrite.mockResolvedValue({ error: null });
  await render(
    <QueryClientProvider client={client}>
      <CorrelationRoute />
    </QueryClientProvider>,
  );
  const grant = await screen.findByRole('button', { name: /Einwilligen und Tagebuch aktivieren/ });
  expect(mockAnalysis).not.toHaveBeenCalled();
  await user.press(grant);
  expect(mockWrite).toHaveBeenCalledWith({ user_id: 'adult', granted: true, version: 1 });
  await waitFor(() => expect(mockAnalysis).toHaveBeenCalled());
});

async function openDiary() {
  await render(
    <QueryClientProvider client={client}>
      <DiaryGate>
        <Text>Einträge</Text>
      </DiaryGate>
    </QueryClientProvider>,
  );
}

function pendingRead() {
  let respond!: (value: ReturnType<typeof decision>) => void;
  mockRead.mockReturnValueOnce(
    new Promise((resolve) => {
      respond = resolve;
    }),
  );
  return (granted: boolean) => act(async () => respond(decision(granted)));
}

it('zeigt bei einer gespeicherten Zustimmung erst nach der Serverantwort private Daten', async () => {
  client.setQueryData(key, true);
  const respond = pendingRead();
  await openDiary();
  expect(screen.queryByText('Einträge')).toBeNull();
  await respond(true);
  expect(await screen.findByText('Einträge')).toBeOnTheScreen();
});

it('sperrt das offene Tagebuch während der erneuten Prüfung und nach einem Widerruf', async () => {
  mockRead.mockResolvedValueOnce(decision(true));
  await openDiary();
  await screen.findByText('Einträge');
  const respond = pendingRead();
  await act(async () => {
    void client.invalidateQueries({ queryKey: key });
  });
  await screen.findByText('Wird geladen…');
  expect(screen.queryByText('Einträge')).toBeNull();
  await respond(false);
  await screen.findByText('Einwilligen und Tagebuch aktivieren');
  expect(screen.queryByText('Einträge')).toBeNull();
});

it('bleibt bei einem Lesefehler gesperrt, bis erneutes Laden die Zustimmung bestätigt', async () => {
  const user = userEvent.setup();
  client.setQueryData(key, true);
  mockRead.mockResolvedValue({ data: null, error: new Error('offline') });
  await openDiary();
  const retry = await screen.findByRole('button', { name: 'Erneut laden' });
  expect(screen.queryByText('Einträge')).toBeNull();
  mockRead.mockResolvedValue(decision(true));
  await user.press(retry);
  expect(await screen.findByText('Einträge')).toBeOnTheScreen();
});
