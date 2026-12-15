import type { DatabaseFileOps } from '@/lib/db/database-files';
import {
  DATABASE_KEY_CLEANUP_MARKER_KEY,
  DATABASE_KEY_CLEANUP_MARKER_VALUE,
} from '@/lib/db/database-key-file-store';
import {
  type CipherDatabase,
  createDatabaseKeyManager,
  type DatabaseEncryptionCutoverDependencies,
  deleteDatabaseEncryptionKey,
  getOrCreateDatabaseEncryptionKey,
  type KeyValueStore,
  keyAndVerifyDatabase,
  migratePlaintextDatabase,
  openEncryptedDatabaseWithCutover,
  toSqlCipherKeyPragma,
} from '@/lib/db/local-database-encryption';

const mockNativeSecureStoreValues = new Map<string, string>();
const mockNativeMirrorValues = new Map<string, string>();
const mockSecureStoreGet = jest.fn(
  async (key: string) => mockNativeSecureStoreValues.get(key) ?? null,
);
const mockSecureStoreSet = jest.fn(async (key: string, value: string) => {
  mockNativeSecureStoreValues.set(key, value);
});
const mockSecureStoreDelete = jest.fn(async (key: string) => {
  mockNativeSecureStoreValues.delete(key);
});
const mockRandomBytes = jest.fn(async (_byteCount: number) => new Uint8Array(32).fill(9));
const mockNativeMirrorStore: KeyValueStore = {
  getItem: jest.fn(async (key) => mockNativeMirrorValues.get(key) ?? null),
  setItem: jest.fn(async (key, value) => {
    mockNativeMirrorValues.set(key, value);
  }),
  removeItem: jest.fn(async (key) => {
    mockNativeMirrorValues.delete(key);
  }),
};

jest.mock('@/lib/telemetry', () => ({ addDiagnosticStep: jest.fn() }));

jest.mock('expo-secure-store', () => ({
  AFTER_FIRST_UNLOCK: 'after-first-unlock',
  AFTER_FIRST_UNLOCK_THIS_DEVICE_ONLY: 'after-first-unlock-this-device-only',
  getItemAsync: (...args: [string]) => mockSecureStoreGet(...args),
  setItemAsync: (...args: [string, string]) => mockSecureStoreSet(...args),
  deleteItemAsync: (...args: [string]) => mockSecureStoreDelete(...args),
}));

jest.mock('expo-crypto', () => ({
  getRandomBytesAsync: (...args: [number]) => mockRandomBytes(...args),
}));

jest.mock('react-native', () => {
  return { Platform: { OS: 'ios' } };
});

jest.mock('@/lib/db/database-key-file-store', () => {
  const actual = jest.requireActual<typeof import('@/lib/db/database-key-file-store')>(
    '@/lib/db/database-key-file-store',
  );
  return { ...actual, createSharedKeyFileStore: () => mockNativeMirrorStore };
});

function createStore(initial: string | null = null) {
  let value = initial;
  const storage: KeyValueStore = {
    getItem: jest.fn(async () => value),
    setItem: jest.fn(async (_key, next) => {
      value = next;
    }),
    removeItem: jest.fn(async () => {
      value = null;
    }),
  };
  return storage;
}

describe('SQLCipher-Schlüsselverwaltung', () => {
  beforeEach(() => {
    mockNativeSecureStoreValues.clear();
    mockNativeMirrorValues.clear();
    jest.clearAllMocks();
    mockRandomBytes.mockResolvedValue(new Uint8Array(32).fill(9));
  });

  it('entfernt einen alten Klartextspiegel bei vorhandenem Keychain-Schlüssel', async () => {
    const key = 'ab'.repeat(32);
    const storage = createStore(key);
    const mirror = createStore(key);

    const getKey = createDatabaseKeyManager({ storage, mirror, randomBytes: jest.fn() });

    await expect(getKey()).resolves.toBe(key);
    expect(storage.setItem).not.toHaveBeenCalled();
    expect(mirror.removeItem).toHaveBeenCalledWith('fam.database.sqlcipher-key.v1');
  });

  it('migriert einen vorhandenen Datei-Key in die Keychain und entfernt danach die Datei', async () => {
    // Ein neuer Key wuerde die bestehende verschluesselte Datei unlesbar machen.
    const legacyKey = 'cd'.repeat(32);
    const operationOrder: string[] = [];
    const storage: KeyValueStore = {
      getItem: jest.fn(async () => null),
      setItem: jest.fn(async () => {
        operationOrder.push('keychain');
      }),
      removeItem: jest.fn(async () => undefined),
    };
    const mirror: KeyValueStore = {
      getItem: jest.fn(async (storageKey) =>
        storageKey === 'fam.database.sqlcipher-key.v1' ? legacyKey : null,
      ),
      setItem: jest.fn(async () => undefined),
      removeItem: jest.fn(async () => {
        operationOrder.push('file');
      }),
    };
    const randomBytes = jest.fn();

    const getKey = createDatabaseKeyManager({ storage, mirror, randomBytes });
    const key = await getKey();

    expect(key).toBe('cd'.repeat(32));
    expect(randomBytes).not.toHaveBeenCalled();
    expect(storage.setItem).toHaveBeenCalledWith('fam.database.sqlcipher-key.v1', key);
    expect(mirror.removeItem).toHaveBeenCalledWith('fam.database.sqlcipher-key.v1');
    expect(operationOrder).toEqual(['keychain', 'file']);
  });

  it('schreibt neue Schlüssel nur in die sichere Quelle', async () => {
    const storage = createStore(null);
    const mirror = createStore(null);
    const randomBytes = jest.fn(async () => Uint8Array.from({ length: 32 }, (_, i) => i));

    const getKey = createDatabaseKeyManager({ storage, mirror, randomBytes });
    const key = await getKey();

    expect(storage.setItem).toHaveBeenCalledWith('fam.database.sqlcipher-key.v1', key);
    expect(mirror.setItem).not.toHaveBeenCalled();
    expect(mirror.removeItem).toHaveBeenCalledWith('fam.database.sqlcipher-key.v1');
  });

  it('behält den Alt-Key, wenn die Keychain-Migration nicht gespeichert werden kann', async () => {
    const key = 'cd'.repeat(32);
    const storage = createStore(null);
    const mirror = createStore(key);
    jest.mocked(storage.setItem).mockRejectedValueOnce(new Error('Keychain nicht verfügbar'));

    await expect(
      createDatabaseKeyManager({ storage, mirror, randomBytes: jest.fn() })(),
    ).rejects.toThrow('Keychain nicht verfügbar');

    expect(mirror.removeItem).not.toHaveBeenCalled();
  });

  it('haelt die Keychain auch ohne Container als Quelle', async () => {
    // Ohne App Group bleibt der bisherige Weg unveraendert.
    const storage = createStore('ef'.repeat(32));

    const getKey = createDatabaseKeyManager({ storage, randomBytes: jest.fn() });

    await expect(getKey()).resolves.toBe('ef'.repeat(32));
  });

  it('verwendet einen vorhandenen gültigen Schlüssel unverändert', async () => {
    const existing = 'ab'.repeat(32);
    const storage = createStore(existing);
    const randomBytes = jest.fn();

    await expect(createDatabaseKeyManager({ storage, randomBytes })()).resolves.toBe(existing);
    expect(randomBytes).not.toHaveBeenCalled();
    expect(storage.setItem).not.toHaveBeenCalled();
  });

  it('erzeugt genau 256 Bit und persistiert sie als Hex', async () => {
    const storage = createStore();
    const randomBytes = jest.fn(async () => Uint8Array.from({ length: 32 }, (_, i) => i));

    const key = await createDatabaseKeyManager({ storage, randomBytes })();

    expect(randomBytes).toHaveBeenCalledWith(32);
    expect(key).toMatch(/^[0-9a-f]{64}$/);
    expect(storage.setItem).toHaveBeenCalledWith('fam.database.sqlcipher-key.v1', key);
  });

  it('teilt einen parallelen Erzeugungslauf und schreibt nur einmal', async () => {
    const storage = createStore();
    const randomBytes = jest.fn(async () => new Uint8Array(32).fill(7));
    const getKey = createDatabaseKeyManager({ storage, randomBytes });

    const [first, second] = await Promise.all([getKey(), getKey()]);

    expect(first).toBe(second);
    expect(randomBytes).toHaveBeenCalledTimes(1);
    expect(storage.setItem).toHaveBeenCalledTimes(1);
  });

  it('ersetzt einen beschädigten Schlüssel nicht still durch einen neuen', async () => {
    const storage = createStore('kaputt');
    const randomBytes = jest.fn(async () => new Uint8Array(32));

    await expect(createDatabaseKeyManager({ storage, randomBytes })()).rejects.toThrow(/ungültig/);
    expect(randomBytes).not.toHaveBeenCalled();
    expect(storage.setItem).not.toHaveBeenCalled();
  });

  it('weist einen beschädigten Datei-Key zurück, ohne den Keychain-Key neu zu erzeugen', async () => {
    const storage = createStore(null);
    const mirror = createStore('kaputt');
    const randomBytes = jest.fn(async () => new Uint8Array(32));

    await expect(createDatabaseKeyManager({ storage, mirror, randomBytes })()).rejects.toThrow(
      'Der gespiegelte SQLCipher-Schlüssel ist ungültig.',
    );

    expect(randomBytes).not.toHaveBeenCalled();
    expect(storage.setItem).not.toHaveBeenCalled();
  });

  it('weist eine Zufallsquelle zurück, die keine 256 Bit liefert', async () => {
    const storage = createStore(null);
    const mirror = createStore(null);
    const randomBytes = jest.fn(async () => new Uint8Array(31));

    await expect(createDatabaseKeyManager({ storage, mirror, randomBytes })()).rejects.toThrow(
      'Die Zufallsquelle lieferte nicht 32 Bytes.',
    );

    expect(randomBytes).toHaveBeenCalledWith(32);
    expect(storage.setItem).not.toHaveBeenCalled();
    expect(mirror.setItem).not.toHaveBeenCalled();
  });

  it('schließt einen unterbrochenen Key-Cleanup vor dem Erzeugen eines neuen Schlüssels ab', async () => {
    const oldKey = 'ab'.repeat(32);
    mockNativeSecureStoreValues.set('fam.database.sqlcipher-key.v1', oldKey);
    mockNativeMirrorValues.set('fam.database.sqlcipher-key.v1', oldKey);
    mockSecureStoreDelete.mockRejectedValueOnce(new Error('keychain temporarily unavailable'));

    await expect(deleteDatabaseEncryptionKey()).rejects.toThrow(
      'Der SQLCipher-Schlüssel konnte nicht vollständig entfernt werden.',
    );
    expect(mockNativeSecureStoreValues.get(DATABASE_KEY_CLEANUP_MARKER_KEY)).toBe(
      DATABASE_KEY_CLEANUP_MARKER_VALUE,
    );
    expect(mockNativeMirrorValues.get(DATABASE_KEY_CLEANUP_MARKER_KEY)).toBe(
      DATABASE_KEY_CLEANUP_MARKER_VALUE,
    );

    const replacement = await getOrCreateDatabaseEncryptionKey();

    expect(replacement).not.toBe(oldKey);
    expect(mockNativeSecureStoreValues.get('fam.database.sqlcipher-key.v1')).toBe(replacement);
    expect(mockNativeMirrorValues.has('fam.database.sqlcipher-key.v1')).toBe(false);
    expect(mockNativeSecureStoreValues.has(DATABASE_KEY_CLEANUP_MARKER_KEY)).toBe(false);
    expect(mockNativeMirrorValues.has(DATABASE_KEY_CLEANUP_MARKER_KEY)).toBe(false);
  });

  it('baut das PRAGMA nur aus einem validierten Raw-Key', () => {
    const key = '01'.repeat(32);
    expect(toSqlCipherKeyPragma(key)).toBe(`PRAGMA key = "x'${key}'"`);
    expect(() => toSqlCipherKeyPragma("' ; drop table app_meta; --")).toThrow(/Ungültiger/);
  });
});

type Snapshot = {
  schemaVersion: number;
  ownerUserId: string | null;
  outboxCount: number;
};

function createCutoverHarness(options?: {
  corruptExport?: boolean;
  failActivation?: boolean;
  failRecoveryCleanup?: boolean;
  failRecoveryCleanupOnce?: boolean;
  encryptedOpenAlwaysFails?: boolean;
  encryptedOpenError?: unknown;
  encryptedOpenErrorForFile?: string;
  walCheckpointBusy?: boolean;
  mainStartsPlaintext?: boolean;
  siriWriteAfterEncryptedActivation?: boolean;
  plaintextOpenFails?: boolean;
  plaintextReadFails?: boolean;
  failDetach?: boolean;
  failSourceClose?: boolean;
  assertCurrent?: () => void;
  onMove?: (from: string, to: string) => void;
}) {
  const main = 'fam-v2.db';
  const next = 'fam-v2.encrypted.next.db';
  const recovery = 'fam-v2.plaintext.recovery.db';
  const sourceSnapshot: Snapshot = {
    schemaVersion: 11,
    ownerUserId: 'user-a',
    outboxCount: 7,
  };
  const snapshots = new Map<string, Snapshot>([[main, sourceSnapshot]]);
  const files = new Set([main]);
  const moves: Array<[string, string]> = [];
  const deleted: string[] = [];
  const executed: string[] = [];
  const cleanupEvents: string[] = [];
  const retainUnresolvedSourceCleanup = jest.fn();
  const encryptedFiles = new Set<string>(options?.mainStartsPlaintext ? [] : [main]);
  let recoveryCleanupFailures = 0;

  const fileOps: DatabaseFileOps = {
    exists: (name) => files.has(name),
    async delete(name) {
      deleted.push(name);
      if (
        name === recovery &&
        files.has(recovery) &&
        (options?.failRecoveryCleanup ||
          (options?.failRecoveryCleanupOnce && recoveryCleanupFailures === 0))
      ) {
        recoveryCleanupFailures += 1;
        throw new Error('simulierter Cleanup-Fehler');
      }
      files.delete(name);
      snapshots.delete(name);
      encryptedFiles.delete(name);
    },
    async move(from, to) {
      moves.push([from, to]);
      if (options?.failActivation && from === next && to === main) {
        throw new Error('simulierter Abbruch beim Aktivieren');
      }
      if (!files.has(from)) throw new Error(`Datei fehlt: ${from}`);
      files.delete(from);
      files.add(to);
      if (encryptedFiles.delete(from)) encryptedFiles.add(to);
      else encryptedFiles.delete(to);
      const snapshot = snapshots.get(from);
      snapshots.delete(from);
      if (snapshot) snapshots.set(to, snapshot);
      if (options?.siriWriteAfterEncryptedActivation && from === next && to === main && snapshot) {
        snapshots.set(main, { ...snapshot, outboxCount: snapshot.outboxCount + 1 });
      }
      options?.onMove?.(from, to);
    },
    path: (name) => `/sqlite/${name}`,
  };

  class FakeDatabase implements CipherDatabase {
    private attachedFile: string | null = null;

    constructor(
      private readonly fileName: string,
      private readonly mode: 'plaintext' | 'encrypted',
    ) {}

    async execAsync(source: string) {
      executed.push(`${this.fileName}:${source}`);
      if (source.startsWith('ATTACH DATABASE')) {
        this.attachedFile = next;
        files.add(next);
        encryptedFiles.add(next);
        return;
      }
      if (source === 'DETACH DATABASE encrypted') {
        cleanupEvents.push('detach');
        if (options?.failDetach) throw new Error('detach failed');
        this.attachedFile = null;
        return;
      }
      if (source.startsWith('PRAGMA encrypted.user_version')) {
        const version = Number(source.split('=').at(-1)?.trim());
        const target = snapshots.get(next);
        if (target) snapshots.set(next, { ...target, schemaVersion: version });
      }
    }

    async getFirstAsync<T>(source: string, params?: readonly (string | number | null)[]) {
      if (options?.plaintextReadFails && this.fileName === main) {
        throw new Error('file is not a database');
      }
      if (source.includes('wal_checkpoint')) {
        return (
          options?.walCheckpointBusy
            ? { busy: 1, log: 7, checkpointed: 2 }
            : { busy: 0, log: 7, checkpointed: 7 }
        ) as T;
      }
      if (source === 'PRAGMA cipher_status' || source === 'PRAGMA encrypted.cipher_status') {
        return { cipher_status: 1 } as T;
      }
      if (source.includes("sqlcipher_export('encrypted')")) {
        const sourceValue = snapshots.get(this.fileName);
        if (!sourceValue || !this.attachedFile) throw new Error('Exportquelle fehlt');
        snapshots.set(this.attachedFile, {
          ...sourceValue,
          schemaVersion: 0,
          outboxCount: options?.corruptExport
            ? sourceValue.outboxCount - 1
            : sourceValue.outboxCount,
        });
        return { exported: null } as T;
      }

      const targetName =
        source.includes('encrypted.') || source.includes('encrypted_') ? next : this.fileName;
      const snapshot = snapshots.get(targetName);
      if (!snapshot) throw new Error(`Snapshot fehlt: ${targetName}`);

      if (source.includes('quick_check')) return { quick_check: 'ok' } as T;
      if (source.includes('user_version')) return { user_version: snapshot.schemaVersion } as T;
      if (source.includes('sqlite_master') && params?.[0] === 'app_meta') {
        return { present: 1 } as T;
      }
      if (source.includes('sqlite_master') && params?.[0] === 'outbox') {
        return { present: 1 } as T;
      }
      if (source.includes('app_meta')) return { value: snapshot.ownerUserId } as T;
      if (source.includes('outbox')) return { count: snapshot.outboxCount } as T;
      if (source.includes('sqlite_master')) return { count: 2 } as T;
      return null;
    }

    async closeAsync() {
      if (this.mode !== 'plaintext') return;
      cleanupEvents.push('close');
      if (options?.failSourceClose) throw new Error('source close failed');
    }
  }

  const closeDatabase = jest.fn((database: FakeDatabase) => database.closeAsync());
  const openPlaintext = jest.fn(async (fileName: string) => {
    if (options?.plaintextOpenFails) throw new Error('kein Klartext');
    return new FakeDatabase(fileName, 'plaintext');
  });
  const dependencies: DatabaseEncryptionCutoverDependencies<FakeDatabase> = {
    files: fileOps,
    mainFileName: main,
    encryptedNextFileName: next,
    plaintextRecoveryFileName: recovery,
    assertCurrent: options?.assertCurrent,
    closeDatabase,
    retainUnresolvedSourceCleanup,
    openPlaintext,
    async openEncrypted(fileName) {
      if (
        options?.encryptedOpenError &&
        (!options.encryptedOpenErrorForFile || options.encryptedOpenErrorForFile === fileName)
      ) {
        throw options.encryptedOpenError;
      }
      if (options?.encryptedOpenAlwaysFails || !encryptedFiles.has(fileName)) {
        throw new Error('falscher Schlüssel');
      }
      return new FakeDatabase(fileName, 'encrypted');
    },
  };

  return {
    dependencies,
    files,
    moves,
    deleted,
    executed,
    cleanupEvents,
    closeDatabase,
    openPlaintext,
    retainUnresolvedSourceCleanup,
    snapshots,
    main,
    next,
    recovery,
    sourceSnapshot,
  };
}

describe('SQLCipher-Cutover', () => {
  const key = '42'.repeat(32);

  it('setzt den Schlüssel vor jeder anderen Operation und prüft cipher_status fail-closed', async () => {
    const calls: string[] = [];
    const db: CipherDatabase = {
      async execAsync(source) {
        calls.push(source);
      },
      async getFirstAsync<T>(source: string) {
        calls.push(source);
        return null as T | null;
      },
      async closeAsync() {},
    };

    await expect(keyAndVerifyDatabase(db, key)).rejects.toThrow(/nicht aktiv/);
    expect(calls).toEqual([
      toSqlCipherKeyPragma(key),
      'PRAGMA cipher_status',
      'PRAGMA cipher_version',
    ]);
  });

  it('erkennt den von Expo 57 gebündelten SQLCipher-4.7-Codec ohne cipher_status', async () => {
    const calls: string[] = [];
    const db: CipherDatabase = {
      async execAsync(source) {
        calls.push(source);
      },
      async getFirstAsync<T>(source: string) {
        calls.push(source);
        if (source === 'PRAGMA cipher_version') return { cipher_version: '4.7.0 community' } as T;
        if (source.includes('sqlite_master')) return { count: 1 } as T;
        return null;
      },
      async closeAsync() {},
    };

    await expect(keyAndVerifyDatabase(db, key)).resolves.toBeUndefined();
    expect(calls.at(-1)).toContain('sqlite_master');
  });

  it('behandelt einen falschen Schlüssel als unlesbar, obwohl cipher_status aktiv ist', async () => {
    const db: CipherDatabase = {
      async execAsync() {},
      async getFirstAsync<T>(source: string) {
        if (source === 'PRAGMA cipher_status') return { cipher_status: 1 } as T;
        throw new Error('file is not a database');
      },
      async closeAsync() {},
    };

    await expect(keyAndVerifyDatabase(db, key)).rejects.toThrow('file is not a database');
  });

  it('weist einen Handle zurück, bei dem SQLCipher explizit deaktiviert ist', async () => {
    const db: CipherDatabase = {
      async execAsync() {},
      async getFirstAsync<T>(source: string) {
        if (source === 'PRAGMA cipher_status') return { cipher_status: 0 } as T;
        throw new Error(`Unerwartete Abfrage: ${source}`);
      },
      async closeAsync() {},
    };

    await expect(keyAndVerifyDatabase(db, key)).rejects.toThrow(
      'SQLCipher ist für diesen Datenbank-Handle nicht aktiv.',
    );
  });

  it('erhält Schemaversion, Ownership und Outbox und entfernt Recovery erst nach Reopen', async () => {
    const harness = createCutoverHarness();

    const active = await migratePlaintextDatabase(harness.dependencies, key);
    await active.closeAsync();

    expect(harness.snapshots.get(harness.main)).toEqual(harness.sourceSnapshot);
    expect(harness.files.has(harness.recovery)).toBe(false);
    expect(harness.files.has(harness.next)).toBe(false);
    expect(harness.closeDatabase).toHaveBeenCalledTimes(2);
    expect(harness.moves).toEqual([
      [harness.main, harness.recovery],
      [harness.next, harness.main],
    ]);
  });

  it('stoppt einen stale Cutover vor dem Dateitausch bei Accountwechsel', async () => {
    const harness = createCutoverHarness();
    let accountChanged = false;
    harness.dependencies.assertCurrent = jest.fn(() => {
      if (!accountChanged && harness.snapshots.get(harness.next)?.schemaVersion === 0) {
        accountChanged = true;
        throw new Error('Accountwechsel');
      }
    });

    await expect(migratePlaintextDatabase(harness.dependencies, key)).rejects.toThrow(
      'Accountwechsel',
    );

    expect(harness.moves).toEqual([]);
    expect(harness.files.has(harness.main)).toBe(true);
    expect(harness.snapshots.get(harness.main)).toEqual(harness.sourceSnapshot);
    expect(harness.dependencies.assertCurrent).toHaveBeenCalled();
  });

  it('hält dieselbe Writer-Lease während des Dateitauschs', async () => {
    let leaseEnded = false;
    const leaseStateAtMove: boolean[] = [];
    const harness = createCutoverHarness({
      onMove: () => leaseStateAtMove.push(leaseEnded),
    });
    const names: string[] = [];
    const ends: jest.Mock<void, []>[] = [];
    const writerOwner = {
      beginWriterLease: jest.fn((name: string) => {
        names.push(name);
        let ended = false;
        const end = jest.fn(() => {
          ended = true;
          leaseEnded = true;
          harness.cleanupEvents.push('end');
        });
        ends.push(end);
        return {
          signal: new AbortController().signal,
          get ended() {
            return ended;
          },
          end,
        };
      }),
    };
    harness.dependencies.writerOwner = writerOwner;

    const active = await migratePlaintextDatabase(harness.dependencies, key);
    await active.closeAsync();

    expect(names).toEqual(['db.cutover.source']);
    expect(ends).toHaveLength(1);
    expect(ends[0]).toHaveBeenCalledTimes(1);
    expect(leaseStateAtMove).toEqual([false, false]);
    expect(harness.cleanupEvents).toEqual(['detach', 'close', 'end']);
  });

  it.each([
    {
      name: 'endet nach bestätigtem Raw-Close',
      failSourceClose: false,
      expectedEvents: ['detach', 'close', 'end'],
      expectedEndCalls: 1,
    },
    {
      name: 'bleibt nach fehlgeschlagenem Raw-Close gehalten',
      failSourceClose: true,
      expectedEvents: ['detach', 'close'],
      expectedEndCalls: 0,
    },
  ])(
    '$name, wenn SQLCipher-DETACH fehlschlägt',
    async ({ failSourceClose, expectedEvents, expectedEndCalls }) => {
      const harness = createCutoverHarness({ failDetach: true, failSourceClose });
      const ends: jest.Mock<void, []>[] = [];
      harness.dependencies.writerOwner = {
        beginWriterLease: jest.fn(() => {
          let ended = false;
          const end = jest.fn(() => {
            ended = true;
            harness.cleanupEvents.push('end');
          });
          ends.push(end);
          return {
            signal: new AbortController().signal,
            get ended() {
              return ended;
            },
            end,
          };
        }),
      };

      await expect(migratePlaintextDatabase(harness.dependencies, key)).rejects.toThrow(
        'detach failed',
      );

      expect(ends).toHaveLength(1);
      expect(harness.cleanupEvents).toEqual(expectedEvents);
      expect(ends[0]).toHaveBeenCalledTimes(expectedEndCalls);
      expect(harness.retainUnresolvedSourceCleanup).toHaveBeenCalledTimes(failSourceClose ? 1 : 0);
      expect(harness.moves).toEqual([]);
    },
  );

  it('lässt die Klartextquelle bei abweichender Outbox-Parität unangetastet', async () => {
    const harness = createCutoverHarness({ corruptExport: true });

    await expect(migratePlaintextDatabase(harness.dependencies, key)).rejects.toThrow(/Outbox/);

    expect(harness.files.has(harness.main)).toBe(true);
    expect(harness.snapshots.get(harness.main)).toEqual(harness.sourceSnapshot);
    expect(harness.moves).toEqual([]);
  });

  it('bricht vor dem Export ab, wenn die Schemaversion ungültig ist', async () => {
    const harness = createCutoverHarness();
    harness.snapshots.set(harness.main, { ...harness.sourceSnapshot, schemaVersion: -1 });

    await expect(migratePlaintextDatabase(harness.dependencies, key)).rejects.toThrow(
      'SQLite-Schemaversion konnte nicht gelesen werden.',
    );

    expect(harness.files.has(harness.main)).toBe(true);
    expect(harness.moves).toEqual([]);
    expect(harness.executed).toEqual([]);
  });

  it('stellt die Klartextquelle wieder her, wenn der Prozess beim Aktivieren abbricht', async () => {
    const harness = createCutoverHarness({ failActivation: true });

    await expect(migratePlaintextDatabase(harness.dependencies, key)).rejects.toThrow(/Abbruch/);

    expect(harness.files.has(harness.main)).toBe(true);
    expect(harness.files.has(harness.recovery)).toBe(false);
    expect(harness.snapshots.get(harness.main)).toEqual(harness.sourceSnapshot);
  });

  it('rollt nach validiertem Commit bei einem Recovery-Cleanup-Fehler nicht zurück', async () => {
    const harness = createCutoverHarness({ failRecoveryCleanup: true });

    const active = await migratePlaintextDatabase(harness.dependencies, key);
    await active.closeAsync();

    expect(harness.files.has(harness.main)).toBe(true);
    expect(harness.files.has(harness.recovery)).toBe(true);
    expect(harness.snapshots.get(harness.main)).toEqual(harness.sourceSnapshot);
    expect(harness.moves).toEqual([
      [harness.main, harness.recovery],
      [harness.next, harness.main],
    ]);
  });

  it('behält nach Restart eine weiterentwickelte encrypted main trotz veralteter Recovery', async () => {
    const harness = createCutoverHarness({ failRecoveryCleanup: true });
    harness.files.add(harness.recovery);
    harness.snapshots.set(harness.recovery, { ...harness.sourceSnapshot });
    harness.snapshots.set(harness.main, { ...harness.sourceSnapshot, outboxCount: 8 });

    const active = await openEncryptedDatabaseWithCutover(harness.dependencies, key);
    await active.closeAsync();

    expect(harness.files.has(harness.main)).toBe(true);
    expect(harness.files.has(harness.recovery)).toBe(true);
    expect(harness.snapshots.get(harness.main)?.outboxCount).toBe(8);
    expect(harness.moves).toEqual([]);
  });

  it('vertraut einer gültigen encrypted main bei später niedrigerer Outbox', async () => {
    const harness = createCutoverHarness({ plaintextReadFails: true });
    harness.files.add(harness.recovery);
    harness.snapshots.set(harness.recovery, { ...harness.sourceSnapshot, outboxCount: 8 });

    const active = await openEncryptedDatabaseWithCutover(harness.dependencies, key);
    await active.closeAsync();

    expect(harness.files.has(harness.main)).toBe(true);
    expect(harness.files.has(harness.recovery)).toBe(false);
    expect(harness.snapshots.get(harness.main)?.outboxCount).toBe(7);
    expect(harness.moves).toEqual([]);
  });

  it('erhält bei Restart mit unlesbarer main sowohl main als auch Recovery fail-closed', async () => {
    const harness = createCutoverHarness({
      encryptedOpenAlwaysFails: true,
      plaintextReadFails: true,
    });
    harness.files.add(harness.recovery);
    harness.snapshots.set(harness.recovery, { ...harness.sourceSnapshot });

    await expect(openEncryptedDatabaseWithCutover(harness.dependencies, key)).rejects.toThrow(
      /mehrdeutig/,
    );

    expect(harness.files.has(harness.main)).toBe(true);
    expect(harness.files.has(harness.recovery)).toBe(true);
    expect(harness.moves).toEqual([]);
    expect(
      harness.deleted.filter(
        (name) => name.startsWith(harness.main) || name.startsWith(harness.recovery),
      ),
    ).toEqual([]);
  });

  it('wiederholt nach einem Pre-Swap-Cleanup-Fehler den Cutover von der intakten Klartext-main', async () => {
    const harness = createCutoverHarness({
      failRecoveryCleanupOnce: true,
      mainStartsPlaintext: true,
    });
    harness.files.add(harness.recovery);
    harness.snapshots.set(harness.recovery, { ...harness.sourceSnapshot, outboxCount: 1 });

    await expect(migratePlaintextDatabase(harness.dependencies, key)).rejects.toThrow(
      /Cleanup-Fehler/,
    );
    expect(harness.snapshots.get(harness.main)).toEqual(harness.sourceSnapshot);

    const active = await openEncryptedDatabaseWithCutover(harness.dependencies, key);
    await active.closeAsync();

    expect(harness.snapshots.get(harness.main)).toEqual(harness.sourceSnapshot);
    expect(harness.files.has(harness.recovery)).toBe(false);
    expect(harness.files.has(harness.next)).toBe(false);
  });

  it('löscht bei falschem Schlüssel keine bestehende verschlüsselte Datei', async () => {
    const harness = createCutoverHarness({
      encryptedOpenAlwaysFails: true,
      plaintextReadFails: true,
    });

    await expect(openEncryptedDatabaseWithCutover(harness.dependencies, key)).rejects.toThrow(
      /file is not a database/,
    );

    expect(harness.files.has(harness.main)).toBe(true);
    expect(harness.snapshots.get(harness.main)).toEqual(harness.sourceSnapshot);
    expect(harness.moves).toEqual([]);
    expect(harness.executed).toEqual([]);
    expect(harness.deleted.filter((name) => name.startsWith(harness.main))).toEqual([]);
  });

  it('reicht SQLite-Locks durch, ohne die Klartextmigration zu starten', async () => {
    const lockError = new Error('FunctionCallException: execAsync fehlgeschlagen', {
      cause: new Error('SQLiteErrorException: database is locked'),
    });
    const harness = createCutoverHarness({ encryptedOpenError: lockError });

    await expect(openEncryptedDatabaseWithCutover(harness.dependencies, key)).rejects.toBe(
      lockError,
    );

    expect(harness.openPlaintext).not.toHaveBeenCalled();
    expect(harness.moves).toEqual([]);
    expect(harness.executed).toEqual([]);
    expect(harness.deleted).not.toContain(harness.main);
    expect(harness.deleted).not.toContain(harness.recovery);
    expect(harness.files.has(harness.main)).toBe(true);
  });

  it('rollt einen validierten Dateiumstieg bei einem anschließenden SQLite-Lock nicht zurück', async () => {
    const lockError = new Error('FunctionCallException: execAsync fehlgeschlagen', {
      cause: new Error('SQLiteErrorException: database is locked'),
    });
    const harness = createCutoverHarness({
      encryptedOpenError: lockError,
      encryptedOpenErrorForFile: 'fam-v2.db',
      mainStartsPlaintext: true,
    });

    await expect(migratePlaintextDatabase(harness.dependencies, key)).rejects.toBe(lockError);

    expect(harness.files.has(harness.main)).toBe(true);
    expect(harness.files.has(harness.recovery)).toBe(true);
    expect(harness.files.has(harness.next)).toBe(false);
    expect(harness.snapshots.get(harness.main)).toEqual(harness.sourceSnapshot);
    expect(harness.moves).toEqual([
      [harness.main, harness.recovery],
      [harness.next, harness.main],
    ]);
  });

  it('stellt nach einem temporären Öffnungsfehler kein älteres Backup wieder her', async () => {
    const openError = new Error('SQLITE_CANTOPEN: temporary file access failure');
    const harness = createCutoverHarness({
      encryptedOpenError: openError,
      encryptedOpenErrorForFile: 'fam-v2.db',
      mainStartsPlaintext: true,
      siriWriteAfterEncryptedActivation: true,
    });

    await expect(migratePlaintextDatabase(harness.dependencies, key)).rejects.toBe(openError);

    expect(harness.files.has(harness.main)).toBe(true);
    expect(harness.files.has(harness.recovery)).toBe(true);
    expect(harness.snapshots.get(harness.main)?.outboxCount).toBe(8);
    expect(harness.snapshots.get(harness.recovery)?.outboxCount).toBe(7);
    expect(harness.moves).toEqual([
      [harness.main, harness.recovery],
      [harness.next, harness.main],
    ]);
  });

  it('bewahrt einen Siri-Schreibzugriff nach dem Dateitausch und stellt kein älteres Backup wieder her', async () => {
    const harness = createCutoverHarness({
      mainStartsPlaintext: true,
      siriWriteAfterEncryptedActivation: true,
    });

    const active = await migratePlaintextDatabase(harness.dependencies, key);
    await active.closeAsync();

    expect(harness.files.has(harness.main)).toBe(true);
    expect(harness.files.has(harness.recovery)).toBe(false);
    expect(harness.files.has(harness.next)).toBe(false);
    expect(harness.snapshots.get(harness.main)?.outboxCount).toBe(8);
    expect(harness.moves).toEqual([
      [harness.main, harness.recovery],
      [harness.next, harness.main],
    ]);
  });

  it('reicht einen SQLite-Lock beim Wiederanlauf mit Recovery unverändert durch', async () => {
    const lockError = new Error('database is locked');
    const harness = createCutoverHarness({
      encryptedOpenError: lockError,
      encryptedOpenErrorForFile: 'fam-v2.db',
    });
    harness.files.add(harness.recovery);
    harness.snapshots.set(harness.recovery, { ...harness.sourceSnapshot });

    await expect(openEncryptedDatabaseWithCutover(harness.dependencies, key)).rejects.toBe(
      lockError,
    );

    expect(harness.openPlaintext).not.toHaveBeenCalled();
    expect(harness.files.has(harness.main)).toBe(true);
    expect(harness.files.has(harness.recovery)).toBe(true);
    expect(harness.moves).toEqual([]);
    expect(harness.snapshots.get(harness.main)).toEqual(harness.sourceSnapshot);
    expect(harness.snapshots.get(harness.recovery)).toEqual(harness.sourceSnapshot);
  });

  it('bricht vor dem Dateitausch ab, wenn der WAL-Checkpoint durch einen Leser blockiert ist', async () => {
    const harness = createCutoverHarness({ mainStartsPlaintext: true, walCheckpointBusy: true });

    await expect(migratePlaintextDatabase(harness.dependencies, key)).rejects.toThrow(
      /WAL-Checkpoint wurde nicht vollständig abgeschlossen/,
    );

    expect(harness.moves).toEqual([]);
    expect(harness.files.has(harness.main)).toBe(true);
    expect(harness.snapshots.get(harness.main)).toEqual(harness.sourceSnapshot);
    expect(harness.executed.some((statement) => statement.includes('ATTACH DATABASE'))).toBe(false);
  });
});
