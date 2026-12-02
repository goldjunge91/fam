CREATE TABLE `shopping_run_evidence` (
	`id` text PRIMARY KEY NOT NULL,
	`shopping_run_id` text NOT NULL,
	`household_id` text NOT NULL,
	`shopping_item_id` text NOT NULL,
	`transfer_leg_id` text NOT NULL,
	`inventory_item_id` text NOT NULL,
	`transaction_id` text NOT NULL,
	`quantity` integer NOT NULL,
	`unit` text NOT NULL,
	`location_kind` text NOT NULL,
	`expiry_date` text,
	`source_type` text DEFAULT 'shopping_run_completed' NOT NULL,
	`logical_source_key` text NOT NULL,
	`payload_digest` text NOT NULL,
	`operation_id` text NOT NULL,
	`state` text NOT NULL,
	`occurred_at` text NOT NULL,
	`domain_day` text NOT NULL,
	`created_at` text NOT NULL,
	CONSTRAINT "shopping_run_evidence_source_type_check" CHECK("source_type" = 'shopping_run_completed'),
	CONSTRAINT "shopping_run_evidence_state_check" CHECK("state" in ('active', 'reversed')),
	CONSTRAINT "shopping_run_evidence_quantity_check" CHECK("quantity" > 0)
);
--> statement-breakpoint
CREATE TABLE `shopping_run_operations` (
	`id` text PRIMARY KEY NOT NULL,
	`shopping_run_id` text NOT NULL,
	`household_id` text NOT NULL,
	`action` text NOT NULL,
	`resulting_state` text NOT NULL,
	`logical_source_key` text NOT NULL,
	`payload_digest` text NOT NULL,
	`evidence_ids` text NOT NULL,
	`transfer_leg_count` integer NOT NULL,
	`inventory_item_count` integer NOT NULL,
	`occurred_at` text NOT NULL,
	`created_at` text NOT NULL,
	CONSTRAINT "shopping_run_operations_action_check" CHECK("action" in ('complete', 'reverse', 'restore')),
	CONSTRAINT "shopping_run_operations_state_check" CHECK("resulting_state" in ('active', 'reversed')),
	CONSTRAINT "shopping_run_operations_transfer_count_check" CHECK("transfer_leg_count" > 0),
	CONSTRAINT "shopping_run_operations_inventory_count_check" CHECK("inventory_item_count" > 0)
);
--> statement-breakpoint
CREATE TABLE `shopping_runs` (
	`id` text PRIMARY KEY NOT NULL,
	`household_id` text NOT NULL,
	`actor_user_id` text,
	`source_type` text DEFAULT 'shopping_run_completed' NOT NULL,
	`completion_operation_id` text NOT NULL,
	`last_operation_id` text NOT NULL,
	`state` text NOT NULL,
	`transfer_leg_count` integer NOT NULL,
	`inventory_item_count` integer NOT NULL,
	`occurred_at` text NOT NULL,
	`domain_day` text NOT NULL,
	`created_at` text NOT NULL,
	`updated_at` text NOT NULL,
	CONSTRAINT "shopping_runs_source_type_check" CHECK("source_type" = 'shopping_run_completed'),
	CONSTRAINT "shopping_runs_state_check" CHECK("state" in ('active', 'reversed')),
	CONSTRAINT "shopping_runs_transfer_count_check" CHECK("transfer_leg_count" > 0),
	CONSTRAINT "shopping_runs_inventory_count_check" CHECK("inventory_item_count" > 0)
);
--> statement-breakpoint
ALTER TABLE `shopping_history` ADD `shopping_run_id` text;--> statement-breakpoint
CREATE INDEX `shopping_history_run_idx` ON `shopping_history` (`shopping_run_id`,`id`);--> statement-breakpoint
CREATE UNIQUE INDEX `shopping_run_evidence_run_item_idx` ON `shopping_run_evidence` (`shopping_run_id`,`shopping_item_id`);--> statement-breakpoint
CREATE INDEX `shopping_run_evidence_household_idx` ON `shopping_run_evidence` (`household_id`,`shopping_run_id`,`id`);--> statement-breakpoint
CREATE INDEX `shopping_run_operations_run_idx` ON `shopping_run_operations` (`shopping_run_id`,`created_at`,`id`);--> statement-breakpoint
CREATE UNIQUE INDEX `shopping_runs_completion_operation_idx` ON `shopping_runs` (`completion_operation_id`);--> statement-breakpoint
CREATE INDEX `shopping_runs_household_idx` ON `shopping_runs` (`household_id`,`updated_at`,`id`);