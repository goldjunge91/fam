ALTER TABLE `shopping_history` ADD `shopping_item_id` text;--> statement-breakpoint
ALTER TABLE `shopping_history` ADD `inventory_item_id` text;--> statement-breakpoint
ALTER TABLE `shopping_history` ADD `transaction_id` text;--> statement-breakpoint
ALTER TABLE `shopping_history` ADD `evidence_id` text;--> statement-breakpoint
ALTER TABLE `shopping_history` ADD `package_size` real;--> statement-breakpoint
ALTER TABLE `shopping_history` ADD `package_size_unit` text;--> statement-breakpoint
ALTER TABLE `shopping_history` ADD `run_state` text;--> statement-breakpoint
ALTER TABLE `shopping_history` ADD `position_index` integer;--> statement-breakpoint
ALTER TABLE `shopping_history` ADD `domain_day` text;--> statement-breakpoint
ALTER TABLE `shopping_history` ADD `timezone_revision` integer;--> statement-breakpoint
ALTER TABLE `shopping_history` ADD `sync_sequence` integer;--> statement-breakpoint
ALTER TABLE `shopping_history` ADD `updated_at` integer DEFAULT 0 NOT NULL;--> statement-breakpoint
ALTER TABLE `shopping_history` ADD `deleted_at` integer;--> statement-breakpoint
ALTER TABLE `shopping_history` ADD `_dirty` integer DEFAULT 0 NOT NULL;