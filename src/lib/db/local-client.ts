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
  lifecycleClosing: Promise<DatabaseLifecycleCloseResult> | null;
  wipeInProgress: Promise<void> | null;
  lifecycleGeneration: number;
  openSequence: number;
  connectionContextKey: string | null;
  connectionAccount: ActiveDatabaseAccount | null;
  pendingDatabaseCleanups: Map<import('expo-sqlite').SQLiteDatabase, PendingDatabaseCleanup>;
  openingContextKey: string | null;
  activeUserId: string | null;
  checkedUserId: string | null;
};

class DatabaseConnectionManager {
  readonly state: DatabaseConnectionManagerState = {
    rawDatabase: null,
    database: null,
    drizzleDatabase: null,
    opening: null,
    lifecycleClosing: null,
    wipeInProgress: null,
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
    return { userId: this.state.activeUserId, generation: this.state.lifecycleGeneration };
  }

  setActiveUserId(userId: string | null): void {
    if (this.state.activeUserId !== userId) this.state.lifecycleGeneration += 1;
    this.state.activeUserId = userId;
  }

  open(
    openId: number,
    generation: number,
    userId: string,
    context: DatabaseExecutionContext,
  ): Promise<SerializedSqlDatabase> {
    return openAndVerify(openId, generation, userId, context);
  }

  getDatabase(
    context: DatabaseExecutionContext = FOREGROUND_CONTEXT,
  ): Promise<SerializedSqlDatabase> {
    return getDatabaseInternal(context);
  }

  getDrizzleDatabase(
    context: DatabaseExecutionContext = FOREGROUND_CONTEXT,
  ): Promise<DrizzleDatabase> {
    return getDrizzleDatabaseInternal(context);
  }

  runWithCurrentDatabase<T>(
    action: (db: SerializedSqlDatabase) => Promise<T>,
    context: DatabaseExecutionContext = FOREGROUND_CONTEXT,
  ): Promise<T> {
    return runWithCurrentDatabaseInternal(action, context);
  }

  close(expectedAccount?: ActiveDatabaseAccount): Promise<DatabaseLifecycleCloseResult> {
    return closeDatabaseForLifecycleInternal(expectedAccount);
  }

  deleteLocalDatabase(context: DatabaseExecutionContext = FOREGROUND_CONTEXT): Promise<void> {
    return deleteLocalDatabaseInternal(context);
  }
}

function createDatabaseConnectionManager(): DatabaseConnectionManager {
  return new DatabaseConnectionManager();
}

const databaseConnectionManager = createDatabaseConnectionManager();
const managerState = databaseConnectionManager.state;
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

function isVerifiedForActiveUser(): boolean {
  return (
    managerState.activeUserId !== null &&
    managerState.checkedUserId === managerState.activeUserId &&
    managerState.connectionAccount !== null &&
    managerState.connectionAccount.userId === managerState.activeUserId &&
    managerState.connectionAccount.generation === managerState.lifecycleGeneration
  );
}

function sameAccount(left: ActiveDatabaseAccount, right: ActiveDatabaseAccount): boolean {
  return left.userId === right.userId && left.generation === right.generation;
}

function currentDatabaseConnection(): DatabaseConnection | null {
  if (!managerState.database && !managerState.rawDatabase) return null;
  if (!managerState.database || !managerState.rawDatabase || !managerState.connectionAccount) {
    throw new Error('Der lokale Datenbankzustand besitzt keine eindeutige Connection-Ownership.');
  }
  return {
    db: managerState.database,
    raw: managerState.rawDatabase,
    account: managerState.connectionAccount,
  };
}

function clearCurrentConnection(raw: import('expo-sqlite').SQLiteDatabase): void {
  if (managerState.rawDatabase !== raw) return;
  managerState.rawDatabase = null;
  managerState.database = null;
  managerState.drizzleDatabase = null;
  managerState.connectionContextKey = null;
  managerState.connectionAccount = null;
  resetOffDumpAttachment();
}

function hasUnresolvedDatabaseCleanup(): boolean {
  for (const pending of managerState.pendingDatabaseCleanups.values()) {
    if (pending.state === 'unresolved') return true;
  }
  return false;
}

function registerDatabaseHandle(
  raw: import('expo-sqlite').SQLiteDatabase,
  account: ActiveDatabaseAccount,
  openId: number,
): PendingDatabaseCleanup {
  const existing = managerState.pendingDatabaseCleanups.get(raw);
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
  managerState.pendingDatabaseCleanups.set(raw, pending);
  return pending;
}

function setDatabaseHandleCleanup(
  raw: import('expo-sqlite').SQLiteDatabase,
  close: () => Promise<void>,
  state?: PendingDatabaseCleanup['state'],
): void {
  const pending = managerState.pendingDatabaseCleanups.get(raw);
  if (!pending) {
    throw new Error('Ein geöffneter SQLite-Handle besitzt keine Lifecycle-Ownership.');
  }
  pending.close = close;
  if (state) pending.state = state;
}

/** expo-sqlite meldet einen bereits geschlossenen Handle so. */
function isClosedResourceError(error: unknown): boolean {
  return (
    typeof error === 'object' &&
    error !== null &&
    (((error as { code?: unknown }).code as string) === 'ERR_ACCESS_CLOSED_RESOURCE' ||
      errorMessage(error).includes('closed resource'))
  );
}

async function closeRegisteredDatabaseHandle(
  raw: import('expo-sqlite').SQLiteDatabase,
): Promise<void> {
  const pending = managerState.pendingDatabaseCleanups.get(raw);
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
  if (managerState.pendingDatabaseCleanups.get(raw) === pending)
    managerState.pendingDatabaseCleanups.delete(raw);
}

async function closeOpeningDatabaseHandles(openId: number): Promise<unknown[]> {
  const errors: unknown[] = [];
  const openingHandles = [...managerState.pendingDatabaseCleanups.values()].filter(
    (pending) => pending.openId === openId && pending.state === 'opening',
  );
  for (const pending of openingHandles) {
    try {
      await closeRegisteredDatabaseHandle(pending.raw);
    } catch (error) {
      errors.push(error);
    }
  }
  return errors;
}

async function closePendingDatabaseCleanups(
  expectedAccount?: ActiveDatabaseAccount,
): Promise<DatabaseLifecycleCloseResult | null> {
  const pending = [...managerState.pendingDatabaseCleanups.values()];
  if (pending.length === 0) return null;

  if (expectedAccount) {
    const mismatch = pending.find((entry) => !sameAccount(entry.account, expectedAccount));
    if (mismatch) return { status: 'ownership-mismatch', account: mismatch.account };
  }

  const errors: unknown[] = [];
  for (const entry of pending) {
    try {
      await closeRegisteredDatabaseHandle(entry.raw);
    } catch (error) {
      errors.push(error);
    }
  }
  if (errors.length > 0) throw errors[0];
  return { status: 'closed', account: pending[0].account };
}

function assertLifecycle(
  generation: number,
  userId: string,
  context: DatabaseExecutionContext,
): void {
  assertDatabaseAdmission(context);
  if (hasUnresolvedDatabaseCleanup()) throw new Error(DATABASE_CLOSING_ERROR);
  if (
    generation !== managerState.lifecycleGeneration ||
    managerState.activeUserId !== userId ||
    managerState.wipeInProgress !== null
  ) {
    throw new Error('Der Datenbankzugriff wurde durch einen Accountwechsel abgebrochen.');
  }
}

async function open(
  openId: number,
  context: DatabaseExecutionContext,
  generation: number,
  userId: string,
): Promise<DatabaseConnection> {
  const assertCurrent = () => assertLifecycle(generation, userId, context);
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
    registerDatabaseHandle(opened, openingAccount, openId);
    try {
      assertCurrent();
      return opened;
    } catch (error) {
      await closeRegisteredDatabaseHandle(opened);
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
    registerDatabaseHandle(opened, openingAccount, openId);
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
      await closeRegisteredDatabaseHandle(opened);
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
        closeDatabase: closeRegisteredDatabaseHandle,
        writerOwner,
        assertCurrent,
        retainUnresolvedSourceCleanup: (databaseToClose, close) => {
          registerDatabaseHandle(databaseToClose, openingAccount, openId);
          setDatabaseHandleCleanup(databaseToClose, close, 'unresolved');
        },
      },
      key,
    );
    registerDatabaseHandle(openedDatabase, openingAccount, openId);
    assertCurrent();
    dbTrace('OPEN-CONNECTION-OK', { openId });
  } catch (error) {
    const closeErrors = await closeOpeningDatabaseHandles(openId);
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
        const pending = managerState.pendingDatabaseCleanups.get(openedDatabase);
        if (pending) pending.state = 'unresolved';
        throw error;
      }
      managerState.pendingDatabaseCleanups.delete(openedDatabase);
      clearCurrentConnection(openedDatabase);
    },
  });
  setDatabaseHandleCleanup(openedDatabase, () =>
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
      await closeRegisteredDatabaseHandle(openedDatabase);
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

async function openAndVerify(
  openId: number,
  generation: number,
  userId: string,
  context: DatabaseExecutionContext,
): Promise<SerializedSqlDatabase> {
  dbTrace('VERIFY-START', {
    hasCachedConnection: Boolean(managerState.database && managerState.rawDatabase),
    openId,
  });
  const requestedAccount = { userId, generation };
  let connection = currentDatabaseConnection() ?? (await open(openId, context, generation, userId));

  try {
    assertLifecycle(generation, userId, context);
    if (
      managerState.checkedUserId !== userId ||
      !sameAccount(connection.account, requestedAccount)
    ) {
      const verified = await ensureDatabaseBelongsTo(
        connection.db,
        userId,
        async () => {
          await closeAndDeleteFile(connection, context);
          assertLifecycle(generation, userId, context);
          connection = await open(openId, context, generation, userId);
          assertLifecycle(generation, userId, context);
          return connection.db;
        },
        () => assertLifecycle(generation, userId, context),
      );
      connection = {
        ...connection,
        db: verified as SerializedSqlDatabase,
        account: requestedAccount,
      };
    }

    assertLifecycle(generation, userId, context);
    managerState.rawDatabase = connection.raw;
    managerState.database = connection.db;
    managerState.connectionContextKey = contextKey(context);
    managerState.connectionAccount = requestedAccount;
    managerState.checkedUserId = userId;
    // Publication and registry release are synchronous, so the raw handle is
    // always owned by either pending cleanup or the active connection.
    managerState.pendingDatabaseCleanups.delete(connection.raw);
    dbTrace('READY', { openId });
    return connection.db;
  } catch (error) {
    dbTrace('VERIFY-FAIL', { error: errorMessage(error), openId });
    // Eine noch nicht veröffentlichte Connection gehört ausschließlich diesem
    // fehlgeschlagenen Open-Lauf und darf nicht bis nach dem Wipe offen bleiben.
    if (connection.raw !== managerState.rawDatabase) {
      try {
        await closeRegisteredDatabaseHandle(connection.raw);
      } catch (closeError) {
        throw new Error('Eine veraltete Datenbanköffnung konnte nicht geschlossen werden.', {
          cause: closeError,
        });
      }
    }
    throw error;
  }
}

function getDatabaseInternal(
  context: DatabaseExecutionContext = FOREGROUND_CONTEXT,
): Promise<SerializedSqlDatabase> {
  if (managerState.activeUserId === null) {
    return Promise.reject(new Error(NO_ACTIVE_USER_ERROR));
  }
  if (managerState.wipeInProgress) {
    return Promise.reject(new Error('Die lokale Datenbank wird gerade gelöscht.'));
  }
  if (hasUnresolvedDatabaseCleanup()) {
    return Promise.reject(new Error(DATABASE_CLOSING_ERROR));
  }

  try {
    assertDatabaseAdmission(context);
  } catch (error) {
    return Promise.reject(error);
  }

  const requestedContextKey = contextKey(context);
  if (managerState.lifecycleClosing) {
    return managerState.lifecycleClosing.then(() => getDatabase(context));
  }
  if (managerState.database && isVerifiedForActiveUser()) {
    if (managerState.connectionContextKey !== requestedContextKey) {
      return Promise.reject(new Error(DATABASE_CONTEXT_MISMATCH_ERROR));
    }
    return Promise.resolve(managerState.database);
  }

  if (managerState.opening) {
    if (managerState.openingContextKey !== requestedContextKey) {
      return Promise.reject(new Error(DATABASE_CONTEXT_MISMATCH_ERROR));
    }
    dbTrace('REQUEST-JOINED');
    return managerState.opening;
  }

  managerState.openSequence += 1;
  const openId = managerState.openSequence;
  const generation = managerState.lifecycleGeneration;
  const userId = managerState.activeUserId;
  managerState.openingContextKey = requestedContextKey;
  dbTrace('REQUEST-NEW', { generation, openId });
  const pending = measureOperation('db.open', async () => {
    try {
      return await databaseConnectionManager.open(openId, generation, userId, context);
    } catch (error) {
      dbTrace('REQUEST-FAIL', { error: errorMessage(error), openId });
      throw error;
    }
  }).finally(() => {
    dbTrace('REQUEST-SETTLED', { openId });
    if (managerState.opening === pending) {
      managerState.opening = null;
      managerState.openingContextKey = null;
    }
  });
  managerState.opening = pending;

  return managerState.opening;
}

async function getDrizzleDatabaseInternal(
  context: DatabaseExecutionContext = FOREGROUND_CONTEXT,
): Promise<DrizzleDatabase> {
  const db = await getDatabase(context);
  managerState.drizzleDatabase ??= createDrizzleDatabase(db);
  return managerState.drizzleDatabase;
}

/**
 * Runs a retryable, lifecycle-reserved action against the current account.
 * An app-background close can begin between `getDatabase()` and the action's
 * own lifecycle reservation; wait for that close and retry only while the
 * same account generation remains active.
 */
async function runWithCurrentDatabaseInternal<T>(
  action: (db: SerializedSqlDatabase) => Promise<T>,
  context: DatabaseExecutionContext = FOREGROUND_CONTEXT,
): Promise<T> {
  const userId = managerState.activeUserId;
  if (userId === null) throw new Error(NO_ACTIVE_USER_ERROR);
  const generation = managerState.lifecycleGeneration;

  while (true) {
    assertLifecycle(generation, userId, context);
    const db = await getDatabase(context);
    assertLifecycle(generation, userId, context);

    try {
      return await action(db);
    } catch (error) {
      const closing = managerState.lifecycleClosing;
      if (errorMessage(error) !== DATABASE_CLOSING_ERROR) throw error;
      if (closing) {
        await closing;
        continue;
      }

      // A very fast close can settle before this rejection is observed. Retry
      // only if getDatabase has replaced the closed connection successfully.
      assertLifecycle(generation, userId, context);
      const reopenedDb = await getDatabase(context);
      assertLifecycle(generation, userId, context);
      if (reopenedDb === db) throw error;
    }
  }
}

/** Schließt die SQLite-Verbindung nach dem Leeren der serialisierten Query-Warteschlange. */
function closeDatabaseForLifecycleInternal(
  expectedAccount?: ActiveDatabaseAccount,
): Promise<DatabaseLifecycleCloseResult> {
  if (managerState.lifecycleClosing) {
    if (!expectedAccount) return managerState.lifecycleClosing;
    return managerState.lifecycleClosing.then(() => closeDatabaseForLifecycle(expectedAccount));
  }

  const closing = (async (): Promise<DatabaseLifecycleCloseResult> => {
    if (managerState.opening) {
      try {
        await managerState.opening;
      } catch {
        // A failed open may have retained a raw handle because its own close
        // failed. Continue and inspect the retained connection directly.
      }
    }

    let pendingCleanupResult: DatabaseLifecycleCloseResult | null = null;
    if (managerState.pendingDatabaseCleanups.size > 0) {
      try {
        pendingCleanupResult = await closePendingDatabaseCleanups(expectedAccount);
      } catch (error) {
        debugWarn('[db] Offener SQLite-Handle konnte nicht geschlossen werden:', error);
        throw error;
      }
      if (pendingCleanupResult?.status === 'ownership-mismatch') return pendingCleanupResult;
    }

    const connection = currentDatabaseConnection();
    if (!connection) return pendingCleanupResult ?? { status: 'not-open' };
    if (expectedAccount && !sameAccount(connection.account, expectedAccount)) {
      return { status: 'ownership-mismatch', account: connection.account };
    }

    try {
      await connection.db.closeForLifecycle(() => connection.raw.closeAsync());
      clearCurrentConnection(connection.raw);
      dbTrace('LIFECYCLE-CLOSED');
      return { status: 'closed', account: connection.account };
    } catch (error) {
      debugWarn('[db] Verbindung beim App-Wechsel konnte nicht geschlossen werden:', error);
      throw error;
    }
  })().finally(() => {
    if (managerState.lifecycleClosing === closing) managerState.lifecycleClosing = null;
  });
  managerState.lifecycleClosing = closing;
  return closing;
}

async function closeAndDeleteFile(
  connection: DatabaseConnection | undefined,
  context: DatabaseExecutionContext,
): Promise<void> {
  assertDatabaseAdmission(context);
  const SQLite = loadSQLite();
  const errors: unknown[] = [];
  const connectionToClose = connection ?? currentDatabaseConnection();

  if (connectionToClose) {
    const isPublishedConnection = connectionToClose.raw === managerState.rawDatabase;
    if (
      !isPublishedConnection &&
      !managerState.pendingDatabaseCleanups.has(connectionToClose.raw)
    ) {
      registerDatabaseHandle(
        connectionToClose.raw,
        connectionToClose.account,
        managerState.openSequence,
      );
      setDatabaseHandleCleanup(connectionToClose.raw, () =>
        connectionToClose.db.closeForLifecycle(() => connectionToClose.raw.closeAsync()),
      );
    }

    try {
      if (managerState.pendingDatabaseCleanups.has(connectionToClose.raw)) {
        await closeRegisteredDatabaseHandle(connectionToClose.raw);
      } else {
        await connectionToClose.db.closeForLifecycle(() => connectionToClose.raw.closeAsync());
      }
    } catch (error) {
      throw new Error('Die lokale Datenbank konnte nicht geschlossen werden.', {
        cause: error,
      });
    }
  }

  if (managerState.pendingDatabaseCleanups.size > 0) {
    try {
      await closePendingDatabaseCleanups();
    } catch (error) {
      throw new Error('Die lokale Datenbank konnte nicht geschlossen werden.', {
        cause: error,
      });
    }
  }

  // Die geloeschte Datei nimmt jeden bisherigen `ATTACH ... AS off_dump` mit —
  // ohne diesen Reset wuerde `attachOffDump()` faelschlich "schon angehaengt"
  // gegen die naechste, frische Connection melden (siehe off-dump.ts).
  if (connectionToClose) clearCurrentConnection(connectionToClose.raw);
  else resetOffDumpAttachment();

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
    throw new Error('Der lokale Datenbank-Wipe ist fehlgeschlagen.', {
      cause: errors[0],
    });
  }

  // Den Key nie vor den Dateien löschen. Sonst würde ein fehlgeschlagener Wipe
  // die verbliebene Datenbank nur unlesbar machen, aber nicht entfernen.
  await deleteDatabaseEncryptionKey(createDatabaseWriterOwner(context));
}

function deleteLocalDatabaseInternal(
  context: DatabaseExecutionContext = FOREGROUND_CONTEXT,
): Promise<void> {
  if (managerState.wipeInProgress) return managerState.wipeInProgress;

  // Synchronous barrier: Jeder bereits gestartete Open-Lauf wird stale, und
  // jeder neue Aufruf sieht `wipeInProgress`, bevor der erste await erreicht ist.
  managerState.lifecycleGeneration += 1;
  const pendingOpening = managerState.opening;
  const wipe = (async () => {
    if (pendingOpening) {
      try {
        await pendingOpening;
      } catch {
        // Ein durch die Generation absichtlich abgebrochener Open-Lauf ist hier
        // erwartbar. Der anschließende Datei-Check entscheidet über den Wipe.
      }
    }

    await closeAndDeleteFile(undefined, context);
    managerState.checkedUserId = null;
  })().finally(() => {
    if (managerState.wipeInProgress === wipe) managerState.wipeInProgress = null;
  });

  managerState.wipeInProgress = wipe;
  return wipe;
}
