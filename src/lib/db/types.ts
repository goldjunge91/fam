/** Was SQLite als Parameter binden kann. Kein `any`, keine Objekte. */
export type SqlParam = string | number | null;

export type SqlRunResult = {
  /** Bei `insert` in eine AUTOINCREMENT-Tabelle die vergebene rowid. */
  lastInsertRowId: number;
  changes: number;
};

export type SqlDatabase = {
  /** Mehrere Statements am Stueck, ohne Parameter. Fuer DDL und PRAGMA. */
  execAsync(source: string): Promise<void>;
  runAsync(source: string, params?: readonly SqlParam[]): Promise<SqlRunResult>;
  getAllAsync<T>(source: string, params?: readonly SqlParam[]): Promise<T[]>;
  getFirstAsync<T>(source: string, params?: readonly SqlParam[]): Promise<T | null>;

  getAllRawAsync?(source: string, params?: readonly SqlParam[]): Promise<SqlParam[][]>;

  withExclusiveTransactionAsync(
    task: (txn: SqlDatabase) => Promise<void>,
    options?: { signal?: AbortSignal },
  ): Promise<void>;
};

// ------------------------------------------------------------------ Entitaeten

/** Serverseitig synchronisierte SQLite-Spiegel. */
export type Entity =
  | 'storage_locations'
  | 'stores'
  | 'purchase_receipts'
  | 'purchase_receipt_items'
  | 'fridge_items'
  | 'transactions'
  | 'shopping_list_items'
  | 'shopping_history'
  | 'restock_feedback'
  | 'shopping_category_preferences'
  | 'shopping_category_feedback_events'
  | 'products'
  | 'households'
  | 'recipes'
  | 'recipe_components'
  | 'recipe_component_items'
  | 'recipe_steps'
  | 'recipe_step_images'
  | 'recipe_step_ingredients'
  | 'meal_plans'
  | 'meal_plan_entries'
  | 'favorite_brochure_stores'
  | 'medication_logs'
  | 'symptom_logs'
  // Gamification: globale Definitionen
  | 'gamification_source_definitions'
  | 'gamification_xp_rules'
  | 'gamification_achievement_definitions'
  | 'gamification_private_challenge_definitions'
  | 'gamification_household_challenge_definitions'
  // Gamification: Operations, Evidence und Zeit (Account)
  | 'gamification_command_results'
  | 'gamification_source_operations'
  | 'gamification_private_evidence'
  | 'gamification_private_source_outcomes'
  | 'gamification_personal_participation'
  | 'gamification_household_participation'
  | 'gamification_personal_intervals'
  | 'gamification_household_intervals'
  | 'gamification_account_timezone_versions'
  | 'gamification_household_timezone_versions'
  // Gamification: persoenliche Projektionen und private Challenges (Account)
  | 'gamification_personal_contributions'
  | 'gamification_xp_grants'
  | 'gamification_achievement_states'
  | 'gamification_private_challenge_instances'
  | 'gamification_private_challenge_inputs'
  | 'gamification_personal_active_days'
  | 'gamification_protection_days'
  | 'gamification_protection_grants'
  | 'gamification_personal_streaks'
  | 'gamification_legacy_migrations'
  // Gamification: Household-Projektionen ohne Mitgliedzuordnung
  | 'gamification_household_outcome_events'
  | 'gamification_household_progress_weeks'
  | 'gamification_household_challenge_instances'
  | 'gamification_household_challenge_inputs'
  // Private Meal-Log-Quelle (Account; Gamification Source private_meal_log_saved)
  | 'private_meal_logs'
  | 'food_entries';

/**
 * Datenbesitz-Scope einer synchronisierten Entity (Design 12.1).
 * `account-household` markiert account-eigene Zeilen ueber ein Account-Household-Paar.
 */
export type EntityScope = 'global' | 'account' | 'household' | 'account-household';

/** Spalten, die als Remote-Pull-Cursor dienen koennen. */
export type SyncCursorColumn =
  | 'updated_at'
  | 'created_at'
  | 'sync_sequence'
  | 'sync_revision'
  | 'participation_revision'
  | 'projection_revision';

/**
 * Serverautoritative Revisionsordnung einer Entity (Design 12.1 und 13).
 * Gamification-Entitys vergleichen Revisionen statt `updated_at`.
 */
export type RevisionColumn = 'source_revision' | 'participation_revision' | 'projection_revision';

export type OutboxOp =
  | 'insert'
  | 'update'
  | 'delete'
  | 'restore'
  | 'move'
  | 'adjust_quantity'
  | 'delete_quantity'
  | 'correct_quantity'
  | 'reverse_quantity'
  | 'restore_quantity'
  | 'split_open'
  | 'merge_undo_open'
  // Gamification: RPC-Command an die kontrollierte Servergrenze (nie coalescen).
  | 'gamification_command'
  // Gamification: Participation-Overlay; nur das letzte ungesendete Overlay zaehlt.
  | 'gamification_participation';

export type OutboxEntry = {
  id: number;
  entity: Entity;
  entity_id: string;
  op: OutboxOp;
  /** JSON-Text. Beim Lesen ueber `parseOutboxEntry` in ein Objekt verwandelt. */
  payload: string;
  created_at: number;
  attempts: number;
  last_error: string | null;
  last_error_kind: 'transient' | 'permanent' | null;
  next_attempt_at: number;
};

export type MirrorMeta = {
  id: string;
  updated_at: number;
  deleted_at: number | null;
  _dirty: number;
};
