import { changedMigrationPaths, idempotentDeclaredExtensions } from '../../scripts/db-diff';

describe('declarative migration extension normalization', () => {
  it('preserves source idempotence for generated extension statements', () => {
    const migration = 'CREATE EXTENSION "pg_net" SCHEMA "extensions";';

    expect(idempotentDeclaredExtensions(migration, new Set(['pg_net']))).toBe(
      'CREATE EXTENSION IF NOT EXISTS "pg_net" SCHEMA "extensions";',
    );
  });

  it('leaves extension statements alone when the schema source does not declare idempotence', () => {
    const migration = 'CREATE EXTENSION "pg_net" SCHEMA "extensions";';

    expect(idempotentDeclaredExtensions(migration, new Set())).toBe(migration);
  });
});

describe('declarative migration check', () => {
  it('reports files generated or changed by the isolated sync', () => {
    const before = new Map([
      ['001_initial.sql', 'create table one;'],
      ['002_history.sql', 'create table two;'],
    ]);
    const after = new Map([
      ['001_initial.sql', 'create table one;'],
      ['002_history.sql', 'create table two;'],
      ['003_drift.sql', 'alter table one;'],
    ]);

    expect(changedMigrationPaths(before, after)).toEqual(['003_drift.sql']);
  });

  it('returns no changes when declarative schemas match migration history', () => {
    const snapshot = new Map([['001_initial.sql', 'create table one;']]);

    expect(changedMigrationPaths(snapshot, new Map(snapshot))).toEqual([]);
  });
});
