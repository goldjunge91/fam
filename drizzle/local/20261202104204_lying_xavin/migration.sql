PRAGMA foreign_keys=OFF;--> statement-breakpoint
CREATE TABLE IF NOT EXISTS `__new_gamification_xp_grants` (
	`id` text PRIMARY KEY NOT NULL,
	`owner_account_id` text NOT NULL,
	`rule_id` text,
	`rule_version` integer,
	`awarded_xp` integer NOT NULL,
	`source_outcome_id` text,
	`contribution_id` text,
	`household_challenge_instance_id` text,
	`state` text NOT NULL,
	`projection_revision` integer DEFAULT 0 NOT NULL,
	`sync_revision` integer DEFAULT 1 NOT NULL,
	`created_at` text NOT NULL,
	`updated_at` text NOT NULL,
	CONSTRAINT "gamification_xp_grants_rule_version_check" CHECK("rule_version" > 0),
	CONSTRAINT "gamification_xp_grants_awarded_xp_check" CHECK("awarded_xp" >= 0),
	CONSTRAINT "gamification_xp_grants_state_check" CHECK("state" in ('active', 'neutralized')),
	CONSTRAINT "gamification_xp_grants_source_reference_check" CHECK(("source_outcome_id" is not null) + ("contribution_id" is not null) + ("household_challenge_instance_id" is not null) = 1),
	CONSTRAINT "gamification_xp_grants_rule_reference_check" CHECK(("rule_id" is null) = ("rule_version" is null)),
	CONSTRAINT "gamification_xp_grants_projection_revision_check" CHECK("projection_revision" >= 0),
	CONSTRAINT "gamification_xp_grants_sync_revision_check" CHECK("sync_revision" > 0)
);
--> statement-breakpoint
INSERT INTO `__new_gamification_xp_grants`(`id`, `owner_account_id`, `rule_id`, `rule_version`, `awarded_xp`, `source_outcome_id`, `contribution_id`, `household_challenge_instance_id`, `state`, `projection_revision`, `sync_revision`, `created_at`, `updated_at`) SELECT `id`, `owner_account_id`, `rule_id`, `rule_version`, `awarded_xp`, `source_outcome_id`, `contribution_id`, `household_challenge_instance_id`, `state`, `projection_revision`, `sync_revision`, `created_at`, `updated_at` FROM `gamification_xp_grants`;--> statement-breakpoint
DROP TABLE `gamification_xp_grants`;--> statement-breakpoint
ALTER TABLE `__new_gamification_xp_grants` RENAME TO `gamification_xp_grants`;--> statement-breakpoint
PRAGMA foreign_keys=ON;--> statement-breakpoint
CREATE UNIQUE INDEX IF NOT EXISTS `gamification_xp_grants_outcome_unique` ON `gamification_xp_grants` (`owner_account_id`,`rule_id`,`rule_version`,`source_outcome_id`) WHERE "gamification_xp_grants"."source_outcome_id" is not null;--> statement-breakpoint
CREATE UNIQUE INDEX IF NOT EXISTS `gamification_xp_grants_contribution_unique` ON `gamification_xp_grants` (`owner_account_id`,`rule_id`,`rule_version`,`contribution_id`) WHERE "gamification_xp_grants"."contribution_id" is not null;--> statement-breakpoint
CREATE UNIQUE INDEX IF NOT EXISTS `gamification_xp_grants_household_challenge_unique` ON `gamification_xp_grants` (`owner_account_id`,`household_challenge_instance_id`) WHERE "gamification_xp_grants"."household_challenge_instance_id" is not null;--> statement-breakpoint
CREATE INDEX IF NOT EXISTS `gamification_xp_grants_cursor_idx` ON `gamification_xp_grants` (`owner_account_id`,`projection_revision`,`id`);