import { act, render } from '@testing-library/react-native';
import PostHog, { PostHogPersistedProperty } from 'posthog-react-native';
import { useAnalyticsSettingsStore } from '@/constants/analytics';
import {
  getPostHogClient,
  initPostHog,
  PostHogAppProvider,
  reloadPostHogFeatureFlags,
} from './posthog';

jest.mock('@/lib/config/env', () => ({
  env: { posthogApiKey: 'phc_test_only', posthogHost: 'https://test.invalid' },
}));

jest.mock('@/lib/storage/local-device-storage', () => ({
  getDeviceStorage: () => ({ getString: () => undefined, set: jest.fn() }),
}));

const { setPostHogConsent, setOverride } = useAnalyticsSettingsStore.getState();

afterEach(() => {
  jest.restoreAllMocks();
  jest.useRealTimers();
});

function observeTransport() {
  jest.useFakeTimers();
  const response = { flags: {}, featureFlags: {}, surveys: [] };
  return jest.spyOn(PostHog.prototype, 'fetch').mockResolvedValue({
    status: 200,
    json: async () => response,
    text: async () => JSON.stringify(response),
  });
}

it.each(['pending', 'denied'] as const)(
  'startet bei %s keine Konfigurations- oder Flag-Abfrage',
  async (consent) => {
    const transport = observeTransport();
    setPostHogConsent(consent);
    initPostHog();
    await jest.advanceTimersByTimeAsync(1000);
    expect(transport).not.toHaveBeenCalled();
    expect(getPostHogClient()).toBeUndefined();
  },
);

it('verwirft beim Widerruf gepufferte Ereignisse und startet nach Zustimmung ohne alte Identität', async () => {
  const transport = observeTransport();
  const bodies = () => transport.mock.calls.map(([, options]) => options.body).join('\n');
  await render(<PostHogAppProvider>{null}</PostHogAppProvider>);
  await act(() => setPostHogConsent('granted'));
  const client = getPostHogClient();
  if (!client) throw new Error('SDK fehlt trotz Zustimmung');
  await act(async () => {
    await client.ready();
    client.identify('synthetic_user');
    client.setPersonPropertiesForFlags({ email: 'synthetic@example.invalid' });
    client.capture('first_grant');
    await jest.advanceTimersByTimeAsync(1000);
    await client.flush();
  });
  expect(bodies()).toContain('first_grant');
  expect(bodies()).toContain('synthetic@example.invalid');
  transport.mockClear();

  client.capture('queued_before_revocation');
  await jest.advanceTimersByTimeAsync(100);
  expect(client.getPersistedProperty(PostHogPersistedProperty.Queue)).toHaveLength(1);
  await act(() => setPostHogConsent('denied'));
  client.capture('after_revocation');
  client.reloadFeatureFlags();
  await client.flush();
  await jest.advanceTimersByTimeAsync(60_000);
  expect(transport).not.toHaveBeenCalled();
  expect(getPostHogClient()).toBeUndefined();

  await act(() => setPostHogConsent('granted'));
  await act(async () => {
    await reloadPostHogFeatureFlags();
  });
  client.capture('second_grant');
  await jest.advanceTimersByTimeAsync(1000);
  await client.flush();
  expect(transport.mock.calls.some(([url]) => url.includes('/flags/'))).toBe(true);
  expect(bodies()).toContain('second_grant');
  expect(bodies()).not.toMatch(/revocation|synthetic_user|synthetic@example/);

  transport.mockClear();
  await act(() => setOverride('providers.posthog', false));
  client.reloadFeatureFlags();
  await jest.advanceTimersByTimeAsync(60_000);
  expect(transport).not.toHaveBeenCalled();
});

it('behält Offline-Ereignisse nur bis zum Widerruf, auch bei schneller erneuter Zustimmung', async () => {
  const transport = observeTransport();
  setOverride('providers.posthog', null);
  setPostHogConsent('granted');
  initPostHog();
  const client = getPostHogClient();
  if (!client) throw new Error('SDK fehlt trotz Zustimmung');
  await client.ready();
  await jest.advanceTimersByTimeAsync(1000);
  await client.flush();

  const interrupt = async (event: string) => {
    transport.mockClear();
    transport.mockRejectedValueOnce(new Error('offline'));
    client.capture(event);
    await jest.advanceTimersByTimeAsync(100);
    const result = client.flush().catch(() => undefined);
    await jest.advanceTimersByTimeAsync(150);
    expect(transport).toHaveBeenCalledTimes(1);
    expect(transport.mock.calls[0]?.[1].body).toContain(event);
    transport.mockClear();
    return { result };
  };

  const first = await interrupt('keep_while_granted');
  await jest.advanceTimersByTimeAsync(4000);
  await first.result;
  await client.flush();
  expect(
    transport.mock.calls.some(([, options]) => String(options.body).includes('keep_while_granted')),
  ).toBe(true);

  const second = await interrupt('drop_on_revocation');
  setPostHogConsent('denied');
  await jest.advanceTimersByTimeAsync(800);
  setPostHogConsent('granted');
  await jest.advanceTimersByTimeAsync(20_000);
  await second.result;
  await client.flush();
  expect(transport.mock.calls.map(([, options]) => options.body).join('\n')).not.toContain(
    'drop_on_revocation',
  );
});
