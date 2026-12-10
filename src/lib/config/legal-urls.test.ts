import { Alert, Linking } from 'react-native';

import { getLegalUrls, openExternalUrl } from './legal-urls';

describe('legal-urls', () => {
  const originalWebsiteUrl = process.env.EXPO_PUBLIC_WEBSITE_URL;

  afterEach(() => {
    if (originalWebsiteUrl === undefined) {
      delete process.env.EXPO_PUBLIC_WEBSITE_URL;
    } else {
      process.env.EXPO_PUBLIC_WEBSITE_URL = originalWebsiteUrl;
    }
    jest.restoreAllMocks();
  });

  it('uses the default HTTPS domain when EXPO_PUBLIC_WEBSITE_URL is unset or blank', () => {
    delete process.env.EXPO_PUBLIC_WEBSITE_URL;
    expect(getLegalUrls()).toEqual({
      homeUrl: 'https://scrappy.tozzi-test.de',
      privacyUrl: 'https://scrappy.tozzi-test.de/datenschutz',
      termsUrl: 'https://scrappy.tozzi-test.de/agb',
      supportUrl: 'https://scrappy.tozzi-test.de/support',
    });

    process.env.EXPO_PUBLIC_WEBSITE_URL = '   ';
    expect(getLegalUrls().homeUrl).toBe('https://scrappy.tozzi-test.de');
  });

  it('normalizes trailing slashes on a valid HTTPS EXPO_PUBLIC_WEBSITE_URL', () => {
    process.env.EXPO_PUBLIC_WEBSITE_URL = ' https://fam-app.de/// ';
    expect(getLegalUrls()).toEqual({
      homeUrl: 'https://fam-app.de',
      privacyUrl: 'https://fam-app.de/datenschutz',
      termsUrl: 'https://fam-app.de/agb',
      supportUrl: 'https://fam-app.de/support',
    });
  });

  it('rejects non-HTTPS website overrides and falls back to the default domain', () => {
    process.env.EXPO_PUBLIC_WEBSITE_URL = 'http://insecure.example.com';
    expect(getLegalUrls().homeUrl).toBe('https://scrappy.tozzi-test.de');
  });

  it('opens external URLs and reports an alert if Linking fails', async () => {
    const openSpy = jest.spyOn(Linking, 'openURL').mockResolvedValueOnce(undefined);
    const alertSpy = jest.spyOn(Alert, 'alert').mockImplementation(() => undefined);

    await openExternalUrl('https://scrappy.tozzi-test.de/datenschutz', 'Could not open link');
    expect(openSpy).toHaveBeenCalledWith('https://scrappy.tozzi-test.de/datenschutz');
    expect(alertSpy).not.toHaveBeenCalled();

    openSpy.mockRejectedValueOnce(new Error('cannot open'));
    await openExternalUrl('https://scrappy.tozzi-test.de/agb', 'Could not open link');
    expect(alertSpy).toHaveBeenCalledWith(
      'Could not open link',
      'https://scrappy.tozzi-test.de/agb',
    );
  });
});
