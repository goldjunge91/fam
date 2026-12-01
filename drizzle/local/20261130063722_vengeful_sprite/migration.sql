PRAGMA foreign_keys=OFF;--> statement-breakpoint
CREATE TABLE IF NOT EXISTS `__new_gamification_household_outcome_events` (
	`id` text PRIMARY KEY NOT NULL,
	`household_id` text NOT NULL,
	`event_id` text NOT NULL,
	`source_type` text NOT NULL,
	`occurred_at` text NOT NULL,
	`domain_day` text NOT NULL,
	`state` text NOT NULL,
	`sync_revision` integer DEFAULT 1 NOT NULL,
	CONSTRAINT "gamification_household_outcome_events_source_type_check" CHECK("source_type" in ('cooking_session_completed', 'shopping_run_completed', 'meal_plan_completed', 'inventory_consumed', 'inventory_wasted', 'recipe_contributed')),
	CONSTRAINT "gamification_household_outcome_events_state_check" CHECK("state" in ('active', 'reversed')),
	CONSTRAINT "gamification_household_outcome_events_sync_revision_check" CHECK("sync_revision" > 0)
);
--> statement-breakpoint
INSERT INTO `__new_gamification_household_outcome_events`(`id`, `household_id`, `event_id`, `source_type`, `occurred_at`, `domain_day`, `state`, `sync_revision`) SELECT `id`, `household_id`, `event_id`, `source_type`, `occurred_at`, `domain_day`, `state`, `sync_revision` FROM `gamification_household_outcome_events`;--> statement-breakpoint
DROP TABLE `gamification_household_outcome_events`;--> statement-breakpoint
ALTER TABLE `__new_gamification_household_outcome_events` RENAME TO `gamification_household_outcome_events`;--> statement-breakpoint
PRAGMA foreign_keys=ON;--> statement-breakpoint
PRAGMA foreign_keys=OFF;--> statement-breakpoint
CREATE TABLE IF NOT EXISTS `__new_gamification_source_definitions` (
	`id` text PRIMARY KEY NOT NULL,
	`source_type` text NOT NULL,
	`scope_type` text NOT NULL,
	`version` integer NOT NULL,
	`completion_id_kind` text NOT NULL,
	`effective_at` text NOT NULL,
	`sync_revision` integer DEFAULT 1 NOT NULL,
	CONSTRAINT "gamification_source_definitions_source_type_check" CHECK("source_type" in ('cooking_session_completed', 'shopping_run_completed', 'meal_plan_completed', 'inventory_consumed', 'inventory_wasted', 'recipe_contributed', 'private_meal_log_saved')),
	CONSTRAINT "gamification_source_definitions_scope_type_check" CHECK("scope_type" in ('household', 'account')),
	CONSTRAINT "gamification_source_definitions_scope_contract" CHECK(("source_type" = 'private_meal_log_saved' and "scope_type" = 'account') or ("source_type" <> 'private_meal_log_saved' and "scope_type" = 'household')),
	CONSTRAINT "gamification_source_definitions_completion_id_kind_check" CHECK("completion_id_kind" in ('client_uuid', 'server_uuid')),
	CONSTRAINT "gamification_source_definitions_version_check" CHECK("version" > 0),
	CONSTRAINT "gamification_source_definitions_sync_revision_check" CHECK("sync_revision" > 0)
);
--> statement-breakpoint
INSERT INTO `__new_gamification_source_definitions`(`id`, `source_type`, `scope_type`, `version`, `completion_id_kind`, `effective_at`, `sync_revision`) SELECT `id`, `source_type`, `scope_type`, `version`, `completion_id_kind`, `effective_at`, `sync_revision` FROM `gamification_source_definitions`;--> statement-breakpoint
DROP TABLE `gamification_source_definitions`;--> statement-breakpoint
ALTER TABLE `__new_gamification_source_definitions` RENAME TO `gamification_source_definitions`;--> statement-breakpoint
PRAGMA foreign_keys=ON;--> statement-breakpoint
CREATE UNIQUE INDEX IF NOT EXISTS `gamification_household_outcome_events_event_unique` ON `gamification_household_outcome_events` (`household_id`,`event_id`);--> statement-breakpoint
CREATE INDEX IF NOT EXISTS `gamification_household_outcome_events_cursor_idx` ON `gamification_household_outcome_events` (`household_id`,`sync_revision`,`id`);--> statement-breakpoint
CREATE UNIQUE INDEX IF NOT EXISTS `gamification_source_definitions_source_version_unique` ON `gamification_source_definitions` (`source_type`,`version`);--> statement-breakpoint
CREATE INDEX IF NOT EXISTS `gamification_source_definitions_cursor_idx` ON `gamification_source_definitions` (`sync_revision`,`id`);