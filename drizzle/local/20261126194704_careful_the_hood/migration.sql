CREATE TABLE IF NOT EXISTS `gamification_account_timezone_versions` (
	`id` text PRIMARY KEY NOT NULL,
	`owner_account_id` text NOT NULL,
	`timezone_name` text NOT NULL,
	`effective_at` text NOT NULL,
	`timezone_revision` integer NOT NULL,
	`sync_revision` integer DEFAULT 1 NOT NULL,
	`created_at` text NOT NULL,
	CONSTRAINT "gamification_account_timezone_versions_timezone_revision_check" CHECK("timezone_revision" > 0),
	CONSTRAINT "gamification_account_timezone_versions_sync_revision_check" CHECK("sync_revision" > 0)
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS `gamification_achievement_definitions` (
	`id` text PRIMARY KEY NOT NULL,
	`definition_id` text NOT NULL,
	`definition_version` integer NOT NULL,
	`threshold` integer NOT NULL,
	`unit` text NOT NULL,
	`allowed_source_types` text DEFAULT '[]' NOT NULL,
	`effective_at` text NOT NULL,
	`sync_revision` integer DEFAULT 1 NOT NULL,
	CONSTRAINT "gamification_achievement_definitions_version_check" CHECK("definition_version" > 0),
	CONSTRAINT "gamification_achievement_definitions_threshold_check" CHECK("threshold" > 0),
	CONSTRAINT "gamification_achievement_definitions_unit_check" CHECK("unit" in ('active_outcomes', 'active_personal_contributions', 'active_meal_logs')),
	CONSTRAINT "gamification_achievement_definitions_sync_revision_check" CHECK("sync_revision" > 0)
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS `gamification_achievement_states` (
	`id` text PRIMARY KEY NOT NULL,
	`owner_account_id` text NOT NULL,
	`definition_id` text NOT NULL,
	`definition_version` integer NOT NULL,
	`state` text NOT NULL,
	`unlocked_at` text,
	`projection_revision` integer DEFAULT 0 NOT NULL,
	`sync_revision` integer DEFAULT 1 NOT NULL,
	`created_at` text NOT NULL,
	`updated_at` text NOT NULL,
	CONSTRAINT "gamification_achievement_states_version_check" CHECK("definition_version" > 0),
	CONSTRAINT "gamification_achievement_states_state_check" CHECK("state" in ('locked', 'unlocked')),
	CONSTRAINT "gamification_achievement_states_projection_revision_check" CHECK("projection_revision" >= 0),
	CONSTRAINT "gamification_achievement_states_sync_revision_check" CHECK("sync_revision" > 0)
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS `gamification_command_results` (
	`id` text PRIMARY KEY NOT NULL,
	`actor_account_id` text NOT NULL,
	`operation_id` text NOT NULL,
	`command_kind` text NOT NULL,
	`payload_digest` text NOT NULL,
	`normalized_command` text DEFAULT '{}' NOT NULL,
	`result_payload` text DEFAULT '{}' NOT NULL,
	`result_code` text DEFAULT 'accepted' NOT NULL,
	`accepted_at` text NOT NULL,
	`sync_revision` integer DEFAULT 1 NOT NULL,
	CONSTRAINT "gamification_command_results_result_code_check" CHECK("result_code" in ('accepted', 'rejected', 'noop', 'projection_pending')),
	CONSTRAINT "gamification_command_results_sync_revision_check" CHECK("sync_revision" > 0)
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS `gamification_household_challenge_definitions` (
	`id` text PRIMARY KEY NOT NULL,
	`definition_id` text NOT NULL,
	`definition_version` integer NOT NULL,
	`allowed_source_types` text DEFAULT '[]' NOT NULL,
	`target` integer NOT NULL,
	`unit` text NOT NULL,
	`start_at` text NOT NULL,
	`end_at` text NOT NULL,
	`timezone_basis` text DEFAULT 'household' NOT NULL,
	`rule_payload` text DEFAULT '{}' NOT NULL,
	`effective_at` text NOT NULL,
	`sync_revision` integer DEFAULT 1 NOT NULL,
	CONSTRAINT "gamification_household_challenge_definitions_version_check" CHECK("definition_version" > 0),
	CONSTRAINT "gamification_household_challenge_definitions_target_check" CHECK("target" > 0),
	CONSTRAINT "gamification_household_challenge_definitions_unit_check" CHECK("unit" in ('active_outcomes', 'active_household_days')),
	CONSTRAINT "gamification_household_challenge_definitions_timezone_basis_check" CHECK("timezone_basis" = 'household'),
	CONSTRAINT "gamification_household_challenge_definitions_window_check" CHECK("end_at" > "start_at"),
	CONSTRAINT "gamification_household_challenge_definitions_sync_revision_check" CHECK("sync_revision" > 0)
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS `gamification_household_challenge_inputs` (
	`id` text PRIMARY KEY NOT NULL,
	`instance_id` text NOT NULL,
	`household_id` text NOT NULL,
	`event_id` text NOT NULL,
	`state` text NOT NULL,
	`projection_revision` integer DEFAULT 0 NOT NULL,
	`sync_revision` integer DEFAULT 1 NOT NULL,
	`created_at` text NOT NULL,
	`updated_at` text NOT NULL,
	CONSTRAINT "gamification_household_challenge_inputs_state_check" CHECK("state" in ('active', 'excluded')),
	CONSTRAINT "gamification_household_challenge_inputs_projection_revision_check" CHECK("projection_revision" >= 0),
	CONSTRAINT "gamification_household_challenge_inputs_sync_revision_check" CHECK("sync_revision" > 0)
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS `gamification_household_challenge_instances` (
	`id` text PRIMARY KEY NOT NULL,
	`household_id` text NOT NULL,
	`definition_id` text NOT NULL,
	`definition_version` integer NOT NULL,
	`allowed_source_types` text DEFAULT '[]' NOT NULL,
	`target` integer NOT NULL,
	`unit` text NOT NULL,
	`start_at` text NOT NULL,
	`end_at` text NOT NULL,
	`timezone_basis` text DEFAULT 'household' NOT NULL,
	`timezone_name` text NOT NULL,
	`rule_payload` text DEFAULT '{}' NOT NULL,
	`state` text DEFAULT 'available' NOT NULL,
	`progress` integer DEFAULT 0 NOT NULL,
	`frozen_at` text,
	`last_operation_id` text,
	`projection_revision` integer DEFAULT 0 NOT NULL,
	`sync_revision` integer DEFAULT 1 NOT NULL,
	`created_at` text NOT NULL,
	`updated_at` text NOT NULL,
	CONSTRAINT "gamification_household_challenge_instances_version_check" CHECK("definition_version" > 0),
	CONSTRAINT "gamification_household_challenge_instances_target_check" CHECK("target" > 0),
	CONSTRAINT "gamification_household_challenge_instances_progress_check" CHECK("progress" >= 0),
	CONSTRAINT "gamification_household_challenge_instances_unit_check" CHECK("unit" in ('active_outcomes', 'active_household_days')),
	CONSTRAINT "gamification_household_challenge_instances_timezone_basis_check" CHECK("timezone_basis" = 'household'),
	CONSTRAINT "gamification_household_challenge_instances_state_check" CHECK("state" in ('available', 'active', 'completed', 'cancelled', 'expired')),
	CONSTRAINT "gamification_household_challenge_instances_window_check" CHECK("end_at" > "start_at"),
	CONSTRAINT "gamification_household_challenge_instances_projection_revision_check" CHECK("projection_revision" >= 0),
	CONSTRAINT "gamification_household_challenge_instances_sync_revision_check" CHECK("sync_revision" > 0)
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS `gamification_household_intervals` (
	`id` text PRIMARY KEY NOT NULL,
	`owner_account_id` text NOT NULL,
	`household_id` text NOT NULL,
	`start_revision` integer NOT NULL,
	`started_at` text NOT NULL,
	`ended_at` text,
	`timezone_revision` integer NOT NULL,
	`sync_revision` integer DEFAULT 1 NOT NULL,
	CONSTRAINT "gamification_household_intervals_start_revision_check" CHECK("start_revision" > 0),
	CONSTRAINT "gamification_household_intervals_timezone_revision_check" CHECK("timezone_revision" > 0),
	CONSTRAINT "gamification_household_intervals_sync_revision_check" CHECK("sync_revision" > 0),
	CONSTRAINT "gamification_household_intervals_window_check" CHECK("ended_at" is null or "ended_at" >= "started_at")
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS `gamification_household_outcome_events` (
	`id` text PRIMARY KEY NOT NULL,
	`household_id` text NOT NULL,
	`event_id` text NOT NULL,
	`source_type` text NOT NULL,
	`occurred_at` text NOT NULL,
	`domain_day` text NOT NULL,
	`state` text NOT NULL,
	`sync_revision` integer DEFAULT 1 NOT NULL,
	CONSTRAINT "gamification_household_outcome_events_source_type_check" CHECK("source_type" in ('cooking_session_completed', 'shopping_run_completed', 'meal_plan_completed', 'inventory_consumed', 'recipe_contributed')),
	CONSTRAINT "gamification_household_outcome_events_state_check" CHECK("state" in ('active', 'reversed')),
	CONSTRAINT "gamification_household_outcome_events_sync_revision_check" CHECK("sync_revision" > 0)
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS `gamification_household_participation` (
	`id` text PRIMARY KEY NOT NULL,
	`owner_account_id` text NOT NULL,
	`household_id` text NOT NULL,
	`state` text DEFAULT 'disabled' NOT NULL,
	`participation_revision` integer DEFAULT 0 NOT NULL,
	`last_operation_id` text,
	`effective_at` text NOT NULL,
	`sync_revision` integer DEFAULT 1 NOT NULL,
	`created_at` text NOT NULL,
	`updated_at` text NOT NULL,
	CONSTRAINT "gamification_household_participation_state_check" CHECK("state" in ('enabled', 'disabled')),
	CONSTRAINT "gamification_household_participation_participation_revision_check" CHECK("participation_revision" >= 0),
	CONSTRAINT "gamification_household_participation_sync_revision_check" CHECK("sync_revision" > 0)
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS `gamification_household_progress_weeks` (
	`id` text PRIMARY KEY NOT NULL,
	`household_id` text NOT NULL,
	`week_start` text NOT NULL,
	`cooking_session_count` integer DEFAULT 0 NOT NULL,
	`shopping_run_count` integer DEFAULT 0 NOT NULL,
	`meal_plan_count` integer DEFAULT 0 NOT NULL,
	`inventory_consume_count` integer DEFAULT 0 NOT NULL,
	`recipe_contribution_count` integer DEFAULT 0 NOT NULL,
	`active_days` integer DEFAULT 0 NOT NULL,
	`projection_revision` integer DEFAULT 0 NOT NULL,
	`sync_revision` integer DEFAULT 1 NOT NULL,
	`created_at` text NOT NULL,
	`updated_at` text NOT NULL,
	CONSTRAINT "gamification_household_progress_weeks_counts_check" CHECK("cooking_session_count" >= 0 and "shopping_run_count" >= 0 and "meal_plan_count" >= 0 and "inventory_consume_count" >= 0 and "recipe_contribution_count" >= 0 and "active_days" >= 0),
	CONSTRAINT "gamification_household_progress_weeks_projection_revision_check" CHECK("projection_revision" >= 0),
	CONSTRAINT "gamification_household_progress_weeks_sync_revision_check" CHECK("sync_revision" > 0)
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS `gamification_household_timezone_versions` (
	`id` text PRIMARY KEY NOT NULL,
	`household_id` text NOT NULL,
	`timezone_name` text NOT NULL,
	`effective_at` text NOT NULL,
	`timezone_revision` integer NOT NULL,
	`sync_revision` integer DEFAULT 1 NOT NULL,
	`created_at` text NOT NULL,
	CONSTRAINT "gamification_household_timezone_version_timezone_revision_check" CHECK("timezone_revision" > 0),
	CONSTRAINT "gamification_household_timezone_versions_sync_revision_check" CHECK("sync_revision" > 0)
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS `gamification_legacy_migrations` (
	`id` text PRIMARY KEY NOT NULL,
	`owner_account_id` text NOT NULL,
	`decision` text NOT NULL,
	`legacy_count` integer,
	`legacy_best` integer,
	`legacy_last_date` text,
	`decided_at` text NOT NULL,
	`sync_revision` integer DEFAULT 1 NOT NULL,
	CONSTRAINT "gamification_legacy_migrations_decision_check" CHECK("decision" in ('import', 'restart')),
	CONSTRAINT "gamification_legacy_migrations_count_check" CHECK("legacy_count" is null or "legacy_count" >= 0),
	CONSTRAINT "gamification_legacy_migrations_best_check" CHECK("legacy_best" is null or "legacy_best" >= 0),
	CONSTRAINT "gamification_legacy_migrations_sync_revision_check" CHECK("sync_revision" > 0)
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS `gamification_personal_active_days` (
	`id` text PRIMARY KEY NOT NULL,
	`owner_account_id` text NOT NULL,
	`domain_day` text NOT NULL,
	`state` text NOT NULL,
	`projection_revision` integer DEFAULT 0 NOT NULL,
	`sync_revision` integer DEFAULT 1 NOT NULL,
	`created_at` text NOT NULL,
	`updated_at` text NOT NULL,
	CONSTRAINT "gamification_personal_active_days_state_check" CHECK("state" in ('active', 'inactive')),
	CONSTRAINT "gamification_personal_active_days_projection_revision_check" CHECK("projection_revision" >= 0),
	CONSTRAINT "gamification_personal_active_days_sync_revision_check" CHECK("sync_revision" > 0)
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS `gamification_personal_contributions` (
	`id` text PRIMARY KEY NOT NULL,
	`owner_account_id` text NOT NULL,
	`household_id` text NOT NULL,
	`outcome_id` text NOT NULL,
	`state` text NOT NULL,
	`projection_revision` integer DEFAULT 0 NOT NULL,
	`sync_revision` integer DEFAULT 1 NOT NULL,
	`created_at` text NOT NULL,
	`updated_at` text NOT NULL,
	CONSTRAINT "gamification_personal_contributions_state_check" CHECK("state" in ('active', 'reversed')),
	CONSTRAINT "gamification_personal_contributions_projection_revision_check" CHECK("projection_revision" >= 0),
	CONSTRAINT "gamification_personal_contributions_sync_revision_check" CHECK("sync_revision" > 0)
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS `gamification_personal_intervals` (
	`id` text PRIMARY KEY NOT NULL,
	`owner_account_id` text NOT NULL,
	`start_revision` integer NOT NULL,
	`started_at` text NOT NULL,
	`ended_at` text,
	`timezone_revision` integer NOT NULL,
	`sync_revision` integer DEFAULT 1 NOT NULL,
	CONSTRAINT "gamification_personal_intervals_start_revision_check" CHECK("start_revision" > 0),
	CONSTRAINT "gamification_personal_intervals_timezone_revision_check" CHECK("timezone_revision" > 0),
	CONSTRAINT "gamification_personal_intervals_sync_revision_check" CHECK("sync_revision" > 0),
	CONSTRAINT "gamification_personal_intervals_window_check" CHECK("ended_at" is null or "ended_at" >= "started_at")
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS `gamification_personal_participation` (
	`id` text PRIMARY KEY NOT NULL,
	`owner_account_id` text NOT NULL,
	`state` text DEFAULT 'disabled' NOT NULL,
	`participation_revision` integer DEFAULT 0 NOT NULL,
	`last_operation_id` text,
	`effective_at` text NOT NULL,
	`personal_reset_revision` integer DEFAULT 0 NOT NULL,
	`sync_revision` integer DEFAULT 1 NOT NULL,
	`created_at` text NOT NULL,
	`updated_at` text NOT NULL,
	CONSTRAINT "gamification_personal_participation_state_check" CHECK("state" in ('enabled', 'disabled')),
	CONSTRAINT "gamification_personal_participation_participation_revision_check" CHECK("participation_revision" >= 0),
	CONSTRAINT "gamification_personal_participation_personal_reset_revision_check" CHECK("personal_reset_revision" >= 0),
	CONSTRAINT "gamification_personal_participation_sync_revision_check" CHECK("sync_revision" > 0)
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS `gamification_personal_streaks` (
	`id` text PRIMARY KEY NOT NULL,
	`owner_account_id` text NOT NULL,
	`current_streak` integer DEFAULT 0 NOT NULL,
	`best_streak` integer DEFAULT 0 NOT NULL,
	`fold_revision` integer DEFAULT 0 NOT NULL,
	`projection_revision` integer DEFAULT 0 NOT NULL,
	`sync_revision` integer DEFAULT 1 NOT NULL,
	`created_at` text NOT NULL,
	`updated_at` text NOT NULL,
	CONSTRAINT "gamification_personal_streaks_current_streak_check" CHECK("current_streak" >= 0),
	CONSTRAINT "gamification_personal_streaks_best_streak_check" CHECK("best_streak" >= 0),
	CONSTRAINT "gamification_personal_streaks_fold_revision_check" CHECK("fold_revision" >= 0),
	CONSTRAINT "gamification_personal_streaks_projection_revision_check" CHECK("projection_revision" >= 0),
	CONSTRAINT "gamification_personal_streaks_sync_revision_check" CHECK("sync_revision" > 0)
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS `gamification_private_challenge_definitions` (
	`id` text PRIMARY KEY NOT NULL,
	`definition_id` text NOT NULL,
	`definition_version` integer NOT NULL,
	`allowed_source_types` text DEFAULT '[]' NOT NULL,
	`target` integer NOT NULL,
	`unit` text NOT NULL,
	`start_at` text NOT NULL,
	`end_at` text NOT NULL,
	`timezone_basis` text DEFAULT 'account' NOT NULL,
	`rule_payload` text DEFAULT '{}' NOT NULL,
	`effective_at` text NOT NULL,
	`sync_revision` integer DEFAULT 1 NOT NULL,
	CONSTRAINT "gamification_private_challenge_definitions_version_check" CHECK("definition_version" > 0),
	CONSTRAINT "gamification_private_challenge_definitions_target_check" CHECK("target" > 0),
	CONSTRAINT "gamification_private_challenge_definitions_unit_check" CHECK("unit" in ('active_outcomes', 'active_personal_contributions', 'active_meal_logs')),
	CONSTRAINT "gamification_private_challenge_definitions_timezone_basis_check" CHECK("timezone_basis" = 'account'),
	CONSTRAINT "gamification_private_challenge_definitions_window_check" CHECK("end_at" > "start_at"),
	CONSTRAINT "gamification_private_challenge_definitions_sync_revision_check" CHECK("sync_revision" > 0)
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS `gamification_private_challenge_inputs` (
	`id` text PRIMARY KEY NOT NULL,
	`instance_id` text NOT NULL,
	`owner_account_id` text NOT NULL,
	`source_outcome_id` text NOT NULL,
	`state` text NOT NULL,
	`projection_revision` integer DEFAULT 0 NOT NULL,
	`sync_revision` integer DEFAULT 1 NOT NULL,
	`created_at` text NOT NULL,
	`updated_at` text NOT NULL,
	CONSTRAINT "gamification_private_challenge_inputs_state_check" CHECK("state" in ('active', 'excluded')),
	CONSTRAINT "gamification_private_challenge_inputs_projection_revision_check" CHECK("projection_revision" >= 0),
	CONSTRAINT "gamification_private_challenge_inputs_sync_revision_check" CHECK("sync_revision" > 0)
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS `gamification_private_challenge_instances` (
	`id` text PRIMARY KEY NOT NULL,
	`owner_account_id` text NOT NULL,
	`definition_id` text NOT NULL,
	`definition_version` integer NOT NULL,
	`allowed_source_types` text DEFAULT '[]' NOT NULL,
	`target` integer NOT NULL,
	`unit` text NOT NULL,
	`start_at` text NOT NULL,
	`end_at` text NOT NULL,
	`timezone_basis` text DEFAULT 'account' NOT NULL,
	`timezone_name` text NOT NULL,
	`rule_payload` text DEFAULT '{}' NOT NULL,
	`state` text DEFAULT 'available' NOT NULL,
	`progress` integer DEFAULT 0 NOT NULL,
	`frozen_at` text,
	`last_operation_id` text,
	`projection_revision` integer DEFAULT 0 NOT NULL,
	`sync_revision` integer DEFAULT 1 NOT NULL,
	`created_at` text NOT NULL,
	`updated_at` text NOT NULL,
	CONSTRAINT "gamification_private_challenge_instances_version_check" CHECK("definition_version" > 0),
	CONSTRAINT "gamification_private_challenge_instances_target_check" CHECK("target" > 0),
	CONSTRAINT "gamification_private_challenge_instances_progress_check" CHECK("progress" >= 0),
	CONSTRAINT "gamification_private_challenge_instances_unit_check" CHECK("unit" in ('active_outcomes', 'active_personal_contributions', 'active_meal_logs')),
	CONSTRAINT "gamification_private_challenge_instances_timezone_basis_check" CHECK("timezone_basis" = 'account'),
	CONSTRAINT "gamification_private_challenge_instances_state_check" CHECK("state" in ('available', 'active', 'completed', 'left', 'expired')),
	CONSTRAINT "gamification_private_challenge_instances_window_check" CHECK("end_at" > "start_at"),
	CONSTRAINT "gamification_private_challenge_instances_projection_revision_check" CHECK("projection_revision" >= 0),
	CONSTRAINT "gamification_private_challenge_instances_sync_revision_check" CHECK("sync_revision" > 0)
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS `gamification_private_evidence` (
	`id` text PRIMARY KEY NOT NULL,
	`owner_account_id` text NOT NULL,
	`source_type` text DEFAULT 'private_meal_log_saved' NOT NULL,
	`source_definition_version` integer DEFAULT 1 NOT NULL,
	`source_completion_id` text NOT NULL,
	`operation_id` text NOT NULL,
	`action` text NOT NULL,
	`occurred_at` text NOT NULL,
	`domain_day` text NOT NULL,
	`payload` text DEFAULT '{}' NOT NULL,
	`projection_state` text DEFAULT 'projection_pending' NOT NULL,
	`source_revision` integer,
	`timezone_revision` integer DEFAULT 1 NOT NULL,
	`created_at` text NOT NULL,
	`sync_revision` integer DEFAULT 1 NOT NULL,
	CONSTRAINT "gamification_private_evidence_source_type_check" CHECK("source_type" = 'private_meal_log_saved'),
	CONSTRAINT "gamification_private_evidence_action_check" CHECK("action" in ('complete', 'reverse', 'restore')),
	CONSTRAINT "gamification_private_evidence_projection_state_check" CHECK("projection_state" in ('projection_pending', 'projection_confirmed', 'projection_failed')),
	CONSTRAINT "gamification_private_evidence_source_definition_version_check" CHECK("source_definition_version" > 0),
	CONSTRAINT "gamification_private_evidence_source_revision_check" CHECK("source_revision" is null or "source_revision" > 0),
	CONSTRAINT "gamification_private_evidence_timezone_revision_check" CHECK("timezone_revision" > 0),
	CONSTRAINT "gamification_private_evidence_sync_revision_check" CHECK("sync_revision" > 0)
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS `gamification_private_source_outcomes` (
	`id` text PRIMARY KEY NOT NULL,
	`scope_type` text DEFAULT 'account' NOT NULL,
	`scope_id` text NOT NULL,
	`source_type` text NOT NULL,
	`source_definition_version` integer NOT NULL,
	`source_completion_id` text NOT NULL,
	`logical_source_key` text NOT NULL,
	`occurred_at` text NOT NULL,
	`domain_day` text NOT NULL,
	`timezone_revision` integer NOT NULL,
	`state` text NOT NULL,
	`source_revision` integer NOT NULL,
	`last_operation_id` text,
	`evidence_id` text,
	`sync_revision` integer DEFAULT 1 NOT NULL,
	`created_at` text NOT NULL,
	`updated_at` text NOT NULL,
	CONSTRAINT "gamification_private_source_outcomes_scope_contract" CHECK("scope_type" = 'account' and "source_type" = 'private_meal_log_saved'),
	CONSTRAINT "gamification_private_source_outcomes_state_check" CHECK("state" in ('active', 'reversed')),
	CONSTRAINT "gamification_private_source_outcomes_definition_version_check" CHECK("source_definition_version" > 0),
	CONSTRAINT "gamification_private_source_outcomes_source_revision_check" CHECK("source_revision" > 0),
	CONSTRAINT "gamification_private_source_outcomes_timezone_revision_check" CHECK("timezone_revision" > 0),
	CONSTRAINT "gamification_private_source_outcomes_sync_revision_check" CHECK("sync_revision" > 0)
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS `gamification_protection_days` (
	`id` text PRIMARY KEY NOT NULL,
	`owner_account_id` text NOT NULL,
	`domain_day` text NOT NULL,
	`state` text NOT NULL,
	`projection_revision` integer DEFAULT 0 NOT NULL,
	`sync_revision` integer DEFAULT 1 NOT NULL,
	`created_at` text NOT NULL,
	`updated_at` text NOT NULL,
	CONSTRAINT "gamification_protection_days_state_check" CHECK("state" in ('protected', 'released')),
	CONSTRAINT "gamification_protection_days_projection_revision_check" CHECK("projection_revision" >= 0),
	CONSTRAINT "gamification_protection_days_sync_revision_check" CHECK("sync_revision" > 0)
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS `gamification_source_definitions` (
	`id` text PRIMARY KEY NOT NULL,
	`source_type` text NOT NULL,
	`scope_type` text NOT NULL,
	`version` integer NOT NULL,
	`completion_id_kind` text NOT NULL,
	`effective_at` text NOT NULL,
	`sync_revision` integer DEFAULT 1 NOT NULL,
	CONSTRAINT "gamification_source_definitions_source_type_check" CHECK("source_type" in ('cooking_session_completed', 'shopping_run_completed', 'meal_plan_completed', 'inventory_consumed', 'recipe_contributed', 'private_meal_log_saved')),
	CONSTRAINT "gamification_source_definitions_scope_type_check" CHECK("scope_type" in ('household', 'account')),
	CONSTRAINT "gamification_source_definitions_scope_contract" CHECK(("source_type" = 'private_meal_log_saved' and "scope_type" = 'account') or ("source_type" <> 'private_meal_log_saved' and "scope_type" = 'household')),
	CONSTRAINT "gamification_source_definitions_completion_id_kind_check" CHECK("completion_id_kind" in ('client_uuid', 'server_uuid')),
	CONSTRAINT "gamification_source_definitions_version_check" CHECK("version" > 0),
	CONSTRAINT "gamification_source_definitions_sync_revision_check" CHECK("sync_revision" > 0)
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS `gamification_source_operations` (
	`id` text PRIMARY KEY NOT NULL,
	`actor_account_id` text NOT NULL,
	`operation_id` text NOT NULL,
	`scope_type` text NOT NULL,
	`scope_id` text NOT NULL,
	`source_type` text NOT NULL,
	`source_definition_version` integer NOT NULL,
	`source_completion_id` text NOT NULL,
	`action` text NOT NULL,
	`occurred_at` text NOT NULL,
	`domain_day` text NOT NULL,
	`payload_digest` text NOT NULL,
	`source_revision` integer NOT NULL,
	`result_state` text NOT NULL,
	`logical_source_key` text NOT NULL,
	`accepted_at` text NOT NULL,
	`sync_revision` integer DEFAULT 1 NOT NULL,
	CONSTRAINT "gamification_source_operations_scope_type_check" CHECK("scope_type" in ('household', 'account')),
	CONSTRAINT "gamification_source_operations_scope_contract" CHECK(("source_type" = 'private_meal_log_saved' and "scope_type" = 'account') or ("source_type" <> 'private_meal_log_saved' and "scope_type" = 'household')),
	CONSTRAINT "gamification_source_operations_action_check" CHECK("action" in ('complete', 'reverse', 'restore')),
	CONSTRAINT "gamification_source_operations_result_state_check" CHECK("result_state" in ('active', 'reversed')),
	CONSTRAINT "gamification_source_operations_source_definition_version_check" CHECK("source_definition_version" > 0),
	CONSTRAINT "gamification_source_operations_source_revision_check" CHECK("source_revision" > 0),
	CONSTRAINT "gamification_source_operations_sync_revision_check" CHECK("sync_revision" > 0)
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS `gamification_xp_grants` (
	`id` text PRIMARY KEY NOT NULL,
	`owner_account_id` text NOT NULL,
	`rule_id` text NOT NULL,
	`rule_version` integer NOT NULL,
	`awarded_xp` integer NOT NULL,
	`source_outcome_id` text,
	`contribution_id` text,
	`state` text NOT NULL,
	`projection_revision` integer DEFAULT 0 NOT NULL,
	`sync_revision` integer DEFAULT 1 NOT NULL,
	`created_at` text NOT NULL,
	`updated_at` text NOT NULL,
	CONSTRAINT "gamification_xp_grants_rule_version_check" CHECK("rule_version" > 0),
	CONSTRAINT "gamification_xp_grants_awarded_xp_check" CHECK("awarded_xp" >= 0),
	CONSTRAINT "gamification_xp_grants_state_check" CHECK("state" in ('active', 'neutralized')),
	CONSTRAINT "gamification_xp_grants_source_reference_check" CHECK(("source_outcome_id" is not null) <> ("contribution_id" is not null)),
	CONSTRAINT "gamification_xp_grants_projection_revision_check" CHECK("projection_revision" >= 0),
	CONSTRAINT "gamification_xp_grants_sync_revision_check" CHECK("sync_revision" > 0)
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS `gamification_xp_rules` (
	`id` text PRIMARY KEY NOT NULL,
	`rule_id` text NOT NULL,
	`rule_version` integer NOT NULL,
	`awarded_xp` integer NOT NULL,
	`allowed_source_types` text DEFAULT '[]' NOT NULL,
	`effective_at` text NOT NULL,
	`sync_revision` integer DEFAULT 1 NOT NULL,
	CONSTRAINT "gamification_xp_rules_rule_version_check" CHECK("rule_version" > 0),
	CONSTRAINT "gamification_xp_rules_awarded_xp_check" CHECK("awarded_xp" >= 0),
	CONSTRAINT "gamification_xp_rules_sync_revision_check" CHECK("sync_revision" > 0)
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS `private_meal_logs` (
	`id` text PRIMARY KEY NOT NULL,
	`owner_account_id` text NOT NULL,
	`state` text DEFAULT 'active' NOT NULL,
	`occurred_at` text NOT NULL,
	`domain_day` text NOT NULL,
	`timezone_revision` integer DEFAULT 1 NOT NULL,
	`position_count` integer DEFAULT 0 NOT NULL,
	`active_position_count` integer DEFAULT 0 NOT NULL,
	`last_operation_id` text,
	`evidence_id` text,
	`source_revision` integer DEFAULT 0 NOT NULL,
	`sync_revision` integer DEFAULT 1 NOT NULL,
	`created_at` text NOT NULL,
	`updated_at` text NOT NULL,
	`deleted_at` text,
	CONSTRAINT "private_meal_logs_state_check" CHECK("state" in ('active', 'deleted')),
	CONSTRAINT "private_meal_logs_state_tombstone_check" CHECK(("state" = 'active' and "deleted_at" is null) or ("state" = 'deleted' and "deleted_at" is not null)),
	CONSTRAINT "private_meal_logs_timezone_revision_check" CHECK("timezone_revision" > 0),
	CONSTRAINT "private_meal_logs_source_revision_check" CHECK("source_revision" >= 0),
	CONSTRAINT "private_meal_logs_sync_revision_check" CHECK("sync_revision" > 0),
	CONSTRAINT "private_meal_logs_active_positions_check" CHECK("active_position_count" >= 0 and "active_position_count" <= "position_count")
);
--> statement-breakpoint
ALTER TABLE `recipe_publications` ADD `source_revision` integer DEFAULT 0 NOT NULL;--> statement-breakpoint
ALTER TABLE `recipe_publications` ADD `logical_source_key` text DEFAULT '' NOT NULL;--> statement-breakpoint
ALTER TABLE `recipe_publications` ADD `payload_digest` text DEFAULT '' NOT NULL;--> statement-breakpoint
ALTER TABLE `recipe_publications` ADD `projection_state` text DEFAULT 'projection_pending' NOT NULL;--> statement-breakpoint
ALTER TABLE `recipe_publications` ADD `timezone_revision` integer DEFAULT 1 NOT NULL;--> statement-breakpoint
ALTER TABLE `shopping_runs` ADD `source_revision` integer;--> statement-breakpoint
PRAGMA foreign_keys=OFF;--> statement-breakpoint
CREATE TABLE IF NOT EXISTS `__new_recipe_publications` (
	`id` text PRIMARY KEY NOT NULL,
	`recipe_id` text NOT NULL,
	`household_id` text NOT NULL,
	`actor_account_id` text,
	`source_type` text DEFAULT 'recipe_contributed' NOT NULL,
	`completion_operation_id` text NOT NULL,
	`last_operation_id` text NOT NULL,
	`state` text NOT NULL,
	`source_revision` integer DEFAULT 0 NOT NULL,
	`logical_source_key` text DEFAULT '' NOT NULL,
	`payload_digest` text DEFAULT '' NOT NULL,
	`projection_state` text DEFAULT 'projection_pending' NOT NULL,
	`timezone_revision` integer DEFAULT 1 NOT NULL,
	`occurred_at` text NOT NULL,
	`domain_day` text NOT NULL,
	`created_at` text NOT NULL,
	`updated_at` text NOT NULL,
	CONSTRAINT "recipe_publications_source_type_check" CHECK("source_type" = 'recipe_contributed'),
	CONSTRAINT "recipe_publications_state_check" CHECK("state" in ('active', 'reversed')),
	CONSTRAINT "recipe_publications_source_revision_check" CHECK("source_revision" >= 0),
	CONSTRAINT "recipe_publications_projection_state_check" CHECK("projection_state" in ('projection_pending', 'projection_confirmed', 'projection_failed')),
	CONSTRAINT "recipe_publications_timezone_revision_check" CHECK("timezone_revision" > 0)
);
--> statement-breakpoint
INSERT INTO `__new_recipe_publications`(`id`, `recipe_id`, `household_id`, `actor_account_id`, `source_type`, `completion_operation_id`, `last_operation_id`, `state`, `occurred_at`, `domain_day`, `created_at`, `updated_at`) SELECT `id`, `recipe_id`, `household_id`, `actor_account_id`, `source_type`, `completion_operation_id`, `last_operation_id`, `state`, `occurred_at`, `domain_day`, `created_at`, `updated_at` FROM `recipe_publications`;--> statement-breakpoint
DROP TABLE `recipe_publications`;--> statement-breakpoint
ALTER TABLE `__new_recipe_publications` RENAME TO `recipe_publications`;--> statement-breakpoint
PRAGMA foreign_keys=ON;--> statement-breakpoint
PRAGMA foreign_keys=OFF;--> statement-breakpoint
CREATE TABLE IF NOT EXISTS `__new_shopping_runs` (
	`id` text PRIMARY KEY NOT NULL,
	`household_id` text NOT NULL,
	`actor_user_id` text,
	`source_type` text DEFAULT 'shopping_run_completed' NOT NULL,
	`completion_operation_id` text NOT NULL,
	`last_operation_id` text NOT NULL,
	`state` text NOT NULL,
	`transfer_leg_count` integer NOT NULL,
	`inventory_item_count` integer NOT NULL,
	`source_revision` integer,
	`occurred_at` text NOT NULL,
	`domain_day` text NOT NULL,
	`created_at` text NOT NULL,
	`updated_at` text NOT NULL,
	CONSTRAINT "shopping_runs_source_type_check" CHECK("source_type" = 'shopping_run_completed'),
	CONSTRAINT "shopping_runs_state_check" CHECK("state" in ('active', 'reversed')),
	CONSTRAINT "shopping_runs_transfer_count_check" CHECK("transfer_leg_count" > 0),
	CONSTRAINT "shopping_runs_inventory_count_check" CHECK("inventory_item_count" > 0),
	CONSTRAINT "shopping_runs_source_revision_check" CHECK("source_revision" is null or "source_revision" > 0)
);
--> statement-breakpoint
INSERT INTO `__new_shopping_runs`(`id`, `household_id`, `actor_user_id`, `source_type`, `completion_operation_id`, `last_operation_id`, `state`, `transfer_leg_count`, `inventory_item_count`, `occurred_at`, `domain_day`, `created_at`, `updated_at`) SELECT `id`, `household_id`, `actor_user_id`, `source_type`, `completion_operation_id`, `last_operation_id`, `state`, `transfer_leg_count`, `inventory_item_count`, `occurred_at`, `domain_day`, `created_at`, `updated_at` FROM `shopping_runs`;--> statement-breakpoint
DROP TABLE `shopping_runs`;--> statement-breakpoint
ALTER TABLE `__new_shopping_runs` RENAME TO `shopping_runs`;--> statement-breakpoint
PRAGMA foreign_keys=ON;--> statement-breakpoint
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
	CONSTRAINT "transactions_operation_id_move_type" CHECK("operation_id" is null or "type" in ('in', 'out')),
	CONSTRAINT "transactions_notes_length_check" CHECK("notes" is null or length("notes") <= 500)
);
--> statement-breakpoint
INSERT INTO `__new_transactions`(`id`, `operation_id`, `consume_operation_id`, `consume_action`, `reversal_of`, `household_id`, `fridge_item_id`, `product_id`, `actor`, `type`, `quantity`, `location_id`, `reason`, `previous_expiry_date`, `origin_item_id`, `origin_quantity`, `notes`, `undone`, `sync_sequence`, `created_at`, `updated_at`, `deleted_at`, `_dirty`) SELECT `id`, `operation_id`, `consume_operation_id`, `consume_action`, `reversal_of`, `household_id`, `fridge_item_id`, `product_id`, `actor`, `type`, `quantity`, `location_id`, `reason`, `previous_expiry_date`, `origin_item_id`, `origin_quantity`, `notes`, `undone`, `sync_sequence`, `created_at`, `updated_at`, `deleted_at`, `_dirty` FROM `transactions`;--> statement-breakpoint
DROP TABLE `transactions`;--> statement-breakpoint
ALTER TABLE `__new_transactions` RENAME TO `transactions`;--> statement-breakpoint
PRAGMA foreign_keys=ON;--> statement-breakpoint
CREATE UNIQUE INDEX IF NOT EXISTS `recipe_publications_completion_operation_idx` ON `recipe_publications` (`completion_operation_id`);--> statement-breakpoint
CREATE INDEX IF NOT EXISTS `recipe_publications_household_idx` ON `recipe_publications` (`household_id`,`updated_at`,`id`);--> statement-breakpoint
CREATE UNIQUE INDEX IF NOT EXISTS `shopping_runs_completion_operation_idx` ON `shopping_runs` (`completion_operation_id`);--> statement-breakpoint
CREATE INDEX IF NOT EXISTS `shopping_runs_household_idx` ON `shopping_runs` (`household_id`,`updated_at`,`id`);--> statement-breakpoint
CREATE INDEX IF NOT EXISTS `transactions_hh_idx` ON `transactions` (`household_id`,`created_at`);--> statement-breakpoint
CREATE INDEX IF NOT EXISTS `transactions_fridge_item_idx` ON `transactions` (`fridge_item_id`);--> statement-breakpoint
CREATE INDEX IF NOT EXISTS `transactions_operation_idx` ON `transactions` (`operation_id`);--> statement-breakpoint
CREATE INDEX IF NOT EXISTS `transactions_reversal_idx` ON `transactions` (`reversal_of`);--> statement-breakpoint
CREATE INDEX IF NOT EXISTS `transactions_consume_operation_idx` ON `transactions` (`household_id`,`consume_operation_id`);--> statement-breakpoint
CREATE UNIQUE INDEX IF NOT EXISTS `transactions_consume_source_action_idx` ON `transactions` (`household_id`,`consume_operation_id`,`consume_action`) WHERE "transactions"."consume_operation_id" is not null;--> statement-breakpoint
CREATE UNIQUE INDEX IF NOT EXISTS `transactions_single_reversal_idx` ON `transactions` (`household_id`,`reversal_of`) WHERE "transactions"."reversal_of" is not null and "transactions"."operation_id" is null;--> statement-breakpoint
CREATE UNIQUE INDEX IF NOT EXISTS `transactions_move_reversal_type_idx` ON `transactions` (`household_id`,`reversal_of`,`type`) WHERE "transactions"."reversal_of" is not null and "transactions"."operation_id" is not null;--> statement-breakpoint
CREATE UNIQUE INDEX IF NOT EXISTS `transactions_operation_type_idx` ON `transactions` (`operation_id`,`type`) WHERE "transactions"."operation_id" is not null;--> statement-breakpoint
CREATE INDEX IF NOT EXISTS `transactions_dirty_idx` ON `transactions` (`_dirty`) WHERE "transactions"."_dirty" = 1;--> statement-breakpoint
CREATE UNIQUE INDEX IF NOT EXISTS `gamification_account_timezone_versions_revision_unique` ON `gamification_account_timezone_versions` (`owner_account_id`,`timezone_revision`);--> statement-breakpoint
CREATE UNIQUE INDEX IF NOT EXISTS `gamification_account_timezone_versions_effective_unique` ON `gamification_account_timezone_versions` (`owner_account_id`,`effective_at`);--> statement-breakpoint
CREATE INDEX IF NOT EXISTS `gamification_account_timezone_effective_idx` ON `gamification_account_timezone_versions` (`owner_account_id`,`effective_at`);--> statement-breakpoint
CREATE INDEX IF NOT EXISTS `gamification_account_timezone_versions_cursor_idx` ON `gamification_account_timezone_versions` (`owner_account_id`,`sync_revision`,`id`);--> statement-breakpoint
CREATE UNIQUE INDEX IF NOT EXISTS `gamification_achievement_definitions_version_unique` ON `gamification_achievement_definitions` (`definition_id`,`definition_version`);--> statement-breakpoint
CREATE INDEX IF NOT EXISTS `gamification_achievement_definitions_cursor_idx` ON `gamification_achievement_definitions` (`sync_revision`,`id`);--> statement-breakpoint
CREATE UNIQUE INDEX IF NOT EXISTS `gamification_achievement_states_definition_unique` ON `gamification_achievement_states` (`owner_account_id`,`definition_id`,`definition_version`);--> statement-breakpoint
CREATE INDEX IF NOT EXISTS `gamification_achievement_states_cursor_idx` ON `gamification_achievement_states` (`owner_account_id`,`projection_revision`,`id`);--> statement-breakpoint
CREATE UNIQUE INDEX IF NOT EXISTS `gamification_command_results_actor_operation_unique` ON `gamification_command_results` (`actor_account_id`,`operation_id`);--> statement-breakpoint
CREATE INDEX IF NOT EXISTS `gamification_command_results_cursor_idx` ON `gamification_command_results` (`actor_account_id`,`sync_revision`,`id`);--> statement-breakpoint
CREATE UNIQUE INDEX IF NOT EXISTS `gamification_household_challenge_definitions_version_unique` ON `gamification_household_challenge_definitions` (`definition_id`,`definition_version`);--> statement-breakpoint
CREATE INDEX IF NOT EXISTS `gamification_household_challenge_definitions_cursor_idx` ON `gamification_household_challenge_definitions` (`sync_revision`,`id`);--> statement-breakpoint
CREATE UNIQUE INDEX IF NOT EXISTS `gamification_household_challenge_inputs_event_unique` ON `gamification_household_challenge_inputs` (`instance_id`,`event_id`);--> statement-breakpoint
CREATE INDEX IF NOT EXISTS `gamification_household_challenge_inputs_cursor_idx` ON `gamification_household_challenge_inputs` (`household_id`,`projection_revision`,`id`);--> statement-breakpoint
CREATE INDEX IF NOT EXISTS `gamification_household_challenge_instances_cursor_idx` ON `gamification_household_challenge_instances` (`household_id`,`projection_revision`,`id`);--> statement-breakpoint
CREATE INDEX IF NOT EXISTS `gamification_household_challenge_instances_state_idx` ON `gamification_household_challenge_instances` (`household_id`,`state`);--> statement-breakpoint
CREATE UNIQUE INDEX IF NOT EXISTS `gamification_household_intervals_revision_unique` ON `gamification_household_intervals` (`owner_account_id`,`household_id`,`start_revision`);--> statement-breakpoint
CREATE INDEX IF NOT EXISTS `gamification_household_intervals_active_idx` ON `gamification_household_intervals` (`owner_account_id`,`household_id`,`started_at`) WHERE "gamification_household_intervals"."ended_at" is null;--> statement-breakpoint
CREATE INDEX IF NOT EXISTS `gamification_household_intervals_cursor_idx` ON `gamification_household_intervals` (`owner_account_id`,`sync_revision`,`id`);--> statement-breakpoint
CREATE UNIQUE INDEX IF NOT EXISTS `gamification_household_outcome_events_event_unique` ON `gamification_household_outcome_events` (`household_id`,`event_id`);--> statement-breakpoint
CREATE INDEX IF NOT EXISTS `gamification_household_outcome_events_cursor_idx` ON `gamification_household_outcome_events` (`household_id`,`sync_revision`,`id`);--> statement-breakpoint
CREATE UNIQUE INDEX IF NOT EXISTS `gamification_household_participation_pair_unique` ON `gamification_household_participation` (`owner_account_id`,`household_id`);--> statement-breakpoint
CREATE INDEX IF NOT EXISTS `gamification_household_participation_revision_idx` ON `gamification_household_participation` (`owner_account_id`,`household_id`,`participation_revision`);--> statement-breakpoint
CREATE INDEX IF NOT EXISTS `gamification_household_participation_cursor_idx` ON `gamification_household_participation` (`owner_account_id`,`sync_revision`,`id`);--> statement-breakpoint
CREATE UNIQUE INDEX IF NOT EXISTS `gamification_household_progress_weeks_week_unique` ON `gamification_household_progress_weeks` (`household_id`,`week_start`);--> statement-breakpoint
CREATE INDEX IF NOT EXISTS `gamification_household_progress_weeks_cursor_idx` ON `gamification_household_progress_weeks` (`household_id`,`projection_revision`,`id`);--> statement-breakpoint
CREATE UNIQUE INDEX IF NOT EXISTS `gamification_household_timezone_versions_revision_unique` ON `gamification_household_timezone_versions` (`household_id`,`timezone_revision`);--> statement-breakpoint
CREATE UNIQUE INDEX IF NOT EXISTS `gamification_household_timezone_versions_effective_unique` ON `gamification_household_timezone_versions` (`household_id`,`effective_at`);--> statement-breakpoint
CREATE INDEX IF NOT EXISTS `gamification_household_timezone_effective_idx` ON `gamification_household_timezone_versions` (`household_id`,`effective_at`);--> statement-breakpoint
CREATE INDEX IF NOT EXISTS `gamification_household_timezone_versions_cursor_idx` ON `gamification_household_timezone_versions` (`household_id`,`sync_revision`,`id`);--> statement-breakpoint
CREATE UNIQUE INDEX IF NOT EXISTS `gamification_legacy_migrations_account_unique` ON `gamification_legacy_migrations` (`owner_account_id`);--> statement-breakpoint
CREATE INDEX IF NOT EXISTS `gamification_legacy_migrations_cursor_idx` ON `gamification_legacy_migrations` (`owner_account_id`,`sync_revision`,`id`);--> statement-breakpoint
CREATE UNIQUE INDEX IF NOT EXISTS `gamification_personal_active_days_day_unique` ON `gamification_personal_active_days` (`owner_account_id`,`domain_day`);--> statement-breakpoint
CREATE INDEX IF NOT EXISTS `gamification_personal_active_days_cursor_idx` ON `gamification_personal_active_days` (`owner_account_id`,`projection_revision`,`id`);--> statement-breakpoint
CREATE UNIQUE INDEX IF NOT EXISTS `gamification_personal_contributions_outcome_unique` ON `gamification_personal_contributions` (`owner_account_id`,`outcome_id`);--> statement-breakpoint
CREATE INDEX IF NOT EXISTS `gamification_personal_contributions_cursor_idx` ON `gamification_personal_contributions` (`owner_account_id`,`projection_revision`,`id`);--> statement-breakpoint
CREATE UNIQUE INDEX IF NOT EXISTS `gamification_personal_intervals_revision_unique` ON `gamification_personal_intervals` (`owner_account_id`,`start_revision`);--> statement-breakpoint
CREATE INDEX IF NOT EXISTS `gamification_personal_intervals_active_idx` ON `gamification_personal_intervals` (`owner_account_id`,`started_at`) WHERE "gamification_personal_intervals"."ended_at" is null;--> statement-breakpoint
CREATE INDEX IF NOT EXISTS `gamification_personal_intervals_cursor_idx` ON `gamification_personal_intervals` (`owner_account_id`,`sync_revision`,`id`);--> statement-breakpoint
CREATE UNIQUE INDEX IF NOT EXISTS `gamification_personal_participation_account_unique` ON `gamification_personal_participation` (`owner_account_id`);--> statement-breakpoint
CREATE INDEX IF NOT EXISTS `gamification_personal_participation_revision_idx` ON `gamification_personal_participation` (`owner_account_id`,`participation_revision`);--> statement-breakpoint
CREATE UNIQUE INDEX IF NOT EXISTS `gamification_personal_streaks_account_unique` ON `gamification_personal_streaks` (`owner_account_id`);--> statement-breakpoint
CREATE UNIQUE INDEX IF NOT EXISTS `gamification_private_challenge_definitions_version_unique` ON `gamification_private_challenge_definitions` (`definition_id`,`definition_version`);--> statement-breakpoint
CREATE INDEX IF NOT EXISTS `gamification_private_challenge_definitions_cursor_idx` ON `gamification_private_challenge_definitions` (`sync_revision`,`id`);--> statement-breakpoint
CREATE UNIQUE INDEX IF NOT EXISTS `gamification_private_challenge_inputs_source_unique` ON `gamification_private_challenge_inputs` (`instance_id`,`source_outcome_id`);--> statement-breakpoint
CREATE INDEX IF NOT EXISTS `gamification_private_challenge_inputs_cursor_idx` ON `gamification_private_challenge_inputs` (`owner_account_id`,`projection_revision`,`id`);--> statement-breakpoint
CREATE INDEX IF NOT EXISTS `gamification_private_challenge_instances_cursor_idx` ON `gamification_private_challenge_instances` (`owner_account_id`,`projection_revision`,`id`);--> statement-breakpoint
CREATE INDEX IF NOT EXISTS `gamification_private_challenge_instances_state_idx` ON `gamification_private_challenge_instances` (`owner_account_id`,`state`);--> statement-breakpoint
CREATE UNIQUE INDEX IF NOT EXISTS `gamification_private_evidence_operation_unique` ON `gamification_private_evidence` (`owner_account_id`,`operation_id`);--> statement-breakpoint
CREATE UNIQUE INDEX IF NOT EXISTS `gamification_private_evidence_source_key_unique` ON `gamification_private_evidence` (`owner_account_id`,`source_completion_id`,`operation_id`);--> statement-breakpoint
CREATE INDEX IF NOT EXISTS `gamification_private_evidence_cursor_idx` ON `gamification_private_evidence` (`owner_account_id`,`sync_revision`,`id`);--> statement-breakpoint
CREATE UNIQUE INDEX IF NOT EXISTS `gamification_private_source_outcomes_logical_key_unique` ON `gamification_private_source_outcomes` (`logical_source_key`);--> statement-breakpoint
CREATE INDEX IF NOT EXISTS `gamification_private_source_outcomes_cursor_idx` ON `gamification_private_source_outcomes` (`scope_id`,`sync_revision`,`id`);--> statement-breakpoint
CREATE UNIQUE INDEX IF NOT EXISTS `gamification_protection_days_day_unique` ON `gamification_protection_days` (`owner_account_id`,`domain_day`);--> statement-breakpoint
CREATE INDEX IF NOT EXISTS `gamification_protection_days_cursor_idx` ON `gamification_protection_days` (`owner_account_id`,`projection_revision`,`id`);--> statement-breakpoint
CREATE UNIQUE INDEX IF NOT EXISTS `gamification_source_definitions_source_version_unique` ON `gamification_source_definitions` (`source_type`,`version`);--> statement-breakpoint
CREATE INDEX IF NOT EXISTS `gamification_source_definitions_cursor_idx` ON `gamification_source_definitions` (`sync_revision`,`id`);--> statement-breakpoint
CREATE UNIQUE INDEX IF NOT EXISTS `gamification_source_operations_actor_operation_unique` ON `gamification_source_operations` (`actor_account_id`,`operation_id`);--> statement-breakpoint
CREATE INDEX IF NOT EXISTS `gamification_source_operations_logical_key_idx` ON `gamification_source_operations` (`logical_source_key`,`source_revision`);--> statement-breakpoint
CREATE INDEX IF NOT EXISTS `gamification_source_operations_cursor_idx` ON `gamification_source_operations` (`actor_account_id`,`sync_revision`,`id`);--> statement-breakpoint
CREATE UNIQUE INDEX IF NOT EXISTS `gamification_xp_grants_outcome_unique` ON `gamification_xp_grants` (`owner_account_id`,`rule_id`,`rule_version`,`source_outcome_id`) WHERE "gamification_xp_grants"."source_outcome_id" is not null;--> statement-breakpoint
CREATE UNIQUE INDEX IF NOT EXISTS `gamification_xp_grants_contribution_unique` ON `gamification_xp_grants` (`owner_account_id`,`rule_id`,`rule_version`,`contribution_id`) WHERE "gamification_xp_grants"."contribution_id" is not null;--> statement-breakpoint
CREATE INDEX IF NOT EXISTS `gamification_xp_grants_cursor_idx` ON `gamification_xp_grants` (`owner_account_id`,`projection_revision`,`id`);--> statement-breakpoint
CREATE UNIQUE INDEX IF NOT EXISTS `gamification_xp_rules_rule_version_unique` ON `gamification_xp_rules` (`rule_id`,`rule_version`);--> statement-breakpoint
CREATE INDEX IF NOT EXISTS `gamification_xp_rules_cursor_idx` ON `gamification_xp_rules` (`sync_revision`,`id`);--> statement-breakpoint
CREATE INDEX IF NOT EXISTS `private_meal_logs_owner_cursor_idx` ON `private_meal_logs` (`owner_account_id`,`source_revision`,`id`);--> statement-breakpoint
CREATE INDEX IF NOT EXISTS `private_meal_logs_owner_day_idx` ON `private_meal_logs` (`owner_account_id`,`domain_day`);