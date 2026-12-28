import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, fireEvent, render, screen, userEvent, waitFor } from '@testing-library/react-native';
import { Alert, Linking } from 'react-native';
import { useAnalyticsSettingsStore } from '@/constants/analytics';
import { PermissionsScreen } from '@/features/settings/permissions-screen';
import { PrivacyScreen } from '@/features/settings/privacy-screen';
import de from '@/i18n/features/settings.de.json';
import en from '@/i18n/features/settings.en.json';

const mockAdsEnabled = jest.fn(() => true);
let mockFocused = true;
jest.mock('expo-router', () => ({ useIsFocused: () => mockFocused }));
const mockShowAdsPrivacyOptions = jest.fn<Promise<boolean>, []>();
const privacyOptionsButton = () =>
  screen.getByRole('button', {
    name: 'settings.groups.data.privacy.adsSettings.openButton',
  });

const posthogConsentButton = (enabled: boolean) =>
  screen.getByRole('button', {
    name: enabled
      ? 'settings.groups.data.privacy.posthogSettings.disableButton'
      : 'settings.groups.data.privacy.posthogSettings.allowButton',
  });

async function pressPrivacyOptionsButton(): Promise<void> {
  const user = userEvent.setup();
  await user.press(privacyOptionsButton());
}

jest.mock('@/features/auth/session-provider', () => ({
  useSession: () => ({ session: { user: { id: 'user-1' } } }),
}));

function testClient() {
  return new QueryClient({ defaultOptions: { queries: { gcTime: 0 }, mutations: { gcTime: 0 } } });
}
async function renderPrivacy() {
  await render(
    <QueryClientProvider client={testClient()}>
      <PrivacyScreen />
    </QueryClientProvider>,
  );
  await screen.findByRole('switch', {
    name: 'settings.groups.data.privacy.sections.aiProcessing.title',
    checked: true,
  });
}
const mockReadConsent = jest.fn().mockResolvedValue(true);
const mockSaveConsent = jest.fn().mockResolvedValue(undefined);
jest.mock('@/features/ai-consent/ai-consent', () => ({
  consentKey: (id: string) => ['ai-consent', id],
  readAiConsent: () => mockReadConsent(),
  writeAiConsent: (id: string, value: boolean) => mockSaveConsent(id, value),
}));

jest.mock('react-i18next', () => ({
  useTranslation: () => ({ t: (key: string) => key }),
}));

jest.mock('@/components/layout/screen', () => {
  const { Text: NativeText, View: NativeView } = require('react-native');
  return {
    Screen: ({ children, title }: { children: React.ReactNode; title: string }) => (
      <NativeView>
        <NativeText>{title}</NativeText>
        {children}
      </NativeView>
    ),
  };
});

jest.mock('@/components/ui/content-card', () => {
  const { View: NativeView } = require('react-native');
  return {
    ContentCard: ({ children }: { children: React.ReactNode }) => (
      <NativeView>{children}</NativeView>
    ),
  };
});

jest.mock('@/constants/ui', () => {
  const { Pressable: NativePressable, Text: NativeText } = require('react-native');
  return {
    Button: ({
      title,
      onPress,
      loading,
      disabled,
    }: {
      title: string;
      onPress?: () => void;
      loading?: boolean;
      disabled?: boolean;
    }) => (
      <NativePressable
        accessibilityRole="button"
        accessibilityLabel={title}
        onPress={onPress}
        disabled={disabled || loading}>
        <NativeText>{loading ? 'loading' : title}</NativeText>
      </NativePressable>
    ),
    Txt: NativeText,
  };
});

jest.mock('@/features/ads', () => ({
  useAdsEnabled: () => mockAdsEnabled(),
  showAdsPrivacyOptions: () => mockShowAdsPrivacyOptions(),
}));
jest.mock('@/features/settings/camera-permission-card', () => {
  const { Text: NativeText } = require('react-native');
  return { CameraPermissionCard: () => <NativeText>camera-permission</NativeText> };
});
jest.mock('@/features/settings/location-permission-card', () => {
  const { Text: NativeText } = require('react-native');
  return { LocationPermissionCard: () => <NativeText>location-permission</NativeText> };
});
jest.mock('@/features/settings/microphone-permission-card', () => {
  const { Text: NativeText } = require('react-native');
  return { MicrophonePermissionCard: () => <NativeText>microphone-permission</NativeText> };
});
jest.mock('@/features/settings/notification-permission-card', () => {
  const { Text: NativeText } = require('react-native');
  return { NotificationPermissionCard: () => <NativeText>notification-permission</NativeText> };
});

describe('PermissionsScreen', () => {
  it('shows the four permission categories', async () => {
    await render(<PermissionsScreen />);

    expect(screen.getByText('settings.groups.app.permissions.label')).toBeOnTheScreen();
    expect(screen.getByText('camera-permission')).toBeOnTheScreen();
    expect(screen.getByText('microphone-permission')).toBeOnTheScreen();
    expect(screen.getByText('notification-permission')).toBeOnTheScreen();
    expect(screen.getByText('location-permission')).toBeOnTheScreen();
  });
});

describe('PrivacyScreen', () => {
  describe('consent changes on another device', () => {
    beforeEach(() => {
      jest.useFakeTimers();
      mockReadConsent.mockClear();
    });

    afterEach(() => {
      mockFocused = true;
      mockReadConsent.mockReset().mockResolvedValue(true);
      jest.useRealTimers();
    });

    it('updates both directions without leaving the screen and drops stale consent on error', async () => {
      await renderPrivacy();
      mockReadConsent.mockResolvedValue(false);
      await act(() => jest.advanceTimersByTimeAsync(5_100));
      expect(screen.getByRole('switch')).not.toBeChecked();
      mockReadConsent.mockResolvedValue(true);
      await act(() => jest.advanceTimersByTimeAsync(5_100));
      expect(screen.getByRole('switch')).toBeChecked();
      mockReadConsent.mockRejectedValue(new Error('offline'));
      await act(() => jest.advanceTimersByTimeAsync(5_100));
      expect(screen.getByRole('switch')).not.toBeChecked();
      expect(screen.getByRole('switch')).toBeDisabled();
      expect(screen.getByRole('alert')).toBeOnTheScreen();
    });

    it('pauses reads on a hidden route and rechecks immediately when returning', async () => {
      const client = testClient();
      const view = () => (
        <QueryClientProvider client={client}>
          <PrivacyScreen />
        </QueryClientProvider>
      );
      await render(view());
      await screen.findByRole('switch', { checked: true });
      mockFocused = false;
      await screen.rerender(view());
      mockReadConsent.mockResolvedValue(false);
      await act(() => jest.advanceTimersByTimeAsync(15_000));
      expect(mockReadConsent).toHaveBeenCalledTimes(1);
      mockFocused = true;
      await screen.rerender(view());
      expect(await screen.findByRole('switch', { checked: false })).toBeEnabled();
    });
  });

  it('keeps the switch disabled when a read fails and offers a retry', async () => {
    mockReadConsent.mockRejectedValueOnce(new Error('offline'));
    await render(
      <QueryClientProvider client={testClient()}>
        <PrivacyScreen />
      </QueryClientProvider>,
    );
    const retry = await screen.findByRole('button', {
      name: 'settings.groups.data.privacy.aiConsent.retry',
    });
    expect(screen.getByRole('switch')).toBeDisabled();
    await userEvent.setup().press(retry);
    expect(await screen.findByRole('switch', { checked: true })).toBeEnabled();
  });

  it('lets an existing account withdraw consent', async () => {
    await renderPrivacy();
    const ai = await screen.findByRole('switch', {
      name: 'settings.groups.data.privacy.sections.aiProcessing.title',
      checked: true,
    });
    await fireEvent(ai, 'valueChange', false);
    await waitFor(() => expect(mockSaveConsent).toHaveBeenCalledWith('user-1', false));
  });
  let alert: jest.SpyInstance;

  beforeEach(() => {
    mockShowAdsPrivacyOptions.mockReset();
    useAnalyticsSettingsStore.getState().setPostHogConsent('pending');
    alert = jest.spyOn(Alert, 'alert').mockImplementation(() => undefined);
  });

  afterEach(() => alert.mockRestore());

  it('starts with PostHog disabled and stores explicit consent changes', async () => {
    await renderPrivacy();

    expect(posthogConsentButton(false)).toBeOnTheScreen();
    await userEvent.setup().press(posthogConsentButton(false));

    expect(useAnalyticsSettingsStore.getState().posthogConsent).toBe('granted');
    expect(posthogConsentButton(true)).toBeOnTheScreen();

    await userEvent.setup().press(posthogConsentButton(true));
    expect(useAnalyticsSettingsStore.getState().posthogConsent).toBe('denied');
  });

  it('shows that PostHog is disabled until the user grants consent', async () => {
    await renderPrivacy();

    expect(
      screen.getByText('settings.groups.data.privacy.posthogSettings.disabledDescription'),
    ).toBeOnTheScreen();
  });

  it('shows that PostHog is enabled after consent', async () => {
    useAnalyticsSettingsStore.getState().setPostHogConsent('granted');
    await renderPrivacy();

    expect(
      screen.getByText('settings.groups.data.privacy.posthogSettings.enabledDescription'),
    ).toBeOnTheScreen();
  });

  it('hides ad controls and tracking information when ads are off', async () => {
    mockAdsEnabled.mockReturnValue(false);
    try {
      await renderPrivacy();
      expect(
        screen.queryByRole('header', {
          name: 'settings.groups.data.privacy.sections.adsAndTracking.title',
        }),
      ).toBeNull();
      expect(
        screen.queryByRole('button', {
          name: 'settings.groups.data.privacy.adsSettings.openButton',
        }),
      ).toBeNull();
      expect(posthogConsentButton(false)).toBeOnTheScreen();
    } finally {
      mockAdsEnabled.mockReturnValue(true);
    }
  });

  it('shows the privacy sections and opens the platform privacy options', async () => {
    mockShowAdsPrivacyOptions.mockResolvedValue(true);
    await renderPrivacy();

    expect(
      screen.getByRole('header', {
        name: 'settings.groups.data.privacy.sections.dataProtection.title',
      }),
    ).toBeOnTheScreen();
    const aiTitle = 'settings.groups.data.privacy.sections.aiProcessing.title';
    const heading = screen.getByRole('header', { name: aiTitle });
    expect(heading).toHaveTextContent(`🤖 ${aiTitle}`);
    expect(heading).toBeVisible();
    expect(
      screen.getByText('settings.groups.data.privacy.sections.aiProcessing.summary'),
    ).toBeOnTheScreen();
    await pressPrivacyOptionsButton();

    expect(mockShowAdsPrivacyOptions).toHaveBeenCalledTimes(1);
    expect(alert).not.toHaveBeenCalled();
  });

  it('shows a message when the platform has no privacy options', async () => {
    mockShowAdsPrivacyOptions.mockResolvedValue(false);
    await renderPrivacy();
    await pressPrivacyOptionsButton();

    expect(alert).toHaveBeenCalledWith(
      'settings.groups.data.privacy.adsSettings.noOptionsTitle',
      'settings.groups.data.privacy.adsSettings.noOptionsBody',
    );
  });

  it('shows an error message when opening privacy options fails', async () => {
    mockShowAdsPrivacyOptions.mockRejectedValue(new Error('platform unavailable'));
    await renderPrivacy();
    await pressPrivacyOptionsButton();

    await waitFor(() =>
      expect(alert).toHaveBeenCalledWith(
        'settings.groups.data.privacy.adsSettings.errorTitle',
        'settings.groups.data.privacy.adsSettings.errorBody',
      ),
    );
  });

  it('ignores a second press while the first request is pending', async () => {
    let resolveOptions!: (opened: boolean) => void;
    mockShowAdsPrivacyOptions.mockImplementation(
      () => new Promise((resolve) => (resolveOptions = resolve)),
    );
    await renderPrivacy();
    const button = privacyOptionsButton();
    const user = userEvent.setup();

    await user.press(button);
    await waitFor(() => expect(mockShowAdsPrivacyOptions).toHaveBeenCalledTimes(1));
    expect(button).toBeDisabled();

    resolveOptions(true);
    await waitFor(() => expect(button).toBeEnabled());
  });

  it('opens the public privacy policy, terms and support links', async () => {
    const openUrlSpy = jest.spyOn(Linking, 'openURL').mockResolvedValue(undefined);
    const user = userEvent.setup();
    await renderPrivacy();

    await user.press(
      screen.getByRole('button', {
        name: 'settings.groups.data.privacy.sections.aiProcessing.privacyLink',
      }),
    );
    expect(openUrlSpy).toHaveBeenLastCalledWith(
      expect.stringMatching(/^https:\/\/.+\/datenschutz#ki$/),
    );

    await user.press(
      screen.getByRole('button', {
        name: 'settings.groups.data.privacy.legalLinks.privacyButton',
      }),
    );
    expect(openUrlSpy).toHaveBeenLastCalledWith(
      expect.stringMatching(/^https:\/\/.+\/datenschutz$/),
    );

    await user.press(
      screen.getByRole('button', {
        name: 'settings.groups.data.privacy.legalLinks.termsButton',
      }),
    );
    expect(openUrlSpy).toHaveBeenLastCalledWith(expect.stringMatching(/^https:\/\/.+\/agb$/));

    await user.press(
      screen.getByRole('button', {
        name: 'settings.groups.data.privacy.legalLinks.supportButton',
      }),
    );
    expect(openUrlSpy).toHaveBeenLastCalledWith(expect.stringMatching(/^https:\/\/.+\/support$/));

    openUrlSpy.mockRestore();
  });
});

it('explains which part of the session is kept in secure storage in both languages', () => {
  expect(de.groups.data.privacy.sections.dataProtection.body).toContain(
    'Der Schlüssel liegt im geschützten Schlüsselspeicher des Geräts.',
  );
  expect(en.groups.data.privacy.sections.dataProtection.body).toContain(
    'The device stores the key in secure storage.',
  );
});

jest.mock('@/features/profile/diary-consent', () => ({
  useDiaryConsent: () => ({ data: true }),
  DiaryChoice: () => null,
}));
