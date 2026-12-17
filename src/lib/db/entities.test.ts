import {
  ALL_ENTITIES,
  ENTITIES,
  hasServerTombstone,
  metaOf,
  PUSH_ONLY_ENTITIES,
} from '@/lib/db/entities';
import type { Entity, EntityScope } from '@/lib/db/types';

describe('entities', () => {
  it('kennt alle synchronisierten Spiegeltabellen inklusive Kategoriepraeferenzen', () => {
    expect(ALL_ENTITIES).toEqual([
      'storage_locations',
      'stores',
      'purchase_receipts',
      'purchase_receipt_items',
      // transactions vor fridge_items: Empfangsbeweis fuer die
      // Reconciliation offener Mengenoperationen (fam-onu).
      'transactions',
      'fridge_items',
      'shopping_list_items',
      'shopping_history',
      'restock_feedback',
      'shopping_category_preferences',
      'products',
      'recipes',
      'recipe_components',
      'recipe_component_items',
      'recipe_steps',
      'recipe_step_images',
      'recipe_step_ingredients',
      'meal_plans',
      'meal_plan_entries',
      'favorite_brochure_stores',
      'medication_logs',
      'symptom_logs',
    ]);
  });

  // `households` ist bewusst nicht in ALL_ENTITIES (siehe Kommentar dort) und
  // taucht deshalb in der Schleife unten nie auf — steht in `expected` trotzdem
  // mit drin, damit die Aussage "products UND households sind global" an einer
  // Stelle sichtbar ist (die eigentliche Zusicherung dafuer steckt im Test
  // weiter unten). Gamification-Erwartungen liegen compile-zeitvollstaendig in
  // `gamification-entities.test.ts`; hier bleiben nur die Legacy-Pull-Entities.
  it('hasServerTombstone ist nur bei products und households false', () => {
    const expected: Partial<Record<Entity, boolean>> = {
      storage_locations: true,
      stores: true,
      purchase_receipts: true,
      purchase_receipt_items: true,
      fridge_items: true,
      transactions: false,
      shopping_list_items: true,
      shopping_history: false,
      restock_feedback: false,
      shopping_category_preferences: true,
      shopping_category_feedback_events: false,
      products: false,
      households: false,
      recipes: true,
      recipe_components: true,
      recipe_component_items: true,
      recipe_steps: true,
      recipe_step_ingredients: true,
      recipe_step_images: true,
      meal_plans: true,
      meal_plan_entries: true,
      favorite_brochure_stores: true,
      medication_logs: true,
      symptom_logs: true,
    };

    for (const entity of ALL_ENTITIES) {
      expect(hasServerTombstone(entity)).toBe(expected[entity]);
    }
  });

  it('scope ist nur bei products und households global', () => {
    const expected: Partial<Record<Entity, EntityScope>> = {
      storage_locations: 'household',
      stores: 'household',
      purchase_receipts: 'household',
      purchase_receipt_items: 'household',
      fridge_items: 'household',
      transactions: 'household',
      shopping_list_items: 'household',
      shopping_history: 'household',
      restock_feedback: 'household',
      shopping_category_preferences: 'household',
      shopping_category_feedback_events: 'household',
      products: 'global',
      households: 'global',
      recipes: 'household',
      recipe_components: 'household',
      recipe_component_items: 'household',
      recipe_steps: 'household',
      recipe_step_ingredients: 'household',
      recipe_step_images: 'household',
      meal_plans: 'household',
      meal_plan_entries: 'household',
      favorite_brochure_stores: 'account',
      medication_logs: 'account',
      symptom_logs: 'account',
    };

    for (const entity of ALL_ENTITIES) {
      expect(ENTITIES[entity].scope).toBe(expected[entity]);
    }
  });

  it('metaOf liefert dieselbe Instanz wie ENTITIES[entity]', () => {
    for (const entity of ALL_ENTITIES) {
      expect(metaOf(entity)).toBe(ENTITIES[entity]);
    }
  });

  it('jede Spaltenliste beginnt mit id und enthaelt keine Sync-Spalten', () => {
    for (const entity of ALL_ENTITIES) {
      const { columns } = metaOf(entity);
      expect(columns[0]).toBe('id');
      expect(columns).not.toContain('updated_at');
      expect(columns).not.toContain('deleted_at');
      expect(columns).not.toContain('_dirty');
    }
  });

  it('household-skalierte Entitaeten fuehren household_id in den Spalten', () => {
    for (const entity of ALL_ENTITIES) {
      const meta = metaOf(entity);
      if (meta.scope === 'household') {
        expect(meta.columns).toContain('household_id');
      } else {
        expect(meta.columns).not.toContain('household_id');
      }
    }
  });

  it('synchronisiert das Zutatenmapping als JSONB-Objekt der Rezeptposition', () => {
    expect(ENTITIES.recipe_component_items.columns).toContain('ingredient_mapping');
    expect(ENTITIES.recipe_component_items.jsonObjectColumns).toEqual(['ingredient_mapping']);
    expect(ENTITIES.recipe_component_items.columns).toEqual(
      expect.arrayContaining([
        'source_text',
        'ingredient_source_type',
        'ingredient_source_id',
        'ingredient_source_url',
        'ingredient_source_version',
        'ingredient_source_license',
      ]),
    );
    expect(ENTITIES.recipe_component_items.scope).toBe('household');
  });

  it('synchronisiert rohe importierte Rezeptwerte ohne Einheitennormalisierung', () => {
    expect(ENTITIES.recipe_component_items.normalizeQuantityUnits).toBeUndefined();
    expect(ENTITIES.recipe_component_items.columns).toEqual(
      expect.arrayContaining(['grams', 'quantity', 'unit', 'source_text']),
    );
  });

  // 'households' ist bewusst NICHT in ALL_ENTITIES (siehe Kommentar dort) —
  // deshalb hier ein eigener, expliziter Test statt eines it.each-Eintrags.
  it('households ist wie products global (kein household_id, kein Tombstone)', () => {
    expect(hasServerTombstone('households')).toBe(false);
    expect(ENTITIES.households.scope).toBe('global');
    expect(ENTITIES.households.columns[0]).toBe('id');
    expect(ENTITIES.households.columns).not.toContain('household_id');
    expect(ENTITIES.households.columns).not.toContain('updated_at');
    expect(ENTITIES.households.columns).not.toContain('deleted_at');
    expect(ENTITIES.households.columns).not.toContain('_dirty');
    expect(ENTITIES.households.columns).toEqual(
      expect.arrayContaining([
        'plus_active',
        'plus_expires_at',
        'plus_updated_at',
        'ai_active',
        'ai_expires_at',
        'ai_updated_at',
        'ai_subscriber_id',
      ]),
    );
    expect(ENTITIES.households.columns).not.toEqual(
      expect.arrayContaining(['premium_active', 'premium_expires_at', 'premium_updated_at']),
    );
  });

  it('Feedback und private Evidence sind push-only und bleiben aus dem Pull-Entity-Set heraus', () => {
    expect(PUSH_ONLY_ENTITIES).toEqual([
      'shopping_category_feedback_events',
      'gamification_private_evidence',
    ]);
    expect(ALL_ENTITIES).not.toContain('shopping_category_feedback_events');
    expect(ENTITIES.shopping_category_feedback_events.pushOnly).toBe(true);
    expect(ENTITIES.shopping_category_feedback_events.columns[0]).toBe('event_id');
    expect(ALL_ENTITIES).not.toContain('gamification_private_evidence');
    expect(ENTITIES.gamification_private_evidence.pushOnly).toBe(true);
    expect(ENTITIES.gamification_private_evidence.columns[0]).toBe('id');
  });

  it('registriert Receipts und Positionen mit Household-Scope, Tombstones und Schema-Spalten', () => {
    const expected = {
      purchase_receipts: [
        'id',
        'household_id',
        'store_id',
        'purchase_date',
        'currency',
        'total_cents',
        'processing_status',
        'created_by',
        'confirmed_by',
        'confirmed_at',
        'created_at',
      ],
      purchase_receipt_items: [
        'id',
        'receipt_id',
        'household_id',
        'position',
        'name',
        'product_id',
        'category_id',
        'quantity',
        'unit',
        'package_size',
        'package_size_unit',
        'line_total_cents',
        'review_status',
        'created_at',
      ],
    } as const;

    for (const [entity, columns] of Object.entries(expected)) {
      const meta = Object.values(ENTITIES).find((candidate) => candidate.entity === entity);

      expect(meta).toBeDefined();
      expect(meta?.hasServerTombstone).toBe(true);
      expect(meta?.scope).toBe('household');
      expect(meta?.columns).toEqual(columns);
      expect(ALL_ENTITIES).toContain(entity);
    }
  });

  it('hält receipt_assets aus allen generischen Entity-Registries heraus', () => {
    expect(Object.keys(ENTITIES)).not.toContain('receipt_assets');
    expect(ALL_ENTITIES.map(String)).not.toContain('receipt_assets');
  });
});
