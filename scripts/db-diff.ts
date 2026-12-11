import { spawnSync } from 'node:child_process';
import {
  cpSync,
  mkdirSync,
  mkdtempSync,
  readdirSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from 'node:fs';
import { join, relative } from 'node:path';

const schemaRoot = 'supabase/schemas';
const migrationRoot = 'supabase/migrations';

function sqlFiles(directory: string): string[] {
  return readdirSync(directory, { withFileTypes: true }).flatMap((entry) => {
    const path = join(directory, entry.name);
    return entry.isDirectory()
      ? sqlFiles(path)
      : entry.isFile() && path.endsWith('.sql')
        ? [path]
        : [];
  });
}

export function idempotentDeclaredExtensions(
  migration: string,
  declaredExtensions: ReadonlySet<string>,
): string {
  return migration.replace(
    /^(\s*CREATE\s+EXTENSION\s+)(?!IF\s+NOT\s+EXISTS\b)("([^"]+)"|([\w$]+))/gimu,
    (
      statement,
      prefix: string,
      extension: string,
      quotedName: string | undefined,
      bareName: string | undefined,
    ) => {
      const extensionName = quotedName ?? bareName;
      if (!extensionName) return statement;
      const name = extensionName.toLowerCase();
      return declaredExtensions.has(name) ? `${prefix}IF NOT EXISTS ${extension}` : statement;
    },
  );
}

export function changedMigrationPaths(
  before: ReadonlyMap<string, string>,
  after: ReadonlyMap<string, string>,
): string[] {
  return [...new Set([...before.keys(), ...after.keys()])]
    .filter((path) => before.get(path) !== after.get(path))
    .sort();
}

function migrationSnapshot(directory: string): Map<string, string> {
  return new Map(
    sqlFiles(directory).map((path) => [relative(directory, path), readFileSync(path, 'utf8')]),
  );
}

function runDeclarativeDiffCheck(): void {
  const projectRoot = process.cwd();
  const temporaryRoot = join(projectRoot, 'build', 'tmp');
  mkdirSync(temporaryRoot, { recursive: true });
  const temporaryProjectRoot = mkdtempSync(join(temporaryRoot, 'db-diff-check.'));
  const temporarySupabaseRoot = join(temporaryProjectRoot, 'supabase');
  const temporaryMigrationRoot = join(temporarySupabaseRoot, 'migrations');

  try {
    mkdirSync(temporarySupabaseRoot, { recursive: true });
    const config = readFileSync('supabase/config.toml', 'utf8');
    const isolatedConfig = config.replace(
      /^project_id\s*=.*$/mu,
      `project_id = "codex-diff-check-${process.pid}"`,
    );
    if (isolatedConfig === config) throw new Error('supabase/config.toml is missing project_id.');
    writeFileSync(join(temporarySupabaseRoot, 'config.toml'), isolatedConfig);
    cpSync(schemaRoot, join(temporarySupabaseRoot, 'schemas'), { recursive: true });
    cpSync('supabase/templates', join(temporarySupabaseRoot, 'templates'), { recursive: true });
    cpSync(migrationRoot, temporaryMigrationRoot, { recursive: true });

    const before = migrationSnapshot(temporaryMigrationRoot);
    const diff = spawnSync(
      'supabase',
      ['--workdir', temporaryProjectRoot, 'db', 'schema', 'declarative', 'sync', '--no-apply'],
      {
        env: { ...process.env, SUPABASE_HOME: join(temporaryProjectRoot, 'supabase-home') },
        stdio: 'inherit',
      },
    );

    if (diff.error) throw diff.error;
    if (diff.status !== 0) {
      process.exitCode = diff.status ?? 1;
      return;
    }

    const changes = changedMigrationPaths(before, migrationSnapshot(temporaryMigrationRoot));
    if (changes.length > 0) {
      console.error(`Declarative schema drift generated migrations: ${changes.join(', ')}`);
      process.exitCode = 1;
      return;
    }

    console.log('Declarative schemas match migration state.');
  } finally {
    rmSync(temporaryProjectRoot, { recursive: true, force: true });
  }
}

const sourceExtensions = new Set(
  sqlFiles(schemaRoot).flatMap((path) =>
    Array.from(
      readFileSync(path, 'utf8').matchAll(
        /CREATE\s+EXTENSION\s+IF\s+NOT\s+EXISTS\s+(?:"([^"]+)"|([\w$]+))/gimu,
      ),
      (match) => (match[1] ?? match[2]).toLowerCase(),
    ),
  ),
);

export function runDeclarativeDiff(args = process.argv.slice(2)): void {
  if (args.includes('--check')) {
    if (args.length !== 1) throw new Error('--check cannot be combined with migration options.');
    runDeclarativeDiffCheck();
    return;
  }

  if (args.includes('--apply')) {
    throw new Error('db:diff only generates migrations. Apply changes with bun run db:reset.');
  }

  const diff = spawnSync(
    'supabase',
    ['db', 'schema', 'declarative', 'sync', ...args, '--no-apply'],
    { stdio: 'inherit' },
  );

  if (diff.error) throw diff.error;
  if (diff.status !== 0) process.exit(diff.status ?? 1);

  for (const path of sqlFiles(migrationRoot)) {
    const original = readFileSync(path, 'utf8');
    const normalized = idempotentDeclaredExtensions(original, sourceExtensions);
    if (normalized !== original) writeFileSync(path, normalized);
  }
}

if (import.meta.main) runDeclarativeDiff();
