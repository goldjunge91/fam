import { getTableConfig } from 'drizzle-orm/sqlite-core';

import { localDrizzleSchema } from './index';

describe('local SQLite schema registry', () => {
  it('builds metadata for every registered table and its constraints', () => {
    const tables = Object.values(localDrizzleSchema).map((table) => getTableConfig(table));
    const tableNames = tables.map(({ name }) => name);

    expect(tables).toHaveLength(71);
    expect(new Set(tableNames).size).toBe(71);
    expect(tables.every(({ columns }) => columns.length > 0)).toBe(true);
    for (const name of [
      'households',
      'shopping_list_items',
      'shopping_runs',
      'shopping_run_evidence',
      'shopping_run_operations',
      'recipe_publications',
      'recipe_publication_evidence',
      'recipe_publication_operations',
      'purchase_receipt_items',
      'private_meal_logs',
      'outbox',
      'gamification_source_definitions',
      'gamification_xp_rules',
      'gamification_achievement_definitions',
      'gamification_private_challenge_definitions',
      'gamification_household_challenge_definitions',
      'gamification_command_results',
      'gamification_source_operations',
      'gamification_private_evidence',
      'gamification_private_source_outcomes',
      'gamification_personal_participation',
      'gamification_household_participation',
      'gamification_personal_intervals',
      'gamification_household_intervals',
      'gamification_account_timezone_versions',
      'gamification_household_timezone_versions',
      'gamification_personal_contributions',
      'gamification_xp_grants',
      'gamification_achievement_states',
      'gamification_private_challenge_instances',
      'gamification_private_challenge_inputs',
      'gamification_personal_active_days',
      'gamification_protection_days',
      'gamification_protection_grants',
      'gamification_personal_streaks',
      'gamification_legacy_migrations',
      'gamification_household_outcome_events',
      'gamification_household_progress_weeks',
      'gamification_household_challenge_instances',
      'gamification_household_challenge_inputs',
    ]) {
      expect(tableNames).toContain(name);
    }

    const shoppingItems = tables.find(({ name }) => name === 'shopping_list_items');
    expect(shoppingItems?.checks.map(({ name }) => name)).toContain(
      'shopping_list_items_category_id_check',
    );
    expect(shoppingItems?.indexes.map(({ config }) => config.name)).toContain(
      'shopping_list_items_dirty_idx',
    );
  });
});
