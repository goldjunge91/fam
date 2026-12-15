import { drizzle as createExpoDrizzleDatabase } from 'drizzle-orm/expo-sqlite';
import { migrate as migrateExpoDatabase } from 'drizzle-orm/expo-sqlite/migrator';
import { FAM_APP_GROUP } from '@/lib/apple/shared-app-group';
import {
  createSharedStoreWriterOwner,
  getSharedStoreLifecycleState,
  type SharedStoreLease,
  type SharedStoreWriterOwner,
} from '@/lib/apple/shared-store-lifecycle';
import { createExpoDatabaseFileOps, DATABASE_FILE_NAMES } from '@/lib/db/database-files';
import { createDrizzleDatabase, type DrizzleDatabase } from '@/lib/db/drizzle-driver';
import {
  deleteDatabaseEncryptionKey,
  getOrCreateDatabaseEncryptionKey,
  keyAndVerifyDatabase,
  openEncryptedDatabaseWithCutover,
} from '@/lib/db/local-database-encryption';
import { ensureDatabaseBelongsTo } from '@/lib/db/ownership';
import {
  type SerializedSqlDatabase,
  type SqlStatementDriver,
  serializeDatabase,
} from '@/lib/db/serialize';
import type { SqlDatabase } from '@/lib/db/types';
import { resetOffDumpAttachment } from '@/lib/off-dump/off-dump-state';
import { registerActiveAccountResolver } from '@/lib/sync/active-account';
import { measureOperation } from '@/lib/telemetry';
import localMigrations from '../../../drizzle/local/migrations';
import { debugLog, debugWarn } from '../observability/debug-log';

const REBUILD_HINT =
  'expo-sqlite ist im installierten Build nicht enthalten. Native Module kommen ' +
  'nicht ueber einen Metro-Reload dazu — der Development Build muss neu erstellt ' +
  'werden (`bunx expo run:ios`).';

function loadSQLite(): typeof import('expo-sqlite') {
  try {
    return require('expo-sqlite') as typeof import('expo-sqlite');
  } catch {
    throw new Error(REBUILD_HINT);
  }
}

type DatabaseDirectories = {
  defaultDirectory: string;
  primary: string;
  appGroup?: string;
};

export type DatabaseExecutionContext =
  | { kind: 'foreground'; signal?: AbortSignal }
  | { kind: 'background'; backgroundContext: SharedStoreLease; signal?: AbortSignal };

export type ActiveDatabaseAccount = {
  userId: string | null;
  generation: number;
};

export type DatabaseLifecycleCloseResult =
  | { status: 'closed'; account: ActiveDatabaseAccount }
  | { status: 'not-open' }
  | { status: 'ownership-mismatch'; account: ActiveDatabaseAccount };

const FOREGROUND_CONTEXT: DatabaseExecutionContext = { kind: 'foreground' };
const DATABASE_LIFECYCLE_ERROR =
  'Die lokale Datenbank ist im aktuellen Lifecycle nicht zugelassen.';
const DATABASE_CONTEXT_MISMATCH_ERROR =
  'Die lokale Datenbank ist bereits in einem anderen Ausführungskontext geöffnet.';
const DATABASE_ACCOUNT_CHANGED_ERROR =
  'Der Datenbankzugriff wurde durch einen Accountwechsel abgebrochen.';
const DATABASE_WIPE_INCOMPLETE_ERROR =
  'Die lokale Datenbank bleibt nach einem fehlgeschlagenen Wipe gesperrt.';

function contextKey(context: DatabaseExecutionContext): string {
  return context.kind === 'foreground'
    ? 'foreground'
    : `background:${context.backgroundContext.token}`;
}

function assertDatabaseAdmission(context: DatabaseExecutionContext): void {
  if (context.signal?.aborted) {
    throw new Error('Der Datenbankkontext ist abgelaufen.');
  }

  if (context.kind === 'background') {
    if (
      context.backgroundContext.kind !== 'background' ||
      context.backgroundContext.ended ||
      context.backgroundContext.signal.aborted
    ) {
      throw new Error('Der Datenbankkontext ist abgelaufen.');
    }
    return;
  }

  if (getSharedStoreLifecycleState() !== 'active') {
    throw new Error(DATABASE_LIFECYCLE_ERROR);
  }
}

function createDatabaseWriterOwner(context: DatabaseExecutionContext): SharedStoreWriterOwner {
  return context.kind === 'background'
    ? createSharedStoreWriterOwner(context.backgroundContext)
    : createSharedStoreWriterOwner();
}

function isAppGroupDirectory(directories: DatabaseDirectories, directory: string): boolean {
  return directories.appGroup === directory;
}

function getDatabaseDirectories(SQLite: typeof import('expo-sqlite')): DatabaseDirectories {
  const defaultDirectory = SQLite.defaultDatabaseDirectory;
  if (typeof defaultDirectory !== 'string') {
    throw new Error('Das native SQLite-Datenbankverzeichnis ist nicht verfügbar.');
  }

  try {
    const { Paths } = require('expo-file-system') as typeof import('expo-file-system');
    const sharedContainer = Paths.appleSharedContainers?.[FAM_APP_GROUP];
    const sharedDirectory = sharedContainer?.uri;
    if (typeof sharedDirectory === 'string' && sharedDirectory.length > 0) {
      // The app and Siri must open the same SQLite file in this container.
      return { defaultDirectory, primary: sharedDirectory, appGroup: sharedDirectory };
    }
  } catch (error) {
    debugWarn('[db] App-Group-Container nicht verfügbar; verwende Standardverzeichnis.', error);
  }

  return { defaultDirectory, primary: defaultDirectory };
}

function toDriver(db: import('expo-sqlite').SQLiteDatabase): SqlStatementDriver {
  return {
    execAsync: (source) => db.execAsync(source),
    runAsync: (source, params) => db.runAsync(source, [...(params ?? [])]),
    getAllAsync: <T>(source: string, params?: readonly (string | number | null)[]) =>
      db.getAllAsync<T>(source, [...(params ?? [])]),
    getFirstAsync: <T>(source: string, params?: readonly (string | number | null)[]) =>
      db.getFirstAsync<T>(source, [...(params ?? [])]),
    getAllRawAsync: async (source, params) => {
      const statement = await db.prepareAsync(source);
      try {
        const result = await statement.executeForRawResultAsync<
          Record<string, string | number | null>
        >([...(params ?? [])]);
        return await result.getAllAsync();
      } finally {
        await statement.finalizeAsync();
      }
    },
  };
}

type DatabaseConnection = {
  raw: import('expo-sqlite').SQLiteDatabase;
  db: SerializedSqlDatabase;
  account: ActiveDatabaseAccount;
};

type PendingDatabaseCleanup = {
  readonly raw: import('expo-sqlite').SQLiteDatabase;
  readonly account: ActiveDatabaseAccount;
  readonly openId: number;
  state: 'opening' | 'unresolved';
  close(): Promise<void>;
};

async function ensureWalJournalMode(db: SerializedSqlDatabase): Promise<void> {
  const current = await db.getFirstAsync<{ journal_mode?: string }>('PRAGMA journal_mode');
  if (current?.journal_mode === 'wal') return;

  // Der Wechsel des Journal-Modus benötigt einen exklusiven SQLite-Zugriff.
  // Nach Fast Refresh kann aber noch eine native Connection aus dem vorherigen
  // JS-Lauf existieren. Auf einer bereits als WAL geöffneten Datei ist dieser
  // lock-sensitive Schreibzugriff nicht nötig.
  try {
    await db.execAsync('PRAGMA journal_mode = WAL');
  } catch (error) {
    throw new Error(
      `SQLite-Journalmodus konnte nicht auf WAL gesetzt werden (beobachtet: ${current?.journal_mode ?? 'unbekannt'}).`,
      { cause: error },
    );
  }

  const verified = await db.getFirstAsync<{ journal_mode?: string }>('PRAGMA journal_mode');
  if (verified?.journal_mode !== 'wal') {
    throw new Error(
      `SQLite-Journalmodus ist nicht WAL (beobachtet: ${verified?.journal_mode ?? 'unbekannt'}).`,
    );
  }
}

// Expo empfiehlt Foreign Keys direkt nach dem Öffnen der SQLite-Verbindung
// zu aktivieren: https://docs.expo.dev/versions/v57.0.0/sdk/sqlite/
async function ensureForeignKeys(db: SerializedSqlDatabase): Promise<void> {
  await db.execAsync('PRAGMA foreign_keys = ON');
}

/**
 * Eine bereits vorhandene Tabelle oder Spalte (ersetzte, uncommittete
 * Migration-Generation auf einem Geraet, fam-i7yf) ist der Zielzustand des
 * jeweiligen Statements und kein Fehler. Alles andere bleibt ein Fehler.
 */
function isAlreadyExistingSchemaError(error: unknown): boolean {
  return errorMessages(error).some(
    (message) => message.includes('already exists') || message.includes('duplicate column name'),
  );
}

/**
 * Sammelt die Messages der gesamten Cause-Kette. drizzle verpackt den
 * nativen SQLite-Fehler in einer `DrizzleQueryError` ("Failed query: …"),
 * der eigentliche Grund steht erst in `error.cause`.
 */
function errorMessages(error: unknown): string[] {
  const messages: string[] = [];
  let current: unknown = error;
  for (let depth = 0; depth < 5 && current != null; depth += 1) {
    messages.push(errorMessage(current));
    current = current instanceof Error ? current.cause : undefined;
  }
  return messages;
}

/**
 * Gleiche Semantik wie drizzles `formatToMillis`: die ersten 14 Zeichen des
 * Migrationsnamens (YYYYMMDDHHMMSS) als UTC-Zeitstempel, damit die
 * Journal-Eintraege des Fallbacks exakt wie die des Standard-Migrators
 * aussehen.
 */
function folderMillis(name: string): number {
  const year = Number.parseInt(name.slice(0, 4), 10);
  const month = Number.parseInt(name.slice(4, 6), 10) - 1;
  const day = Number.parseInt(name.slice(6, 8), 10);
  const hour = Number.parseInt(name.slice(8, 10), 10);
  const minute = Number.parseInt(name.slice(10, 12), 10);
  const second = Number.parseInt(name.slice(12, 14), 10);
  return Date.UTC(year, month, day, hour, minute, second);
}

/**
 * Liest die bereits im Journal vermerkten Migrationsnamen. Fehlt die
 * Journal-Tabelle (der Standard-Migrator lief nie bis zur ersten
 * Markierung), gilt jede lokale Migration als ausstehend.
 */
async function readRecordedMigrationNames(db: SqlDatabase): Promise<Set<string>> {
  try {
    const rows = await db.getAllAsync<{ name: string | null }>(
      'SELECT "name" FROM "__drizzle_migrations"',
    );
    return new Set(rows.map((row) => row.name).filter((name): name is string => name !== null));
  } catch (error) {
    if (errorMessages(error).some((message) => message.includes('no such table'))) {
      return new Set();
    }
    throw error;
  }
}

/**
 * Wendet ausstehende Migrationen statementweise an und ueberspringt
 * Statements, deren Zielzustand (Tabelle/Spalte/Index) bereits vorhanden
 * ist. Bereits journalisierte Migrationen werden vorab herausgefiltert —
 * dieselbe Auswahl wie drizzles `getMigrationsToRun`.
 */
async function applyMigrationsTolerantly(
  db: SqlDatabase,
  migrations: Record<string, string>,
): Promise<string[]> {
  const recorded = await readRecordedMigrationNames(db);
  const pending = Object.entries(migrations)
    .sort(([a], [b]) => a.localeCompare(b))
    .filter(([name]) => !recorded.has(name));
  const applied: string[] = [];
  for (const [name, source] of pending) {
    for (const statement of source.split('--> statement-breakpoint')) {
      const trimmed = statement.trim();
      if (trimmed.length === 0) continue;
      try {
        await db.execAsync(trimmed);
      } catch (error) {
        if (!isAlreadyExistingSchemaError(error)) throw error;
      }
    }
    applied.push(name);
  }
  return applied;
}

/**
 * Markiert Migrationen mit demselben Journal-Schema wie der
 * Standard-Migrator (leerer Hash, `created_at` aus dem Ordnernamen).
 */
async function markMigrationsApplied(db: SqlDatabase, names: readonly string[]): Promise<void> {
  await db.execAsync(
    'CREATE TABLE IF NOT EXISTS "__drizzle_migrations" ("id" INTEGER PRIMARY KEY, "hash" text NOT NULL, "created_at" numeric, "name" text, "applied_at" TEXT)',
  );
  for (const name of names) {
    await db.runAsync(
      'insert into "__drizzle_migrations" ("hash", "created_at", "name", "applied_at") values (?, ?, ?, ?)',
      ['', folderMillis(name), name, new Date().toISOString()],
    );
  }
}

async function runLocalDrizzleMigrations(
  raw: import('expo-sqlite').SQLiteDatabase,
  db: SerializedSqlDatabase,
): Promise<void> {
  await db.withWriterLeaseAsync(
    'db.migrations',
    async ({ db: leaseDb, markConnectionCleanupUnresolved }) => {
      try {
        await migrateExpoDatabase(createExpoDrizzleDatabase(raw), localMigrations);
      } catch (error) {
        // Geraete mit einer ersetzten, uncommitteten Generation (fam-i7yf):
        // der Migrator filtert nur ueber Ordnernamen und scheitert sonst an
        // bereits vorhandenen Tabellen. Statementweise toleranter Nachlauf
        // migriert den Rest datenerhaltend durch — andere Fehler bleiben
        // fatal. Alle Statements laufen ueber die Lease-Scope: der aeussere
        // Port wuerde sich hinter der eigenen Lease einreihen und blockieren.
        if (!isAlreadyExistingSchemaError(error)) {
          markConnectionCleanupUnresolved(error);
          throw error;
        }
        const applied = await applyMigrationsTolerantly(leaseDb, localMigrations.migrations);
        await markMigrationsApplied(leaseDb, applied);
      }
    },
  );
}

const NO_ACTIVE_USER_ERROR = 'Ohne angemeldeten Nutzer ist die lokale Datenbank gesperrt.';
const DATABASE_CLOSING_ERROR = 'Die lokale Datenbank wird geschlossen.';

type DbTraceDetails = Record<string, boolean | number | string | undefined>;

function dbTrace(code: string, details: DbTraceDetails = {}): void {
  debugLog(`[DBTRACE:${code}]`, details);
}

function errorMessage(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}

async function runStartupStep(
  openId: number,
  step: string,
  operation: () => Promise<unknown>,
): Promise<void> {
  dbTrace('STEP-START', { openId, step });
  try {
    await operation();
    dbTrace('STEP-OK', { openId, step });
  } catch (error) {
    dbTrace('STEP-FAIL', { error: errorMessage(error), openId, step });
    throw error;
  }
}

type DatabaseConnectionManagerState = {
  rawDatabase: import('expo-sqlite').SQLiteDatabase | null;
  database: SerializedSqlDatabase | null;
  drizzleDatabase: DrizzleDatabase | null;
  opening: Promise<SerializedSqlDatabase> | null;
  openingAccount: ActiveDatabaseAccount | null;
  lifecycleClosing: Promise<DatabaseLifecycleCloseResult> | null;
  wipeInProgress: Promise<void> | null;
  wipeFailure: unknown | null;
  lifecycleGeneration: number;
  openSequence: number;
  connectionContextKey: string | null;
  connectionAccount: ActiveDatabaseAccount | null;
  pendingDatabaseCleanups: Map<import('expo-sqlite').SQLiteDatabase, PendingDatabaseCleanup>;
  openingContextKey: string | null;
  activeUserId: string | null;
  checkedUserId: string | null;
};

function sameAccount(left: ActiveDatabaseAccount, right: ActiveDatabaseAccount): boolean {
  return left.userId === right.userId && left.generation === right.generation;
}

function isClosedResourceError(error: unknown): boolean {
  return (
    typeof error === 'object' &&
    error !== null &&
    (((error as { code?: unknown }).code as string) === 'ERR_ACCESS_CLOSED_RESOURCE' ||
      errorMessage(error).includes('closed resource'))
  );
}

class DatabaseConnectionManager {
  readonly #state: DatabaseConnectionManagerState = {
    rawDatabase: null,
    database: null,
    drizzleDatabase: null,
    opening: null,
    openingAccount: null,
    lifecycleClosing: null,
    wipeInProgress: null,
    wipeFailure: null,
    lifecycleGeneration: 0,
    openSequence: 0,
    connectionContextKey: null,
    connectionAccount: null,
    pendingDatabaseCleanups: new Map(),
    openingContextKey: null,
    activeUserId: null,
    checkedUserId: null,
  };

  getActiveDatabaseAccount(): ActiveDatabaseAccount {
    return { userId: this.#state.activeUserId, generation: this.#state.lifecycleGeneration };
  }

  setActiveUserId(userId: string | null): void {
    if (this.#state.activeUserId !== userId) this.#state.lifecycleGeneration += 1;
    this.#state.activeUserId = userId;
  }

  getDatabase(
    context: DatabaseExecutionContext = FOREGROUND_CONTEXT,
  ): Promise<SerializedSqlDatabase> {
    return this.getDatabaseInternal(context, this.getActiveDatabaseAccount());
  }

  getDrizzleDatabase(
    context: DatabaseExecutionContext = FOREGROUND_CONTEXT,
  ): Promise<DrizzleDatabase> {
    return this.getDrizzleDatabaseInternal(context, this.getActiveDatabaseAccount());
  }

  runWithCurrentDatabase<T>(
    action: (db: SerializedSqlDatabase) => Promise<T>,
    context: DatabaseExecutionContext = FOREGROUND_CONTEXT,
  ): Promise<T> {
    return this.runWithCurrentDatabaseInternal(action, context, this.getActiveDatabaseAccount());
  }

  close(expectedAccount?: ActiveDatabaseAccount): Promise<DatabaseLifecycleCloseResult> {
    return this.closeDatabaseForLifecycleInternal(expectedAccount);
  }

  deleteLocalDatabase(context: DatabaseExecutionContext = FOREGROUND_CONTEXT): Promise<void> {
    return this.deleteLocalDatabaseInternal(context);
  }

  private isVerifiedForActiveUser(): boolean {
    return (
      this.#state.activeUserId !== null &&
      this.#state.checkedUserId === this.#state.activeUserId &&
      this.#state.connectionAccount !== null &&
      this.#state.connectionAccount.userId === this.#state.activeUserId &&
      this.#state.connectionAccount.generation === this.#state.lifecycleGeneration
    );
  }

  private currentDatabaseConnection(): DatabaseConnection | null {
    if (!this.#state.database && !this.#state.rawDatabase) return null;
    if (!this.#state.database || !this.#state.rawDatabase || !this.#state.connectionAccount) {
      throw new Error('Der lokale Datenbankzustand besitzt keine eindeutige Connection-Ownership.');
    }
    return {
      db: this.#state.database,
      raw: this.#state.rawDatabase,
      account: this.#state.connectionAccount,
    };
  }

  private clearCurrentConnection(raw: import('expo-sqlite').SQLiteDatabase): void {
    if (this.#state.rawDatabase !== raw) return;
    this.#state.rawDatabase = null;
    this.#state.database = null;
    this.#state.drizzleDatabase = null;
    this.#state.connectionContextKey = null;
    this.#state.connectionAccount = null;
    resetOffDumpAttachment();
  }

  private hasUnresolvedDatabaseCleanup(): boolean {
    for (const pending of this.#state.pendingDatabaseCleanups.values()) {
      if (pending.state === 'unresolved') return true;
    }
    return false;
  }

  private registerDatabaseHandle(
    raw: import('expo-sqlite').SQLiteDatabase,
    account: ActiveDatabaseAccount,
    openId: number,
  ): PendingDatabaseCleanup {
    const existing = this.#state.pendingDatabaseCleanups.get(raw);
    if (existing) {
      if (existing.openId !== openId || !sameAccount(existing.account, account)) {
        throw new Error('Ein SQLite-Handle besitzt bereits eine andere Lifecycle-Ownership.');
      }
      return existing;
    }

    const pending: PendingDatabaseCleanup = {
      raw,
      account: { ...account },
      openId,
      state: 'opening',
      close: () => raw.closeAsync(),
    };
    this.#state.pendingDatabaseCleanups.set(raw, pending);
    return pending;
  }

  private setDatabaseHandleCleanup(
    raw: import('expo-sqlite').SQLiteDatabase,
    close: () => Promise<void>,
    state?: PendingDatabaseCleanup['state'],
  ): void {
    const pending = this.#state.pendingDatabaseCleanups.get(raw);
    if (!pending) {
      throw new Error('Ein geöffneter SQLite-Handle besitzt keine Lifecycle-Ownership.');
    }
    pending.close = close;
    if (state) pending.state = state;
  }

  /** expo-sqlite meldet einen bereits geschlossenen Handle so. */
  private async closeRegisteredDatabaseHandle(
    raw: import('expo-sqlite').SQLiteDatabase,
  ): Promise<void> {
    const pending = this.#state.pendingDatabaseCleanups.get(raw);
    if (!pending) {
      try {
        await raw.closeAsync();
      } catch (error) {
        // Bereits geschlossen ist der Zielzustand: ein Handle, das ueber
        // recoverAfterCleanupFailure und die Deregistrierung doppelt geschlossen
        // wird, darf die eigentliche Ursache nicht verdecken (fam-i7yf).
        if (!isClosedResourceError(error)) throw error;
      }
      return;
    }

    try {
      await pending.close();
    } catch (error) {
      pending.state = 'unresolved';
      throw error;
    }
    if (this.#state.pendingDatabaseCleanups.get(raw) === pending)
      this.#state.pendingDatabaseCleanups.delete(raw);
  }

  private async closeOpeningDatabaseHandles(openId: number): Promise<unknown[]> {
    const errors: unknown[] = [];
    const openingHandles = [...this.#state.pendingDatabaseCleanups.values()].filter(
      (pending) => pending.openId === openId && pending.state === 'opening',
    );
    for (const pending of openingHandles) {
      try {
        await this.closeRegisteredDatabaseHandle(pending.raw);
      } catch (error) {
        errors.push(error);
      }
    }
    return errors;
  }

  private async closePendingDatabaseCleanups(
    expectedAccount?: ActiveDatabaseAccount,
  ): Promise<DatabaseLifecycleCloseResult | null> {
    const pending = [...this.#state.pendingDatabaseCleanups.values()];
    if (pending.length === 0) return null;

    if (expectedAccount) {
      const mismatch = pending.find((entry) => !sameAccount(entry.account, expectedAccount));
      if (mismatch) return { status: 'ownership-mismatch', account: mismatch.account };
    }

    const errors: unknown[] = [];
    for (const entry of pending) {
      try {
        await this.closeRegisteredDatabaseHandle(entry.raw);
      } catch (error) {
        errors.push(error);
      }
    }
    if (errors.length > 0) throw errors[0];
    return { status: 'closed', account: pending[0].account };
  }

  private assertLifecycle(
    generation: number,
    userId: string,
    context: DatabaseExecutionContext,
  ): void {
    assertDatabaseAdmission(context);
    if (this.hasUnresolvedDatabaseCleanup()) throw new Error(DATABASE_CLOSING_ERROR);
    if (
      generation !== this.#state.lifecycleGeneration ||
      this.#state.activeUserId !== userId ||
      this.#state.wipeInProgress !== null
    ) {
      throw new Error(DATABASE_ACCOUNT_CHANGED_ERROR);
    }
  }

  private async open(
    openId: number,
    context: DatabaseExecutionContext,
    generation: number,
    userId: string,
  ): Promise<DatabaseConnection> {
    const assertCurrent = () => this.assertLifecycle(generation, userId, context);
    assertCurrent();
    dbTrace('OPEN-START', { openId });
    const SQLite = loadSQLite();
    const directories = getDatabaseDirectories(SQLite);
    const databaseDirectory = directories.primary;
    const writerOwner = createDatabaseWriterOwner(context);
    const fileWriterOwner = isAppGroupDirectory(directories, databaseDirectory)
      ? writerOwner
      : undefined;

    assertCurrent();
    const key = await getOrCreateDatabaseEncryptionKey(writerOwner);
    assertCurrent();
    const openingAccount: ActiveDatabaseAccount = { userId, generation };
    const files = fileWriterOwner
      ? createExpoDatabaseFileOps(databaseDirectory, { writerOwner: fileWriterOwner })
      : createExpoDatabaseFileOps(databaseDirectory);
    const openPlaintext = async (fileName: string) => {
      assertCurrent();
      const opened = await SQLite.openDatabaseAsync(
        fileName,
        { useNewConnection: true },
        databaseDirectory,
      );
      this.registerDatabaseHandle(opened, openingAccount, openId);
      try {
        assertCurrent();
        return opened;
      } catch (error) {
        await this.closeRegisteredDatabaseHandle(opened);
        throw error;
      }
    };
    const openEncrypted = async (fileName: string, encryptionKey: string) => {
      assertCurrent();
      const opened = await SQLite.openDatabaseAsync(
        fileName,
        {
          useNewConnection: true,
        },
        databaseDirectory,
      );
      this.registerDatabaseHandle(opened, openingAccount, openId);
      try {
        assertCurrent();
        // Muss das allererste Statement nach openDatabaseAsync bleiben.
        dbTrace('KEY-START', { openId });
        try {
          await keyAndVerifyDatabase(opened, encryptionKey);
          dbTrace('KEY-OK', { openId });
        } catch (error) {
          dbTrace('KEY-FAIL', { error: errorMessage(error), openId });
          throw error;
        }
        assertCurrent();
        return opened;
      } catch (error) {
        await this.closeRegisteredDatabaseHandle(opened);
        throw error;
      }
    };

    let openedDatabase: import('expo-sqlite').SQLiteDatabase;
    try {
      openedDatabase = await openEncryptedDatabaseWithCutover(
        {
          files,
          mainFileName: DATABASE_FILE_NAMES.main,
          encryptedNextFileName: DATABASE_FILE_NAMES.encryptedNext,
          plaintextRecoveryFileName: DATABASE_FILE_NAMES.plaintextRecovery,
          openPlaintext,
          openEncrypted,
          closeDatabase: (database) => this.closeRegisteredDatabaseHandle(database),
          writerOwner,
          assertCurrent,
          retainUnresolvedSourceCleanup: (databaseToClose, close) => {
            this.registerDatabaseHandle(databaseToClose, openingAccount, openId);
            this.setDatabaseHandleCleanup(databaseToClose, close, 'unresolved');
          },
        },
        key,
      );
      this.registerDatabaseHandle(openedDatabase, openingAccount, openId);
      assertCurrent();
      dbTrace('OPEN-CONNECTION-OK', { openId });
    } catch (error) {
      const closeErrors = await this.closeOpeningDatabaseHandles(openId);
      dbTrace('OPEN-CONNECTION-FAIL', { error: errorMessage(error), openId });
      if (closeErrors.length > 0) {
        throw new Error('Die veraltete Datenbanköffnung konnte nicht geschlossen werden.', {
          cause: new AggregateError([error, ...closeErrors]),
        });
      }
      throw error;
    }
    const db = serializeDatabase(toDriver(openedDatabase), {
      writerOwner,
      signal: context.signal,
      recoverAfterCleanupFailure: async () => {
        try {
          await openedDatabase.closeAsync();
        } catch (error) {
          const pending = this.#state.pendingDatabaseCleanups.get(openedDatabase);
          if (pending) pending.state = 'unresolved';
          throw error;
        }
        this.#state.pendingDatabaseCleanups.delete(openedDatabase);
        this.clearCurrentConnection(openedDatabase);
      },
    });
    this.setDatabaseHandleCleanup(openedDatabase, () =>
      db.closeForLifecycle(() => openedDatabase.closeAsync()),
    );
    const runOwnedStartupStep = (step: string, operation: () => Promise<unknown>) =>
      runStartupStep(openId, step, async () => {
        assertCurrent();
        await operation();
        assertCurrent();
      });

    try {
      // Netz fuer Connections, die uns nicht gehoeren: die Devtools-Registrierung
      // von `expo-sqlite` im Dev-Build und WAL-Checkpoints. Die Zugriffe der App
      // selbst laufen serialisiert ueber eine Connection und kollidieren nicht mehr
      // (siehe `serialize.ts`) — dieser PRAGMA ersetzt das nicht. Er muss vor dem
      // WAL-Modus gesetzt werden, damit auch der erste potenziell sperrende
      // Schreibzugriff beim Öffnen warten kann. Wert 5000, weil die UI alle 3 s
      // pollt: kuerzer hiesse, mitten im normalen Takt aufzugeben.
      await runOwnedStartupStep('busy_timeout', () => db.execAsync('PRAGMA busy_timeout = 5000'));

      await runOwnedStartupStep('foreign_keys', () => ensureForeignKeys(db));

      // WAL muss ausserhalb jeder Transaktion gesetzt werden — innerhalb lehnt
      // SQLite den Moduswechsel ab. Deshalb hier, vor den Migrationen. Bei einer
      // bereits als WAL geöffneten Datei bleibt der lock-sensitive Wechsel aus.
      await runOwnedStartupStep('journal_mode_wal', () => ensureWalJournalMode(db));

      await runOwnedStartupStep('drizzle_migrations', () =>
        runLocalDrizzleMigrations(openedDatabase, db),
      );
      await runOwnedStartupStep('admission_final', async () => {
        assertDatabaseAdmission(context);
      });
      dbTrace('INIT-OK', { openId });
    } catch (error) {
      // Nie automatisch löschen: In der Datei kann eine nicht synchronisierte
      // Outbox liegen. Insbesondere ein falscher/verlorener Key darf keinen
      // destruktiven "Recovery"-Pfad auslösen.
      dbTrace('INIT-FAIL', { error: errorMessage(error), openId });
      debugWarn('[db] Initialisierung fehlgeschlagen; Datenbank bleibt erhalten:', error);
      try {
        await this.closeRegisteredDatabaseHandle(openedDatabase);
      } catch (closeError) {
        // Die Bereinigung nach einem Init-Fehler darf die eigentliche Ursache
        // nie ersetzen (fam-i7yf: der Init-Fehler ist die meldbare Ursache).
        debugWarn(
          '[db] Bereinigung nach fehlgeschlagener Initialisierung fehlgeschlagen:',
          closeError,
        );
      }
      throw error;
    }

    return { raw: openedDatabase, db, account: { userId, generation } };
  }

  private async openAndVerify(
    openId: number,
    generation: number,
    userId: string,
    context: DatabaseExecutionContext,
  ): Promise<SerializedSqlDatabase> {
    dbTrace('VERIFY-START', {
      hasCachedConnection: Boolean(this.#state.database && this.#state.rawDatabase),
      openId,
    });
    const requestedAccount = { userId, generation };
    let connection =
      this.currentDatabaseConnection() ?? (await this.open(openId, context, generation, userId));

    try {
      this.assertLifecycle(generation, userId, context);
      if (
        this.#state.checkedUserId !== userId ||
        !sameAccount(connection.account, requestedAccount)
      ) {
        const verified = await ensureDatabaseBelongsTo(
          connection.db,
          userId,
          async () => {
            await this.closeAndDeleteFile(connection, context);
            this.assertLifecycle(generation, userId, context);
            connection = await this.open(openId, context, generation, userId);
            this.assertLifecycle(generation, userId, context);
            return connection.db;
          },
          () => this.assertLifecycle(generation, userId, context),
        );
        connection = {
          ...connection,
          db: verified as SerializedSqlDatabase,
          account: requestedAccount,
        };
      }

      this.assertLifecycle(generation, userId, context);
      this.#state.rawDatabase = connection.raw;
      this.#state.database = connection.db;
      this.#state.connectionContextKey = contextKey(context);
      this.#state.connectionAccount = requestedAccount;
      this.#state.checkedUserId = userId;
      // Publication and registry release are synchronous, so the raw handle is
      // always owned by either pending cleanup or the active connection.
      this.#state.pendingDatabaseCleanups.delete(connection.raw);
      dbTrace('READY', { openId });
      return connection.db;
    } catch (error) {
      dbTrace('VERIFY-FAIL', { error: errorMessage(error), openId });
      // Eine noch nicht veröffentlichte Connection gehört ausschließlich diesem
      // fehlgeschlagenen Open-Lauf und darf nicht bis nach dem Wipe offen bleiben.
      if (connection.raw !== this.#state.rawDatabase) {
        try {
          await this.closeRegisteredDatabaseHandle(connection.raw);
        } catch (closeError) {
          throw new Error('Eine veraltete Datenbanköffnung konnte nicht geschlossen werden.', {
            cause: closeError,
          });
        }
      }
      throw error;
    }
  }

  private getDatabaseInternal(
    context: DatabaseExecutionContext = FOREGROUND_CONTEXT,
    requestedAccount: ActiveDatabaseAccount = this.getActiveDatabaseAccount(),
  ): Promise<SerializedSqlDatabase> {
    if (this.#state.activeUserId === null) {
      return Promise.reject(new Error(NO_ACTIVE_USER_ERROR));
    }
    if (!sameAccount(requestedAccount, this.getActiveDatabaseAccount())) {
      return Promise.reject(new Error(DATABASE_ACCOUNT_CHANGED_ERROR));
    }
    if (this.#state.wipeInProgress) {
      return Promise.reject(new Error('Die lokale Datenbank wird gerade gelöscht.'));
    }
    if (this.#state.wipeFailure !== null) {
      return Promise.reject(
        new Error(DATABASE_WIPE_INCOMPLETE_ERROR, {
          cause: this.#state.wipeFailure,
        }),
      );
    }
    if (this.hasUnresolvedDatabaseCleanup()) {
      return Promise.reject(new Error(DATABASE_CLOSING_ERROR));
    }

    try {
      assertDatabaseAdmission(context);
    } catch (error) {
      return Promise.reject(error);
    }

    const requestedContextKey = contextKey(context);
    if (this.#state.lifecycleClosing) {
      return this.#state.lifecycleClosing.then(() =>
        this.getDatabaseInternal(context, requestedAccount),
      );
    }
    if (this.#state.database && this.#state.connectionContextKey !== requestedContextKey) {
      return Promise.reject(new Error(DATABASE_CONTEXT_MISMATCH_ERROR));
    }
    if (this.#state.database && this.isVerifiedForActiveUser()) {
      return Promise.resolve(this.#state.database);
    }

    if (this.#state.opening) {
      if (
        this.#state.openingAccount &&
        !sameAccount(this.#state.openingAccount, requestedAccount)
      ) {
        return this.#state.opening
          .catch(() => undefined)
          .then(() => this.getDatabaseInternal(context, requestedAccount));
      }
      if (this.#state.openingContextKey !== requestedContextKey) {
        return Promise.reject(new Error(DATABASE_CONTEXT_MISMATCH_ERROR));
      }
      dbTrace('REQUEST-JOINED');
      return this.#state.opening;
    }

    this.#state.openSequence += 1;
    const openId = this.#state.openSequence;
    const generation = requestedAccount.generation;
    const userId = requestedAccount.userId;
    if (userId === null) return Promise.reject(new Error(NO_ACTIVE_USER_ERROR));
    this.#state.openingAccount = { ...requestedAccount };
    this.#state.openingContextKey = requestedContextKey;
    dbTrace('REQUEST-NEW', { generation, openId });
    const pending = measureOperation('db.open', async () => {
      try {
        return await this.openAndVerify(openId, generation, userId, context);
      } catch (error) {
        dbTrace('REQUEST-FAIL', { error: errorMessage(error), openId });
        throw error;
      }
    }).finally(() => {
      dbTrace('REQUEST-SETTLED', { openId });
      if (this.#state.opening === pending) {
        this.#state.opening = null;
        this.#state.openingAccount = null;
        this.#state.openingContextKey = null;
      }
    });
    this.#state.opening = pending;

    return this.#state.opening;
  }

  private async getDrizzleDatabaseInternal(
    context: DatabaseExecutionContext = FOREGROUND_CONTEXT,
    requestedAccount: ActiveDatabaseAccount = this.getActiveDatabaseAccount(),
  ): Promise<DrizzleDatabase> {
    const db = await this.getDatabaseInternal(context, requestedAccount);
    if (!sameAccount(requestedAccount, this.getActiveDatabaseAccount())) {
      throw new Error(DATABASE_ACCOUNT_CHANGED_ERROR);
    }
    this.#state.drizzleDatabase ??= createDrizzleDatabase(db);
    return this.#state.drizzleDatabase;
  }

  /**
   * Runs a retryable, lifecycle-reserved action against the current account.
   * An app-background close can begin between `getDatabase()` and the action's
   * own lifecycle reservation; wait for that close and retry only while the
   * same account generation remains active.
   */
  private async runWithCurrentDatabaseInternal<T>(
    action: (db: SerializedSqlDatabase) => Promise<T>,
    context: DatabaseExecutionContext = FOREGROUND_CONTEXT,
    requestedAccount: ActiveDatabaseAccount = this.getActiveDatabaseAccount(),
  ): Promise<T> {
    const userId = requestedAccount.userId;
    if (userId === null) throw new Error(NO_ACTIVE_USER_ERROR);
    const generation = requestedAccount.generation;

    while (true) {
      this.assertLifecycle(generation, userId, context);
      const db = await this.getDatabaseInternal(context, requestedAccount);
      this.assertLifecycle(generation, userId, context);

      try {
        return await action(db);
      } catch (error) {
        const closing = this.#state.lifecycleClosing;
        if (errorMessage(error) !== DATABASE_CLOSING_ERROR) throw error;
        if (closing) {
          await closing;
          continue;
        }

        // A very fast close can settle before this rejection is observed. Retry
        // only if getDatabase has replaced the closed connection successfully.
        this.assertLifecycle(generation, userId, context);
        const reopenedDb = await this.getDatabaseInternal(context, requestedAccount);
        this.assertLifecycle(generation, userId, context);
        if (reopenedDb === db) throw error;
      }
    }
  }

  /** Schließt die SQLite-Verbindung nach dem Leeren der serialisierten Query-Warteschlange. */
  private closeDatabaseForLifecycleInternal(
    expectedAccount?: ActiveDatabaseAccount,
  ): Promise<DatabaseLifecycleCloseResult> {
    if (this.#state.lifecycleClosing) {
      if (!expectedAccount) return this.#state.lifecycleClosing;
      return this.#state.lifecycleClosing.then(() =>
        this.closeDatabaseForLifecycleInternal(expectedAccount),
      );
    }

    const closing = (async (): Promise<DatabaseLifecycleCloseResult> => {
      if (this.#state.opening) {
        try {
          await this.#state.opening;
        } catch {
          // A failed open may have retained a raw handle because its own close
          // failed. Continue and inspect the retained connection directly.
        }
      }

      let pendingCleanupResult: DatabaseLifecycleCloseResult | null = null;
      if (this.#state.pendingDatabaseCleanups.size > 0) {
        try {
          pendingCleanupResult = await this.closePendingDatabaseCleanups(expectedAccount);
        } catch (error) {
          debugWarn('[db] Offener SQLite-Handle konnte nicht geschlossen werden:', error);
          throw error;
        }
        if (pendingCleanupResult?.status === 'ownership-mismatch') return pendingCleanupResult;
      }

      const connection = this.currentDatabaseConnection();
      if (!connection) return pendingCleanupResult ?? { status: 'not-open' };
      if (expectedAccount && !sameAccount(connection.account, expectedAccount)) {
        return { status: 'ownership-mismatch', account: connection.account };
      }

      try {
        await connection.db.closeForLifecycle(() => connection.raw.closeAsync());
        this.clearCurrentConnection(connection.raw);
        dbTrace('LIFECYCLE-CLOSED');
        return { status: 'closed', account: connection.account };
      } catch (error) {
        debugWarn('[db] Verbindung beim App-Wechsel konnte nicht geschlossen werden:', error);
        throw error;
      }
    })().finally(() => {
      if (this.#state.lifecycleClosing === closing) this.#state.lifecycleClosing = null;
    });
    this.#state.lifecycleClosing = closing;
    return closing;
  }

  private async closeAndDeleteFile(
    connection: DatabaseConnection | undefined,
    context: DatabaseExecutionContext,
  ): Promise<void> {
    assertDatabaseAdmission(context);
    this.#state.wipeFailure = new Error(DATABASE_WIPE_INCOMPLETE_ERROR);
    const SQLite = loadSQLite();
    const errors: unknown[] = [];
    const connectionToClose = connection ?? this.currentDatabaseConnection();

    if (connectionToClose) {
      const isPublishedConnection = connectionToClose.raw === this.#state.rawDatabase;
      if (
        !isPublishedConnection &&
        !this.#state.pendingDatabaseCleanups.has(connectionToClose.raw)
      ) {
        this.registerDatabaseHandle(
          connectionToClose.raw,
          connectionToClose.account,
          this.#state.openSequence,
        );
        this.setDatabaseHandleCleanup(connectionToClose.raw, () =>
          connectionToClose.db.closeForLifecycle(() => connectionToClose.raw.closeAsync()),
        );
      }

      try {
        if (this.#state.pendingDatabaseCleanups.has(connectionToClose.raw)) {
          await this.closeRegisteredDatabaseHandle(connectionToClose.raw);
        } else {
          await connectionToClose.db.closeForLifecycle(() => connectionToClose.raw.closeAsync());
        }
      } catch (error) {
        throw new Error('Die lokale Datenbank konnte nicht geschlossen werden.', {
          cause: error,
        });
      }
    }

    if (this.#state.pendingDatabaseCleanups.size > 0) {
      try {
        await this.closePendingDatabaseCleanups();
      } catch (error) {
        throw new Error('Die lokale Datenbank konnte nicht geschlossen werden.', {
          cause: error,
        });
      }
    }

    // Die geloeschte Datei nimmt jeden bisherigen `ATTACH ... AS off_dump` mit —
    // ohne diesen Reset wuerde `attachOffDump()` faelschlich "schon angehaengt"
    // gegen die naechste, frische Connection melden (siehe off-dump.ts).
    if (connectionToClose) this.clearCurrentConnection(connectionToClose.raw);
    else resetOffDumpAttachment();
    this.#state.checkedUserId = null;

    const filesToDelete = [
      DATABASE_FILE_NAMES.main,
      DATABASE_FILE_NAMES.encryptedNext,
      DATABASE_FILE_NAMES.plaintextRecovery,
      `${DATABASE_FILE_NAMES.main}-wal`,
      `${DATABASE_FILE_NAMES.main}-shm`,
      `${DATABASE_FILE_NAMES.main}-journal`,
      `${DATABASE_FILE_NAMES.encryptedNext}-wal`,
      `${DATABASE_FILE_NAMES.encryptedNext}-shm`,
      `${DATABASE_FILE_NAMES.encryptedNext}-journal`,
      `${DATABASE_FILE_NAMES.plaintextRecovery}-wal`,
      `${DATABASE_FILE_NAMES.plaintextRecovery}-shm`,
      `${DATABASE_FILE_NAMES.plaintextRecovery}-journal`,
    ];

    try {
      const directories = getDatabaseDirectories(SQLite);
      const directoriesToDelete = [
        ...new Set([directories.primary, directories.defaultDirectory, directories.appGroup]),
      ].filter((directory): directory is string => directory !== undefined);
      const writerOwner = createDatabaseWriterOwner(context);
      for (const directory of directoriesToDelete) {
        const files = isAppGroupDirectory(directories, directory)
          ? createExpoDatabaseFileOps(directory, { writerOwner })
          : createExpoDatabaseFileOps(directory);
        for (const fileName of filesToDelete) {
          try {
            await files.delete(fileName);
          } catch (error) {
            errors.push(error);
          }
        }

        const remainingFiles = filesToDelete.filter((fileName) => files.exists(fileName));
        if (remainingFiles.length > 0) {
          errors.push(
            new Error(
              `Sensitive Datenbankdateien konnten nicht gelöscht werden: ${remainingFiles.join(', ')}`,
            ),
          );
        }
      }
    } catch (error) {
      errors.push(error);
    }

    if (errors.length > 0) {
      const failure = new Error('Der lokale Datenbank-Wipe ist fehlgeschlagen.', {
        cause: errors[0],
      });
      this.#state.wipeFailure = failure;
      throw failure;
    }

    // Den Key nie vor den Dateien löschen. Sonst würde ein fehlgeschlagener Wipe
    // die verbliebene Datenbank nur unlesbar machen, aber nicht entfernen.
    try {
      await deleteDatabaseEncryptionKey(createDatabaseWriterOwner(context));
    } catch (error) {
      const failure = new Error('Der lokale Datenbank-Wipe ist fehlgeschlagen.', { cause: error });
      this.#state.wipeFailure = failure;
      throw failure;
    }
    this.#state.wipeFailure = null;
  }

  private deleteLocalDatabaseInternal(
    context: DatabaseExecutionContext = FOREGROUND_CONTEXT,
  ): Promise<void> {
    if (this.#state.wipeInProgress) return this.#state.wipeInProgress;
    try {
      assertDatabaseAdmission(context);
    } catch (error) {
      return Promise.reject(error);
    }

    // Synchronous barrier: Jeder bereits gestartete Open-Lauf wird stale, und
    // jeder neue Aufruf sieht `wipeInProgress`, bevor der erste await erreicht ist.
    this.#state.lifecycleGeneration += 1;
    this.#state.checkedUserId = null;
    const pendingOpening = this.#state.opening;
    const wipe = (async () => {
      if (pendingOpening) {
        try {
          await pendingOpening;
        } catch {
          // Ein durch die Generation absichtlich abgebrochener Open-Lauf ist hier
          // erwartbar. Der anschließende Datei-Check entscheidet über den Wipe.
        }
      }

      await this.closeAndDeleteFile(undefined, context);
      this.#state.checkedUserId = null;
      this.#state.wipeFailure = null;
    })().finally(() => {
      if (this.#state.wipeInProgress === wipe) this.#state.wipeInProgress = null;
    });

    this.#state.wipeInProgress = wipe;
    return wipe;
  }
}

const databaseConnectionManager = new DatabaseConnectionManager();
registerActiveAccountResolver(() => databaseConnectionManager.getActiveDatabaseAccount().userId);

export function getActiveDatabaseAccount(): ActiveDatabaseAccount {
  return databaseConnectionManager.getActiveDatabaseAccount();
}

export function setActiveUserId(userId: string | null): void {
  databaseConnectionManager.setActiveUserId(userId);
}

export function getDatabase(
  context: DatabaseExecutionContext = FOREGROUND_CONTEXT,
): Promise<SerializedSqlDatabase> {
  return databaseConnectionManager.getDatabase(context);
}

export function getDrizzleDatabase(
  context: DatabaseExecutionContext = FOREGROUND_CONTEXT,
): Promise<DrizzleDatabase> {
  return databaseConnectionManager.getDrizzleDatabase(context);
}

export function runWithCurrentDatabase<T>(
  action: (db: SerializedSqlDatabase) => Promise<T>,
  context: DatabaseExecutionContext = FOREGROUND_CONTEXT,
): Promise<T> {
  return databaseConnectionManager.runWithCurrentDatabase(action, context);
}

export function closeDatabaseForLifecycle(
  expectedAccount?: ActiveDatabaseAccount,
): Promise<DatabaseLifecycleCloseResult> {
  return databaseConnectionManager.close(expectedAccount);
}

export function deleteLocalDatabase(
  context: DatabaseExecutionContext = FOREGROUND_CONTEXT,
): Promise<void> {
  return databaseConnectionManager.deleteLocalDatabase(context);
}
