import { Database } from 'bun:sqlite';
import { closeSync, existsSync, openSync, readSync } from 'node:fs';
import { resolve } from 'node:path';
import type { SqlParam } from '../../src/lib/db/types';
import { inspectShoppingHistory } from './audit';

// bun run scripts/shopping-history/audit-snapshot.ts <geschlossener lokaler SQLite-Abzug>
// Die Dateiprüfung akzeptiert keine aktive WAL-Datenbank. Verschlüsselte Bestände
// ausschließlich über inspectShoppingHistory am bereits geöffneten App-Handle prüfen.
async function inspectSnapshot(input: string) {
  const file = resolve(input);
  const header = Buffer.alloc(20);
  const fd = openSync(file, 'r');
  try {
    readSync(fd, header);
  } finally {
    closeSync(fd);
  }
  if (header.toString('ascii', 0, 16) !== 'SQLite format 3\0') {
    return { status: 'encrypted-or-invalid' };
  }
  if (
    header[18] !== 1 ||
    header[19] !== 1 ||
    ['-wal', '-shm', '-journal'].some((suffix) => existsSync(file + suffix))
  ) {
    return { status: 'snapshot-required' };
  }
  const db = new Database(file, { readonly: true });
  try {
    return await inspectShoppingHistory({
      async getFirstAsync<T>(sql: string, params: readonly SqlParam[] = []) {
        return db.query(sql).get(...params) as T | null;
      },
    });
  } finally {
    db.close();
  }
}

const result =
  process.argv.length === 3
    ? await inspectSnapshot(process.argv[2]).catch(() => ({ status: 'unreadable' }))
    : { status: 'missing-source' };
console.log(JSON.stringify({ ...result, allSourcesVerified: false }));
if (result.status !== 'local-only') process.exitCode = 1;
