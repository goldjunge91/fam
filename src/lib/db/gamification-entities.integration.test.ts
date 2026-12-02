import { GAMIFICATION_ENTITIES, metaOf } from '@/lib/db/entities';
import {
  applyLocalSchema,
  createTestDatabase,
  type TestDatabase,
} from '../../../test/node-sqlite-adapter';

/**
 * Prueft die registrierten Gamification-Spalten gegen das echte migrierte
 * Schema — dieselbe Beweisfuehrung wie `entities.integration.test.ts`, aber
 * exakt 1:1: Gamification-Tabellen besitzen keine generischen Sync-Spalten
 * (_dirty/technisches updated_at), ihre Listen enthalten jede fachliche
 * Zeit- und Revisions-Spalte vollstaendig.
 */

type ColumnInfo = { name: string };

async function columnNamesOf(db: TestDatabase, table: string): Promise<string[]> {
  const rows = await db.getAllAsync<ColumnInfo>(`PRAGMA table_info(${table})`);
  return rows.map((r) => r.name);
}

// food_entries ist registriert (Scope, Query-Keys), hat aber noch keinen
// lokalen Spiegel (fam-4w37, P-3) und steht damit nicht in
// GAMIFICATION_ENTITIES. Alles Registrierte ist gespiegelt.
const MIRRORED_GAMIFICATION_ENTITIES = [...GAMIFICATION_ENTITIES];

describe('Gamification-Entities gegen das echte migrierte Schema', () => {
  let db: TestDatabase;

  beforeEach(async () => {
    db = createTestDatabase();
    await applyLocalSchema(db);
  });

  afterEach(() => {
    db.close();
  });

  it.each(MIRRORED_GAMIFICATION_ENTITIES)(
    'jede registrierte Spalte von %s existiert 1:1 in der lokalen Tabelle',
    async (entity) => {
      const meta = metaOf(entity);
      const realColumns = await columnNamesOf(db, meta.table);

      expect(new Set(realColumns)).toEqual(new Set(meta.columns));
      expect(realColumns[0]).toBe('id');
    },
  );

  it('food_entries bleibt registriert, ihr lokaler Spiegel ist noch offen', async () => {
    const tables = await db.getAllAsync<{ name: string }>(
      "select name from sqlite_master where type = 'table'",
    );
    expect(tables.map(({ name }) => name)).not.toContain('food_entries');
    expect(metaOf('food_entries').scope).toBe('account');
  });
});
