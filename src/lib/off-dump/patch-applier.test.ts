import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import type { SqlDatabase } from '@/lib/db/types';
import { createTestDatabase, type TestDatabase } from '../../../test/node-sqlite-adapter';
import { applyPatch } from './patch-applier';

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

function seedOffDumpSchema(db: DatabaseSync, dataVersion: string, schemaVersion = 2) {
  const [codeColumn, ...restColumns] = PRODUCT_COLUMNS;
  db.exec(`
    create table products (${codeColumn} text primary key, ${restColumns.join(' text, ')} text);
    create table dump_meta (schema_version integer not null, data_version text not null, generated_at text not null, source_cursor text);
  `);
  db.prepare(
    'insert into dump_meta (schema_version, data_version, generated_at, source_cursor) values (?, ?, ?, null)',
  ).run(schemaVersion, dataVersion, dataVersion);
}

function insertProduct(db: DatabaseSync, code: string, name: string) {
  const placeholders = PRODUCT_COLUMNS.map(() => '?').join(', ');
  db.prepare(`insert into products (${PRODUCT_COLUMNS.join(', ')}) values (${placeholders})`).run(
    code,
    name,
    null,
    null,
    null,
    null,
    '[]',
    null,
    null,
    null,
    null,
    null,
    null,
    null,
    null,
  );
}

function seedPatchDb(
  db: DatabaseSync,
  params: {
    fromVersion: string;
    toVersion: string;
    schemaVersion?: number;
    upserts?: Array<{ code: string; name: string }>;
    deletes?: string[];
  },
) {
  const { fromVersion, toVersion, schemaVersion = 2, upserts = [], deletes = [] } = params;
  db.exec(`
    create table patch_meta (from_version text not null, to_version text not null, schema_version integer not null, generated_at text not null, upsert_count integer not null, delete_count integer not null);
    create table product_upserts (${PRODUCT_COLUMNS.join(' text, ')} text);
    create table product_deletes (code text primary key);
  `);
  db.prepare(
    'insert into patch_meta (from_version, to_version, schema_version, generated_at, upsert_count, delete_count) values (?, ?, ?, ?, ?, ?)',
  ).run(fromVersion, toVersion, schemaVersion, toVersion, upserts.length, deletes.length);

  const placeholders = PRODUCT_COLUMNS.map(() => '?').join(', ');
  for (const { code, name } of upserts) {
    db.prepare(
      `insert into product_upserts (${PRODUCT_COLUMNS.join(', ')}) values (${placeholders})`,
    ).run(code, name, null, null, null, null, '[]', null, null, null, null, null, null, null, null);
  }
  for (const code of deletes) {
    db.prepare('insert into product_deletes (code) values (?)').run(code);
  }
}

describe('applyPatch', () => {
  let dir: string;
  let offDumpPath: string;
  let db: TestDatabase;

  beforeEach(() => {
    dir = mkdtempSync(join(tmpdir(), 'fam-patch-applier-'));
    offDumpPath = join(dir, 'off-dump-v2.db');

    const raw = new DatabaseSync(offDumpPath);
    seedOffDumpSchema(raw, '2026-08-01T00:00:00.000Z');
    insertProduct(raw, '1', 'Apfel');
    insertProduct(raw, '2', 'Wein');
    raw.close();

    db = createTestDatabase();
    db.execAsync(`ATTACH DATABASE '${offDumpPath}' AS off_dump`);
  });

  afterEach(() => {
    db.close();
    rmSync(dir, { recursive: true, force: true });
  });

  async function readOffDumpProducts() {
    return db.getAllAsync<{ code: string; product_name: string }>(
      'select code, product_name from off_dump.products order by code',
    );
  }

  async function readDataVersion() {
    const row = await db.getFirstAsync<{ data_version: string }>(
      'select data_version from off_dump.dump_meta limit 1',
    );
    return row?.data_version;
  }

  it('wendet Upserts und Deletes transaktional an und aktualisiert data_version', async () => {
    const patchPath = join(dir, 'patch-1.db');
    const patchDb = new DatabaseSync(patchPath);
    seedPatchDb(patchDb, {
      fromVersion: '2026-08-01T00:00:00.000Z',
      toVersion: '2026-08-02T00:00:00.000Z',
      upserts: [
        { code: '1', name: 'Apfel Bio' }, // geaendert
        { code: '3', name: 'Käse' }, // neu
      ],
      deletes: ['2'], // Wein entfernt
    });
    patchDb.close();

    const result = await applyPatch(db, {
      patchDbPath: patchPath,
      expectedFromVersion: '2026-08-01T00:00:00.000Z',
      expectedSchemaVersion: 2,
      toVersion: '2026-08-02T00:00:00.000Z',
      attachmentMode: 'sqlite',
    });

    expect(result).toEqual({ ok: true });
    expect(await readOffDumpProducts()).toEqual([
      { code: '1', product_name: 'Apfel Bio' },
      { code: '3', product_name: 'Käse' },
    ]);
    expect(await readDataVersion()).toBe('2026-08-02T00:00:00.000Z');
  });

  it('bricht vor dem Attach ab, wenn die Patch-Phase bereits abgelaufen ist', async () => {
    const patchPath = join(dir, 'patch-aborted.db');
    const patchDb = new DatabaseSync(patchPath);
    seedPatchDb(patchDb, {
      fromVersion: '2026-08-01T00:00:00.000Z',
      toVersion: '2026-08-02T00:00:00.000Z',
    });
    patchDb.close();

    const controller = new AbortController();
    controller.abort();

    await expect(
      applyPatch(db, {
        patchDbPath: patchPath,
        expectedFromVersion: '2026-08-01T00:00:00.000Z',
        expectedSchemaVersion: 2,
        toVersion: '2026-08-02T00:00:00.000Z',
        attachmentMode: 'sqlite',
        signal: controller.signal,
      }),
    ).rejects.toMatchObject({ name: 'AbortError' });

    expect(await readOffDumpProducts()).toEqual([
      { code: '1', product_name: 'Apfel' },
      { code: '2', product_name: 'Wein' },
    ]);
  });

  it('detacht nach einer Abbruchmeldung auch dann über die gehaltene Cleanup-Ownership', async () => {
    const patchPath = join(dir, 'patch-aborted-after-attach.db');
    const patchDb = new DatabaseSync(patchPath);
    seedPatchDb(patchDb, {
      fromVersion: '2026-08-01T00:00:00.000Z',
      toVersion: '2026-08-02T00:00:00.000Z',
    });
    patchDb.close();

    const controller = new AbortController();
    type WriterScopedTestDatabase = TestDatabase & {
      withWriterLeaseAsync<T>(
        name: string,
        task: (scope: {
          db: SqlDatabase;
          cleanupExecAsync(source: string): Promise<void>;
        }) => Promise<T>,
        signal?: AbortSignal,
      ): Promise<T>;
    };
    let scopedDb: WriterScopedTestDatabase;
    scopedDb = {
      ...db,
      execAsync: async (source) => {
        await db.execAsync(source);
        if (source.startsWith('ATTACH DATABASE') && source.includes('off_patch')) {
          controller.abort('suspended');
        }
        if (source.startsWith('DETACH DATABASE off_patch')) {
          throw new Error('foreground admission closed');
        }
      },
      withWriterLeaseAsync: async (_name, task) =>
        task({
          db: scopedDb,
          cleanupExecAsync: (source) => db.execAsync(source),
        }),
    };

    await expect(
      applyPatch(scopedDb, {
        patchDbPath: patchPath,
        expectedFromVersion: '2026-08-01T00:00:00.000Z',
        expectedSchemaVersion: 2,
        toVersion: '2026-08-02T00:00:00.000Z',
        attachmentMode: 'sqlite',
        signal: controller.signal,
      }),
    ).rejects.toMatchObject({ name: 'AbortError' });

    await expect(
      db.execAsync(`ATTACH DATABASE '${patchPath}' AS off_patch`),
    ).resolves.toBeUndefined();
  });

  it('lehnt einen Patch mit falscher from_version ab, ohne etwas zu ändern', async () => {
    const patchPath = join(dir, 'patch-wrong-from.db');
    const patchDb = new DatabaseSync(patchPath);
    seedPatchDb(patchDb, {
      fromVersion: '2099-01-01T00:00:00.000Z', // stimmt nicht mit dem lokalen Stand ueberein
      toVersion: '2099-01-02T00:00:00.000Z',
      upserts: [{ code: '1', name: 'Sollte nicht ankommen' }],
    });
    patchDb.close();

    const result = await applyPatch(db, {
      patchDbPath: patchPath,
      expectedFromVersion: '2026-08-01T00:00:00.000Z',
      expectedSchemaVersion: 2,
      toVersion: '2099-01-02T00:00:00.000Z',
      attachmentMode: 'sqlite',
    });

    expect(result).toEqual({ ok: false, reason: 'from_version_mismatch' });
    expect(await readOffDumpProducts()).toEqual([
      { code: '1', product_name: 'Apfel' },
      { code: '2', product_name: 'Wein' },
    ]);
    expect(await readDataVersion()).toBe('2026-08-01T00:00:00.000Z');
  });

  it('lehnt einen Patch mit abweichender Schemaversion ab, ohne etwas zu ändern', async () => {
    const patchPath = join(dir, 'patch-wrong-schema.db');
    const patchDb = new DatabaseSync(patchPath);
    seedPatchDb(patchDb, {
      fromVersion: '2026-08-01T00:00:00.000Z',
      toVersion: '2026-08-02T00:00:00.000Z',
      schemaVersion: 1,
      upserts: [{ code: '1', name: 'Sollte nicht ankommen' }],
    });
    patchDb.close();

    const result = await applyPatch(db, {
      patchDbPath: patchPath,
      expectedFromVersion: '2026-08-01T00:00:00.000Z',
      expectedSchemaVersion: 2,
      toVersion: '2026-08-02T00:00:00.000Z',
      attachmentMode: 'sqlite',
    });

    expect(result).toEqual({ ok: false, reason: 'schema_mismatch' });
    expect(await readOffDumpProducts()).toEqual([
      { code: '1', product_name: 'Apfel' },
      { code: '2', product_name: 'Wein' },
    ]);
  });

  it('detacht die Patch-Datenbank in jedem Fall (Erfolg und Ablehnung)', async () => {
    const patchPath = join(dir, 'patch-detach.db');
    const patchDb = new DatabaseSync(patchPath);
    seedPatchDb(patchDb, {
      fromVersion: '2026-08-01T00:00:00.000Z',
      toVersion: '2026-08-02T00:00:00.000Z',
    });
    patchDb.close();

    await applyPatch(db, {
      patchDbPath: patchPath,
      expectedFromVersion: '2026-08-01T00:00:00.000Z',
      expectedSchemaVersion: 2,
      toVersion: '2026-08-02T00:00:00.000Z',
      attachmentMode: 'sqlite',
    });

    // Ein erneutes Attachen unter demselben Namen scheitert, wenn es noch haengt.
    await expect(
      db.execAsync(`ATTACH DATABASE '${patchPath}' AS off_patch`),
    ).resolves.toBeUndefined();
  });

  it('rollt bei einem Fehler mitten in der Transaktion vollständig zurück (alter Dump bleibt aktiv)', async () => {
    const patchPath = join(dir, 'patch-broken.db');
    const patchDb = new DatabaseSync(patchPath);
    // Absichtlich KAPUTT: product_upserts hat eine Spalte weniger als
    // PRODUCT_COLUMNS — die INSERT...SELECT-Spaltenzahl passt nicht mehr
    // zusammen, das schlaegt eindeutig fehl (anders als eine fehlende Spalte
    // in einer WHERE-IN-Subquery: SQLite interpretiert einen dort nicht
    // gefundenen Spaltennamen als korrelierten Verweis auf die aeussere
    // Tabelle statt zu werfen — kein verlaesslicher Fehlerausloeser).
    const brokenColumns = PRODUCT_COLUMNS.slice(0, -1);
    patchDb.exec(`
      create table patch_meta (from_version text not null, to_version text not null, schema_version integer not null, generated_at text not null, upsert_count integer not null, delete_count integer not null);
      create table product_upserts (${brokenColumns.join(' text, ')} text);
      create table product_deletes (code text primary key);
    `);
    patchDb
      .prepare(
        'insert into patch_meta (from_version, to_version, schema_version, generated_at, upsert_count, delete_count) values (?, ?, ?, ?, ?, ?)',
      )
      .run(
        '2026-08-01T00:00:00.000Z',
        '2026-08-02T00:00:00.000Z',
        2,
        '2026-08-02T00:00:00.000Z',
        1,
        0,
      );
    const placeholders = brokenColumns.map(() => '?').join(', ');
    patchDb
      .prepare(`insert into product_upserts (${brokenColumns.join(', ')}) values (${placeholders})`)
      .run(
        '1',
        'Sollte zurueckgerollt werden',
        null,
        null,
        null,
        null,
        '[]',
        null,
        null,
        null,
        null,
        null,
        null,
        null,
      );
    patchDb.close();

    await expect(
      applyPatch(db, {
        patchDbPath: patchPath,
        expectedFromVersion: '2026-08-01T00:00:00.000Z',
        expectedSchemaVersion: 2,
        toVersion: '2026-08-02T00:00:00.000Z',
        attachmentMode: 'sqlite',
      }),
    ).rejects.toThrow();

    // Rollback: weder der Upsert noch die data_version-Aenderung sind haengengeblieben.
    expect(await readOffDumpProducts()).toEqual([
      { code: '1', product_name: 'Apfel' },
      { code: '2', product_name: 'Wein' },
    ]);
    expect(await readDataVersion()).toBe('2026-08-01T00:00:00.000Z');
  });

  it('wendet einen grossen Patch in kurzen Chunks an und setzt data_version erst am Ende', async () => {
    const patchPath = join(dir, 'patch-chunked.db');
    const patchDb = new DatabaseSync(patchPath);
    seedPatchDb(patchDb, {
      fromVersion: '2026-08-01T00:00:00.000Z',
      toVersion: '2026-08-02T00:00:00.000Z',
      upserts: [
        { code: '1', name: 'Apfel Bio' },
        { code: '3', name: 'Käse' },
        { code: '4', name: 'Brot' },
        { code: '5', name: 'Milch' },
      ],
      deletes: ['2'],
    });
    patchDb.close();

    let transactionCount = 0;
    const countingDb: TestDatabase = {
      ...db,
      withExclusiveTransactionAsync: (
        task: (txn: SqlDatabase) => Promise<void>,
        options?: { signal?: AbortSignal },
      ) => {
        transactionCount += 1;
        return db.withExclusiveTransactionAsync(task, options);
      },
    };

    const result = await applyPatch(countingDb, {
      patchDbPath: patchPath,
      expectedFromVersion: '2026-08-01T00:00:00.000Z',
      expectedSchemaVersion: 2,
      toVersion: '2026-08-02T00:00:00.000Z',
      attachmentMode: 'sqlite',
      chunkSize: 2,
    });

    expect(result).toEqual({ ok: true });
    expect(await readOffDumpProducts()).toEqual([
      { code: '1', product_name: 'Apfel Bio' },
      { code: '3', product_name: 'Käse' },
      { code: '4', product_name: 'Brot' },
      { code: '5', product_name: 'Milch' },
    ]);
    expect(await readDataVersion()).toBe('2026-08-02T00:00:00.000Z');
    // 2 Upsert-Chunks + 1 Delete-Chunk + 1 Versionsmarke — niemals eine einzige
    // lange Transaktion, die fam-v2.db ueber den ganzen Patch sperrt.
    expect(transactionCount).toBe(4);
  });

  it('laesst bei Abbruch nach einem Chunk die alte data_version und setzt idempotent fort', async () => {
    const patchPath = join(dir, 'patch-chunk-abort.db');
    const patchDb = new DatabaseSync(patchPath);
    seedPatchDb(patchDb, {
      fromVersion: '2026-08-01T00:00:00.000Z',
      toVersion: '2026-08-02T00:00:00.000Z',
      upserts: [
        { code: '3', name: 'Käse' },
        { code: '4', name: 'Brot' },
        { code: '5', name: 'Milch' },
      ],
    });
    patchDb.close();

    const controller = new AbortController();
    let committedChunks = 0;
    const abortingDb: TestDatabase = {
      ...db,
      withExclusiveTransactionAsync: (
        task: (txn: SqlDatabase) => Promise<void>,
        options?: { signal?: AbortSignal },
      ) =>
        db.withExclusiveTransactionAsync(async (txn) => {
          await task(txn);
          committedChunks += 1;
          if (committedChunks === 1) controller.abort('suspended');
        }, options),
    };

    await expect(
      applyPatch(abortingDb, {
        patchDbPath: patchPath,
        expectedFromVersion: '2026-08-01T00:00:00.000Z',
        expectedSchemaVersion: 2,
        toVersion: '2026-08-02T00:00:00.000Z',
        attachmentMode: 'sqlite',
        chunkSize: 1,
        signal: controller.signal,
      }),
    ).rejects.toMatchObject({ name: 'AbortError' });

    // Chunk 1 ('3') ist committed, der Rest fehlt; die Versionsmarke bleibt alt
    // und loest beim naechsten Check den Baseline-/Retry-Pfad aus.
    expect(await readOffDumpProducts()).toEqual([
      { code: '1', product_name: 'Apfel' },
      { code: '2', product_name: 'Wein' },
      { code: '3', product_name: 'Käse' },
    ]);
    expect(await readDataVersion()).toBe('2026-08-01T00:00:00.000Z');

    // Erneuter Anlauf ohne Abbruch: Upserts sind idempotent, der Patch wird vollständig.
    const retry = await applyPatch(db, {
      patchDbPath: patchPath,
      expectedFromVersion: '2026-08-01T00:00:00.000Z',
      expectedSchemaVersion: 2,
      toVersion: '2026-08-02T00:00:00.000Z',
      attachmentMode: 'sqlite',
      chunkSize: 1,
    });
    expect(retry).toEqual({ ok: true });
    expect(await readOffDumpProducts()).toEqual([
      { code: '1', product_name: 'Apfel' },
      { code: '2', product_name: 'Wein' },
      { code: '3', product_name: 'Käse' },
      { code: '4', product_name: 'Brot' },
      { code: '5', product_name: 'Milch' },
    ]);
    expect(await readDataVersion()).toBe('2026-08-02T00:00:00.000Z');
  });
});
