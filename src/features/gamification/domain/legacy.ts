import { getDeviceStorage } from '@/lib/storage/local-device-storage';

/**
 * Legacy-Streak-Parser und lokale Entscheidungsmarker (Task 16.1, Req. 15).
 * Der MMKV-Wert `srf:cook-streak` ist eine einmalige private Startmarke:
 * nach der Migration Decision wird er nicht mehr gelesen oder geschrieben
 * und nach bestaetigter Synchronisation geloescht.
 */

export const LEGACY_STREAK_KEY = 'srf:cook-streak';
export const LEGACY_STREAK_DECIDED_KEY = 'srf:cook-streak-decided';

export type LegacyStreakSnapshot = {
  readonly count: number;
  readonly best: number;
  readonly lastDate: string;
};

const LEGACY_DATE_PATTERN = /^(\d{4})-(\d{2})-(\d{2})$/;

function isValidDateParts(year: number, month: number, day: number): boolean {
  if (month < 1 || month > 12 || day < 1 || day > 31) return false;
  const parsed = new Date(Date.UTC(year, month - 1, day));
  return (
    parsed.getUTCFullYear() === year &&
    parsed.getUTCMonth() === month - 1 &&
    parsed.getUTCDate() === day
  );
}

function toDayString(date: Date): string {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(
    date.getDate(),
  ).padStart(2, '0')}`;
}

/**
 * Validiert den rohen MMKV-Wert. Ungueltig sind: nicht-ganzzahlige oder
 * negative Werte, `count > best`, ein positiver `count` ohne `lastDate`,
 * ein ungueltiges Datum und Zukunftsdaten (Req. 15.1-15.8). `null` heisst:
 * nichts gespeichert oder nichts Uebernehmbares — der Aufrufer entscheidet
 * dann `restart`, niemals einen stillschweigenden Import.
 */
export function parseLegacyStreakSnapshot(
  raw: string | null,
  today: Date = new Date(),
): LegacyStreakSnapshot | null {
  if (raw === null) return null;

  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    return null;
  }
  if (parsed === null || typeof parsed !== 'object' || Array.isArray(parsed)) return null;

  const candidate = parsed as { count?: unknown; best?: unknown; lastDate?: unknown };
  const { count, best, lastDate } = candidate;
  if (
    typeof count !== 'number' ||
    !Number.isInteger(count) ||
    count < 0 ||
    typeof best !== 'number' ||
    !Number.isInteger(best) ||
    best < 0 ||
    count > best
  ) {
    return null;
  }

  if (count === 0 && (lastDate === null || lastDate === undefined)) {
    return { count: 0, best, lastDate: '' };
  }
  if (typeof lastDate !== 'string') return null;

  const match = LEGACY_DATE_PATTERN.exec(lastDate);
  if (!match) return null;
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  if (!isValidDateParts(year, month, day)) return null;
  if (lastDate > toDayString(today)) return null;

  return { count, best, lastDate };
}

/** Liest den Legacy-Wert; `null` bei fehlendem oder ungueltigem Inhalt. */
export function readLegacyStreakSnapshot(today?: Date): LegacyStreakSnapshot | null {
  let raw: string | null = null;
  try {
    raw = getDeviceStorage().getString(LEGACY_STREAK_KEY) ?? null;
  } catch {
    return null;
  }
  return parseLegacyStreakSnapshot(raw, today);
}

/**
 * Markiert die getroffene Entscheidung lokal: die Runtime liest und
 * schreibt den Legacy-Wert danach nicht mehr (Req. 16.1 Stopped-Runtime).
 * Der eigentliche Wert wird erst nach bestaetigter Synchronisation geloescht.
 */
export function markLegacyMigrationDecidedLocally(): void {
  try {
    getDeviceStorage().set(LEGACY_STREAK_DECIDED_KEY, '1');
  } catch {
    /* Marker ist best effort; der Server bleibt die autoritative Grenze. */
  }
}

export function isLegacyMigrationDecidedLocally(): boolean {
  try {
    return getDeviceStorage().getString(LEGACY_STREAK_DECIDED_KEY) === '1';
  } catch {
    return false;
  }
}

/**
 * Loescht den Legacy-Wert nach bestaetigter Synchronisation (Push-Confirm).
 * Der Entscheidungsmarker bleibt: die Versiegelung gilt weiter. Die Karte
 * liest die versiegelte Null-Sicht, nicht den Server-Streak. Bei unbekanntem
 * Ergebnis bleibt der lokale Wert erhalten.
 */
export function clearLegacyStreakMarker(): void {
  try {
    getDeviceStorage().remove(LEGACY_STREAK_KEY);
  } catch {
    /* Ein Loeschfehler aendert keinen Source- oder Command-Erfolg. */
  }
}
