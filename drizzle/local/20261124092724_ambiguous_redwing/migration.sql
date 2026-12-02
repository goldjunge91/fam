CREATE TABLE `recipe_publication_evidence` (
	`id` text PRIMARY KEY NOT NULL,
	`publication_id` text NOT NULL,
	`recipe_id` text NOT NULL,
	`household_id` text NOT NULL,
	`actor_account_id` text,
	`title` text NOT NULL,
	`component_ids` text NOT NULL,
	`item_ids` text NOT NULL,
	`step_ids` text NOT NULL,
	`snapshot` text NOT NULL,
	`source_type` text DEFAULT 'recipe_contributed' NOT NULL,
	`logical_source_key` text NOT NULL,
	`payload_digest` text NOT NULL,
	`operation_id` text NOT NULL,
	`state` text NOT NULL,
	`occurred_at` text NOT NULL,
	`domain_day` text NOT NULL,
	`created_at` text NOT NULL,
	CONSTRAINT "recipe_publication_evidence_source_type_check" CHECK("source_type" = 'recipe_contributed'),
	CONSTRAINT "recipe_publication_evidence_state_check" CHECK("state" in ('active', 'reversed'))
);
--> statement-breakpoint
CREATE TABLE `recipe_publication_operations` (
	`id` text PRIMARY KEY NOT NULL,
	`publication_id` text NOT NULL,
	`recipe_id` text NOT NULL,
	`household_id` text NOT NULL,
	`action` text NOT NULL,
	`resulting_state` text NOT NULL,
	`logical_source_key` text NOT NULL,
	`payload_digest` text NOT NULL,
	`evidence_id` text NOT NULL,
	`occurred_at` text NOT NULL,
	`created_at` text NOT NULL,
	CONSTRAINT "recipe_publication_operations_action_check" CHECK("action" in ('complete', 'reverse', 'restore')),
	CONSTRAINT "recipe_publication_operations_state_check" CHECK("resulting_state" in ('active', 'reversed'))
);
--> statement-breakpoint
CREATE TABLE `recipe_publications` (
	`id` text PRIMARY KEY NOT NULL,
	`recipe_id` text NOT NULL,
	`household_id` text NOT NULL,
	`actor_account_id` text,
	`source_type` text DEFAULT 'recipe_contributed' NOT NULL,
	`completion_operation_id` text NOT NULL,
	`last_operation_id` text NOT NULL,
	`state` text NOT NULL,
	`occurred_at` text NOT NULL,
	`domain_day` text NOT NULL,
	`created_at` text NOT NULL,
	`updated_at` text NOT NULL,
	CONSTRAINT "recipe_publications_source_type_check" CHECK("source_type" = 'recipe_contributed'),
	CONSTRAINT "recipe_publications_state_check" CHECK("state" in ('active', 'reversed'))
);
--> statement-breakpoint
CREATE UNIQUE INDEX `recipe_publication_evidence_publication_idx` ON `recipe_publication_evidence` (`publication_id`);--> statement-breakpoint
CREATE INDEX `recipe_publication_evidence_household_idx` ON `recipe_publication_evidence` (`household_id`,`publication_id`,`id`);--> statement-breakpoint
CREATE INDEX `recipe_publication_operations_publication_idx` ON `recipe_publication_operations` (`publication_id`,`created_at`,`id`);--> statement-breakpoint
CREATE UNIQUE INDEX `recipe_publications_completion_operation_idx` ON `recipe_publications` (`completion_operation_id`);--> statement-breakpoint
CREATE INDEX `recipe_publications_household_idx` ON `recipe_publications` (`household_id`,`updated_at`,`id`);