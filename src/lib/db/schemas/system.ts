import { sql } from 'drizzle-orm';
import { check, index, integer, primaryKey, sqliteTable, text } from 'drizzle-orm/sqlite-core';

export const outbox = sqliteTable(
  'outbox',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    entity: text('entity').notNull(),
    entityId: text('entity_id').notNull(),
    op: text('op').notNull(),
    payload: text('payload').notNull(),
    createdAt: integer('created_at').notNull(),
    attempts: integer('attempts').notNull().default(0),
    lastError: text('last_error'),
    /**
     * Klassifikation des letzten Fehlers ('transient' | 'permanent'). Ohne
     * diese Spalte ist bei erschoepften Retries nicht mehr unterscheidbar, ob
     * der Server definitiv abgelehnt hat oder der Ausgang nach wiederholten
     * Timeouts unbekannt bleibt (fam-lem.25) — ein Retry-Limit macht laut
     * Contract `unknown` nicht zu `conflict`.
     */
    lastErrorKind: text('last_error_kind'),
    nextAttemptAt: integer('next_attempt_at').notNull().default(0),
  },
  (table) => [
    check(
      'outbox_op_check',
      sql`${table.op} in ('insert', 'update', 'delete', 'restore', 'move', 'adjust_quantity', 'delete_quantity', 'correct_quantity', 'reverse_quantity', 'restore_quantity', 'split_open', 'merge_undo_open', 'gamification_command', 'gamification_participation')`,
    ),
    check(
      'outbox_last_error_kind_check',
      sql`${table.lastErrorKind} is null or ${table.lastErrorKind} in ('transient', 'permanent')`,
    ),
    index('outbox_row_idx').on(table.entity, table.entityId, table.id),
    index('outbox_due_idx').on(table.nextAttemptAt, table.id),
  ],
);

export const outboxHistory = sqliteTable(
  'outbox_history',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    outboxId: integer('outbox_id').notNull(),
    entity: text('entity').notNull(),
    entityId: text('entity_id').notNull(),
    op: text('op').notNull(),
    payload: text('payload').notNull(),
    createdAt: integer('created_at').notNull(),
    status: text('status').notNull().default('queued'),
    attempts: integer('attempts').notNull().default(0),
    lastError: text('last_error'),
    lastErrorKind: text('last_error_kind'),
    updatedAt: integer('updated_at').notNull(),
    completedAt: integer('completed_at'),
  },
  (table) => [
    check(
      'outbox_history_status_check',
      sql`${table.status} in ('queued', 'failed', 'pushed', 'discarded')`,
    ),
    check(
      'outbox_history_last_error_kind_check',
      sql`${table.lastErrorKind} is null or ${table.lastErrorKind} in ('transient', 'permanent')`,
    ),
    index('outbox_history_created_idx').on(table.createdAt, table.id),
    index('outbox_history_outbox_idx').on(table.outboxId),
  ],
);

export const syncState = sqliteTable(
  'sync_state',
  {
    entity: text('entity').notNull(),
    scope: text('scope').notNull().default('default'),
    lastSyncedAt: text('last_synced_at'),
    lastSyncedId: text('last_synced_id'),
    lastRunAt: integer('last_run_at'),
    lastError: text('last_error'),
  },
  (table) => [primaryKey({ columns: [table.entity, table.scope] })],
);

export const appMeta = sqliteTable(
  'app_meta',
  {
    key: text('key').notNull(),
    value: text('value'),
  },
  (table) => [primaryKey({ columns: [table.key] })],
);

/** Local receipts prevent a failed chat-history save from applying shopping proposals twice. */
export const appliedAssistantShoppingProposals = sqliteTable(
  'applied_assistant_shopping_proposals',
  {
    userId: text('user_id').notNull(),
    householdId: text('household_id').notNull(),
    proposalKey: text('proposal_key').notNull(),
    appliedAt: integer('applied_at').notNull(),
  },
  (table) => [primaryKey({ columns: [table.userId, table.householdId, table.proposalKey] })],
);
