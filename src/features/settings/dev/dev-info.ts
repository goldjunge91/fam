export type SupabaseTarget = {
  kind: 'lokal' | 'remote' | 'unbekannt';
  labelKey: 'local' | 'localLan' | 'remote' | 'unreadable';
  /** `danger` fuer remote: Wer dort versehentlich testet, aendert echte Daten. */
  tone: 'accent' | 'warning' | 'danger';
};

export function classifySupabaseTarget(url: string): SupabaseTarget {
  let host: string;
  try {
    host = new URL(url).hostname;
  } catch {
    return { kind: 'unbekannt', labelKey: 'unreadable', tone: 'warning' };
  }

  if (host === '127.0.0.1' || host === 'localhost' || host === '::1') {
    return { kind: 'lokal', labelKey: 'local', tone: 'accent' };
  }

  // Ein Emulator/Simulator spricht den Host des Entwicklungsrechners ueber
  // dessen LAN-Adresse oder ueber 10.0.2.2 (Android-Emulator) an — auch das
  // ist die lokale Instanz, nur nicht ueber localhost erreichbar.
  if (host === '10.0.2.2' || /^192\.168\.\d{1,3}\.\d{1,3}$/.test(host)) {
    return { kind: 'lokal', labelKey: 'localLan', tone: 'accent' };
  }

  return { kind: 'remote', labelKey: 'remote', tone: 'danger' };
}

/**
 * Zeigt genug vom Schluessel, um ihn wiederzuerkennen, und wenig genug, um
 * einen Screenshot des Bereichs unbedenklich zu machen.
 */
export function maskSecret(value: string, visible = 8): string {
  if (value.length <= visible) return '…';
  return `${value.slice(0, visible)}…`;
}

export function formatTokenExpiry(
  expSeconds: number | undefined,
  nowMs: number,
  language = 'de',
): string {
  const isEnglish = language.toLowerCase().startsWith('en');
  if (expSeconds === undefined) return isEnglish ? 'unknown' : 'unbekannt';

  const remainingMs = expSeconds * 1000 - nowMs;
  if (remainingMs <= 0) return isEnglish ? 'expired' : 'abgelaufen';

  const minutes = Math.floor(remainingMs / 60_000);
  if (minutes < 1) return isEnglish ? 'less than 1 min' : 'unter 1 min';
  if (minutes < 60) return isEnglish ? `in ${minutes} min` : `noch ${minutes} min`;

  const hours = Math.floor(minutes / 60);
  return isEnglish ? `in ${hours} h ${minutes % 60} min` : `noch ${hours} h ${minutes % 60} min`;
}

export type DatabaseOwnership = {
  state: 'signedOut' | 'unassigned' | 'matched' | 'foreign';
  userFragment?: string;
  tone: 'accent' | 'warning' | 'danger';
};

export function describeDatabaseOwnership(
  storedUserId: string | null,
  sessionUserId: string | null,
): DatabaseOwnership {
  if (sessionUserId === null) return { state: 'signedOut', tone: 'warning' };
  if (storedUserId === null) return { state: 'unassigned', tone: 'warning' };
  if (storedUserId === sessionUserId) return { state: 'matched', tone: 'accent' };

  return { state: 'foreign', userFragment: storedUserId.slice(0, 8), tone: 'danger' };
}
