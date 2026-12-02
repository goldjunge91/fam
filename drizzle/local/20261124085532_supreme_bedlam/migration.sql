ALTER TABLE `transactions` ADD `consume_operation_id` text;--> statement-breakpoint
ALTER TABLE `transactions` ADD `consume_action` text;--> statement-breakpoint
ALTER TABLE `meal_plans` ADD `completion_state` text DEFAULT 'open' NOT NULL;--> statement-breakpoint
ALTER TABLE `meal_plans` ADD `completion_id` text;--> statement-breakpoint
ALTER TABLE `meal_plans` ADD `completed_at` text;--> statement-breakpoint
ALTER TABLE `meal_plans` ADD `completion_revision` integer DEFAULT 0 NOT NULL;--> statement-breakpoint
PRAGMA foreign_keys=OFF;--> statement-breakpoint
CREATE TABLE `__new_transactions` (
	`id` text PRIMARY KEY NOT NULL,
	`operation_id` text,
	`consume_operation_id` text,
	`consume_action` text,
	`reversal_of` text,
	`household_id` text NOT NULL,
	`fridge_item_id` text,
	`product_id` text,
	`actor` text,
	`type` text NOT NULL,
	`quantity` integer NOT NULL,
	`location_id` text,
	`reason` text,
	`previous_expiry_date` text,
	`origin_item_id` text,
	`origin_quantity` integer,
	`notes` text,
	`undone` integer DEFAULT false NOT NULL,
	`sync_sequence` integer,
	`created_at` text,
	`updated_at` integer NOT NULL,
	`deleted_at` integer,
	`_dirty` integer DEFAULT false NOT NULL,
	CONSTRAINT "transactions_type_check" CHECK("type" in ('in', 'out', 'waste', 'open')),
	CONSTRAINT "transactions_quantity_check" CHECK("quantity" > 0),
	CONSTRAINT "transactions_reason_check" CHECK("reason" is null or "reason" in ('expired', 'spoiled', 'other', 'consume', 'delete', 'correction')),
	CONSTRAINT "transactions_reason_matches_type" CHECK((
        ("type" = 'waste' and "reason" in ('expired', 'spoiled', 'other'))
        or ("type" = 'out' and ("reason" is null or "reason" in ('consume', 'delete')))
        or ("type" = 'in' and ("reason" is null or "reason" = 'correction'))
        or ("type" = 'open' and "reason" is null)
      )),
	CONSTRAINT "transactions_consume_provenance_complete" CHECK((
        ("consume_operation_id" is null and "consume_action" is null)
        or (
          "consume_operation_id" is not null
          and "consume_action" is not null
          and (
            ("consume_action" in ('consume', 'redo') and "type" = 'out' and "reason" = 'consume')
            or ("consume_action" = 'undo' and "type" = 'in' and "reason" is null)
          )
        )
      )),
	CONSTRAINT "transactions_previous_expiry_only_for_open" CHECK("previous_expiry_date" is null or "type" = 'open'),
	CONSTRAINT "transactions_operation_id_move_type" CHECK("operation_id" is null or "type" in ('in', 'out')),
	CONSTRAINT "transactions_notes_length_check" CHECK("notes" is null or length("notes") <= 500)
);
--> statement-breakpoint
INSERT INTO `__new_transactions`(`id`, `operation_id`, `reversal_of`, `household_id`, `fridge_item_id`, `product_id`, `actor`, `type`, `quantity`, `location_id`, `reason`, `previous_expiry_date`, `origin_item_id`, `origin_quantity`, `notes`, `undone`, `sync_sequence`, `created_at`, `updated_at`, `deleted_at`, `_dirty`) SELECT `id`, `operation_id`, `reversal_of`, `household_id`, `fridge_item_id`, `product_id`, `actor`, `type`, `quantity`, `location_id`, `reason`, `previous_expiry_date`, `origin_item_id`, `origin_quantity`, `notes`, `undone`, `sync_sequence`, `created_at`, `updated_at`, `deleted_at`, `_dirty` FROM `transactions`;--> statement-breakpoint
DROP TABLE `transactions`;--> statement-breakpoint
ALTER TABLE `__new_transactions` RENAME TO `transactions`;--> statement-breakpoint
PRAGMA foreign_keys=ON;--> statement-breakpoint
PRAGMA foreign_keys=OFF;--> statement-breakpoint
CREATE TABLE `__new_outbox` (
	`id` integer PRIMARY KEY AUTOINCREMENT,
	`entity` text NOT NULL,
	`entity_id` text NOT NULL,
	`op` text NOT NULL,
	`payload` text NOT NULL,
	`created_at` integer NOT NULL,
	`attempts` integer DEFAULT 0 NOT NULL,
	`last_error` text,
	`last_error_kind` text,
	`next_attempt_at` integer DEFAULT 0 NOT NULL,
	CONSTRAINT "outbox_op_check" CHECK("op" in ('insert', 'update', 'delete', 'restore', 'move', 'adjust_quantity', 'delete_quantity', 'correct_quantity', 'reverse_quantity', 'restore_quantity', 'split_open', 'merge_undo_open')),
	CONSTRAINT "outbox_last_error_kind_check" CHECK("last_error_kind" is null or "last_error_kind" in ('transient', 'permanent'))
);
--> statement-breakpoint
INSERT INTO `__new_outbox`(`id`, `entity`, `entity_id`, `op`, `payload`, `created_at`, `attempts`, `last_error`, `last_error_kind`, `next_attempt_at`) SELECT `id`, `entity`, `entity_id`, `op`, `payload`, `created_at`, `attempts`, `last_error`, `last_error_kind`, `next_attempt_at` FROM `outbox`;--> statement-breakpoint
DROP TABLE `outbox`;--> statement-breakpoint
ALTER TABLE `__new_outbox` RENAME TO `outbox`;--> statement-breakpoint
PRAGMA foreign_keys=ON;--> statement-breakpoint
CREATE INDEX `transactions_hh_idx` ON `transactions` (`household_id`,`created_at`);--> statement-breakpoint
CREATE INDEX `transactions_fridge_item_idx` ON `transactions` (`fridge_item_id`);--> statement-breakpoint
CREATE INDEX `transactions_operation_idx` ON `transactions` (`operation_id`);--> statement-breakpoint
CREATE INDEX `transactions_reversal_idx` ON `transactions` (`reversal_of`);--> statement-breakpoint
CREATE INDEX `transactions_consume_operation_idx` ON `transactions` (`household_id`,`consume_operation_id`);--> statement-breakpoint
CREATE UNIQUE INDEX `transactions_consume_source_action_idx` ON `transactions` (`household_id`,`consume_operation_id`,`consume_action`) WHERE "transactions"."consume_operation_id" is not null;--> statement-breakpoint
CREATE UNIQUE INDEX `transactions_single_reversal_idx` ON `transactions` (`household_id`,`reversal_of`) WHERE "transactions"."reversal_of" is not null and "transactions"."operation_id" is null;--> statement-breakpoint
CREATE UNIQUE INDEX `transactions_move_reversal_type_idx` ON `transactions` (`household_id`,`reversal_of`,`type`) WHERE "transactions"."reversal_of" is not null and "transactions"."operation_id" is not null;--> statement-breakpoint
CREATE UNIQUE INDEX `transactions_operation_type_idx` ON `transactions` (`operation_id`,`type`) WHERE "transactions"."operation_id" is not null;--> statement-breakpoint
CREATE INDEX `transactions_dirty_idx` ON `transactions` (`_dirty`) WHERE "transactions"."_dirty" = 1;--> statement-breakpoint
CREATE INDEX `outbox_row_idx` ON `outbox` (`entity`,`entity_id`,`id`);--> statement-breakpoint
CREATE INDEX `outbox_due_idx` ON `outbox` (`next_attempt_at`,`id`);