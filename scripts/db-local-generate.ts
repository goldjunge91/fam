/**
 * Erzeugt die lokale Drizzle-Migration und macht neue CREATE TABLE/INDEX-
 * Statements idempotent (fam-i7yf).
 *
 * Geraete koennen Tabellen aus einer ersetzten, uncommitteten Generation
 * bereits besitzen: der Drizzle-Migrator filtert ausschliesslich ueber den
 * Migrationsordner-Namen, deshalb laufen ersetzte Generationen dort erneut.
 * `IF NOT EXISTS` haelt solche Laeufe datenerhaltend durch — die lokale
 * Drizzle-Schema-Datei bleibt die einzige Quelle der Wahrheit, und ein
 * echter Shape-Konflikt faellt danach beim ersten Zugriff sichtbar auf
 * statt beim Oeffnen der Datenbank.
 */
import { spawnSync } from 'node:child_process';
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const MIGRATION_ROOT = 'drizzle/local';

function makeStatementsIdempotent(sql: string): string {
  return sql
    .replace(/CREATE TABLE `/g, 'CREATE TABLE IF NOT EXISTS `')
    .replace(/CREATE UNIQUE INDEX `/g, 'CREATE UNIQUE INDEX IF NOT EXISTS `')
    .replace(/CREATE INDEX `/g, 'CREATE INDEX IF NOT EXISTS `');
}

function newestMigrationDir(): string | null {
  const dirs = readdirSync(MIGRATION_ROOT, { withFileTypes: true })
    .filter((entry) => entry.isDirectory() && entry.name.startsWith('20'))
    .map((entry) => entry.name)
    .sort();
  return dirs.length > 0 ? join(MIGRATION_ROOT, dirs[dirs.length - 1]) : null;
}

const generate = spawnSync('bunx', ['drizzle-kit', 'generate', '--config', 'drizzle.config.ts'], {
  stdio: 'inherit',
});
if (generate.status !== 0) {
  process.exit(generate.status ?? 1);
}

const dir = newestMigrationDir();
if (dir === null) {
  console.error('Kein Migrationsordner nach dem Generate gefunden.');
  process.exit(1);
}

const migrationPath = join(dir, 'migration.sql');
const sql = readFileSync(migrationPath, 'utf8');
const idempotent = makeStatementsIdempotent(sql);
if (idempotent !== sql) {
  writeFileSync(migrationPath, idempotent);
  console.log(`Idempotente Statements in ${migrationPath} gesetzt.`);
}
