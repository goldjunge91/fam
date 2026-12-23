import { QueryClient, QueryObserver } from '@tanstack/react-query';
import {
  purgeLostHouseholdContent,
  removeLostHouseholdQueries,
} from '@/lib/sync/household-access-cleanup';
import { applyLocalSchema, createTestDatabase } from '../../../test/node-sqlite-adapter';

describe('lokale Daten nach Haushaltsrechteverlust', () => {
  it('entfernt Cache-Daten des verlorenen Haushalts beim nächsten Render', () => {
    const queryClient = new QueryClient();
    try {
      queryClient.setQueryData(['recipes', 'hh-a'], ['verlorenes Rezept']);
      queryClient.setQueryData(['inventory', { householdId: 'hh-a' }], ['verlorener Vorrat']);
      queryClient.setQueryData(['recipes', 'hh-b'], ['erhaltenes Rezept']);
      const queryKey = ['households', 'by-user', 'user-a'];
      queryClient.setQueryData(queryKey, [{ id: 'hh-a' }, { id: 'hh-b' }]);
      const observer = new QueryObserver(queryClient, { queryKey, enabled: false });
      const unsubscribe = observer.subscribe(jest.fn());
      queryClient.setQueryData(['RecipeCover', 'hh-a/r.jpg'], 'cover');
      queryClient.setQueryData(['RecipeStepImage', 'hh-a/s/i.jpg'], 'step');
      queryClient.setQueryData(['RecipeCover', 'hh-ab/r.jpg'], 'other');
      queryClient.setQueryData(['recipe-detail', 'recipe-a'], 'verlorenes Rezept');
      queryClient.setQueryData(['meal-plan-entries', 'plan-a'], ['verlorener Plan']);
      queryClient.setQueryData(['assistant-recipe-cover-path', 'recipe-a'], 'verlorenes Bild');
      queryClient.setQueryData(
        ['product_usage', 'all', 'fridge', 'user-a'],
        ['verlorenes Produkt'],
      );

      removeLostHouseholdQueries(queryClient, ['hh-a']);

      expect(queryClient.getQueryData(['recipes', 'hh-a'])).toBeUndefined();
      expect(queryClient.getQueryData(['inventory', { householdId: 'hh-a' }])).toBeUndefined();
      expect(queryClient.getQueryData(['recipes', 'hh-b'])).toEqual(['erhaltenes Rezept']);
      expect(observer.getCurrentResult().data).toEqual([{ id: 'hh-b' }]);
      expect(queryClient.getQueryData(['RecipeCover', 'hh-a/r.jpg'])).toBeUndefined();
      expect(queryClient.getQueryData(['RecipeStepImage', 'hh-a/s/i.jpg'])).toBeUndefined();
      expect(queryClient.getQueryData(['RecipeCover', 'hh-ab/r.jpg'])).toBe('other');
      removeLostHouseholdQueries(queryClient, ['hh-b']);
      expect(observer.getCurrentResult().data).toEqual([]);
      unsubscribe();
      expect(queryClient.getQueryData(['recipe-detail', 'recipe-a'])).toBeUndefined();
      expect(queryClient.getQueryData(['meal-plan-entries', 'plan-a'])).toBeUndefined();
      expect(queryClient.getQueryData(['assistant-recipe-cover-path', 'recipe-a'])).toBeUndefined();
      expect(
        queryClient.getQueryData(['product_usage', 'all', 'fridge', 'user-a']),
      ).toBeUndefined();
    } finally {
      queryClient.clear();
    }
  });
  it('entfernt nur den verlorenen Haushalt samt Inhalt, Outbox und Cursor', async () => {
    const db = createTestDatabase();
    try {
      await applyLocalSchema(db);
      for (const [id, name] of [
        ['hh-a', 'Erster Haushalt'],
        ['hh-b', 'Zweiter Haushalt'],
      ]) {
        await db.runAsync('insert into households (id, name, updated_at) values (?, ?, ?)', [
          id,
          name,
          Date.now(),
        ]);
        await db.runAsync(
          'insert into storage_locations (id, household_id, name, kind, updated_at) values (?, ?, ?, ?, ?)',
          [`location-${id}`, id, `Schrank ${id}`, 'pantry', Date.now()],
        );
        await db.runAsync(
          'insert into applied_assistant_shopping_proposals (user_id, household_id, proposal_key, applied_at) values (?, ?, ?, ?)',
          ['user-a', id, `proposal-${id}`, Date.now()],
        );
        await db.runAsync(
          "insert into sync_state (entity, scope) values ('storage_locations', ?)",
          [`household:${id}`],
        );
        await db.runAsync(
          "insert into outbox (entity, entity_id, op, payload, created_at) values ('storage_locations', ?, 'insert', ?, ?)",
          [
            `location-${id}`,
            JSON.stringify({ household_id: id, name: `Schrank ${id}` }),
            Date.now(),
          ],
        );
        await db.runAsync(
          "insert into outbox (entity, entity_id, op, payload, created_at) values ('storage_locations', ?, 'update', ?, ?)",
          [`location-${id}`, JSON.stringify({ name: `Neuer Schrank ${id}` }), Date.now()],
        );
        await db.runAsync(
          "insert into outbox_history (outbox_id, entity, entity_id, op, payload, created_at, updated_at) values (?, 'storage_locations', ?, 'update', ?, ?, ?)",
          [
            11,
            `location-${id}`,
            JSON.stringify({ name: `Alter Schrank ${id}` }),
            Date.now(),
            Date.now(),
          ],
        );
      }

      for (const [id, householdId, feature] of [
        ['diary-a', 'hh-a', 'diary'],
        ['fridge-a', 'hh-a', 'fridge'],
        ['fridge-b', 'hh-b', 'fridge'],
      ]) {
        await db.runAsync(
          'insert into product_usage (id, user_id, household_id, feature, name, used_at) values (?, ?, ?, ?, ?, ?)',
          [id, 'user-a', householdId, feature, 'Milch', new Date().toISOString()],
        );
      }

      await purgeLostHouseholdContent(db, ['hh-a']);

      expect(await db.getAllAsync<{ id: string }>('select id from households')).toEqual([
        { id: 'hh-b' },
      ]);
      expect(
        await db.getAllAsync<{ household_id: string }>(
          'select household_id from storage_locations',
        ),
      ).toEqual([{ household_id: 'hh-b' }]);
      expect(
        await db.getAllAsync<{ household_id: string }>(
          'select household_id from applied_assistant_shopping_proposals',
        ),
      ).toEqual([{ household_id: 'hh-b' }]);
      expect(
        await db.getAllAsync<{ scope: string }>('select scope from sync_state where entity = ?', [
          'storage_locations',
        ]),
      ).toEqual([{ scope: 'household:hh-b' }]);
      expect(await db.getAllAsync<{ entity_id: string }>('select entity_id from outbox')).toEqual([
        { entity_id: 'location-hh-b' },
        { entity_id: 'location-hh-b' },
      ]);
      expect(
        await db.getAllAsync<{ entity_id: string }>('select entity_id from outbox_history'),
      ).toEqual([{ entity_id: 'location-hh-b' }]);
      expect(
        await db.getAllAsync<{ id: string }>('select id from product_usage order by id'),
      ).toEqual([{ id: 'diary-a' }, { id: 'fridge-b' }]);
    } finally {
      db.close();
    }
  });
});
