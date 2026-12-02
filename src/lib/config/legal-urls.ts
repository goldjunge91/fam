import { Alert, Linking } from 'react-native';

import { env } from '@/lib/config/env';

const DEFAULT_WEBSITE_BASE_URL = 'https://scrappy.tozzi-test.de';

function normalizeWebsiteBaseUrl(rawUrl: string | undefined): string {
  const candidate = rawUrl?.trim().replace(/\/+$/, '');
  if (!candidate) return DEFAULT_WEBSITE_BASE_URL;
  return candidate.startsWith('https://') ? candidate : DEFAULT_WEBSITE_BASE_URL;
}

export interface LegalUrls {
  homeUrl: string;
  privacyUrl: string;
  termsUrl: string;
  supportUrl: string;
}

/** Liefert die oeffentlichen Web-URLs fuer Datenschutz, AGB und Support. */
export function getLegalUrls(): LegalUrls {
  const baseUrl = normalizeWebsiteBaseUrl(env.websiteUrl);
  return {
    homeUrl: baseUrl,
    privacyUrl: `${baseUrl}/datenschutz`,
    termsUrl: `${baseUrl}/agb`,
    supportUrl: `${baseUrl}/support`,
  };
}

/** Oeffnet eine externe HTTPS-URL sicher im Systembrowser. */
export async function openExternalUrl(url: string): Promise<void> {
  try {
    await Linking.openURL(url);
  } catch {
    Alert.alert('Link konnte nicht geöffnet werden', url);
  }
}
