import {
  clearLegacyStreakMarker,
  isLegacyMigrationDecidedLocally,
  LEGACY_STREAK_DECIDED_KEY,
  LEGACY_STREAK_KEY,
  markLegacyMigrationDecidedLocally,
  parseLegacyStreakSnapshot,
  readLegacyStreakSnapshot,
} from './legacy';

// Einfaches MMKV-Double fuer getDeviceStorage()
const store: Record<string, string> = {};
jest.mock('@/lib/storage/local-device-storage', () => ({
  getDeviceStorage: () => ({
    getString: (key: string) => store[key],
    set: (key: string, value: string) => {
      store[key] = value;
    },
    remove: (key: string) => {
      delete store[key];
    },
  }),
}));

const TODAY = new Date('2026-06-15T12:00:00Z');

describe('parseLegacyStreakSnapshot', () => {
  it('gibt null fuer null-Input', () => {
    expect(parseLegacyStreakSnapshot(null)).toBeNull();
  });

  it('gibt null fuer ungultiges JSON', () => {
    expect(parseLegacyStreakSnapshot('not-json')).toBeNull();
  });

  it('gibt null fuer JSON-Array', () => {
    expect(parseLegacyStreakSnapshot('[]')).toBeNull();
  });

  it('gibt null fuer JSON-null', () => {
    expect(parseLegacyStreakSnapshot('null')).toBeNull();
  });

  it('gibt null wenn count fehlt', () => {
    expect(parseLegacyStreakSnapshot('{"best": 5, "lastDate": "2026-06-14"}')).toBeNull();
  });

  it('gibt null bei negativem count', () => {
    expect(
      parseLegacyStreakSnapshot('{"count": -1, "best": 5, "lastDate": "2026-06-14"}'),
    ).toBeNull();
  });

  it('gibt null bei Dezimalzahl count', () => {
    expect(
      parseLegacyStreakSnapshot('{"count": 1.5, "best": 5, "lastDate": "2026-06-14"}'),
    ).toBeNull();
  });

  it('gibt null wenn count groesser als best', () => {
    expect(
      parseLegacyStreakSnapshot('{"count": 10, "best": 5, "lastDate": "2026-06-14"}'),
    ).toBeNull();
  });

  it('gibt null bei ungueltigem Datumsformat', () => {
    expect(
      parseLegacyStreakSnapshot('{"count": 3, "best": 5, "lastDate": "15.06.2026"}', TODAY),
    ).toBeNull();
  });

  it('gibt null bei Zukunftsdatum', () => {
    expect(
      parseLegacyStreakSnapshot('{"count": 3, "best": 5, "lastDate": "2026-06-16"}', TODAY),
    ).toBeNull();
  });

  it('gibt null bei ungueltigem Monat (13)', () => {
    expect(
      parseLegacyStreakSnapshot('{"count": 3, "best": 5, "lastDate": "2026-13-01"}', TODAY),
    ).toBeNull();
  });

  it('gibt null bei ungueltigem Tag (00)', () => {
    expect(
      parseLegacyStreakSnapshot('{"count": 3, "best": 5, "lastDate": "2026-06-00"}', TODAY),
    ).toBeNull();
  });

  it('akzeptiert ein gueltiges Snapshot mit count > 0', () => {
    const result = parseLegacyStreakSnapshot(
      '{"count": 7, "best": 14, "lastDate": "2026-06-14"}',
      TODAY,
    );
    expect(result).toEqual({ count: 7, best: 14, lastDate: '2026-06-14' });
  });

  it('akzeptiert count = 0 ohne lastDate', () => {
    const result = parseLegacyStreakSnapshot('{"count": 0, "best": 5}', TODAY);
    expect(result).toEqual({ count: 0, best: 5, lastDate: '' });
  });

  it('akzeptiert count = 0 mit null lastDate', () => {
    const result = parseLegacyStreakSnapshot('{"count": 0, "best": 3, "lastDate": null}', TODAY);
    expect(result).toEqual({ count: 0, best: 3, lastDate: '' });
  });

  it('akzeptiert count = 0 mit undefined lastDate', () => {
    const result = parseLegacyStreakSnapshot('{"count": 0, "best": 0}', TODAY);
    expect(result).toEqual({ count: 0, best: 0, lastDate: '' });
  });

  it('gibt null wenn count > 0 und lastDate fehlt', () => {
    expect(parseLegacyStreakSnapshot('{"count": 5, "best": 10}', TODAY)).toBeNull();
  });

  it('akzeptiert Heutesdatum als lastDate', () => {
    const result = parseLegacyStreakSnapshot(
      '{"count": 1, "best": 1, "lastDate": "2026-06-15"}',
      TODAY,
    );
    expect(result).not.toBeNull();
  });

  it('gibt null wenn lastDate ein Nichtstring ist (Zahl)', () => {
    expect(
      parseLegacyStreakSnapshot('{"count": 3, "best": 5, "lastDate": 20260614}', TODAY),
    ).toBeNull();
  });
});

describe('readLegacyStreakSnapshot', () => {
  beforeEach(() => {
    Object.keys(store).forEach((k) => {
      delete store[k];
    });
  });

  it('gibt null wenn kein Wert gespeichert', () => {
    expect(readLegacyStreakSnapshot(TODAY)).toBeNull();
  });

  it('gibt null wenn gespeicherter Wert ungueltig ist', () => {
    store[LEGACY_STREAK_KEY] = 'invalid';
    expect(readLegacyStreakSnapshot(TODAY)).toBeNull();
  });

  it('liest einen gueltigen Snapshot', () => {
    store[LEGACY_STREAK_KEY] = '{"count": 3, "best": 5, "lastDate": "2026-06-14"}';
    const result = readLegacyStreakSnapshot(TODAY);
    expect(result).toEqual({ count: 3, best: 5, lastDate: '2026-06-14' });
  });
});

describe('markLegacyMigrationDecidedLocally und isLegacyMigrationDecidedLocally', () => {
  beforeEach(() => {
    Object.keys(store).forEach((k) => {
      delete store[k];
    });
  });

  it('ist initial false', () => {
    expect(isLegacyMigrationDecidedLocally()).toBe(false);
  });

  it('ist true nach mark', () => {
    markLegacyMigrationDecidedLocally();
    expect(isLegacyMigrationDecidedLocally()).toBe(true);
    expect(store[LEGACY_STREAK_DECIDED_KEY]).toBe('1');
  });
});

describe('clearLegacyStreakMarker', () => {
  beforeEach(() => {
    Object.keys(store).forEach((k) => {
      delete store[k];
    });
  });

  it('entfernt den Legacy-Key', () => {
    store[LEGACY_STREAK_KEY] = '{"count": 1, "best": 1, "lastDate": "2026-06-14"}';
    clearLegacyStreakMarker();
    expect(store[LEGACY_STREAK_KEY]).toBeUndefined();
  });

  it('ist sicher wenn Key nicht existiert', () => {
    expect(() => clearLegacyStreakMarker()).not.toThrow();
  });
});
