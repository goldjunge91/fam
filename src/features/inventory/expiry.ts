export type ExpiryBucket = 'expired' | 'critical' | 'soon' | 'ok' | 'none';
export type ExpiryThemeColor = 'textSecondary' | 'warning' | 'danger';

/** Verbindliche Fenster der beiden Vorrats-Statuskarten. */
export const EXPIRY_WINDOW_DAYS = Object.freeze({
  runsOutSoon: 3,
  dueSoon: 10,
} as const);

export type ExpiryInfo = {
  bucket: ExpiryBucket;
  /** Tage bis zum MHD. Negativ = bereits abgelaufen. `null`, wenn kein MHD gesetzt ist. */
  daysLeft: number | null;
  label: string;
  themeColor: ExpiryThemeColor;
};

const MS_PER_DAY = 86_400_000;

function calendarDaysBetween(from: Date, to: Date): number {
  const a = Date.UTC(from.getFullYear(), from.getMonth(), from.getDate());
  const b = Date.UTC(to.getFullYear(), to.getMonth(), to.getDate());
  return Math.round((b - a) / MS_PER_DAY);
}

export function getExpiryInfo(
  expiryDate: Date | string | null | undefined,
  today: Date,
): ExpiryInfo {
  if (expiryDate === null || expiryDate === undefined || expiryDate === '') {
    return { bucket: 'none', daysLeft: null, label: 'ohne MHD', themeColor: 'textSecondary' };
  }

  const date = typeof expiryDate === 'string' ? new Date(expiryDate) : expiryDate;

  if (Number.isNaN(date.getTime())) {
    return { bucket: 'none', daysLeft: null, label: 'ohne MHD', themeColor: 'textSecondary' };
  }

  const daysLeft = calendarDaysBetween(today, date);

  if (daysLeft < 0) {
    const days = Math.abs(daysLeft);
    return {
      bucket: 'expired',
      daysLeft,
      label: days === 1 ? 'seit gestern abgelaufen' : `seit ${days} Tagen abgelaufen`,
      themeColor: 'danger',
    };
  }

  if (daysLeft === 0) {
    return { bucket: 'critical', daysLeft, label: 'läuft heute ab', themeColor: 'danger' };
  }

  if (daysLeft <= EXPIRY_WINDOW_DAYS.runsOutSoon) {
    return {
      bucket: 'critical',
      daysLeft,
      label: daysLeft === 1 ? 'noch 1 Tag' : `noch ${daysLeft} Tage`,
      themeColor: 'warning',
    };
  }

  if (daysLeft <= EXPIRY_WINDOW_DAYS.dueSoon) {
    return { bucket: 'soon', daysLeft, label: `noch ${daysLeft} Tage`, themeColor: 'warning' };
  }

  return { bucket: 'ok', daysLeft, label: `noch ${daysLeft} Tage`, themeColor: 'textSecondary' };
}

/**
 * MHD-Ampel der Listenzeilen: verbindliche Farbrolle pro Stufe. Vorrats- und
 * Chef-Koch-Liste teilen sich diese Tabelle, damit beide identisch einfaerben.
 */
export const EXPIRY_BAR_TONE: Record<
  ExpiryBucket,
  'danger' | 'warning' | 'success' | 'transparent'
> = {
  expired: 'danger',
  critical: 'danger',
  soon: 'warning',
  ok: 'success',
  none: 'transparent',
};

/** Sortierreihenfolge: was zuerst verbraucht werden muss, steht oben. */
const BUCKET_ORDER: Record<ExpiryBucket, number> = {
  expired: 0,
  critical: 1,
  soon: 2,
  ok: 3,
  none: 4,
};

export function compareByExpiry(a: ExpiryInfo, b: ExpiryInfo): number {
  const byBucket = BUCKET_ORDER[a.bucket] - BUCKET_ORDER[b.bucket];
  if (byBucket !== 0) return byBucket;

  // Innerhalb einer Stufe: das fruehere Datum zuerst. Artikel ohne MHD ans Ende.
  if (a.daysLeft === null) return b.daysLeft === null ? 0 : 1;
  if (b.daysLeft === null) return -1;
  return a.daysLeft - b.daysLeft;
}

export function formatExpiryDate(value: string | null | undefined): string {
  if (!value) return 'ohne MHD';
  const date = new Date(`${value}T00:00:00`);
  if (Number.isNaN(date.getTime())) return value;
  return date.toLocaleDateString('de-DE', { day: '2-digit', month: '2-digit', year: 'numeric' });
}

export function formatExpiryStatus(
  itemOrDate: { expiry_date?: string | null } | string | null | undefined,
  today: Date = new Date(),
): string {
  const date =
    typeof itemOrDate === 'object' && itemOrDate !== null ? itemOrDate.expiry_date : itemOrDate;
  const expiry = getExpiryInfo(date, today);
  if (expiry.daysLeft === null) return 'ohne MHD';
  if (expiry.daysLeft < 0) return expiry.label;
  return expiry.daysLeft === 0 ? 'heute' : expiry.label;
}
