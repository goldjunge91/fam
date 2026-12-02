import { isSerializedSqlDatabase } from '@/lib/db/serialize';
import type { SqlDatabase } from '@/lib/db/types';
import { throwIfOffDumpAborted } from './file-ops';
import { attachPlaintextDatabase, type PlaintextAttachmentMode } from './plaintext-attachment';

const PRODUCT_COLUMNS = [
  'code',
  'product_name',
  'brand',
  'quantity',
  'stores',
  'nutriscore',
  'categories_tags',
  'off_last_modified_at',
  'energy_kcal',
  'fat',
  'saturated_fat',
  'carbohydrates',
  'sugars',
  'proteins',
  'salt',
] as const;

export type ApplyPatchResult =
  | { ok: true }
  | { ok: false; reason: 'from_version_mismatch' | 'schema_mismatch' };

type CleanupExec = (source: string) => Promise<void>;

/**
 * Chunk-Groesse der Patch-Anwendung. Ein einzelner Patch kann hunderttausende
 * Produktzeilen tragen: als eine Transaktion hielte BEGIN IMMEDIATE den
 * Schreib-Lock auf fam-v2.db ueber zig Sekunden, und der Sync-Pull scheitert
 * in dem Fenster mit "database is locked" (busy_timeout plus Retry-Budget).
 * Kurze Chunk-Transaktionen lassen den Sync dazwischen einschieben.
 */
const DEFAULT_PATCH_CHUNK_SIZE = 5000;

/** Liest das chunkEnd-Cursor-Ende: die hoechste code der naechsten Chunk-Scheibe. */
async function readChunkEnd(
  db: SqlDatabase,
  table: 'product_upserts' | 'product_deletes',
  lastCode: string,
  chunkSize: number,
): Promise<string | null> {
  const cursor = await db.getFirstAsync<{ code: string | null }>(
    `select max(code) as code from (select code from off_patch.${table} where code > ? order by code limit ?)`,
    [lastCode, chunkSize],
  );
  return cursor?.code ?? null;
}

/**
 * Upserts in begrenzten Chunks. Die Cursor-Lesung braucht keinen Schreib-Lock;
 * nur die kurze Insert-Transaktion haelt ihn. Bricht der Patch mittendrin ab,
 * bleibt die alte data_version stehen: der naechste Update-Check erkennt die
 * Differenz und faellt auf die atomare Baseline-Installation zurueck.
 * Upserts sind idempotent, ein erneuter Anlauf ist sicher.
 */
async function applyUpsertChunks(
  db: SqlDatabase,
  updateSet: string,
  chunkSize: number,
  signal?: AbortSignal,
): Promise<void> {
  let lastCode = '';
  for (;;) {
    throwIfOffDumpAborted(signal);
    const chunkEnd = await readChunkEnd(db, 'product_upserts', lastCode, chunkSize);
    if (chunkEnd === null) return;
    // Das WHERE verhindert die SQLite-Mehrdeutigkeit bei INSERT ... SELECT ... ON CONFLICT.
    await db.withExclusiveTransactionAsync(
      async (txn) => {
        throwIfOffDumpAborted(signal);
        await txn.runAsync(
          `insert into off_dump.products (${PRODUCT_COLUMNS.join(', ')})
           select ${PRODUCT_COLUMNS.join(', ')} from off_patch.product_upserts
           where code > ? and code <= ?
           on conflict(code) do update set ${updateSet}`,
          [lastCode, chunkEnd],
        );
      },
      { signal },
    );
    lastCode = chunkEnd;
  }
}

/** Deletes in begrenzten Chunks — derselbe Lock- und Fallback-Vertrag wie applyUpsertChunks. */
async function applyDeleteChunks(
  db: SqlDatabase,
  chunkSize: number,
  signal?: AbortSignal,
): Promise<void> {
  let lastCode = '';
  for (;;) {
    throwIfOffDumpAborted(signal);
    const chunkEnd = await readChunkEnd(db, 'product_deletes', lastCode, chunkSize);
    if (chunkEnd === null) return;
    await db.withExclusiveTransactionAsync(
      async (txn) => {
        throwIfOffDumpAborted(signal);
        await txn.runAsync(
          `delete from off_dump.products
           where code in (
             select code from off_patch.product_deletes where code > ? and code <= ?
           )`,
          [lastCode, chunkEnd],
        );
      },
      { signal },
    );
    lastCode = chunkEnd;
  }
}

async function applyPatchInWriterScope(
  db: SqlDatabase,
  cleanupExecAsync: CleanupExec,
  params: {
    patchDbPath: string;
    expectedFromVersion: string;
    expectedSchemaVersion: number;
    toVersion: string;
    attachmentMode: PlaintextAttachmentMode;
    chunkSize?: number;
    signal?: AbortSignal;
  },
): Promise<ApplyPatchResult> {
  const {
    patchDbPath,
    expectedFromVersion,
    expectedSchemaVersion,
    toVersion,
    attachmentMode,
    chunkSize = DEFAULT_PATCH_CHUNK_SIZE,
    signal,
  } = params;

  throwIfOffDumpAborted(signal);
  let attached = false;
  let primaryError: unknown;
  let cleanupError: unknown;
  let result: ApplyPatchResult = { ok: false, reason: 'schema_mismatch' };
  try {
    await attachPlaintextDatabase(db, patchDbPath, 'off_patch', attachmentMode);
    attached = true;
    throwIfOffDumpAborted(signal);

    const meta = await db.getFirstAsync<{ from_version: string; schema_version: number }>(
      'select from_version, schema_version from off_patch.patch_meta limit 1',
    );
    throwIfOffDumpAborted(signal);

    if (!meta || meta.schema_version !== expectedSchemaVersion) {
      result = { ok: false, reason: 'schema_mismatch' };
    } else if (meta.from_version !== expectedFromVersion) {
      result = { ok: false, reason: 'from_version_mismatch' };
    } else {
      const updateSet = PRODUCT_COLUMNS.filter((col) => col !== 'code')
        .map((col) => `${col} = excluded.${col}`)
        .join(', ');

      throwIfOffDumpAborted(signal);
      await applyUpsertChunks(db, updateSet, chunkSize, signal);
      await applyDeleteChunks(db, chunkSize, signal);
      // Die Versionsmarke wandert erst nach dem letzten Chunk: ein Abbruch
      // davor laesst den alten Stand sichtbar und loest den Baseline-Fallback aus.
      await db.withExclusiveTransactionAsync(
        async (txn) => {
          await txn.runAsync('update off_dump.dump_meta set data_version = ?', [toVersion]);
        },
        { signal },
      );

      throwIfOffDumpAborted(signal);
      result = { ok: true };
    }
  } catch (error) {
    primaryError = error;
    throw error;
  } finally {
    if (attached) {
      try {
        // This is cleanup for the alias acquired above. It deliberately uses
        // the held scope and never requests a new foreground writer lease.
        await cleanupExecAsync('DETACH DATABASE off_patch');
      } catch (error) {
        cleanupError = error;
      }
    }
  }

  if (primaryError === undefined && cleanupError !== undefined) throw cleanupError;
  return result;
}

export async function applyPatch(
  db: SqlDatabase,
  params: {
    patchDbPath: string;
    expectedFromVersion: string;
    expectedSchemaVersion: number;
    toVersion: string;
    attachmentMode: PlaintextAttachmentMode;
    /** Test- und Abstimmungs-Knopf; Produktion nutzt DEFAULT_PATCH_CHUNK_SIZE. */
    chunkSize?: number;
    signal?: AbortSignal;
  },
): Promise<ApplyPatchResult> {
  if (isSerializedSqlDatabase(db)) {
    return db.withWriterLeaseAsync(
      'off.patch',
      ({ db: scopedDb, cleanupExecAsync }) =>
        applyPatchInWriterScope(scopedDb, cleanupExecAsync, params),
      params.signal,
    );
  }

  return applyPatchInWriterScope(db, (source) => db.execAsync(source), params);
}
