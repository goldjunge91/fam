CREATE TABLE IF NOT EXISTS `restock_feedback` (
	`id` text PRIMARY KEY,
	`household_id` text NOT NULL,
	`group_key` text NOT NULL,
	`item_name` text NOT NULL,
	`decision` text NOT NULL,
	`cycle_id` text,
	`until_day` text,
	`revision` integer DEFAULT 0 NOT NULL,
	`updated_at` integer NOT NULL,
	`deleted_at` integer,
	`_dirty` integer DEFAULT 0 NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX IF NOT EXISTS `restock_feedback_group_idx` ON `restock_feedback` (`household_id`,`group_key`);