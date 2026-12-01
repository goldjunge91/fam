ALTER TABLE `transactions` ADD `consume_expiry_date` text;--> statement-breakpoint
PRAGMA foreign_keys=OFF;--> statement-breakpoint
CREATE TABLE IF NOT EXISTS `__new_transactions` (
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
	`consume_expiry_date` text,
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
        ("type" = 'waste' and "reason" is not null and "reason" in ('expired', 'spoiled', 'other'))
        or ("type" = 'out' and ("reason" is null or "reason" in ('consume', 'delete')))
        or ("type" = 'in' and ("reason" is null or "reason" = 'correction'))
        or ("type" = 'open' and "reason" is null)
      )),
	CONSTRAINT "transactions_consume_provenance_complete" CHECK((
        ("reason" is null or "reason" <> 'consume' or ("operation_id" is not null and "consume_operation_id" is not null and "consume_action" in ('consume', 'redo')))
        and (
          ("consume_operation_id" is null and "consume_action" is null)
          or (
            "operation_id" is not null
            and "consume_operation_id" is not null
            and "consume_action" is not null
            and "operation_id" <> "consume_operation_id"
            and (
              ("consume_action" in ('consume', 'redo') and "type" = 'out' and "reason" = 'consume')
              or ("consume_action" = 'undo' and "type" = 'in' and "reason" is null)
            )
          )
        )
      )),
	CONSTRAINT "transactions_previous_expiry_only_for_open" CHECK("previous_expiry_date" is null or "type" = 'open'),
	CONSTRAINT "transactions_consume_expiry_only_for_consume" CHECK("consume_expiry_date" is null or "consume_action" = 'consume'),
	CONSTRAINT "transactions_operation_id_move_type" CHECK("operation_id" is null or "type" in ('in', 'out')),
	CONSTRAINT "transactions_notes_length_check" CHECK("notes" is null or length("notes") <= 500)
);
--> statement-breakpoint
INSERT INTO `__new_transactions`(`id`, `operation_id`, `consume_operation_id`, `consume_action`, `reversal_of`, `household_id`, `fridge_item_id`, `product_id`, `actor`, `type`, `quantity`, `location_id`, `reason`, `previous_expiry_date`, `origin_item_id`, `origin_quantity`, `notes`, `undone`, `sync_sequence`, `created_at`, `updated_at`, `deleted_at`, `_dirty`) SELECT `id`, `operation_id`, `consume_operation_id`, `consume_action`, `reversal_of`, `household_id`, `fridge_item_id`, `product_id`, `actor`, `type`, `quantity`, `location_id`, `reason`, `previous_expiry_date`, `origin_item_id`, `origin_quantity`, `notes`, `undone`, `sync_sequence`, `created_at`, `updated_at`, `deleted_at`, `_dirty` FROM `transactions`;--> statement-breakpoint
DROP TABLE `transactions`;--> statement-breakpoint
ALTER TABLE `__new_transactions` RENAME TO `transactions`;--> statement-breakpoint
PRAGMA foreign_keys=ON;--> statement-breakpoint
CREATE INDEX IF NOT EXISTS `transactions_hh_idx` ON `transactions` (`household_id`,`created_at`);--> statement-breakpoint
CREATE INDEX IF NOT EXISTS `transactions_fridge_item_idx` ON `transactions` (`fridge_item_id`);--> statement-breakpoint
CREATE INDEX IF NOT EXISTS `transactions_operation_idx` ON `transactions` (`operation_id`);--> statement-breakpoint
CREATE INDEX IF NOT EXISTS `transactions_reversal_idx` ON `transactions` (`reversal_of`);--> statement-breakpoint
CREATE INDEX IF NOT EXISTS `transactions_consume_operation_idx` ON `transactions` (`household_id`,`consume_operation_id`);--> statement-breakpoint
CREATE UNIQUE INDEX IF NOT EXISTS `transactions_consume_source_action_idx` ON `transactions` (`household_id`,`consume_operation_id`,`consume_action`) WHERE "transactions"."consume_operation_id" is not null;--> statement-breakpoint
CREATE UNIQUE INDEX IF NOT EXISTS `transactions_single_reversal_idx` ON `transactions` (`household_id`,`reversal_of`) WHERE "transactions"."reversal_of" is not null and "transactions"."operation_id" is null;--> statement-breakpoint
CREATE UNIQUE INDEX IF NOT EXISTS `transactions_move_reversal_type_idx` ON `transactions` (`household_id`,`reversal_of`,`type`) WHERE "transactions"."reversal_of" is not null and "transactions"."operation_id" is not null;--> statement-breakpoint
CREATE UNIQUE INDEX IF NOT EXISTS `transactions_operation_type_idx` ON `transactions` (`operation_id`,`type`) WHERE "transactions"."operation_id" is not null;--> statement-breakpoint
CREATE INDEX IF NOT EXISTS `transactions_dirty_idx` ON `transactions` (`_dirty`) WHERE "transactions"."_dirty" = 1;