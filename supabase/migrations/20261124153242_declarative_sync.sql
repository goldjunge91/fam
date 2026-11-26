SET local check_function_bodies = off;

ALTER TABLE "public"."transactions"
  DROP CONSTRAINT "transactions_reason_check";

ALTER TABLE "public"."transactions"
  DROP CONSTRAINT "transactions_reason_matches_waste";

CREATE TABLE "public"."gamification_account_timezone_versions" (
  "id"                uuid                     NOT NULL DEFAULT gen_random_uuid(),
  "owner_account_id"  uuid                     NOT NULL,
  "timezone_name"     text                     NOT NULL,
  "effective_at"      timestamp with time zone NOT NULL,
  "timezone_revision" bigint                   NOT NULL,
  "sync_revision"     bigint                   NOT NULL DEFAULT 1,
  "created_at"        timestamp with time zone NOT NULL DEFAULT now(),
  CONSTRAINT "gamification_account_timezone_versions_effective_unique" UNIQUE (owner_account_id, effective_at),
  CONSTRAINT "gamification_account_timezone_versions_pkey" PRIMARY KEY (id),
  CONSTRAINT "gamification_account_timezone_versions_revision_unique" UNIQUE (owner_account_id, timezone_revision),
  CONSTRAINT "gamification_account_timezone_versions_sync_revision_check" CHECK ((sync_revision > 0)),
  CONSTRAINT "gamification_account_timezone_versions_timezone_revision_check" CHECK ((timezone_revision > 0))
);

ALTER TABLE "public"."gamification_account_timezone_versions"
  ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON TABLE "public"."gamification_account_timezone_versions" FROM "anon";

CREATE TABLE "public"."gamification_achievement_definitions" (
  "id"                   uuid                     NOT NULL DEFAULT gen_random_uuid(),
  "definition_id"        text                     NOT NULL,
  "definition_version"   integer                  NOT NULL,
  "threshold"            integer                  NOT NULL,
  "unit"                 text                     NOT NULL,
  "allowed_source_types" text[]                   NOT NULL,
  "effective_at"         timestamp with time zone NOT NULL DEFAULT '1970-01-01 00:00:00+00'::timestamp WITH time zone,
  "created_at"           timestamp with time zone NOT NULL DEFAULT now(),
  "sync_revision"        bigint                   NOT NULL DEFAULT 1,
  CONSTRAINT "gamification_achievement_definitions_definition_id_check" CHECK (((length(TRIM(BOTH FROM definition_id)) >= 1) AND (length(TRIM(BOTH FROM definition_id)) <= 120))),
  CONSTRAINT "gamification_achievement_definitions_definition_version_check" CHECK ((definition_version > 0)),
  CONSTRAINT "gamification_achievement_definitions_pkey" PRIMARY KEY (id),
  CONSTRAINT "gamification_achievement_definitions_source_types_check"
    CHECK
    (((cardinality(allowed_source_types) > 0) AND (allowed_source_types <@ ARRAY['cooking_session_completed'::text, 'shopping_run_completed'::text, 'meal_plan_completed'::text,
    'inventory_consumed'::text, 'recipe_contributed'::text, 'private_meal_log_saved'::text]))),
  CONSTRAINT "gamification_achievement_definitions_sync_revision_check" CHECK ((sync_revision > 0)),
  CONSTRAINT "gamification_achievement_definitions_threshold_check" CHECK ((threshold > 0)),
  CONSTRAINT "gamification_achievement_definitions_unit_check"
    CHECK ((unit = ANY (ARRAY['active_outcomes'::text, 'active_personal_contributions'::text, 'active_meal_logs'::text]))),
  CONSTRAINT "gamification_achievement_definitions_version_unique" UNIQUE (definition_id, definition_version)
);

ALTER TABLE "public"."gamification_achievement_definitions"
  ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON TABLE "public"."gamification_achievement_definitions" FROM "anon";

CREATE TABLE "public"."gamification_achievement_states" (
  "id"                  uuid                     NOT NULL DEFAULT gen_random_uuid(),
  "owner_account_id"    uuid                     NOT NULL,
  "definition_id"       text                     NOT NULL,
  "definition_version"  integer                  NOT NULL,
  "state"               text                     NOT NULL DEFAULT 'locked'::text,
  "progress"            integer                  NOT NULL DEFAULT 0,
  "unlocked_at"         timestamp with time zone,
  "projection_revision" bigint                   NOT NULL DEFAULT 1,
  "sync_revision"       bigint                   NOT NULL DEFAULT 1,
  "created_at"          timestamp with time zone NOT NULL DEFAULT now(),
  "updated_at"          timestamp with time zone NOT NULL DEFAULT now(),
  CONSTRAINT "gamification_achievement_states_definition_unique" UNIQUE (owner_account_id, definition_id, definition_version),
  CONSTRAINT "gamification_achievement_states_definition_version_check" CHECK ((definition_version > 0)),
  CONSTRAINT "gamification_achievement_states_pkey" PRIMARY KEY (id),
  CONSTRAINT "gamification_achievement_states_progress_check" CHECK ((progress >= 0)),
  CONSTRAINT "gamification_achievement_states_projection_revision_check" CHECK ((projection_revision > 0)),
  CONSTRAINT "gamification_achievement_states_state_check" CHECK ((state = ANY (ARRAY['locked'::text, 'unlocked'::text]))),
  CONSTRAINT "gamification_achievement_states_state_fields_check" CHECK ((((state = 'locked'::text) AND (unlocked_at IS NULL)) OR ((state = 'unlocked'::text) AND (unlocked_at IS
    NOT NULL)))),
  CONSTRAINT "gamification_achievement_states_sync_revision_check" CHECK ((sync_revision > 0))
);

ALTER TABLE "public"."gamification_achievement_states"
  ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON TABLE "public"."gamification_achievement_states" FROM "anon";

CREATE TABLE "public"."gamification_command_results" (
  "id"               uuid                     NOT NULL DEFAULT gen_random_uuid(),
  "actor_account_id" uuid                     NOT NULL,
  "operation_id"     uuid                     NOT NULL,
  "command_kind"     text                     NOT NULL,
  "payload_digest"   text                     NOT NULL,
  "result_payload"   jsonb                    NOT NULL DEFAULT '{}'::jsonb,
  "result_code"      text                     NOT NULL DEFAULT 'accepted'::text,
  "accepted_at"      timestamp with time zone NOT NULL DEFAULT now(),
  "sync_revision"    bigint                   NOT NULL DEFAULT 1,
  CONSTRAINT "gamification_command_results_actor_operation_unique" UNIQUE (actor_account_id, operation_id),
  CONSTRAINT "gamification_command_results_command_kind_check" CHECK (((length(TRIM(BOTH FROM command_kind)) >= 1) AND (length(TRIM(BOTH FROM command_kind)) <= 120))),
  CONSTRAINT "gamification_command_results_payload_digest_check" CHECK (((length(TRIM(BOTH FROM payload_digest)) >= 1) AND (length(TRIM(BOTH FROM payload_digest)) <= 256))),
  CONSTRAINT "gamification_command_results_pkey" PRIMARY KEY (id),
  CONSTRAINT "gamification_command_results_result_code_check" CHECK ((result_code = ANY (ARRAY['accepted'::text, 'rejected'::text, 'noop'::text]))),
  CONSTRAINT "gamification_command_results_sync_revision_check" CHECK ((sync_revision > 0))
);

ALTER TABLE "public"."gamification_command_results"
  ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON TABLE "public"."gamification_command_results" FROM "anon", "authenticated";

CREATE TABLE "public"."gamification_household_challenge_definitions" (
  "id"                   uuid                     NOT NULL DEFAULT gen_random_uuid(),
  "definition_id"        text                     NOT NULL,
  "definition_version"   integer                  NOT NULL,
  "allowed_source_types" text[]                   NOT NULL,
  "target"               integer                  NOT NULL,
  "unit"                 text                     NOT NULL,
  "start_at"             timestamp with time zone NOT NULL DEFAULT '1970-01-01 00:00:00+00'::timestamp WITH time zone,
  "end_at"               timestamp with time zone NOT NULL DEFAULT 'infinity'::timestamp WITH time zone,
  "timezone_basis"       text                     NOT NULL DEFAULT 'household'::text,
  "rule_payload"         jsonb                    NOT NULL DEFAULT '{}'::jsonb,
  "effective_at"         timestamp with time zone NOT NULL DEFAULT '1970-01-01 00:00:00+00'::timestamp WITH time zone,
  "created_at"           timestamp with time zone NOT NULL DEFAULT now(),
  "sync_revision"        bigint                   NOT NULL DEFAULT 1,
  CONSTRAINT "gamification_household_challenge_defin_definition_version_check" CHECK ((definition_version > 0)),
  CONSTRAINT "gamification_household_challenge_definitio_timezone_basis_check" CHECK ((timezone_basis = 'household'::text)),
  CONSTRAINT "gamification_household_challenge_definition_definition_id_check"
    CHECK (((length(TRIM(BOTH FROM definition_id)) >= 1) AND (length(TRIM(BOTH FROM definition_id)) <= 120))),
  CONSTRAINT "gamification_household_challenge_definition_sync_revision_check" CHECK ((sync_revision > 0)),
  CONSTRAINT "gamification_household_challenge_definitions_pkey" PRIMARY KEY (id),
  CONSTRAINT "gamification_household_challenge_definitions_rule_payload_check" CHECK ((jsonb_typeof(rule_payload) = 'object'::text)),
  CONSTRAINT "gamification_household_challenge_definitions_source_types_check"
    CHECK
    (((cardinality(allowed_source_types) > 0) AND (allowed_source_types <@ ARRAY['cooking_session_completed'::text, 'shopping_run_completed'::text, 'meal_plan_completed'::text,
    'inventory_consumed'::text, 'recipe_contributed'::text]))),
  CONSTRAINT "gamification_household_challenge_definitions_target_check" CHECK ((target > 0)),
  CONSTRAINT "gamification_household_challenge_definitions_unit_check" CHECK ((unit = ANY (ARRAY['active_outcomes'::text, 'active_household_days'::text]))),
  CONSTRAINT "gamification_household_challenge_definitions_version_unique" UNIQUE (definition_id, definition_version),
  CONSTRAINT "gamification_household_challenge_definitions_window_check" CHECK ((end_at > start_at))
);

ALTER TABLE "public"."gamification_household_challenge_definitions"
  ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON TABLE "public"."gamification_household_challenge_definitions" FROM "anon";

CREATE TABLE "public"."gamification_household_challenge_inputs" (
  "id"                  uuid                     NOT NULL DEFAULT gen_random_uuid(),
  "household_id"        uuid                     NOT NULL,
  "instance_id"         uuid                     NOT NULL,
  "household_event_id"  uuid                     NOT NULL,
  "source_type"         text                     NOT NULL,
  "state"               text                     NOT NULL,
  "occurred_at"         timestamp with time zone NOT NULL,
  "projection_revision" bigint                   NOT NULL DEFAULT 1,
  "sync_revision"       bigint                   NOT NULL DEFAULT 1,
  CONSTRAINT "gamification_household_challenge_inpu_projection_revision_check" CHECK ((projection_revision > 0)),
  CONSTRAINT "gamification_household_challenge_inputs_instance_event_unique" UNIQUE (instance_id, household_event_id),
  CONSTRAINT "gamification_household_challenge_inputs_pkey" PRIMARY KEY (id),
  CONSTRAINT "gamification_household_challenge_inputs_source_type_check"
    CHECK
    ((source_type = ANY (ARRAY['cooking_session_completed'::text, 'shopping_run_completed'::text, 'meal_plan_completed'::text, 'inventory_consumed'::text,
    'recipe_contributed'::text]))),
  CONSTRAINT "gamification_household_challenge_inputs_state_check" CHECK ((state = ANY (ARRAY['active'::text, 'excluded'::text]))),
  CONSTRAINT "gamification_household_challenge_inputs_sync_revision_check" CHECK ((sync_revision > 0))
);

ALTER TABLE "public"."gamification_household_challenge_inputs"
  ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON TABLE "public"."gamification_household_challenge_inputs" FROM "anon";

CREATE TABLE "public"."gamification_household_challenge_instances" (
  "id"                   uuid                     NOT NULL DEFAULT gen_random_uuid(),
  "household_id"         uuid                     NOT NULL,
  "definition_id"        text                     NOT NULL,
  "definition_version"   integer                  NOT NULL,
  "allowed_source_types" text[]                   NOT NULL,
  "target"               integer                  NOT NULL,
  "unit"                 text                     NOT NULL,
  "timezone_name"        text                     NOT NULL,
  "timezone_revision"    bigint                   NOT NULL,
  "start_at"             timestamp with time zone NOT NULL,
  "end_at"               timestamp with time zone NOT NULL,
  "state"                text                     NOT NULL DEFAULT 'available'::text,
  "progress"             integer                  NOT NULL DEFAULT 0,
  "frozen_at"            timestamp with time zone,
  "frozen_progress"      integer,
  "rule_snapshot"        jsonb                    NOT NULL DEFAULT '{}'::jsonb,
  "projection_revision"  bigint                   NOT NULL DEFAULT 1,
  "sync_revision"        bigint                   NOT NULL DEFAULT 1,
  "created_at"           timestamp with time zone NOT NULL DEFAULT now(),
  "updated_at"           timestamp with time zone NOT NULL DEFAULT now(),
  CONSTRAINT "gamification_household_challenge_inst_projection_revision_check" CHECK ((projection_revision > 0)),
  CONSTRAINT "gamification_household_challenge_insta_definition_version_check" CHECK ((definition_version > 0)),
  CONSTRAINT "gamification_household_challenge_instan_timezone_revision_check" CHECK ((timezone_revision > 0)),
  CONSTRAINT "gamification_household_challenge_instance_frozen_progress_check" CHECK (((frozen_progress IS NULL) OR (frozen_progress >= 0))),
  CONSTRAINT "gamification_household_challenge_instances_frozen_fields_check" CHECK (((frozen_at IS NULL) OR (frozen_progress IS NOT NULL))),
  CONSTRAINT "gamification_household_challenge_instances_pkey" PRIMARY KEY (id),
  CONSTRAINT "gamification_household_challenge_instances_progress_check" CHECK ((progress >= 0)),
  CONSTRAINT "gamification_household_challenge_instances_rule_snapshot_check" CHECK ((jsonb_typeof(rule_snapshot) = 'object'::text)),
  CONSTRAINT "gamification_household_challenge_instances_source_types_check"
    CHECK
    (((cardinality(allowed_source_types) > 0) AND (allowed_source_types <@ ARRAY['cooking_session_completed'::text, 'shopping_run_completed'::text, 'meal_plan_completed'::text,
    'inventory_consumed'::text, 'recipe_contributed'::text]))),
  CONSTRAINT "gamification_household_challenge_instances_state_check"
    CHECK ((state = ANY (ARRAY['available'::text, 'active'::text, 'completed'::text, 'cancelled'::text, 'expired'::text]))),
  CONSTRAINT "gamification_household_challenge_instances_sync_revision_check" CHECK ((sync_revision > 0)),
  CONSTRAINT "gamification_household_challenge_instances_target_check" CHECK ((target > 0)),
  CONSTRAINT "gamification_household_challenge_instances_unit_check" CHECK ((unit = ANY (ARRAY['active_outcomes'::text, 'active_household_days'::text]))),
  CONSTRAINT "gamification_household_challenge_instances_window_check" CHECK ((end_at > start_at))
);

ALTER TABLE "public"."gamification_household_challenge_instances"
  ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON TABLE "public"."gamification_household_challenge_instances" FROM "anon";

CREATE TABLE "public"."gamification_household_challenge_snapshots" (
  "id"                  uuid                     NOT NULL DEFAULT gen_random_uuid(),
  "household_id"        uuid                     NOT NULL,
  "instance_id"         uuid                     NOT NULL,
  "frozen_state"        text                     NOT NULL,
  "frozen_progress"     integer                  NOT NULL,
  "frozen_at"           timestamp with time zone NOT NULL,
  "rule_snapshot"       jsonb                    NOT NULL DEFAULT '{}'::jsonb,
  "projection_revision" bigint                   NOT NULL,
  "sync_revision"       bigint                   NOT NULL DEFAULT 1,
  CONSTRAINT "gamification_household_challenge_snap_projection_revision_check" CHECK ((projection_revision > 0)),
  CONSTRAINT "gamification_household_challenge_snapshot_frozen_progress_check" CHECK ((frozen_progress >= 0)),
  CONSTRAINT "gamification_household_challenge_snapshots_frozen_state_check" CHECK ((frozen_state = ANY (ARRAY['completed'::text, 'cancelled'::text, 'expired'::text]))),
  CONSTRAINT "gamification_household_challenge_snapshots_instance_unique" UNIQUE (instance_id),
  CONSTRAINT "gamification_household_challenge_snapshots_pkey" PRIMARY KEY (id),
  CONSTRAINT "gamification_household_challenge_snapshots_rule_snapshot_check" CHECK ((jsonb_typeof(rule_snapshot) = 'object'::text)),
  CONSTRAINT "gamification_household_challenge_snapshots_sync_revision_check" CHECK ((sync_revision > 0))
);

ALTER TABLE "public"."gamification_household_challenge_snapshots"
  ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON TABLE "public"."gamification_household_challenge_snapshots" FROM "anon";

CREATE TABLE "public"."gamification_household_evidence" (
  "id"                        uuid                     NOT NULL DEFAULT gen_random_uuid(),
  "household_id"              uuid                     NOT NULL,
  "actor_account_id"          uuid,
  "source_type"               text                     NOT NULL,
  "source_definition_version" integer                  NOT NULL,
  "source_completion_id"      uuid                     NOT NULL,
  "operation_id"              uuid                     NOT NULL,
  "action"                    text                     NOT NULL,
  "occurred_at"               timestamp with time zone NOT NULL,
  "domain_day"                date                     NOT NULL,
  "payload"                   jsonb                    NOT NULL DEFAULT '{}'::jsonb,
  "projection_state"          text                     NOT NULL DEFAULT 'projection_pending'::text,
  "source_revision"           bigint,
  "created_at"                timestamp with time zone NOT NULL DEFAULT now(),
  "sync_revision"             bigint                   NOT NULL DEFAULT 1,
  CONSTRAINT "gamification_household_evidence_action_check" CHECK ((action = ANY (ARRAY['complete'::text, 'reverse'::text, 'restore'::text]))),
  CONSTRAINT "gamification_household_evidence_operation_unique" UNIQUE (household_id, operation_id),
  CONSTRAINT "gamification_household_evidence_pkey" PRIMARY KEY (id),
  CONSTRAINT "gamification_household_evidence_projection_state_check"
    CHECK ((projection_state = ANY (ARRAY['projection_pending'::text, 'projection_confirmed'::text, 'projection_failed'::text]))),
  CONSTRAINT "gamification_household_evidence_source_definition_version_check" CHECK ((source_definition_version > 0)),
  CONSTRAINT "gamification_household_evidence_source_key_unique" UNIQUE (household_id, source_type, source_completion_id, operation_id),
  CONSTRAINT "gamification_household_evidence_source_revision_check" CHECK (((source_revision IS NULL) OR (source_revision > 0))),
  CONSTRAINT "gamification_household_evidence_source_type_check"
    CHECK
    ((source_type = ANY (ARRAY['cooking_session_completed'::text, 'shopping_run_completed'::text, 'meal_plan_completed'::text, 'inventory_consumed'::text,
    'recipe_contributed'::text]))),
  CONSTRAINT "gamification_household_evidence_sync_revision_check" CHECK ((sync_revision > 0))
);

ALTER TABLE "public"."gamification_household_evidence"
  ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON TABLE "public"."gamification_household_evidence" FROM "anon", "authenticated";

CREATE TABLE "public"."gamification_household_intervals" (
  "id"                uuid                     NOT NULL DEFAULT gen_random_uuid(),
  "owner_account_id"  uuid                     NOT NULL,
  "household_id"      uuid                     NOT NULL,
  "start_revision"    bigint                   NOT NULL,
  "started_at"        timestamp with time zone NOT NULL,
  "ended_at"          timestamp with time zone,
  "timezone_revision" bigint                   NOT NULL,
  "sync_revision"     bigint                   NOT NULL DEFAULT 1,
  CONSTRAINT "gamification_household_intervals_pkey" PRIMARY KEY (id),
  CONSTRAINT "gamification_household_intervals_revision_unique" UNIQUE (owner_account_id, household_id, start_revision),
  CONSTRAINT "gamification_household_intervals_start_revision_check" CHECK ((start_revision > 0)),
  CONSTRAINT "gamification_household_intervals_sync_revision_check" CHECK ((sync_revision > 0)),
  CONSTRAINT "gamification_household_intervals_timezone_revision_check" CHECK ((timezone_revision > 0)),
  CONSTRAINT "gamification_household_intervals_window_check" CHECK (((ended_at IS NULL) OR (ended_at >= started_at)))
);

ALTER TABLE "public"."gamification_household_intervals"
  ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON TABLE "public"."gamification_household_intervals" FROM "anon";

CREATE TABLE "public"."gamification_household_outcome_events" (
  "id"                  uuid                     NOT NULL DEFAULT gen_random_uuid(),
  "household_id"        uuid                     NOT NULL,
  "source_outcome_id"   uuid                     NOT NULL,
  "source_type"         text                     NOT NULL,
  "occurred_at"         timestamp with time zone NOT NULL,
  "domain_day"          date                     NOT NULL,
  "state"               text                     NOT NULL,
  "projection_revision" bigint                   NOT NULL DEFAULT 1,
  "sync_revision"       bigint                   NOT NULL DEFAULT 1,
  "created_at"          timestamp with time zone NOT NULL DEFAULT now(),
  "updated_at"          timestamp with time zone NOT NULL DEFAULT now(),
  CONSTRAINT "gamification_household_outcome_events_pkey" PRIMARY KEY (id),
  CONSTRAINT "gamification_household_outcome_events_projection_revision_check" CHECK ((projection_revision > 0)),
  CONSTRAINT "gamification_household_outcome_events_source_type_check"
    CHECK
    ((source_type = ANY (ARRAY['cooking_session_completed'::text, 'shopping_run_completed'::text, 'meal_plan_completed'::text, 'inventory_consumed'::text,
    'recipe_contributed'::text]))),
  CONSTRAINT "gamification_household_outcome_events_source_unique" UNIQUE (household_id, source_outcome_id),
  CONSTRAINT "gamification_household_outcome_events_state_check" CHECK ((state = ANY (ARRAY['active'::text, 'reversed'::text]))),
  CONSTRAINT "gamification_household_outcome_events_sync_revision_check" CHECK ((sync_revision > 0))
);

ALTER TABLE "public"."gamification_household_outcome_events"
  ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON TABLE "public"."gamification_household_outcome_events" FROM "anon";

CREATE TABLE "public"."gamification_household_participation" (
  "id"                     uuid                     NOT NULL DEFAULT gen_random_uuid(),
  "owner_account_id"       uuid                     NOT NULL,
  "household_id"           uuid                     NOT NULL,
  "state"                  text                     NOT NULL DEFAULT 'disabled'::text,
  "participation_revision" bigint                   NOT NULL DEFAULT 0,
  "last_operation_id"      uuid,
  "effective_at"           timestamp with time zone NOT NULL DEFAULT now(),
  "sync_revision"          bigint                   NOT NULL DEFAULT 1,
  "created_at"             timestamp with time zone NOT NULL DEFAULT now(),
  "updated_at"             timestamp with time zone NOT NULL DEFAULT now(),
  CONSTRAINT "gamification_household_participati_participation_revision_check" CHECK ((participation_revision >= 0)),
  CONSTRAINT "gamification_household_participation_pair_unique" UNIQUE (owner_account_id, household_id),
  CONSTRAINT "gamification_household_participation_pkey" PRIMARY KEY (id),
  CONSTRAINT "gamification_household_participation_state_check" CHECK ((state = ANY (ARRAY['enabled'::text, 'disabled'::text]))),
  CONSTRAINT "gamification_household_participation_sync_revision_check" CHECK ((sync_revision > 0))
);

ALTER TABLE "public"."gamification_household_participation"
  ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON TABLE "public"."gamification_household_participation" FROM "anon";

CREATE TABLE "public"."gamification_household_progress_weeks" (
  "id"                         uuid                     NOT NULL DEFAULT gen_random_uuid(),
  "household_id"               uuid                     NOT NULL,
  "week_start_date"            date                     NOT NULL,
  "cooking_session_count"      integer                  NOT NULL DEFAULT 0,
  "shopping_run_count"         integer                  NOT NULL DEFAULT 0,
  "meal_plan_count"            integer                  NOT NULL DEFAULT 0,
  "inventory_consumed_count"   integer                  NOT NULL DEFAULT 0,
  "recipe_contributed_count"   integer                  NOT NULL DEFAULT 0,
  "active_household_day_count" integer                  NOT NULL DEFAULT 0,
  "projection_revision"        bigint                   NOT NULL DEFAULT 1,
  "sync_revision"              bigint                   NOT NULL DEFAULT 1,
  "updated_at"                 timestamp with time zone NOT NULL DEFAULT now(),
  CONSTRAINT "gamification_household_progres_active_household_day_count_check" CHECK ((active_household_day_count >= 0)),
  CONSTRAINT "gamification_household_progress__inventory_consumed_count_check" CHECK ((inventory_consumed_count >= 0)),
  CONSTRAINT "gamification_household_progress__recipe_contributed_count_check" CHECK ((recipe_contributed_count >= 0)),
  CONSTRAINT "gamification_household_progress_wee_cooking_session_count_check" CHECK ((cooking_session_count >= 0)),
  CONSTRAINT "gamification_household_progress_weeks_meal_plan_count_check" CHECK ((meal_plan_count >= 0)),
  CONSTRAINT "gamification_household_progress_weeks_monday_check" CHECK ((EXTRACT(isodow FROM week_start_date) = (1)::numeric)),
  CONSTRAINT "gamification_household_progress_weeks_pkey" PRIMARY KEY (id),
  CONSTRAINT "gamification_household_progress_weeks_projection_revision_check" CHECK ((projection_revision > 0)),
  CONSTRAINT "gamification_household_progress_weeks_scope_unique" UNIQUE (household_id, week_start_date),
  CONSTRAINT "gamification_household_progress_weeks_shopping_run_count_check" CHECK ((shopping_run_count >= 0)),
  CONSTRAINT "gamification_household_progress_weeks_sync_revision_check" CHECK ((sync_revision > 0))
);

ALTER TABLE "public"."gamification_household_progress_weeks"
  ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON TABLE "public"."gamification_household_progress_weeks" FROM "anon";

CREATE TABLE "public"."gamification_household_timezone_versions" (
  "id"                uuid                     NOT NULL DEFAULT gen_random_uuid(),
  "household_id"      uuid                     NOT NULL,
  "timezone_name"     text                     NOT NULL,
  "effective_at"      timestamp with time zone NOT NULL,
  "timezone_revision" bigint                   NOT NULL,
  "sync_revision"     bigint                   NOT NULL DEFAULT 1,
  "created_at"        timestamp with time zone NOT NULL DEFAULT now(),
  CONSTRAINT "gamification_household_timezone_version_timezone_revision_check" CHECK ((timezone_revision > 0)),
  CONSTRAINT "gamification_household_timezone_versions_effective_unique" UNIQUE (household_id, effective_at),
  CONSTRAINT "gamification_household_timezone_versions_pkey" PRIMARY KEY (id),
  CONSTRAINT "gamification_household_timezone_versions_revision_unique" UNIQUE (household_id, timezone_revision),
  CONSTRAINT "gamification_household_timezone_versions_sync_revision_check" CHECK ((sync_revision > 0))
);

ALTER TABLE "public"."gamification_household_timezone_versions"
  ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON TABLE "public"."gamification_household_timezone_versions" FROM "anon";

CREATE TABLE "public"."gamification_legacy_migrations" (
  "id"                    uuid                     NOT NULL DEFAULT gen_random_uuid(),
  "owner_account_id"      uuid                     NOT NULL,
  "decision"              text                     NOT NULL,
  "legacy_count"          integer                  NOT NULL DEFAULT 0,
  "legacy_best"           integer                  NOT NULL DEFAULT 0,
  "legacy_last_date"      date,
  "snapshot_confirmed_at" timestamp with time zone,
  "sync_revision"         bigint                   NOT NULL DEFAULT 1,
  "created_at"            timestamp with time zone NOT NULL DEFAULT now(),
  CONSTRAINT "gamification_legacy_migrations_count_best_check" CHECK ((legacy_count <= legacy_best)),
  CONSTRAINT "gamification_legacy_migrations_decision_check" CHECK ((decision = ANY (ARRAY['import'::text, 'restart'::text]))),
  CONSTRAINT "gamification_legacy_migrations_legacy_best_check" CHECK ((legacy_best >= 0)),
  CONSTRAINT "gamification_legacy_migrations_legacy_count_check" CHECK ((legacy_count >= 0)),
  CONSTRAINT "gamification_legacy_migrations_owner_unique" UNIQUE (owner_account_id),
  CONSTRAINT "gamification_legacy_migrations_pkey" PRIMARY KEY (id),
  CONSTRAINT "gamification_legacy_migrations_positive_count_date_check" CHECK (((legacy_count = 0) OR (legacy_last_date IS NOT NULL))),
  CONSTRAINT "gamification_legacy_migrations_sync_revision_check" CHECK ((sync_revision > 0))
);

ALTER TABLE "public"."gamification_legacy_migrations"
  ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON TABLE "public"."gamification_legacy_migrations" FROM "anon";

CREATE TABLE "public"."gamification_personal_active_days" (
  "id"                  uuid    NOT NULL DEFAULT gen_random_uuid(),
  "owner_account_id"    uuid    NOT NULL,
  "domain_day"          date    NOT NULL,
  "state"               text    NOT NULL,
  "active_source_count" integer NOT NULL DEFAULT 0,
  "projection_revision" bigint  NOT NULL DEFAULT 1,
  "sync_revision"       bigint  NOT NULL DEFAULT 1,
  CONSTRAINT "gamification_personal_active_days_active_source_count_check" CHECK ((active_source_count >= 0)),
  CONSTRAINT "gamification_personal_active_days_owner_day_unique" UNIQUE (owner_account_id, domain_day),
  CONSTRAINT "gamification_personal_active_days_pkey" PRIMARY KEY (id),
  CONSTRAINT "gamification_personal_active_days_projection_revision_check" CHECK ((projection_revision > 0)),
  CONSTRAINT "gamification_personal_active_days_state_check" CHECK ((state = ANY (ARRAY['active'::text, 'inactive'::text]))),
  CONSTRAINT "gamification_personal_active_days_sync_revision_check" CHECK ((sync_revision > 0))
);

ALTER TABLE "public"."gamification_personal_active_days"
  ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON TABLE "public"."gamification_personal_active_days" FROM "anon";

CREATE TABLE "public"."gamification_personal_contributions" (
  "id"                      uuid                     NOT NULL DEFAULT gen_random_uuid(),
  "owner_account_id"        uuid                     NOT NULL,
  "household_id"            uuid,
  "household_outcome_id"    uuid,
  "source_type"             text                     NOT NULL,
  "state"                   text                     NOT NULL,
  "occurred_at"             timestamp with time zone NOT NULL,
  "domain_day"              date                     NOT NULL,
  "personal_reset_revision" bigint                   NOT NULL DEFAULT 0,
  "projection_revision"     bigint                   NOT NULL DEFAULT 1,
  "sync_revision"           bigint                   NOT NULL DEFAULT 1,
  "created_at"              timestamp with time zone NOT NULL DEFAULT now(),
  "updated_at"              timestamp with time zone NOT NULL DEFAULT now(),
  CONSTRAINT "gamification_personal_contributio_personal_reset_revision_check" CHECK ((personal_reset_revision >= 0)),
  CONSTRAINT "gamification_personal_contributions_active_link_check" CHECK (((state = 'reversed'::text) OR ((household_id IS NOT NULL) AND (household_outcome_id IS NOT NULL)))),
  CONSTRAINT "gamification_personal_contributions_owner_outcome_unique" UNIQUE (owner_account_id, household_outcome_id),
  CONSTRAINT "gamification_personal_contributions_pkey" PRIMARY KEY (id),
  CONSTRAINT "gamification_personal_contributions_projection_revision_check" CHECK ((projection_revision > 0)),
  CONSTRAINT "gamification_personal_contributions_source_type_check"
    CHECK
    ((source_type = ANY (ARRAY['cooking_session_completed'::text, 'shopping_run_completed'::text, 'meal_plan_completed'::text, 'inventory_consumed'::text,
    'recipe_contributed'::text]))),
  CONSTRAINT "gamification_personal_contributions_state_check" CHECK ((state = ANY (ARRAY['active'::text, 'reversed'::text]))),
  CONSTRAINT "gamification_personal_contributions_sync_revision_check" CHECK ((sync_revision > 0))
);

ALTER TABLE "public"."gamification_personal_contributions"
  ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON TABLE "public"."gamification_personal_contributions" FROM "anon";

CREATE TABLE "public"."gamification_personal_intervals" (
  "id"                uuid                     NOT NULL DEFAULT gen_random_uuid(),
  "owner_account_id"  uuid                     NOT NULL,
  "start_revision"    bigint                   NOT NULL,
  "started_at"        timestamp with time zone NOT NULL,
  "ended_at"          timestamp with time zone,
  "timezone_revision" bigint                   NOT NULL,
  "sync_revision"     bigint                   NOT NULL DEFAULT 1,
  CONSTRAINT "gamification_personal_intervals_pkey" PRIMARY KEY (id),
  CONSTRAINT "gamification_personal_intervals_revision_unique" UNIQUE (owner_account_id, start_revision),
  CONSTRAINT "gamification_personal_intervals_start_revision_check" CHECK ((start_revision > 0)),
  CONSTRAINT "gamification_personal_intervals_sync_revision_check" CHECK ((sync_revision > 0)),
  CONSTRAINT "gamification_personal_intervals_timezone_revision_check" CHECK ((timezone_revision > 0)),
  CONSTRAINT "gamification_personal_intervals_window_check" CHECK (((ended_at IS NULL) OR (ended_at >= started_at)))
);

ALTER TABLE "public"."gamification_personal_intervals"
  ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON TABLE "public"."gamification_personal_intervals" FROM "anon";

CREATE TABLE "public"."gamification_personal_participation" (
  "id"                      uuid                     NOT NULL DEFAULT gen_random_uuid(),
  "owner_account_id"        uuid                     NOT NULL,
  "state"                   text                     NOT NULL DEFAULT 'disabled'::text,
  "participation_revision"  bigint                   NOT NULL DEFAULT 0,
  "last_operation_id"       uuid,
  "effective_at"            timestamp with time zone NOT NULL DEFAULT now(),
  "personal_reset_revision" bigint                   NOT NULL DEFAULT 0,
  "sync_revision"           bigint                   NOT NULL DEFAULT 1,
  "created_at"              timestamp with time zone NOT NULL DEFAULT now(),
  "updated_at"              timestamp with time zone NOT NULL DEFAULT now(),
  CONSTRAINT "gamification_personal_participati_personal_reset_revision_check" CHECK ((personal_reset_revision >= 0)),
  CONSTRAINT "gamification_personal_participatio_participation_revision_check" CHECK ((participation_revision >= 0)),
  CONSTRAINT "gamification_personal_participation_account_unique" UNIQUE (owner_account_id),
  CONSTRAINT "gamification_personal_participation_pkey" PRIMARY KEY (id),
  CONSTRAINT "gamification_personal_participation_state_check" CHECK ((state = ANY (ARRAY['enabled'::text, 'disabled'::text]))),
  CONSTRAINT "gamification_personal_participation_sync_revision_check" CHECK ((sync_revision > 0))
);

ALTER TABLE "public"."gamification_personal_participation"
  ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON TABLE "public"."gamification_personal_participation" FROM "anon";

CREATE TABLE "public"."gamification_personal_streaks" (
  "id"                      uuid                     NOT NULL DEFAULT gen_random_uuid(),
  "owner_account_id"        uuid                     NOT NULL,
  "current_streak"          integer                  NOT NULL DEFAULT 0,
  "best_streak"             integer                  NOT NULL DEFAULT 0,
  "protection_balance"      integer                  NOT NULL DEFAULT 0,
  "last_active_day"         date,
  "personal_reset_revision" bigint                   NOT NULL DEFAULT 0,
  "projection_revision"     bigint                   NOT NULL DEFAULT 1,
  "sync_revision"           bigint                   NOT NULL DEFAULT 1,
  "updated_at"              timestamp with time zone NOT NULL DEFAULT now(),
  CONSTRAINT "gamification_personal_streaks_best_current_check" CHECK ((best_streak >= current_streak)),
  CONSTRAINT "gamification_personal_streaks_best_streak_check" CHECK ((best_streak >= 0)),
  CONSTRAINT "gamification_personal_streaks_current_streak_check" CHECK ((current_streak >= 0)),
  CONSTRAINT "gamification_personal_streaks_owner_unique" UNIQUE (owner_account_id),
  CONSTRAINT "gamification_personal_streaks_personal_reset_revision_check" CHECK ((personal_reset_revision >= 0)),
  CONSTRAINT "gamification_personal_streaks_pkey" PRIMARY KEY (id),
  CONSTRAINT "gamification_personal_streaks_projection_revision_check" CHECK ((projection_revision > 0)),
  CONSTRAINT "gamification_personal_streaks_protection_balance_check" CHECK (((protection_balance >= 0) AND (protection_balance <= 2))),
  CONSTRAINT "gamification_personal_streaks_sync_revision_check" CHECK ((sync_revision > 0))
);

ALTER TABLE "public"."gamification_personal_streaks"
  ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON TABLE "public"."gamification_personal_streaks" FROM "anon";

CREATE TABLE "public"."gamification_private_challenge_definitions" (
  "id"                   uuid                     NOT NULL DEFAULT gen_random_uuid(),
  "definition_id"        text                     NOT NULL,
  "definition_version"   integer                  NOT NULL,
  "allowed_source_types" text[]                   NOT NULL,
  "target"               integer                  NOT NULL,
  "unit"                 text                     NOT NULL,
  "start_at"             timestamp with time zone NOT NULL DEFAULT '1970-01-01 00:00:00+00'::timestamp WITH time zone,
  "end_at"               timestamp with time zone NOT NULL DEFAULT 'infinity'::timestamp WITH time zone,
  "timezone_basis"       text                     NOT NULL DEFAULT 'account'::text,
  "rule_payload"         jsonb                    NOT NULL DEFAULT '{}'::jsonb,
  "effective_at"         timestamp with time zone NOT NULL DEFAULT '1970-01-01 00:00:00+00'::timestamp WITH time zone,
  "created_at"           timestamp with time zone NOT NULL DEFAULT now(),
  "sync_revision"        bigint                   NOT NULL DEFAULT 1,
  CONSTRAINT "gamification_private_challenge_definit_definition_version_check" CHECK ((definition_version > 0)),
  CONSTRAINT "gamification_private_challenge_definitions_definition_id_check"
    CHECK (((length(TRIM(BOTH FROM definition_id)) >= 1) AND (length(TRIM(BOTH FROM definition_id)) <= 120))),
  CONSTRAINT "gamification_private_challenge_definitions_pkey" PRIMARY KEY (id),
  CONSTRAINT "gamification_private_challenge_definitions_rule_payload_check" CHECK ((jsonb_typeof(rule_payload) = 'object'::text)),
  CONSTRAINT "gamification_private_challenge_definitions_source_types_check"
    CHECK
    (((cardinality(allowed_source_types) > 0) AND (allowed_source_types <@ ARRAY['cooking_session_completed'::text, 'shopping_run_completed'::text, 'meal_plan_completed'::text,
    'inventory_consumed'::text, 'recipe_contributed'::text, 'private_meal_log_saved'::text]))),
  CONSTRAINT "gamification_private_challenge_definitions_sync_revision_check" CHECK ((sync_revision > 0)),
  CONSTRAINT "gamification_private_challenge_definitions_target_check" CHECK ((target > 0)),
  CONSTRAINT "gamification_private_challenge_definitions_timezone_basis_check" CHECK ((timezone_basis = 'account'::text)),
  CONSTRAINT "gamification_private_challenge_definitions_unit_check"
    CHECK ((unit = ANY (ARRAY['active_outcomes'::text, 'active_personal_contributions'::text, 'active_meal_logs'::text]))),
  CONSTRAINT "gamification_private_challenge_definitions_version_unique" UNIQUE (definition_id, definition_version),
  CONSTRAINT "gamification_private_challenge_definitions_window_check" CHECK ((end_at > start_at))
);

ALTER TABLE "public"."gamification_private_challenge_definitions"
  ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON TABLE "public"."gamification_private_challenge_definitions" FROM "anon";

CREATE TABLE "public"."gamification_private_challenge_inputs" (
  "id"                        uuid                     NOT NULL DEFAULT gen_random_uuid(),
  "owner_account_id"          uuid                     NOT NULL,
  "instance_id"               uuid                     NOT NULL,
  "private_source_outcome_id" uuid,
  "personal_contribution_id"  uuid,
  "source_type"               text                     NOT NULL,
  "state"                     text                     NOT NULL,
  "occurred_at"               timestamp with time zone NOT NULL,
  "projection_revision"       bigint                   NOT NULL DEFAULT 1,
  "sync_revision"             bigint                   NOT NULL DEFAULT 1,
  CONSTRAINT "gamification_private_challenge_inputs_one_source_check" CHECK (((private_source_outcome_id IS NOT NULL) <> (personal_contribution_id IS NOT NULL))),
  CONSTRAINT "gamification_private_challenge_inputs_pkey" PRIMARY KEY (id),
  CONSTRAINT "gamification_private_challenge_inputs_projection_revision_check" CHECK ((projection_revision > 0)),
  CONSTRAINT "gamification_private_challenge_inputs_reference_key_unique" UNIQUE (instance_id, private_source_outcome_id, personal_contribution_id),
  CONSTRAINT "gamification_private_challenge_inputs_source_type_check"
    CHECK
    ((source_type = ANY (ARRAY['cooking_session_completed'::text, 'shopping_run_completed'::text, 'meal_plan_completed'::text, 'inventory_consumed'::text,
    'recipe_contributed'::text, 'private_meal_log_saved'::text]))),
  CONSTRAINT "gamification_private_challenge_inputs_state_check" CHECK ((state = ANY (ARRAY['active'::text, 'excluded'::text]))),
  CONSTRAINT "gamification_private_challenge_inputs_sync_revision_check" CHECK ((sync_revision > 0))
);

ALTER TABLE "public"."gamification_private_challenge_inputs"
  ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON TABLE "public"."gamification_private_challenge_inputs" FROM "anon";

CREATE TABLE "public"."gamification_private_challenge_instances" (
  "id"                   uuid                     NOT NULL DEFAULT gen_random_uuid(),
  "owner_account_id"     uuid                     NOT NULL,
  "definition_id"        text                     NOT NULL,
  "definition_version"   integer                  NOT NULL,
  "allowed_source_types" text[]                   NOT NULL,
  "target"               integer                  NOT NULL,
  "unit"                 text                     NOT NULL,
  "timezone_name"        text                     NOT NULL,
  "timezone_revision"    bigint                   NOT NULL,
  "start_at"             timestamp with time zone NOT NULL,
  "end_at"               timestamp with time zone NOT NULL,
  "state"                text                     NOT NULL DEFAULT 'available'::text,
  "progress"             integer                  NOT NULL DEFAULT 0,
  "frozen_at"            timestamp with time zone,
  "frozen_progress"      integer,
  "rule_snapshot"        jsonb                    NOT NULL DEFAULT '{}'::jsonb,
  "projection_revision"  bigint                   NOT NULL DEFAULT 1,
  "sync_revision"        bigint                   NOT NULL DEFAULT 1,
  "created_at"           timestamp with time zone NOT NULL DEFAULT now(),
  "updated_at"           timestamp with time zone NOT NULL DEFAULT now(),
  CONSTRAINT "gamification_private_challenge_instan_projection_revision_check" CHECK ((projection_revision > 0)),
  CONSTRAINT "gamification_private_challenge_instanc_definition_version_check" CHECK ((definition_version > 0)),
  CONSTRAINT "gamification_private_challenge_instance_timezone_revision_check" CHECK ((timezone_revision > 0)),
  CONSTRAINT "gamification_private_challenge_instances_frozen_fields_check" CHECK (((frozen_at IS NULL) OR (frozen_progress IS NOT NULL))),
  CONSTRAINT "gamification_private_challenge_instances_frozen_progress_check" CHECK (((frozen_progress IS NULL) OR (frozen_progress >= 0))),
  CONSTRAINT "gamification_private_challenge_instances_pkey" PRIMARY KEY (id),
  CONSTRAINT "gamification_private_challenge_instances_progress_check" CHECK ((progress >= 0)),
  CONSTRAINT "gamification_private_challenge_instances_rule_snapshot_check" CHECK ((jsonb_typeof(rule_snapshot) = 'object'::text)),
  CONSTRAINT "gamification_private_challenge_instances_source_types_check"
    CHECK
    (((cardinality(allowed_source_types) > 0) AND (allowed_source_types <@ ARRAY['cooking_session_completed'::text, 'shopping_run_completed'::text, 'meal_plan_completed'::text,
    'inventory_consumed'::text, 'recipe_contributed'::text, 'private_meal_log_saved'::text]))),
  CONSTRAINT "gamification_private_challenge_instances_state_check"
    CHECK ((state = ANY (ARRAY['available'::text, 'active'::text, 'completed'::text, 'left'::text, 'expired'::text]))),
  CONSTRAINT "gamification_private_challenge_instances_sync_revision_check" CHECK ((sync_revision > 0)),
  CONSTRAINT "gamification_private_challenge_instances_target_check" CHECK ((target > 0)),
  CONSTRAINT "gamification_private_challenge_instances_unit_check"
    CHECK ((unit = ANY (ARRAY['active_outcomes'::text, 'active_personal_contributions'::text, 'active_meal_logs'::text]))),
  CONSTRAINT "gamification_private_challenge_instances_window_check" CHECK ((end_at > start_at))
);

ALTER TABLE "public"."gamification_private_challenge_instances"
  ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON TABLE "public"."gamification_private_challenge_instances" FROM "anon";

CREATE TABLE "public"."gamification_private_challenge_snapshots" (
  "id"                  uuid                     NOT NULL DEFAULT gen_random_uuid(),
  "owner_account_id"    uuid                     NOT NULL,
  "instance_id"         uuid                     NOT NULL,
  "frozen_state"        text                     NOT NULL,
  "frozen_progress"     integer                  NOT NULL,
  "frozen_at"           timestamp with time zone NOT NULL,
  "rule_snapshot"       jsonb                    NOT NULL DEFAULT '{}'::jsonb,
  "projection_revision" bigint                   NOT NULL,
  "sync_revision"       bigint                   NOT NULL DEFAULT 1,
  CONSTRAINT "gamification_private_challenge_snapsh_projection_revision_check" CHECK ((projection_revision > 0)),
  CONSTRAINT "gamification_private_challenge_snapshots_frozen_progress_check" CHECK ((frozen_progress >= 0)),
  CONSTRAINT "gamification_private_challenge_snapshots_frozen_state_check" CHECK ((frozen_state = ANY (ARRAY['completed'::text, 'left'::text, 'expired'::text]))),
  CONSTRAINT "gamification_private_challenge_snapshots_instance_unique" UNIQUE (instance_id),
  CONSTRAINT "gamification_private_challenge_snapshots_pkey" PRIMARY KEY (id),
  CONSTRAINT "gamification_private_challenge_snapshots_rule_snapshot_check" CHECK ((jsonb_typeof(rule_snapshot) = 'object'::text)),
  CONSTRAINT "gamification_private_challenge_snapshots_sync_revision_check" CHECK ((sync_revision > 0))
);

ALTER TABLE "public"."gamification_private_challenge_snapshots"
  ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON TABLE "public"."gamification_private_challenge_snapshots" FROM "anon";

CREATE TABLE "public"."gamification_private_evidence" (
  "id"                        uuid                     NOT NULL DEFAULT gen_random_uuid(),
  "owner_account_id"          uuid                     NOT NULL,
  "source_type"               text                     NOT NULL DEFAULT 'private_meal_log_saved'::text,
  "source_definition_version" integer                  NOT NULL DEFAULT 1,
  "source_completion_id"      uuid                     NOT NULL,
  "operation_id"              uuid                     NOT NULL,
  "action"                    text                     NOT NULL,
  "occurred_at"               timestamp with time zone NOT NULL,
  "domain_day"                date                     NOT NULL,
  "payload"                   jsonb                    NOT NULL DEFAULT '{}'::jsonb,
  "projection_state"          text                     NOT NULL DEFAULT 'projection_pending'::text,
  "source_revision"           bigint,
  "created_at"                timestamp with time zone NOT NULL DEFAULT now(),
  "sync_revision"             bigint                   NOT NULL DEFAULT 1,
  CONSTRAINT "gamification_private_evidence_action_check" CHECK ((action = ANY (ARRAY['complete'::text, 'reverse'::text, 'restore'::text]))),
  CONSTRAINT "gamification_private_evidence_operation_unique" UNIQUE (owner_account_id, operation_id),
  CONSTRAINT "gamification_private_evidence_pkey" PRIMARY KEY (id),
  CONSTRAINT "gamification_private_evidence_projection_state_check"
    CHECK ((projection_state = ANY (ARRAY['projection_pending'::text, 'projection_confirmed'::text, 'projection_failed'::text]))),
  CONSTRAINT "gamification_private_evidence_source_definition_version_check" CHECK ((source_definition_version > 0)),
  CONSTRAINT "gamification_private_evidence_source_key_unique" UNIQUE (owner_account_id, source_completion_id, operation_id),
  CONSTRAINT "gamification_private_evidence_source_revision_check" CHECK (((source_revision IS NULL) OR (source_revision > 0))),
  CONSTRAINT "gamification_private_evidence_source_type_check" CHECK ((source_type = 'private_meal_log_saved'::text)),
  CONSTRAINT "gamification_private_evidence_sync_revision_check" CHECK ((sync_revision > 0))
);

ALTER TABLE "public"."gamification_private_evidence"
  ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON TABLE "public"."gamification_private_evidence" FROM "anon", "authenticated";

CREATE TABLE "public"."gamification_projection_jobs" (
  "id"                    uuid                     NOT NULL DEFAULT gen_random_uuid(),
  "household_evidence_id" uuid,
  "private_evidence_id"   uuid,
  "status"                text                     NOT NULL DEFAULT 'pending'::text,
  "attempts"              integer                  NOT NULL DEFAULT 0,
  "next_attempt_at"       timestamp with time zone NOT NULL DEFAULT now(),
  "last_error"            text,
  "created_at"            timestamp with time zone NOT NULL DEFAULT now(),
  "updated_at"            timestamp with time zone NOT NULL DEFAULT now(),
  "sync_revision"         bigint                   NOT NULL DEFAULT 1,
  CONSTRAINT "gamification_projection_jobs_attempts_check" CHECK ((attempts >= 0)),
  CONSTRAINT "gamification_projection_jobs_household_unique" UNIQUE (household_evidence_id),
  CONSTRAINT "gamification_projection_jobs_one_evidence_check" CHECK (((household_evidence_id IS NOT NULL) <> (private_evidence_id IS NOT NULL))),
  CONSTRAINT "gamification_projection_jobs_pkey" PRIMARY KEY (id),
  CONSTRAINT "gamification_projection_jobs_private_unique" UNIQUE (private_evidence_id),
  CONSTRAINT "gamification_projection_jobs_status_check" CHECK ((status = ANY (ARRAY['pending'::text, 'running'::text, 'completed'::text, 'failed'::text]))),
  CONSTRAINT "gamification_projection_jobs_sync_revision_check" CHECK ((sync_revision > 0))
);

ALTER TABLE "public"."gamification_projection_jobs"
  ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON TABLE "public"."gamification_projection_jobs" FROM "anon", "authenticated";

CREATE TABLE "public"."gamification_protection_days" (
  "id"                  uuid   NOT NULL DEFAULT gen_random_uuid(),
  "owner_account_id"    uuid   NOT NULL,
  "domain_day"          date   NOT NULL,
  "month_start"         date   NOT NULL,
  "state"               text   NOT NULL,
  "projection_revision" bigint NOT NULL DEFAULT 1,
  "sync_revision"       bigint NOT NULL DEFAULT 1,
  CONSTRAINT "gamification_protection_days_month_check" CHECK ((month_start = (date_trunc('month'::text, (domain_day)::timestamp without time zone))::date)),
  CONSTRAINT "gamification_protection_days_owner_day_unique" UNIQUE (owner_account_id, domain_day),
  CONSTRAINT "gamification_protection_days_pkey" PRIMARY KEY (id),
  CONSTRAINT "gamification_protection_days_projection_revision_check" CHECK ((projection_revision > 0)),
  CONSTRAINT "gamification_protection_days_state_check" CHECK ((state = ANY (ARRAY['protected'::text, 'released'::text]))),
  CONSTRAINT "gamification_protection_days_sync_revision_check" CHECK ((sync_revision > 0))
);

ALTER TABLE "public"."gamification_protection_days"
  ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON TABLE "public"."gamification_protection_days" FROM "anon";

CREATE TABLE "public"."gamification_source_definitions" (
  "id"                 uuid                     NOT NULL DEFAULT gen_random_uuid(),
  "source_type"        text                     NOT NULL,
  "scope_type"         text                     NOT NULL,
  "version"            integer                  NOT NULL,
  "completion_id_kind" text                     NOT NULL,
  "effective_at"       timestamp with time zone NOT NULL DEFAULT '1970-01-01 00:00:00+00'::timestamp WITH time zone,
  "created_at"         timestamp with time zone NOT NULL DEFAULT now(),
  "sync_revision"      bigint                   NOT NULL DEFAULT 1,
  CONSTRAINT "gamification_source_definitions_completion_id_kind_check" CHECK ((completion_id_kind = ANY (ARRAY['client_uuid'::text, 'server_uuid'::text]))),
  CONSTRAINT "gamification_source_definitions_pkey" PRIMARY KEY (id),
  CONSTRAINT "gamification_source_definitions_scope_contract"
    CHECK
    ((((source_type = 'private_meal_log_saved'::text) AND (scope_type = 'account'::text)) OR ((source_type <> 'private_meal_log_saved'::text) AND (scope_type =
    'household'::text)))),
  CONSTRAINT "gamification_source_definitions_scope_type_check" CHECK ((scope_type = ANY (ARRAY['household'::text, 'account'::text]))),
  CONSTRAINT "gamification_source_definitions_source_type_check"
    CHECK
    ((source_type = ANY (ARRAY['cooking_session_completed'::text, 'shopping_run_completed'::text, 'meal_plan_completed'::text, 'inventory_consumed'::text,
    'recipe_contributed'::text, 'private_meal_log_saved'::text]))),
  CONSTRAINT "gamification_source_definitions_source_version_unique" UNIQUE (source_type, VERSION),
  CONSTRAINT "gamification_source_definitions_sync_revision_check" CHECK ((sync_revision > 0)),
  CONSTRAINT "gamification_source_definitions_version_check" CHECK ((version > 0))
);

ALTER TABLE "public"."gamification_source_definitions"
  ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON TABLE "public"."gamification_source_definitions" FROM "anon";

CREATE TABLE "public"."gamification_source_operations" (
  "id"                        uuid                     NOT NULL DEFAULT gen_random_uuid(),
  "actor_account_id"          uuid                     NOT NULL,
  "operation_id"              uuid                     NOT NULL,
  "scope_type"                text                     NOT NULL,
  "scope_id"                  uuid                     NOT NULL,
  "source_type"               text                     NOT NULL,
  "source_definition_version" integer                  NOT NULL,
  "source_completion_id"      uuid                     NOT NULL,
  "action"                    text                     NOT NULL,
  "occurred_at"               timestamp with time zone NOT NULL,
  "domain_day"                date                     NOT NULL,
  "payload_digest"            text                     NOT NULL,
  "source_revision"           bigint                   NOT NULL,
  "result_state"              text                     NOT NULL,
  "accepted_at"               timestamp with time zone NOT NULL DEFAULT now(),
  "sync_revision"             bigint                   NOT NULL DEFAULT 1,
  CONSTRAINT "gamification_source_operations_action_check" CHECK ((action = ANY (ARRAY['complete'::text, 'reverse'::text, 'restore'::text]))),
  CONSTRAINT "gamification_source_operations_actor_operation_unique" UNIQUE (actor_account_id, operation_id),
  CONSTRAINT "gamification_source_operations_payload_digest_check" CHECK (((length(TRIM(BOTH FROM payload_digest)) >= 1) AND (length(TRIM(BOTH FROM payload_digest)) <= 256))),
  CONSTRAINT "gamification_source_operations_pkey" PRIMARY KEY (id),
  CONSTRAINT "gamification_source_operations_result_state_check" CHECK ((result_state = ANY (ARRAY['active'::text, 'reversed'::text]))),
  CONSTRAINT "gamification_source_operations_scope_contract"
    CHECK
    ((((source_type = 'private_meal_log_saved'::text) AND (scope_type = 'account'::text)) OR ((source_type <> 'private_meal_log_saved'::text) AND (scope_type =
    'household'::text)))),
  CONSTRAINT "gamification_source_operations_scope_type_check" CHECK ((scope_type = ANY (ARRAY['household'::text, 'account'::text]))),
  CONSTRAINT "gamification_source_operations_source_definition_version_check" CHECK ((source_definition_version > 0)),
  CONSTRAINT "gamification_source_operations_source_revision_check" CHECK ((source_revision > 0)),
  CONSTRAINT "gamification_source_operations_sync_revision_check" CHECK ((sync_revision > 0))
);

ALTER TABLE "public"."gamification_source_operations"
  ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON TABLE "public"."gamification_source_operations" FROM "anon", "authenticated";

CREATE TABLE "public"."gamification_source_outcomes" (
  "id"                        uuid                     NOT NULL DEFAULT gen_random_uuid(),
  "scope_type"                text                     NOT NULL,
  "scope_id"                  uuid                     NOT NULL,
  "actor_account_id"          uuid,
  "source_type"               text                     NOT NULL,
  "source_definition_version" integer                  NOT NULL,
  "source_completion_id"      uuid                     NOT NULL,
  "logical_source_key"        text                     GENERATED ALWAYS AS
    (((((((scope_type || ':'::text) || (scope_id)::text) || ':'::text) || source_type) || ':'::text) || (source_completion_id)::text)) STORED,
  "occurred_at"               timestamp with time zone NOT NULL,
  "domain_day"                date                     NOT NULL,
  "timezone_revision"         bigint                   NOT NULL,
  "state"                     text                     NOT NULL,
  "source_revision"           bigint                   NOT NULL,
  "last_operation_id"         uuid                     NOT NULL,
  "evidence_id"               uuid,
  "sync_revision"             bigint                   NOT NULL DEFAULT 1,
  "created_at"                timestamp with time zone NOT NULL DEFAULT now(),
  "updated_at"                timestamp with time zone NOT NULL DEFAULT now(),
  CONSTRAINT "gamification_source_outcomes_generated_key_unique" UNIQUE (logical_source_key),
  CONSTRAINT "gamification_source_outcomes_logical_key_unique" UNIQUE (scope_type, scope_id, source_type, source_completion_id),
  CONSTRAINT "gamification_source_outcomes_pkey" PRIMARY KEY (id),
  CONSTRAINT "gamification_source_outcomes_private_actor_check" CHECK (((scope_type <> 'account'::text) OR (actor_account_id IS NULL) OR (actor_account_id = scope_id))),
  CONSTRAINT "gamification_source_outcomes_scope_contract"
    CHECK
    ((((source_type = 'private_meal_log_saved'::text) AND (scope_type = 'account'::text)) OR ((source_type <> 'private_meal_log_saved'::text) AND (scope_type =
    'household'::text)))),
  CONSTRAINT "gamification_source_outcomes_scope_type_check" CHECK ((scope_type = ANY (ARRAY['household'::text, 'account'::text]))),
  CONSTRAINT "gamification_source_outcomes_source_definition_version_check" CHECK ((source_definition_version > 0)),
  CONSTRAINT "gamification_source_outcomes_source_revision_check" CHECK ((source_revision > 0)),
  CONSTRAINT "gamification_source_outcomes_state_check" CHECK ((state = ANY (ARRAY['active'::text, 'reversed'::text]))),
  CONSTRAINT "gamification_source_outcomes_sync_revision_check" CHECK ((sync_revision > 0)),
  CONSTRAINT "gamification_source_outcomes_timezone_revision_check" CHECK ((timezone_revision > 0))
);

ALTER TABLE "public"."gamification_source_outcomes"
  ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON TABLE "public"."gamification_source_outcomes" FROM "anon";

CREATE TABLE "public"."gamification_xp_grants" (
  "id"                        uuid                     NOT NULL DEFAULT gen_random_uuid(),
  "owner_account_id"          uuid                     NOT NULL,
  "private_source_outcome_id" uuid,
  "personal_contribution_id"  uuid,
  "source_type"               text                     NOT NULL,
  "rule_id"                   text                     NOT NULL,
  "rule_version"              integer                  NOT NULL,
  "awarded_xp"                integer                  NOT NULL,
  "status"                    text                     NOT NULL,
  "neutralized_at"            timestamp with time zone,
  "projection_revision"       bigint                   NOT NULL DEFAULT 1,
  "sync_revision"             bigint                   NOT NULL DEFAULT 1,
  "created_at"                timestamp with time zone NOT NULL DEFAULT now(),
  "updated_at"                timestamp with time zone NOT NULL DEFAULT now(),
  CONSTRAINT "gamification_xp_grants_awarded_xp_check" CHECK ((awarded_xp >= 0)),
  CONSTRAINT "gamification_xp_grants_one_source_check" CHECK (((private_source_outcome_id IS NOT NULL) <> (personal_contribution_id IS NOT NULL))),
  CONSTRAINT "gamification_xp_grants_pkey" PRIMARY KEY (id),
  CONSTRAINT "gamification_xp_grants_projection_revision_check" CHECK ((projection_revision > 0)),
  CONSTRAINT "gamification_xp_grants_rule_version_check" CHECK ((rule_version > 0)),
  CONSTRAINT "gamification_xp_grants_source_type_check"
    CHECK
    ((source_type = ANY (ARRAY['cooking_session_completed'::text, 'shopping_run_completed'::text, 'meal_plan_completed'::text, 'inventory_consumed'::text,
    'recipe_contributed'::text, 'private_meal_log_saved'::text]))),
  CONSTRAINT "gamification_xp_grants_status_check" CHECK ((status = ANY (ARRAY['active'::text, 'neutralized'::text]))),
  CONSTRAINT "gamification_xp_grants_status_fields_check" CHECK ((((status = 'active'::text) AND (neutralized_at IS NULL)) OR ((status = 'neutralized'::text) AND (neutralized_at IS
    NOT NULL)))),
  CONSTRAINT "gamification_xp_grants_sync_revision_check" CHECK ((sync_revision > 0))
);

ALTER TABLE "public"."gamification_xp_grants"
  ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON TABLE "public"."gamification_xp_grants" FROM "anon";

CREATE TABLE "public"."gamification_xp_rules" (
  "id"                   uuid                     NOT NULL DEFAULT gen_random_uuid(),
  "rule_id"              text                     NOT NULL,
  "rule_version"         integer                  NOT NULL,
  "awarded_xp"           integer                  NOT NULL,
  "allowed_source_types" text[]                   NOT NULL,
  "effective_at"         timestamp with time zone NOT NULL DEFAULT '1970-01-01 00:00:00+00'::timestamp WITH time zone,
  "created_at"           timestamp with time zone NOT NULL DEFAULT now(),
  "sync_revision"        bigint                   NOT NULL DEFAULT 1,
  CONSTRAINT "gamification_xp_rules_awarded_xp_check" CHECK ((awarded_xp >= 0)),
  CONSTRAINT "gamification_xp_rules_pkey" PRIMARY KEY (id),
  CONSTRAINT "gamification_xp_rules_rule_id_check" CHECK (((length(TRIM(BOTH FROM rule_id)) >= 1) AND (length(TRIM(BOTH FROM rule_id)) <= 120))),
  CONSTRAINT "gamification_xp_rules_rule_version_check" CHECK ((rule_version > 0)),
  CONSTRAINT "gamification_xp_rules_rule_version_unique" UNIQUE (rule_id, rule_version),
  CONSTRAINT "gamification_xp_rules_source_types_check"
    CHECK
    (((cardinality(allowed_source_types) > 0) AND (allowed_source_types <@ ARRAY['cooking_session_completed'::text, 'shopping_run_completed'::text, 'meal_plan_completed'::text,
    'inventory_consumed'::text, 'recipe_contributed'::text, 'private_meal_log_saved'::text]))),
  CONSTRAINT "gamification_xp_rules_sync_revision_check" CHECK ((sync_revision > 0))
);

ALTER TABLE "public"."gamification_xp_rules"
  ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON TABLE "public"."gamification_xp_rules" FROM "anon";

CREATE TABLE "public"."meal_plan_completion_operations" (
  "id"                         bigint                   GENERATED ALWAYS AS IDENTITY NOT NULL,
  "actor_account_id"           uuid                     NOT NULL,
  "operation_id"               uuid                     NOT NULL,
  "household_id"               uuid                     NOT NULL,
  "meal_plan_id"               uuid                     NOT NULL,
  "week_start_date"            date                     NOT NULL,
  "action"                     text                     NOT NULL,
  "source_type"                text                     NOT NULL DEFAULT 'meal_plan_completed'::text,
  "occurred_at"                timestamp with time zone NOT NULL,
  "result_completion_id"       uuid                     NOT NULL,
  "result_completion_state"    text                     NOT NULL,
  "result_completed_at"        timestamp with time zone,
  "result_completion_revision" bigint                   NOT NULL,
  "result_source_state"        text                     NOT NULL,
  "result_logical_source_key"  text                     NOT NULL,
  "result_updated_at"          timestamp with time zone NOT NULL,
  "created_at"                 timestamp with time zone NOT NULL DEFAULT now(),
  CONSTRAINT "meal_plan_completion_operation_result_completion_revision_check" CHECK ((result_completion_revision > 0)),
  CONSTRAINT "meal_plan_completion_operations_action_check" CHECK ((action = ANY (ARRAY['complete'::text, 'reopen'::text, 'recomplete'::text]))),
  CONSTRAINT "meal_plan_completion_operations_actor_operation_unique" UNIQUE (actor_account_id, operation_id),
  CONSTRAINT "meal_plan_completion_operations_pkey" PRIMARY KEY (id),
  CONSTRAINT "meal_plan_completion_operations_result_completion_state_check" CHECK ((result_completion_state = ANY (ARRAY['open'::text, 'completed'::text]))),
  CONSTRAINT "meal_plan_completion_operations_result_fields_check"
    CHECK
    ((((result_completion_state = 'open'::text) AND (result_completed_at IS NULL) AND (result_source_state = 'reversed'::text)) OR ((result_completion_state = 'completed'::text)
    AND (result_completed_at IS NOT NULL) AND (result_source_state = 'active'::text)))),
  CONSTRAINT "meal_plan_completion_operations_result_source_state_check" CHECK ((result_source_state = ANY (ARRAY['active'::text, 'reversed'::text]))),
  CONSTRAINT "meal_plan_completion_operations_source_type_check" CHECK ((source_type = 'meal_plan_completed'::text))
);

ALTER TABLE "public"."meal_plan_completion_operations"
  ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON TABLE "public"."meal_plan_completion_operations" FROM "anon", "authenticated", "service_role";

CREATE TABLE "public"."private_meal_log_operations" (
  "id"                        bigint                   GENERATED ALWAYS AS IDENTITY NOT NULL,
  "actor_account_id"          uuid                     NOT NULL,
  "operation_id"              uuid                     NOT NULL,
  "meal_log_id"               uuid                     NOT NULL,
  "action"                    text                     NOT NULL,
  "command_kind"              text                     NOT NULL,
  "request_payload"           jsonb                    NOT NULL,
  "occurred_at"               timestamp with time zone NOT NULL,
  "domain_day"                date                     NOT NULL,
  "result_logged_on"          date                     NOT NULL,
  "result_state"              text                     NOT NULL,
  "result_save_revision"      bigint                   NOT NULL,
  "result_source_state"       text                     NOT NULL,
  "result_source_type"        text                     NOT NULL DEFAULT 'private_meal_log_saved'::text,
  "result_source_occurred_at" timestamp with time zone NOT NULL,
  "result_source_domain_day"  date                     NOT NULL,
  "result_logical_source_key" text                     NOT NULL,
  "result_entry_ids"          jsonb                    NOT NULL,
  "result_updated_at"         timestamp with time zone NOT NULL,
  "created_at"                timestamp with time zone NOT NULL DEFAULT now(),
  CONSTRAINT "private_meal_log_operations_action_check" CHECK ((action = ANY (ARRAY['save'::text, 'delete'::text, 'restore'::text]))),
  CONSTRAINT "private_meal_log_operations_actor_operation_unique" UNIQUE (actor_account_id, operation_id),
  CONSTRAINT "private_meal_log_operations_command_kind_check" CHECK ((command_kind = ANY (ARRAY['complete'::text, 'edit'::text, 'reverse'::text, 'restore'::text]))),
  CONSTRAINT "private_meal_log_operations_pkey" PRIMARY KEY (id),
  CONSTRAINT "private_meal_log_operations_request_payload_check" CHECK ((jsonb_typeof(request_payload) = 'object'::text)),
  CONSTRAINT "private_meal_log_operations_result_entry_ids_check" CHECK ((jsonb_typeof(result_entry_ids) = 'array'::text)),
  CONSTRAINT "private_meal_log_operations_result_fields_check"
    CHECK ((((result_state = 'active'::text) AND (result_source_state = 'active'::text)) OR ((result_state = 'deleted'::text) AND (result_source_state = 'reversed'::text)))),
  CONSTRAINT "private_meal_log_operations_result_save_revision_check" CHECK ((result_save_revision > 0)),
  CONSTRAINT "private_meal_log_operations_result_source_state_check" CHECK ((result_source_state = ANY (ARRAY['active'::text, 'reversed'::text]))),
  CONSTRAINT "private_meal_log_operations_result_source_type_check" CHECK ((result_source_type = 'private_meal_log_saved'::text)),
  CONSTRAINT "private_meal_log_operations_result_state_check" CHECK ((result_state = ANY (ARRAY['active'::text, 'deleted'::text])))
);

ALTER TABLE "public"."private_meal_log_operations"
  ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON TABLE "public"."private_meal_log_operations" FROM "anon", "authenticated", "service_role";

CREATE TABLE "public"."private_meal_logs" (
  "id"                    uuid                     NOT NULL DEFAULT gen_random_uuid(),
  "owner_account_id"      uuid                     NOT NULL,
  "state"                 text                     NOT NULL DEFAULT 'active'::text,
  "occurred_at"           timestamp with time zone NOT NULL,
  "domain_day"            date                     NOT NULL,
  "timezone_revision"     bigint                   NOT NULL DEFAULT 1,
  "position_count"        integer                  NOT NULL DEFAULT 0,
  "active_position_count" integer                  NOT NULL DEFAULT 0,
  "last_operation_id"     uuid,
  "source_revision"       bigint                   NOT NULL DEFAULT 0,
  "sync_revision"         bigint                   NOT NULL DEFAULT 1,
  "created_at"            timestamp with time zone NOT NULL DEFAULT now(),
  "updated_at"            timestamp with time zone NOT NULL DEFAULT now(),
  "deleted_at"            timestamp with time zone,
  CONSTRAINT "private_meal_logs_active_position_count_check" CHECK ((active_position_count >= 0)),
  CONSTRAINT "private_meal_logs_active_positions_check" CHECK ((active_position_count <= position_count)),
  CONSTRAINT "private_meal_logs_pkey" PRIMARY KEY (id),
  CONSTRAINT "private_meal_logs_position_count_check" CHECK ((position_count >= 0)),
  CONSTRAINT "private_meal_logs_source_revision_check" CHECK ((source_revision >= 0)),
  CONSTRAINT "private_meal_logs_state_check" CHECK ((state = ANY (ARRAY['active'::text, 'deleted'::text]))),
  CONSTRAINT "private_meal_logs_state_tombstone_check" CHECK ((((state = 'active'::text) AND (deleted_at IS NULL)) OR ((state = 'deleted'::text) AND (deleted_at IS NOT NULL)))),
  CONSTRAINT "private_meal_logs_sync_revision_check" CHECK ((sync_revision > 0)),
  CONSTRAINT "private_meal_logs_timezone_revision_check" CHECK ((timezone_revision > 0))
);

ALTER TABLE "public"."private_meal_logs"
  ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON TABLE "public"."private_meal_logs" FROM "anon";

ALTER TABLE "public"."food_entries"
  ADD COLUMN "meal_log_id" uuid;

ALTER TABLE "public"."meal_plans"
  ADD COLUMN "completion_state" text NOT NULL DEFAULT 'open'::text;

ALTER TABLE "public"."meal_plans"
  ADD COLUMN "completion_id" uuid;

ALTER TABLE "public"."meal_plans"
  ADD COLUMN "completed_at" timestamp WITH time zone;

ALTER TABLE "public"."meal_plans"
  ADD COLUMN "completion_revision" bigint NOT NULL DEFAULT 0;

ALTER TABLE "public"."transactions"
  ADD COLUMN "consume_operation_id" uuid;

ALTER TABLE "public"."transactions"
  ADD COLUMN "consume_action" text;

CREATE OR REPLACE FUNCTION private.guard_gamification_append_only()
  RETURNS TRIGGER
  LANGUAGE plpgsql
  SECURITY DEFINER
  SET search_path TO ''
  AS $function$
begin
  raise exception using
    errcode = '55000',
    message = 'Diese Gamification-Historie ist append-only';
end;
$function$;

CREATE OR REPLACE FUNCTION private.guard_gamification_household_event()
  RETURNS TRIGGER
  LANGUAGE plpgsql
  SECURITY DEFINER
  SET search_path TO ''
  AS $function$
declare
  source_scope text;
  source_scope_id uuid;
  source_type_value text;
begin
  select scope_type, scope_id, source_type
    into source_scope, source_scope_id, source_type_value
  from public.gamification_source_outcomes
  where id = new.source_outcome_id;

  if source_scope is distinct from 'household'
    or source_scope_id is distinct from new.household_id
    or source_type_value <> new.source_type then
    raise exception using
      errcode = '23514',
      message = 'Household Outcome Event passt nicht zum Source Outcome';
  end if;

  return new;
end;
$function$;

CREATE OR REPLACE FUNCTION private.guard_gamification_personal_contribution()
  RETURNS TRIGGER
  LANGUAGE plpgsql
  SECURITY DEFINER
  SET search_path TO ''
  AS $function$
declare
  source_scope text;
  source_scope_id uuid;
  source_actor uuid;
  source_type_value text;
  source_household_id uuid;
begin
  if new.household_outcome_id is null then
    if new.state <> 'reversed' or new.household_id is not null then
      raise exception using
        errcode = '23514',
        message = 'Eine verknuepfte Personal Contribution darf nicht ohne Household Outcome sein';
    end if;
    return new;
  end if;

  select scope_type, scope_id, actor_account_id, source_type
    into source_scope, source_scope_id, source_actor, source_type_value
  from public.gamification_source_outcomes
  where id = new.household_outcome_id;

  if source_scope is distinct from 'household'
    or source_scope_id is null
    or source_scope_id <> new.household_id
    or source_actor is distinct from new.owner_account_id
    or source_type_value <> new.source_type then
    raise exception using
      errcode = '23514',
      message = 'Personal Contribution passt nicht zum Household Source Outcome';
  end if;

  return new;
end;
$function$;

CREATE OR REPLACE FUNCTION private.guard_gamification_xp_grant()
  RETURNS TRIGGER
  LANGUAGE plpgsql
  SECURITY DEFINER
  SET search_path TO ''
  AS $function$
declare
  source_owner uuid;
  source_scope text;
  source_type_value text;
  contribution_owner uuid;
  contribution_source_type text;
begin
  if new.private_source_outcome_id is not null then
    select scope_id, scope_type, source_type
      into source_owner, source_scope, source_type_value
    from public.gamification_source_outcomes
    where id = new.private_source_outcome_id;

    if source_scope is distinct from 'account'
      or source_owner is distinct from new.owner_account_id
      or source_type_value <> new.source_type then
      raise exception using
        errcode = '23514',
        message = 'XP Grant verweist nicht auf ein eigenes privates Source Outcome';
    end if;
  else
    select owner_account_id, source_type
      into contribution_owner, contribution_source_type
    from public.gamification_personal_contributions
    where id = new.personal_contribution_id;

    if contribution_owner is distinct from new.owner_account_id
      or contribution_source_type <> new.source_type then
      raise exception using
        errcode = '23514',
        message = 'XP Grant verweist nicht auf eine eigene Personal Contribution';
    end if;
  end if;

  return new;
end;
$function$;

CREATE OR REPLACE FUNCTION private.guard_meal_plan_changes()
  RETURNS TRIGGER
  LANGUAGE plpgsql
  SET search_path TO ''
  AS $function$
begin
  if tg_op = 'DELETE' then
    if old.completion_state = 'completed' then
      raise exception using
        errcode = '55000',
        message = 'Abgeschlossener Meal Plan muss zuerst geoeffnet werden';
    end if;
    return old;
  end if;

  if old.completion_state = 'completed'
    and (
      new.id is distinct from old.id
      or new.household_id is distinct from old.household_id
      or new.name is distinct from old.name
      or new.week_start_date is distinct from old.week_start_date
      or new.created_by is distinct from old.created_by
      or new.deleted_at is distinct from old.deleted_at
    ) then
    raise exception using
      errcode = '55000',
      message = 'Abgeschlossener Meal Plan muss zuerst geoeffnet werden';
  end if;

  return new;
end;
$function$;

CREATE OR REPLACE FUNCTION private.guard_meal_plan_entry_changes()
  RETURNS TRIGGER
  LANGUAGE plpgsql
  SET search_path TO ''
  AS $function$
declare
  old_plan_id uuid;
  new_plan_id uuid;
begin
  if tg_op = 'DELETE' then
    old_plan_id := old.meal_plan_id;
  else
    new_plan_id := new.meal_plan_id;
    if tg_op = 'UPDATE' then
      old_plan_id := old.meal_plan_id;
    end if;
  end if;

  if exists (
    select 1
    from public.meal_plans
    where id = old_plan_id
      and completion_state = 'completed'
  ) or exists (
    select 1
    from public.meal_plans
    where id = new_plan_id
      and completion_state = 'completed'
  ) then
    raise exception using
      errcode = '55000',
      message = 'Abgeschlossener Meal Plan muss zuerst geoeffnet werden';
  end if;

  if tg_op = 'DELETE' then
    return old;
  end if;
  return new;
end;
$function$;

CREATE OR REPLACE FUNCTION private.guard_private_meal_log_food_entry()
  RETURNS TRIGGER
  LANGUAGE plpgsql
  SET search_path TO ''
  AS $function$
declare
  meal_log_owner_account_id uuid;
  meal_log_state text;
begin
  if tg_op = 'UPDATE'
    and old.meal_log_id is not null
    and new.meal_log_id is distinct from old.meal_log_id then
    raise exception using
      errcode = '55000',
      message = 'Die Meal-Log-Zuordnung eines Food Entries ist unveränderlich';
  end if;

  if new.meal_log_id is null then
    return new;
  end if;

  if new.child_profile_id is not null then
    raise exception using
      errcode = '22023',
      message = 'Ein privates Meal Log darf keine Child-Position enthalten';
  end if;

  select owner_account_id, state
    into meal_log_owner_account_id, meal_log_state
    from public.private_meal_logs
   where id = new.meal_log_id;

  if not found then
    raise exception using
      errcode = '23503',
      message = 'Das Private Meal Log für den Food Entry fehlt';
  end if;

  if meal_log_owner_account_id is distinct from new.user_id then
    raise exception using
      errcode = '42501',
      message = 'Food Entry und Private Meal Log gehören nicht zum selben Account';
  end if;

  if meal_log_state <> 'active' then
    raise exception using
      errcode = '55000',
      message = 'Ein gelöschtes Meal Log muss zuerst restauriert werden';
  end if;

  return new;
end;
$function$;

CREATE OR REPLACE FUNCTION private.is_gamification_household_participant (
  p_household_id uuid
)
  RETURNS boolean
  LANGUAGE sql
  STABLE
  SECURITY DEFINER
  SET search_path TO ''
  AS $function$
  select exists (
    select 1
    from public.household_members as member
    join public.gamification_household_participation as participation
      on participation.owner_account_id = member.user_id
     and participation.household_id = member.household_id
     and participation.state = 'enabled'
    where member.household_id = p_household_id
      and member.user_id = (select auth.uid())
  );
$function$;

CREATE OR REPLACE FUNCTION private.is_valid_iana_timezone (
  p_timezone text
)
  RETURNS boolean
  LANGUAGE sql
  STABLE
  SECURITY DEFINER
  SET search_path TO 'pg_catalog'
  AS $function$
  select exists (
    select 1
    from pg_timezone_names
    where name = p_timezone
  );
$function$;

CREATE OR REPLACE FUNCTION private.prevent_gamification_definition_mutation()
  RETURNS TRIGGER
  LANGUAGE plpgsql
  SECURITY DEFINER
  SET search_path TO ''
  AS $function$
begin
  raise exception using
    errcode = '55000',
    message = 'Versionierte Gamification-Definitionen sind unveraenderlich';
end;
$function$;

CREATE OR REPLACE FUNCTION public.consume_fridge_item_quantity (
  p_operation_id         uuid,
  p_consume_operation_id uuid,
  p_transaction_id       uuid,
  p_item_id              uuid,
  p_household_id         uuid,
  p_delta                bigint,
  p_created_at           timestamp with time zone
)
  RETURNS uuid
  LANGUAGE plpgsql
  SET search_path TO ''
  AS $function$
declare
  current_item public.fridge_items%rowtype;
  existing_transaction public.transactions%rowtype;
  expected_quantity bigint;
begin
  if (select auth.uid()) is null then
    raise exception 'Nicht angemeldet';
  end if;
  if p_operation_id is null
    or p_consume_operation_id is null
    or p_transaction_id is null
    or p_item_id is null
    or p_household_id is null
    or p_created_at is null
    or p_delta is null
    or p_delta >= 0
    or p_operation_id = p_consume_operation_id then
    raise exception 'Consume-Payload ist unvollstaendig oder ungueltig';
  end if;

  select * into current_item
  from public.fridge_items
  where id = p_item_id and household_id = p_household_id
  for update;
  if not found then
    raise exception 'Bestand nicht gefunden oder keine Berechtigung';
  end if;

  select * into existing_transaction
  from public.transactions
  where household_id = p_household_id and operation_id = p_operation_id;
  if found then
    if existing_transaction.id is distinct from p_transaction_id
      or existing_transaction.fridge_item_id is distinct from p_item_id
      or existing_transaction.type is distinct from 'out'
      or existing_transaction.quantity is distinct from abs(p_delta)
      or existing_transaction.reason is distinct from 'consume'
      or existing_transaction.consume_operation_id is distinct from p_consume_operation_id
      or existing_transaction.consume_action is distinct from 'consume' then
      raise exception 'Consume-Operation % passt nicht zum vorhandenen Ledger', p_operation_id;
    end if;
    return current_item.id;
  end if;

  if exists (
    select 1
    from public.transactions
    where household_id = p_household_id
      and consume_operation_id = p_consume_operation_id
  ) then
    raise exception 'Consume Operation % wurde bereits verwendet', p_consume_operation_id;
  end if;

  expected_quantity := abs(p_delta);
  if current_item.deleted_at is not null
    or current_item.quantity + p_delta < 0 then
    raise exception 'Verbrauch kann den Bestand nicht unter null senken';
  end if;

  update public.fridge_items
  set quantity = current_item.quantity + p_delta,
      deleted_at = case
        when current_item.quantity + p_delta = 0 then now()
        else null
      end
  where id = p_item_id;

  insert into public.transactions (
    id, operation_id, consume_operation_id, consume_action,
    household_id, fridge_item_id, product_id, actor, type, quantity,
    location_id, reason, previous_expiry_date, notes, undone, created_at
  )
  values (
    p_transaction_id, p_operation_id, p_consume_operation_id, 'consume',
    p_household_id, p_item_id, current_item.product_id, (select auth.uid()),
    'out', expected_quantity, current_item.location_id, 'consume', null, null,
    false, p_created_at
  );

  return current_item.id;
end;
$function$;

REVOKE ALL ON FUNCTION "public"."consume_fridge_item_quantity"(uuid, uuid, uuid, uuid, uuid, bigint, timestamp WITH time zone) FROM PUBLIC, "anon";

CREATE OR REPLACE FUNCTION public.delete_fridge_item_quantity (
  p_operation_id   uuid,
  p_transaction_id uuid,
  p_item_id        uuid,
  p_household_id   uuid,
  p_created_at     timestamp with time zone
)
  RETURNS uuid
  LANGUAGE plpgsql
  SET search_path TO ''
  AS $function$
declare
  current_item public.fridge_items%rowtype;
  existing_transaction public.transactions%rowtype;
begin
  if (select auth.uid()) is null then
    raise exception 'Nicht angemeldet';
  end if;
  if p_operation_id is null
    or p_transaction_id is null
    or p_item_id is null
    or p_household_id is null
    or p_created_at is null then
    raise exception 'Delete-Payload ist unvollstaendig oder ungueltig';
  end if;

  select * into current_item
  from public.fridge_items
  where id = p_item_id and household_id = p_household_id
  for update;
  if not found then
    raise exception 'Bestand nicht gefunden oder keine Berechtigung';
  end if;

  select * into existing_transaction
  from public.transactions
  where household_id = p_household_id and operation_id = p_operation_id;
  if found then
    if existing_transaction.id is distinct from p_transaction_id
      or existing_transaction.fridge_item_id is distinct from p_item_id
      or existing_transaction.type is distinct from 'out'
      or existing_transaction.reason is distinct from 'delete' then
      raise exception 'Delete-Operation % passt nicht zum vorhandenen Ledger', p_operation_id;
    end if;
    return current_item.id;
  end if;

  if current_item.deleted_at is not null or current_item.quantity <= 0 then
    raise exception 'Leerer oder geloeschter Bestand kann nicht gelöscht werden';
  end if;
  if exists (select 1 from public.transactions where id = p_transaction_id) then
    raise exception 'Ledger-ID % ist bereits vergeben', p_transaction_id;
  end if;

  update public.fridge_items
  set quantity = 0, deleted_at = now()
  where id = p_item_id;

  insert into public.transactions (
    id, operation_id, household_id, fridge_item_id, product_id, actor, type,
    quantity, location_id, reason, previous_expiry_date, notes, undone, created_at
  )
  values (
    p_transaction_id, p_operation_id, p_household_id, p_item_id,
    current_item.product_id, (select auth.uid()), 'out', current_item.quantity,
    current_item.location_id, 'delete', null, null, false, p_created_at
  );

  return current_item.id;
end;
$function$;

REVOKE ALL ON FUNCTION "public"."delete_fridge_item_quantity"(uuid, uuid, uuid, uuid, timestamp WITH time zone) FROM PUBLIC, "anon";

CREATE OR REPLACE FUNCTION public.restore_inventory_consume_transaction (
  p_operation_id         uuid,
  p_transaction_id       uuid,
  p_reversal_of          uuid,
  p_consume_operation_id uuid,
  p_item_id              uuid,
  p_household_id         uuid,
  p_created_at           timestamp with time zone
)
  RETURNS uuid
  LANGUAGE plpgsql
  SET search_path TO ''
  AS $function$
declare
  original_transaction public.transactions%rowtype;
  undo_transaction public.transactions%rowtype;
  current_item public.fridge_items%rowtype;
  existing_transaction public.transactions%rowtype;
  result_quantity bigint;
begin
  if (select auth.uid()) is null then
    raise exception 'Nicht angemeldet';
  end if;
  if p_operation_id is null
    or p_transaction_id is null
    or p_reversal_of is null
    or p_consume_operation_id is null
    or p_item_id is null
    or p_household_id is null
    or p_created_at is null then
    raise exception 'Consume-Redo-Payload ist unvollstaendig oder ungueltig';
  end if;

  select * into existing_transaction
  from public.transactions
  where household_id = p_household_id and operation_id = p_operation_id;
  if found then
    if existing_transaction.id is distinct from p_transaction_id
      or existing_transaction.reversal_of is distinct from p_reversal_of
      or existing_transaction.fridge_item_id is distinct from p_item_id
      or existing_transaction.type is distinct from 'out'
      or existing_transaction.reason is distinct from 'consume'
      or existing_transaction.consume_operation_id is distinct from p_consume_operation_id
      or existing_transaction.consume_action is distinct from 'redo' then
      raise exception 'Consume-Redo-Operation % passt nicht zum vorhandenen Ledger', p_operation_id;
    end if;
    return p_item_id;
  end if;

  select * into original_transaction
  from public.transactions
  where household_id = p_household_id
    and fridge_item_id = p_item_id
    and consume_operation_id = p_consume_operation_id
    and consume_action = 'consume'
  for update;
  if not found then
    raise exception 'Consume-Ursprung wurde nicht gefunden';
  end if;

  select * into undo_transaction
  from public.transactions
  where id = p_reversal_of
    and household_id = p_household_id
    and fridge_item_id = p_item_id
    and reversal_of = original_transaction.id
    and consume_operation_id = p_consume_operation_id
    and consume_action = 'undo'
  for update;
  if not found then
    raise exception 'Consume-Redo benötigt das bestätigte Consume-Undo';
  end if;
  if exists (
    select 1
    from public.transactions
    where household_id = p_household_id
      and consume_operation_id = p_consume_operation_id
      and consume_action = 'redo'
  ) then
    raise exception 'Consume Operation % wurde bereits erneut verbraucht', p_consume_operation_id;
  end if;

  select * into current_item
  from public.fridge_items
  where id = p_item_id and household_id = p_household_id
  for update;
  if not found
    or current_item.deleted_at is not null
    or current_item.quantity < original_transaction.quantity then
    raise exception 'Der Bestand erlaubt den exakten Consume-Redo nicht';
  end if;
  if exists (select 1 from public.transactions where id = p_transaction_id) then
    raise exception 'Ledger-ID % ist bereits vergeben', p_transaction_id;
  end if;

  result_quantity := current_item.quantity - original_transaction.quantity;
  update public.fridge_items
  set quantity = result_quantity,
      deleted_at = case when result_quantity = 0 then now() else null end
  where id = p_item_id;

  insert into public.transactions (
    id, operation_id, reversal_of, consume_operation_id, consume_action,
    household_id, fridge_item_id, product_id, actor, type, quantity,
    location_id, reason, previous_expiry_date, notes, undone, created_at
  )
  values (
    p_transaction_id, p_operation_id, p_reversal_of, p_consume_operation_id,
    'redo', p_household_id, p_item_id,
    coalesce(original_transaction.product_id, current_item.product_id),
    (select auth.uid()), 'out', original_transaction.quantity,
    coalesce(current_item.location_id, original_transaction.location_id),
    'consume', null, '[Redo] Erneuter Verbrauch', false, p_created_at
  );

  return current_item.id;
end;
$function$;

REVOKE ALL ON FUNCTION "public"."restore_inventory_consume_transaction"(uuid, uuid, uuid, uuid, uuid, uuid, timestamp WITH time zone) FROM PUBLIC, "anon";

CREATE OR REPLACE FUNCTION public.reverse_inventory_consume_transaction (
  p_operation_id            uuid,
  p_reversal_transaction_id uuid,
  p_reversal_of             uuid,
  p_consume_operation_id    uuid,
  p_item_id                 uuid,
  p_household_id            uuid,
  p_created_at              timestamp with time zone
)
  RETURNS uuid
  LANGUAGE plpgsql
  SET search_path TO ''
  AS $function$
declare
  original_transaction public.transactions%rowtype;
  current_item public.fridge_items%rowtype;
  existing_transaction public.transactions%rowtype;
  result_quantity bigint;
begin
  if (select auth.uid()) is null then
    raise exception 'Nicht angemeldet';
  end if;
  if p_operation_id is null
    or p_reversal_transaction_id is null
    or p_reversal_of is null
    or p_consume_operation_id is null
    or p_item_id is null
    or p_household_id is null
    or p_created_at is null then
    raise exception 'Consume-Undo-Payload ist unvollstaendig oder ungueltig';
  end if;

  select * into original_transaction
  from public.transactions
  where id = p_reversal_of and household_id = p_household_id
  for update;
  if not found
    or original_transaction.fridge_item_id is distinct from p_item_id
    or original_transaction.type is distinct from 'out'
    or original_transaction.reason is distinct from 'consume'
    or original_transaction.consume_operation_id is distinct from p_consume_operation_id
    or original_transaction.consume_action is distinct from 'consume'
    or original_transaction.quantity <= 0 then
    raise exception 'Consume-Ursprung ist unvollstaendig oder nicht umkehrbar';
  end if;

  select * into current_item
  from public.fridge_items
  where id = p_item_id and household_id = p_household_id
  for update;
  if not found then
    raise exception 'Bestand nicht gefunden oder keine Berechtigung';
  end if;

  select * into existing_transaction
  from public.transactions
  where household_id = p_household_id and operation_id = p_operation_id;
  if found then
    if existing_transaction.id is distinct from p_reversal_transaction_id
      or existing_transaction.reversal_of is distinct from p_reversal_of
      or existing_transaction.type is distinct from 'in'
      or existing_transaction.quantity is distinct from original_transaction.quantity
      or existing_transaction.consume_operation_id is distinct from p_consume_operation_id
      or existing_transaction.consume_action is distinct from 'undo' then
      raise exception 'Consume-Undo-Operation % passt nicht zum vorhandenen Ledger', p_operation_id;
    end if;
    return current_item.id;
  end if;

  if exists (
    select 1
    from public.transactions
    where household_id = p_household_id
      and consume_operation_id = p_consume_operation_id
      and consume_action = 'undo'
  ) then
    raise exception 'Consume Operation % wurde bereits rückgängig gemacht', p_consume_operation_id;
  end if;
  if exists (select 1 from public.transactions where id = p_reversal_transaction_id) then
    raise exception 'Ledger-ID % ist bereits vergeben', p_reversal_transaction_id;
  end if;

  result_quantity := case
    when current_item.deleted_at is not null then original_transaction.quantity
    else current_item.quantity + original_transaction.quantity
  end;

  update public.fridge_items
  set quantity = result_quantity, deleted_at = null
  where id = p_item_id;

  insert into public.transactions (
    id, operation_id, reversal_of, consume_operation_id, consume_action,
    household_id, fridge_item_id, product_id, actor, type, quantity,
    location_id, reason, previous_expiry_date, notes, undone, created_at
  )
  values (
    p_reversal_transaction_id, p_operation_id, p_reversal_of,
    p_consume_operation_id, 'undo', p_household_id, p_item_id,
    coalesce(original_transaction.product_id, current_item.product_id),
    (select auth.uid()), 'in', original_transaction.quantity,
    coalesce(current_item.location_id, original_transaction.location_id),
    null, null, '[Undone] Gegenbuchung', false, p_created_at
  );

  return current_item.id;
end;
$function$;

REVOKE ALL ON FUNCTION "public"."reverse_inventory_consume_transaction"(uuid, uuid, uuid, uuid, uuid, uuid, timestamp WITH time zone) FROM PUBLIC, "anon";

CREATE OR REPLACE FUNCTION public.save_private_meal_log (
  p_operation_id      uuid,
  p_meal_log_id       uuid,
  p_action            text,
  p_occurred_at       timestamp with time zone,
  p_domain_day        date,
  p_timezone_revision bigint,
  p_logged_on         date,
  p_entries           jsonb
)
  RETURNS TABLE (
    owner_account_id   uuid,
    meal_log_id        uuid,
    state              text,
    logged_on          date,
    saved_at           timestamp with time zone,
    domain_day         date,
    save_revision      bigint,
    source_state       text,
    source_type        text,
    command_kind       text,
    source_occurred_at timestamp with time zone,
    source_domain_day  date,
    logical_source_key text,
    operation_id       uuid,
    entry_ids          jsonb,
    updated_at         timestamp with time zone
  )
  LANGUAGE plpgsql
  SECURITY DEFINER
  SET search_path TO ''
  AS $function$
declare
  uid uuid := (select auth.uid());
  normalized_entries jsonb := coalesce(p_entries, '[]'::jsonb);
  request_payload jsonb;
  existing_operation public.private_meal_log_operations%rowtype;
  meal_log public.private_meal_logs%rowtype;
  previous_deleted_at timestamptz;
  resulting_entry_ids jsonb;
  result_logged_on date;
  total_position_count integer;
  total_active_position_count integer;
  existing_meal_log boolean;
  entry_count integer;
  unique_entry_count integer;
begin
  if uid is null then
    raise exception using errcode = '42501', message = 'Nicht angemeldet';
  end if;

  if p_operation_id is null
    or p_meal_log_id is null
    or p_action is null
    or p_occurred_at is null
    or p_domain_day is null
    or p_timezone_revision is null
    or p_timezone_revision < 1 then
    raise exception using
      errcode = '22023',
      message = 'Private-Meal-Log-Payload ist unvollständig';
  end if;

  if p_action not in ('save', 'delete', 'restore') then
    raise exception using
      errcode = '22023',
      message = 'Private-Meal-Log-Aktion ist nicht erlaubt';
  end if;

  if jsonb_typeof(normalized_entries) <> 'array' then
    raise exception using
      errcode = '22023',
      message = 'Food Entries müssen als Array übertragen werden';
  end if;

  if p_action = 'save' then
    if p_logged_on is null or jsonb_array_length(normalized_entries) = 0 then
      raise exception using
        errcode = '22023',
        message = 'Ein Whole-Log-Save benötigt mindestens eine aktive Position';
    end if;

    select count(*)::integer,
           count(distinct item->>'id')::integer
      into entry_count, unique_entry_count
      from jsonb_array_elements(normalized_entries) as entries(item);

    if entry_count <> unique_entry_count then
      raise exception using
        errcode = '22023',
        message = 'Ein Meal Log darf keine Food-Entry-ID doppelt enthalten';
    end if;

    if exists (
      select 1
        from jsonb_array_elements(normalized_entries) as entries(item)
       where jsonb_typeof(item) <> 'object'
          or item->>'id' is null
          or item->>'logged_on' is null
          or item->>'logged_on' <> p_logged_on::text
          or item->>'meal_type' is null
          or item->>'name' is null
          or length(trim(item->>'name')) = 0
          or item->>'quantity' is null
          or item->>'child_profile_id' is not null
          or item->>'deleted_at' is not null
          or coalesce(item->>'active', 'true') = 'false'
          or item ? 'household_id'
      ) then
      raise exception using
        errcode = '22023',
        message = 'Whole-Log-Save enthält eine ungültige oder ausgeschlossene Position';
    end if;
  elsif jsonb_array_length(normalized_entries) <> 0 then
    raise exception using
      errcode = '22023',
      message = 'Delete und Restore benötigen keine Einzel-Entry-Aktion';
  end if;

  request_payload := jsonb_build_object(
    'operation_id', p_operation_id,
    'meal_log_id', p_meal_log_id,
    'action', p_action,
    'occurred_at', p_occurred_at,
    'domain_day', p_domain_day,
    'timezone_revision', p_timezone_revision,
    'logged_on', p_logged_on,
    'entries', normalized_entries
  );

  select * into existing_operation
    from public.private_meal_log_operations
   where actor_account_id = uid
     and operation_id = p_operation_id;

  if found then
    if existing_operation.request_payload is distinct from request_payload then
      raise exception using
        errcode = '22023',
        message = 'Private-Meal-Log-Operation passt nicht zum vorhandenen Ergebnis';
    end if;

    return query
    select existing_operation.actor_account_id,
           existing_operation.meal_log_id,
           existing_operation.result_state,
           existing_operation.result_logged_on,
           existing_operation.result_source_occurred_at,
           existing_operation.result_source_domain_day,
           existing_operation.result_save_revision,
           existing_operation.result_source_state,
           existing_operation.result_source_type,
           existing_operation.command_kind,
           existing_operation.result_source_occurred_at,
           existing_operation.result_source_domain_day,
           existing_operation.result_logical_source_key,
           existing_operation.operation_id,
           existing_operation.result_entry_ids,
           existing_operation.result_updated_at;
    return;
  end if;

  -- Dieser Lock deckt auch den ersten Save ab, bevor die Log-Zeile existiert.
  perform pg_catalog.pg_advisory_xact_lock(
    pg_catalog.hashtextextended('private_meal_log:' || p_meal_log_id::text, 0)
  );

  select * into meal_log
    from public.private_meal_logs
   where id = p_meal_log_id
   for update;

  existing_meal_log := found;

  if existing_meal_log and meal_log.owner_account_id is distinct from uid then
    raise exception using errcode = '42501', message = 'Private Meal Log gehört einem anderen Account';
  end if;

  if p_action = 'save' then
    if existing_meal_log and meal_log.state = 'deleted' then
      raise exception using
        errcode = '55000',
        message = 'Ein gelöschtes Meal Log muss zuerst restauriert werden';
    end if;

    if not existing_meal_log then
      insert into public.private_meal_logs (
        id, owner_account_id, state, occurred_at, domain_day,
        timezone_revision, source_revision
      )
      values (
        p_meal_log_id, uid, 'active', p_occurred_at, p_domain_day,
        p_timezone_revision, 1
      );
    else
      update public.food_entries
         set deleted_at = p_occurred_at
       where meal_log_id = p_meal_log_id
         and deleted_at is null
         and not exists (
           select 1
             from jsonb_array_elements(normalized_entries) as entries(item)
            where (entries.item->>'id')::uuid = public.food_entries.id
         );
    end if;

    if exists (
      select 1
        from public.food_entries food
        join jsonb_to_recordset(normalized_entries) as entries(id uuid)
          on entries.id = food.id
       where food.user_id is distinct from uid
          or food.meal_log_id is distinct from p_meal_log_id
      ) then
      raise exception using
        errcode = '22023',
        message = 'Food Entry gehört zu einem anderen Meal Log';
    end if;

    insert into public.food_entries (
      id, user_id, meal_log_id, child_profile_id, product_id, logged_on, logged_at,
      meal_type, quantity, unit, name, kcal, protein_g, carbs_g, fat_g, fiber_g
    )
    select entries.id,
           uid,
           p_meal_log_id,
           null,
           entries.product_id,
           coalesce(entries.logged_on, p_logged_on),
           coalesce(entries.logged_at, p_occurred_at),
           entries.meal_type,
           entries.quantity,
           coalesce(entries.unit, 'g'),
           entries.name,
           entries.kcal,
           entries.protein_g,
           entries.carbs_g,
           entries.fat_g,
           entries.fiber_g
      from jsonb_to_recordset(normalized_entries) as entries(
        id uuid,
        product_id uuid,
        logged_on date,
        logged_at timestamptz,
        meal_type text,
        quantity numeric,
        unit text,
        name text,
        kcal numeric,
        protein_g numeric,
        carbs_g numeric,
        fat_g numeric,
        fiber_g numeric
      )
    on conflict (id) do update
      set meal_log_id = excluded.meal_log_id,
          child_profile_id = null,
          product_id = excluded.product_id,
          logged_on = excluded.logged_on,
          logged_at = excluded.logged_at,
          meal_type = excluded.meal_type,
          quantity = excluded.quantity,
          unit = excluded.unit,
          name = excluded.name,
          kcal = excluded.kcal,
          protein_g = excluded.protein_g,
          carbs_g = excluded.carbs_g,
          fat_g = excluded.fat_g,
          fiber_g = excluded.fiber_g,
          deleted_at = null;
  elsif p_action = 'delete' then
    if not existing_meal_log or meal_log.state <> 'active' then
      raise exception using errcode = '55000', message = 'Nur ein aktives Meal Log kann gelöscht werden';
    end if;

    update public.food_entries
       set deleted_at = p_occurred_at
     where meal_log_id = p_meal_log_id
       and deleted_at is null;

    update public.private_meal_logs
       set state = 'deleted',
           deleted_at = p_occurred_at,
           source_revision = meal_log.source_revision + 1
     where id = p_meal_log_id;
  else
    if not existing_meal_log or meal_log.state <> 'deleted' then
      raise exception using errcode = '55000', message = 'Nur ein gelöschtes Meal Log kann restauriert werden';
    end if;

    previous_deleted_at := meal_log.deleted_at;
    if not exists (
      select 1
        from public.food_entries
       where meal_log_id = p_meal_log_id
         and deleted_at = previous_deleted_at
    ) then
      raise exception using
        errcode = '55000',
        message = 'Das gelöschte Meal Log enthält keine restaurierbare Position';
    end if;

    update public.private_meal_logs
       set state = 'active',
           deleted_at = null,
           source_revision = meal_log.source_revision + 1
     where id = p_meal_log_id;

    update public.food_entries
       set deleted_at = null
     where meal_log_id = p_meal_log_id
       and deleted_at = previous_deleted_at;
  end if;

  if p_action = 'save' and existing_meal_log then
    update public.private_meal_logs
       set source_revision = meal_log.source_revision + 1
     where id = p_meal_log_id;
  end if;

  select count(*)::integer,
         count(*) filter (where deleted_at is null)::integer,
         min(logged_on)
    into total_position_count, total_active_position_count, result_logged_on
    from public.food_entries
   where meal_log_id = p_meal_log_id;

  update public.private_meal_logs
     set position_count = total_position_count,
         active_position_count = total_active_position_count,
         last_operation_id = p_operation_id
   where id = p_meal_log_id;

  select * into meal_log
    from public.private_meal_logs
   where id = p_meal_log_id;

  select coalesce(jsonb_agg(food.id order by food.id), '[]'::jsonb)
    into resulting_entry_ids
    from public.food_entries food
   where food.meal_log_id = p_meal_log_id
     and food.deleted_at is null;

  insert into public.private_meal_log_operations (
    actor_account_id,
    operation_id,
    meal_log_id,
    action,
    command_kind,
    request_payload,
    occurred_at,
    domain_day,
    result_logged_on,
    result_state,
    result_save_revision,
    result_source_state,
    result_source_type,
    result_source_occurred_at,
    result_source_domain_day,
    result_logical_source_key,
    result_entry_ids,
    result_updated_at
  )
  values (
    uid,
    p_operation_id,
    meal_log.id,
    p_action,
    case
      when p_action = 'save' and not existing_meal_log then 'complete'
      when p_action = 'save' then 'edit'
      when p_action = 'delete' then 'reverse'
      else 'restore'
    end,
    request_payload,
    p_occurred_at,
    p_domain_day,
    result_logged_on,
    meal_log.state,
    meal_log.source_revision,
    case when meal_log.state = 'active' then 'active' else 'reversed' end,
    'private_meal_log_saved',
    meal_log.occurred_at,
    meal_log.domain_day,
    'account:' || uid::text || ':private_meal_log_saved:' || meal_log.id::text,
    resulting_entry_ids,
    meal_log.updated_at
  );

  return query
  select meal_log.owner_account_id,
         meal_log.id,
         meal_log.state,
         result_logged_on,
         meal_log.occurred_at,
         meal_log.domain_day,
         meal_log.source_revision,
         case when meal_log.state = 'active' then 'active' else 'reversed' end,
         'private_meal_log_saved',
         case
           when p_action = 'save' and not existing_meal_log then 'complete'
           when p_action = 'save' then 'edit'
           when p_action = 'delete' then 'reverse'
           else 'restore'
         end,
         meal_log.occurred_at,
         meal_log.domain_day,
         'account:' || uid::text || ':private_meal_log_saved:' || meal_log.id::text,
         p_operation_id,
         resulting_entry_ids,
         meal_log.updated_at;
end;
$function$;

REVOKE ALL ON FUNCTION "public"."save_private_meal_log"(uuid, uuid, text, timestamp WITH time zone, date, bigint, date, jsonb) FROM PUBLIC, "anon";

CREATE OR REPLACE FUNCTION public.set_meal_plan_completion (
  p_operation_id    uuid,
  p_household_id    uuid,
  p_meal_plan_id    uuid,
  p_week_start_date date,
  p_action          text,
  p_occurred_at     timestamp with time zone
)
  RETURNS TABLE (
    household_id        uuid,
    meal_plan_id        uuid,
    week_start_date     date,
    completion_id       uuid,
    completion_state    text,
    completed_at        timestamp with time zone,
    completion_revision bigint,
    source_state        text,
    logical_source_key  text,
    source_type         text,
    operation_id        uuid,
    updated_at          timestamp with time zone
  )
  LANGUAGE plpgsql
  SECURITY DEFINER
  SET search_path TO ''
  AS $function$
declare
  uid uuid := (select auth.uid());
  normalized_action text;
  plan public.meal_plans%rowtype;
  existing_operation public.meal_plan_completion_operations%rowtype;
begin
  if uid is null then
    raise exception using errcode = '42501', message = 'Nicht angemeldet';
  end if;

  if p_operation_id is null
    or p_household_id is null
    or p_meal_plan_id is null
    or p_week_start_date is null
    or p_action is null
    or p_occurred_at is null then
    raise exception using
      errcode = '22023',
      message = 'Meal-Plan-Completion-Payload ist unvollstaendig';
  end if;

  normalized_action := case
    when p_action = 're-complete' then 'recomplete'
    else p_action
  end;

  if normalized_action not in ('complete', 'reopen', 'recomplete') then
    raise exception using
      errcode = '22023',
      message = 'Meal-Plan-Completion-Aktion ist nicht erlaubt';
  end if;

  -- Ein Retry muss auch nach einer spaeteren Plan-Aenderung sein urspruengliches
  -- Ergebnis erhalten. Deshalb prueft das Ledger vor dem Plan-Lock.
  select * into existing_operation
  from public.meal_plan_completion_operations
  where actor_account_id = uid
    and operation_id = p_operation_id;

  if found then
    if existing_operation.household_id is distinct from p_household_id
      or existing_operation.meal_plan_id is distinct from p_meal_plan_id
      or existing_operation.week_start_date is distinct from p_week_start_date
      or existing_operation.action is distinct from normalized_action
      or existing_operation.occurred_at is distinct from p_occurred_at then
      raise exception using
        errcode = '22023',
        message = 'Meal-Plan-Completion-Operation passt nicht zum vorhandenen Ergebnis';
    end if;

    return query
    select existing_operation.household_id,
           existing_operation.meal_plan_id,
           existing_operation.week_start_date,
           existing_operation.result_completion_id,
           existing_operation.result_completion_state,
           existing_operation.result_completed_at,
           existing_operation.result_completion_revision,
           existing_operation.result_source_state,
           existing_operation.result_logical_source_key,
           existing_operation.source_type,
           existing_operation.operation_id,
           existing_operation.result_updated_at;
    return;
  end if;

  if not exists (
    select 1
    from public.household_members
    where household_id = p_household_id
      and user_id = uid
  ) then
    raise exception using errcode = '42501', message = 'Household-Mitgliedschaft fehlt';
  end if;

  -- Dieser Lock serialisiert zwei Complete-Aufrufe derselben Household-Woche.
  select * into plan
  from public.meal_plans
  where id = p_meal_plan_id
    and household_id = p_household_id
    and deleted_at is null
  for update;

  if not found then
    raise exception using errcode = 'P0002', message = 'Meal Plan nicht gefunden';
  end if;

  if plan.week_start_date is distinct from p_week_start_date then
    raise exception using
      errcode = '22023',
      message = 'Household-Woche passt nicht zum Meal Plan';
  end if;

  if normalized_action in ('complete', 'recomplete')
    and p_occurred_at::date > plan.week_start_date + 6 then
    raise exception using
      errcode = '22023',
      message = 'Meal-Plan-Woche ist abgelaufen';
  end if;

  if normalized_action = 'complete' then
    if plan.completion_state = 'completed' then
      -- Ein zweiter Client bestaetigt denselben Source Key ohne neue Revision.
      null;
    elsif plan.completion_id is not null then
      raise exception using
        errcode = '55000',
        message = 'Re-complete ist nach Reopen erforderlich';
    elsif not exists (
      select 1
      from public.meal_plan_entries
      where meal_plan_id = plan.id
        and household_id = plan.household_id
        and deleted_at is null
    ) then
      raise exception using
        errcode = '22023',
        message = 'Ein leerer Meal Plan kann nicht abgeschlossen werden';
    else
      update public.meal_plans
      set completion_state = 'completed',
          completion_id = pg_catalog.gen_random_uuid(),
          completed_at = p_occurred_at,
          completion_revision = plan.completion_revision + 1
      where id = plan.id;

      select * into plan
      from public.meal_plans
      where id = p_meal_plan_id;
    end if;
  elsif normalized_action = 'reopen' then
    if plan.completion_id is null then
      raise exception using
        errcode = '55000',
        message = 'Ein nicht abgeschlossener Meal Plan kann nicht geoeffnet werden';
    elsif plan.completion_state = 'completed' then
      update public.meal_plans
      set completion_state = 'open',
          completed_at = null,
          completion_revision = plan.completion_revision + 1
      where id = plan.id;

      select * into plan
      from public.meal_plans
      where id = p_meal_plan_id;
    end if;
  else
    if plan.completion_id is null then
      raise exception using
        errcode = '55000',
        message = 'Re-complete erfordert einen vorherigen Abschluss';
    elsif plan.completion_state = 'open' then
      if not exists (
        select 1
        from public.meal_plan_entries
        where meal_plan_id = plan.id
          and household_id = plan.household_id
          and deleted_at is null
      ) then
        raise exception using
          errcode = '22023',
          message = 'Ein leerer Meal Plan kann nicht erneut abgeschlossen werden';
      end if;

      update public.meal_plans
      set completion_state = 'completed',
          completed_at = p_occurred_at,
          completion_revision = plan.completion_revision + 1
      where id = plan.id;

      select * into plan
      from public.meal_plans
      where id = p_meal_plan_id;
    end if;
  end if;

  insert into public.meal_plan_completion_operations (
    actor_account_id,
    operation_id,
    household_id,
    meal_plan_id,
    week_start_date,
    action,
    source_type,
    occurred_at,
    result_completion_id,
    result_completion_state,
    result_completed_at,
    result_completion_revision,
    result_source_state,
    result_logical_source_key,
    result_updated_at
  )
  values (
    uid,
    p_operation_id,
    plan.household_id,
    plan.id,
    plan.week_start_date,
    normalized_action,
    'meal_plan_completed',
    p_occurred_at,
    plan.completion_id,
    plan.completion_state,
    plan.completed_at,
    plan.completion_revision,
    case when plan.completion_state = 'completed' then 'active' else 'reversed' end,
    'household:' || plan.household_id::text || ':meal_plan_completed:' || plan.completion_id::text,
    plan.updated_at
  );

  return query
  select plan.household_id,
         plan.id,
         plan.week_start_date,
         plan.completion_id,
         plan.completion_state,
         plan.completed_at,
         plan.completion_revision,
         case when plan.completion_state = 'completed' then 'active' else 'reversed' end,
         'household:' || plan.household_id::text || ':meal_plan_completed:' || plan.completion_id::text,
         'meal_plan_completed',
         p_operation_id,
         plan.updated_at;
end;
$function$;

REVOKE ALL ON FUNCTION "public"."set_meal_plan_completion"(uuid, uuid, uuid, date, text, timestamp WITH time zone) FROM PUBLIC, "anon";

ALTER TABLE "public"."food_entries"
  ADD CONSTRAINT "food_entries_meal_log_child_check" CHECK (((meal_log_id IS NULL) OR (child_profile_id IS NULL)));

ALTER TABLE "public"."gamification_account_timezone_versions"
  ADD CONSTRAINT "gamification_account_timezone_versions_owner_account_id_fkey" FOREIGN KEY (owner_account_id) REFERENCES public.profiles(id) ON DELETE CASCADE;

ALTER TABLE "public"."gamification_achievement_states"
  ADD CONSTRAINT "gamification_achievement_states_definition_fk" FOREIGN KEY (definition_id, definition_version)
    REFERENCES public.gamification_achievement_definitions(definition_id, definition_version);

ALTER TABLE "public"."gamification_achievement_states"
  ADD CONSTRAINT "gamification_achievement_states_owner_account_id_fkey" FOREIGN KEY (owner_account_id) REFERENCES public.profiles(id) ON DELETE CASCADE;

ALTER TABLE "public"."gamification_command_results"
  ADD CONSTRAINT "gamification_command_results_actor_account_id_fkey" FOREIGN KEY (actor_account_id) REFERENCES public.profiles(id) ON DELETE CASCADE;

ALTER TABLE "public"."gamification_household_challenge_inputs"
  ADD CONSTRAINT "gamification_household_challenge_inputs_household_id_fkey" FOREIGN KEY (household_id) REFERENCES public.households(id) ON DELETE CASCADE;

ALTER TABLE "public"."gamification_household_challenge_instances"
  ADD CONSTRAINT "gamification_household_challenge_instances_definition_fk" FOREIGN KEY (definition_id, definition_version)
    REFERENCES public.gamification_household_challenge_definitions(definition_id, definition_version);

ALTER TABLE "public"."gamification_household_challenge_instances"
  ADD CONSTRAINT "gamification_household_challenge_instances_household_id_fkey" FOREIGN KEY (household_id) REFERENCES public.households(id) ON DELETE CASCADE;

ALTER TABLE "public"."gamification_household_challenge_inputs"
  ADD CONSTRAINT "gamification_household_challenge_inputs_instance_id_fkey" FOREIGN KEY (instance_id) REFERENCES public.gamification_household_challenge_instances(id)
    ON DELETE CASCADE;

ALTER TABLE "public"."gamification_household_challenge_snapshots"
  ADD CONSTRAINT "gamification_household_challenge_snapshots_household_id_fkey" FOREIGN KEY (household_id) REFERENCES public.households(id) ON DELETE CASCADE;

ALTER TABLE "public"."gamification_household_challenge_snapshots"
  ADD CONSTRAINT "gamification_household_challenge_snapshots_instance_id_fkey" FOREIGN KEY (instance_id) REFERENCES public.gamification_household_challenge_instances(id)
    ON DELETE CASCADE;

ALTER TABLE "public"."gamification_household_evidence"
  ADD CONSTRAINT "gamification_household_evidence_actor_account_id_fkey" FOREIGN KEY (actor_account_id) REFERENCES public.profiles(id) ON DELETE SET NULL;

ALTER TABLE "public"."gamification_household_evidence"
  ADD CONSTRAINT "gamification_household_evidence_household_id_fkey" FOREIGN KEY (household_id) REFERENCES public.households(id) ON DELETE CASCADE;

ALTER TABLE "public"."gamification_household_intervals"
  ADD CONSTRAINT "gamification_household_intervals_household_id_fkey" FOREIGN KEY (household_id) REFERENCES public.households(id) ON DELETE CASCADE;

ALTER TABLE "public"."gamification_household_intervals"
  ADD CONSTRAINT "gamification_household_intervals_owner_account_id_fkey" FOREIGN KEY (owner_account_id) REFERENCES public.profiles(id) ON DELETE CASCADE;

ALTER TABLE "public"."gamification_household_outcome_events"
  ADD CONSTRAINT "gamification_household_outcome_events_household_id_fkey" FOREIGN KEY (household_id) REFERENCES public.households(id) ON DELETE CASCADE;

ALTER TABLE "public"."gamification_household_challenge_inputs"
  ADD CONSTRAINT "gamification_household_challenge_inputs_household_event_id_fkey" FOREIGN KEY (household_event_id) REFERENCES public.gamification_household_outcome_events(id)
    ON DELETE CASCADE;

ALTER TABLE "public"."gamification_household_participation"
  ADD CONSTRAINT "gamification_household_participation_household_id_fkey" FOREIGN KEY (household_id) REFERENCES public.households(id) ON DELETE CASCADE;

ALTER TABLE "public"."gamification_household_participation"
  ADD CONSTRAINT "gamification_household_participation_owner_account_id_fkey" FOREIGN KEY (owner_account_id) REFERENCES public.profiles(id) ON DELETE CASCADE;

ALTER TABLE "public"."gamification_household_progress_weeks"
  ADD CONSTRAINT "gamification_household_progress_weeks_household_id_fkey" FOREIGN KEY (household_id) REFERENCES public.households(id) ON DELETE CASCADE;

ALTER TABLE "public"."gamification_household_timezone_versions"
  ADD CONSTRAINT "gamification_household_timezone_versions_household_id_fkey" FOREIGN KEY (household_id) REFERENCES public.households(id) ON DELETE CASCADE;

ALTER TABLE "public"."gamification_legacy_migrations"
  ADD CONSTRAINT "gamification_legacy_migrations_owner_account_id_fkey" FOREIGN KEY (owner_account_id) REFERENCES public.profiles(id) ON DELETE CASCADE;

ALTER TABLE "public"."gamification_personal_active_days"
  ADD CONSTRAINT "gamification_personal_active_days_owner_account_id_fkey" FOREIGN KEY (owner_account_id) REFERENCES public.profiles(id) ON DELETE CASCADE;

ALTER TABLE "public"."gamification_personal_contributions"
  ADD CONSTRAINT "gamification_personal_contributions_household_id_fkey" FOREIGN KEY (household_id) REFERENCES public.households(id) ON DELETE SET NULL;

ALTER TABLE "public"."gamification_personal_contributions"
  ADD CONSTRAINT "gamification_personal_contributions_owner_account_id_fkey" FOREIGN KEY (owner_account_id) REFERENCES public.profiles(id) ON DELETE CASCADE;

ALTER TABLE "public"."gamification_personal_intervals"
  ADD CONSTRAINT "gamification_personal_intervals_owner_account_id_fkey" FOREIGN KEY (owner_account_id) REFERENCES public.profiles(id) ON DELETE CASCADE;

ALTER TABLE "public"."gamification_personal_participation"
  ADD CONSTRAINT "gamification_personal_participation_owner_account_id_fkey" FOREIGN KEY (owner_account_id) REFERENCES public.profiles(id) ON DELETE CASCADE;

ALTER TABLE "public"."gamification_personal_streaks"
  ADD CONSTRAINT "gamification_personal_streaks_owner_account_id_fkey" FOREIGN KEY (owner_account_id) REFERENCES public.profiles(id) ON DELETE CASCADE;

ALTER TABLE "public"."gamification_private_challenge_inputs"
  ADD CONSTRAINT "gamification_private_challenge_in_personal_contribution_id_fkey" FOREIGN KEY (personal_contribution_id) REFERENCES public.gamification_personal_contributions(id)
    ON DELETE CASCADE;

ALTER TABLE "public"."gamification_private_challenge_inputs"
  ADD CONSTRAINT "gamification_private_challenge_inputs_owner_account_id_fkey" FOREIGN KEY (owner_account_id) REFERENCES public.profiles(id) ON DELETE CASCADE;

ALTER TABLE "public"."gamification_private_challenge_instances"
  ADD CONSTRAINT "gamification_private_challenge_instances_definition_fk" FOREIGN KEY (definition_id, definition_version)
    REFERENCES public.gamification_private_challenge_definitions(definition_id, definition_version);

ALTER TABLE "public"."gamification_private_challenge_instances"
  ADD CONSTRAINT "gamification_private_challenge_instances_owner_account_id_fkey" FOREIGN KEY (owner_account_id) REFERENCES public.profiles(id) ON DELETE CASCADE;

ALTER TABLE "public"."gamification_private_challenge_inputs"
  ADD CONSTRAINT "gamification_private_challenge_inputs_instance_id_fkey" FOREIGN KEY (instance_id) REFERENCES public.gamification_private_challenge_instances(id) ON DELETE CASCADE;

ALTER TABLE "public"."gamification_private_challenge_snapshots"
  ADD CONSTRAINT "gamification_private_challenge_snapshots_instance_id_fkey" FOREIGN KEY (instance_id) REFERENCES public.gamification_private_challenge_instances(id)
    ON DELETE CASCADE;

ALTER TABLE "public"."gamification_private_challenge_snapshots"
  ADD CONSTRAINT "gamification_private_challenge_snapshots_owner_account_id_fkey" FOREIGN KEY (owner_account_id) REFERENCES public.profiles(id) ON DELETE CASCADE;

ALTER TABLE "public"."gamification_private_evidence"
  ADD CONSTRAINT "gamification_private_evidence_owner_account_id_fkey" FOREIGN KEY (owner_account_id) REFERENCES public.profiles(id) ON DELETE CASCADE;

ALTER TABLE "public"."gamification_projection_jobs"
  ADD CONSTRAINT "gamification_projection_jobs_household_evidence_id_fkey" FOREIGN KEY (household_evidence_id) REFERENCES public.gamification_household_evidence(id)
    ON DELETE CASCADE;

ALTER TABLE "public"."gamification_projection_jobs"
  ADD CONSTRAINT "gamification_projection_jobs_private_evidence_id_fkey" FOREIGN KEY (private_evidence_id) REFERENCES public.gamification_private_evidence(id) ON DELETE CASCADE;

ALTER TABLE "public"."gamification_protection_days"
  ADD CONSTRAINT "gamification_protection_days_owner_account_id_fkey" FOREIGN KEY (owner_account_id) REFERENCES public.profiles(id) ON DELETE CASCADE;

ALTER TABLE "public"."gamification_household_evidence"
  ADD CONSTRAINT "gamification_household_evidence_source_definition_fk" FOREIGN KEY (source_type, source_definition_version)
    REFERENCES public.gamification_source_definitions(source_type, VERSION);

ALTER TABLE "public"."gamification_private_evidence"
  ADD CONSTRAINT "gamification_private_evidence_source_definition_fk" FOREIGN KEY (source_type, source_definition_version)
    REFERENCES public.gamification_source_definitions(source_type, VERSION);

ALTER TABLE "public"."gamification_source_operations"
  ADD CONSTRAINT "gamification_source_operations_actor_account_id_fkey" FOREIGN KEY (actor_account_id) REFERENCES public.profiles(id) ON DELETE CASCADE;

ALTER TABLE "public"."gamification_source_operations"
  ADD CONSTRAINT "gamification_source_operations_source_definition_fk" FOREIGN KEY (source_type, source_definition_version)
    REFERENCES public.gamification_source_definitions(source_type, VERSION);

ALTER TABLE "public"."gamification_source_outcomes"
  ADD CONSTRAINT "gamification_source_outcomes_actor_account_id_fkey" FOREIGN KEY (actor_account_id) REFERENCES public.profiles(id) ON DELETE SET NULL;

ALTER TABLE "public"."gamification_household_outcome_events"
  ADD CONSTRAINT "gamification_household_outcome_events_source_outcome_id_fkey" FOREIGN KEY (source_outcome_id) REFERENCES public.gamification_source_outcomes(id) ON DELETE CASCADE;

ALTER TABLE "public"."gamification_personal_contributions"
  ADD CONSTRAINT "gamification_personal_contributions_household_outcome_id_fkey" FOREIGN KEY (household_outcome_id) REFERENCES public.gamification_source_outcomes(id) ON DELETE
    SET NULL;

ALTER TABLE "public"."gamification_private_challenge_inputs"
  ADD CONSTRAINT "gamification_private_challenge_i_private_source_outcome_id_fkey" FOREIGN KEY (private_source_outcome_id) REFERENCES public.gamification_source_outcomes(id)
    ON DELETE CASCADE;

ALTER TABLE "public"."gamification_source_outcomes"
  ADD CONSTRAINT "gamification_source_outcomes_source_definition_fk" FOREIGN KEY (source_type, source_definition_version)
    REFERENCES public.gamification_source_definitions(source_type, VERSION);

ALTER TABLE "public"."gamification_xp_grants"
  ADD CONSTRAINT "gamification_xp_grants_owner_account_id_fkey" FOREIGN KEY (owner_account_id) REFERENCES public.profiles(id) ON DELETE CASCADE;

ALTER TABLE "public"."gamification_xp_grants"
  ADD CONSTRAINT "gamification_xp_grants_personal_contribution_id_fkey" FOREIGN KEY (personal_contribution_id) REFERENCES public.gamification_personal_contributions(id)
    ON DELETE CASCADE;

ALTER TABLE "public"."gamification_xp_grants"
  ADD CONSTRAINT "gamification_xp_grants_private_source_outcome_id_fkey" FOREIGN KEY (private_source_outcome_id) REFERENCES public.gamification_source_outcomes(id)
    ON DELETE CASCADE;

ALTER TABLE "public"."meal_plan_completion_operations"
  ADD CONSTRAINT "meal_plan_completion_operations_actor_account_id_fkey" FOREIGN KEY (actor_account_id) REFERENCES public.profiles(id) ON DELETE CASCADE;

ALTER TABLE "public"."meal_plan_completion_operations"
  ADD CONSTRAINT "meal_plan_completion_operations_household_id_fkey" FOREIGN KEY (household_id) REFERENCES public.households(id) ON DELETE CASCADE;

ALTER TABLE "public"."meal_plan_completion_operations"
  ADD CONSTRAINT "meal_plan_completion_operations_meal_plan_id_fkey" FOREIGN KEY (meal_plan_id) REFERENCES public.meal_plans(id) ON DELETE CASCADE;

ALTER TABLE "public"."meal_plans"
  ADD CONSTRAINT "meal_plans_completion_fields_check"
    CHECK ((((completion_state = 'open'::text) AND (completed_at IS NULL)) OR ((completion_state = 'completed'::text) AND (completion_id IS NOT NULL) AND (completed_at IS
    NOT NULL))));

ALTER TABLE "public"."meal_plans"
  ADD CONSTRAINT "meal_plans_completion_revision_check" CHECK ((((completion_id IS NULL) AND (completion_revision = 0)) OR ((completion_id IS
    NOT NULL) AND (completion_revision > 0))));

ALTER TABLE "public"."meal_plans"
  ADD CONSTRAINT "meal_plans_completion_revision_nonnegative_check" CHECK ((completion_revision >= 0));

ALTER TABLE "public"."meal_plans"
  ADD CONSTRAINT "meal_plans_completion_state_check" CHECK ((completion_state = ANY (ARRAY['open'::text, 'completed'::text])));

ALTER TABLE "public"."private_meal_log_operations"
  ADD CONSTRAINT "private_meal_log_operations_actor_account_id_fkey" FOREIGN KEY (actor_account_id) REFERENCES public.profiles(id) ON DELETE CASCADE;

ALTER TABLE "public"."private_meal_logs"
  ADD CONSTRAINT "private_meal_logs_owner_account_id_fkey" FOREIGN KEY (owner_account_id) REFERENCES public.profiles(id) ON DELETE CASCADE;

ALTER TABLE "public"."food_entries"
  ADD CONSTRAINT "food_entries_meal_log_id_fkey" FOREIGN KEY (meal_log_id) REFERENCES public.private_meal_logs(id) ON DELETE CASCADE;

ALTER TABLE "public"."private_meal_log_operations"
  ADD CONSTRAINT "private_meal_log_operations_meal_log_id_fkey" FOREIGN KEY (meal_log_id) REFERENCES public.private_meal_logs(id) ON DELETE CASCADE;

ALTER TABLE "public"."transactions"
  ADD CONSTRAINT "transactions_consume_action_check" CHECK ((consume_action = ANY (ARRAY['consume'::text, 'undo'::text, 'redo'::text])));

ALTER TABLE "public"."transactions"
  ADD CONSTRAINT "transactions_consume_provenance_complete" CHECK ((((reason IS NULL) OR (reason <> 'consume'::text) OR ((consume_operation_id IS
    NOT NULL) AND (consume_action = ANY (ARRAY['consume'::text, 'redo'::text])))) AND (((consume_operation_id IS NULL) AND (consume_action IS NULL)) OR ((consume_operation_id IS
    NOT NULL) AND (consume_action IS
    NOT NULL) AND
    (((consume_action = ANY (ARRAY['consume'::text, 'redo'::text])) AND (type = 'out'::text) AND (reason = 'consume'::text)) OR ((consume_action = 'undo'::text) AND (type =
    'in'::text) AND (reason IS NULL)))))));

ALTER TABLE "public"."transactions"
  ADD CONSTRAINT "transactions_reason_check" CHECK ((reason = ANY (ARRAY['expired'::text, 'spoiled'::text, 'other'::text, 'consume'::text, 'delete'::text, 'correction'::text])));

ALTER TABLE "public"."transactions"
  ADD CONSTRAINT "transactions_reason_matches_type" CHECK ((((type = 'waste'::text) AND (reason IS
    NOT NULL) AND (reason = ANY (ARRAY['expired'::text, 'spoiled'::text, 'other'::text]))) OR
    ((type = 'out'::text) AND ((reason IS NULL) OR (reason = ANY (ARRAY['consume'::text, 'delete'::text])))) OR
    ((type = 'in'::text) AND ((reason IS NULL) OR (reason = 'correction'::text))) OR ((type = 'open'::text) AND (reason IS NULL))));

CREATE VIEW "public"."gamification_household_challenge_inputs_v" WITH (security_invoker=true) AS  SELECT id,
    household_id,
    instance_id,
    household_event_id,
    source_type,
    state,
    occurred_at,
    projection_revision,
    sync_revision
   FROM public.gamification_household_challenge_inputs input;

REVOKE ALL ON TABLE "public"."gamification_household_challenge_inputs_v" FROM "anon";

CREATE VIEW "public"."gamification_household_outcome_events_v" WITH (security_invoker=true) AS  SELECT id,
    household_id,
    source_type,
    occurred_at,
    domain_day,
    state,
    projection_revision,
    sync_revision
   FROM public.gamification_household_outcome_events event;

REVOKE ALL ON TABLE "public"."gamification_household_outcome_events_v" FROM "anon";

CREATE VIEW "public"."gamification_private_source_outcomes_v" WITH (security_invoker=true) AS  SELECT id,
    scope_id AS owner_account_id,
    source_type,
    source_definition_version,
    source_completion_id,
    occurred_at,
    domain_day,
    timezone_revision,
    state,
    source_revision,
    sync_revision
   FROM public.gamification_source_outcomes outcome
  WHERE (scope_type = 'account'::text);

REVOKE ALL ON TABLE "public"."gamification_private_source_outcomes_v" FROM "anon";

CREATE VIEW "public"."gamification_source_evidence_v" WITH (security_invoker=true) AS  SELECT evidence.id,
    'household'::text AS scope_type,
    evidence.household_id AS scope_id,
    evidence.source_type,
    evidence.source_completion_id,
    evidence.operation_id,
    evidence.action,
    evidence.occurred_at,
    evidence.domain_day,
    evidence.projection_state,
    evidence.source_revision,
    evidence.created_at,
    evidence.sync_revision
   FROM public.gamification_household_evidence evidence
UNION ALL
 SELECT evidence.id,
    'account'::text AS scope_type,
    evidence.owner_account_id AS scope_id,
    evidence.source_type,
    evidence.source_completion_id,
    evidence.operation_id,
    evidence.action,
    evidence.occurred_at,
    evidence.domain_day,
    evidence.projection_state,
    evidence.source_revision,
    evidence.created_at,
    evidence.sync_revision
   FROM public.gamification_private_evidence evidence;

REVOKE ALL ON TABLE "public"."gamification_source_evidence_v" FROM "anon", "authenticated";

CREATE INDEX food_entries_user_meal_log_id_idx ON public.food_entries USING btree (user_id, meal_log_id, created_at)
  WHERE (meal_log_id IS NOT NULL);

CREATE INDEX gamification_household_evidence_scope_idx ON public.gamification_household_evidence USING btree (household_id, created_at);

CREATE INDEX gamification_private_evidence_owner_idx ON public.gamification_private_evidence USING btree (owner_account_id, created_at);

CREATE INDEX gamification_source_outcomes_actor_day_idx ON public.gamification_source_outcomes USING btree (actor_account_id, domain_day)
  WHERE (actor_account_id IS NOT NULL);

CREATE INDEX gamification_source_outcomes_scope_revision_idx ON public.gamification_source_outcomes USING btree (scope_type, scope_id, source_revision);

CREATE UNIQUE INDEX gamification_xp_grants_contribution_unique ON public.gamification_xp_grants USING btree (owner_account_id, personal_contribution_id, rule_id, rule_version)
  WHERE (personal_contribution_id IS NOT NULL);

CREATE UNIQUE INDEX gamification_xp_grants_private_source_unique ON public.gamification_xp_grants USING btree (owner_account_id, private_source_outcome_id, rule_id, rule_version)
  WHERE (private_source_outcome_id IS NOT NULL);

CREATE INDEX meal_plan_completion_operations_plan_idx ON public.meal_plan_completion_operations USING btree (household_id, meal_plan_id, week_start_date);

CREATE UNIQUE INDEX meal_plans_completion_id_unique ON public.meal_plans USING btree (completion_id)
  WHERE (completion_id IS NOT NULL);

CREATE INDEX private_meal_log_operations_log_idx ON public.private_meal_log_operations USING btree (actor_account_id, meal_log_id, created_at);

CREATE INDEX private_meal_logs_owner_day_idx ON public.private_meal_logs USING btree (owner_account_id, domain_day)
  WHERE (state = 'active'::text);

CREATE INDEX private_meal_logs_owner_updated_idx ON public.private_meal_logs USING btree (owner_account_id, updated_at);

CREATE INDEX transactions_consume_operation_id_idx ON public.transactions USING btree (household_id, consume_operation_id)
  WHERE (consume_operation_id IS NOT NULL);

CREATE UNIQUE INDEX transactions_consume_source_action_idx ON public.transactions USING btree (household_id, consume_operation_id, consume_action)
  WHERE (consume_operation_id IS NOT NULL);

CREATE TRIGGER food_entries_guard_private_meal_log
  BEFORE INSERT OR UPDATE ON public.food_entries
  FOR EACH ROW
  EXECUTE FUNCTION private.guard_private_meal_log_food_entry();

CREATE TRIGGER gamification_account_timezone_versions_append_only
  BEFORE DELETE OR UPDATE ON public.gamification_account_timezone_versions
  FOR EACH ROW
  EXECUTE FUNCTION private.guard_gamification_append_only();

CREATE TRIGGER gamification_achievement_definitions_immutable
  BEFORE DELETE OR UPDATE ON public.gamification_achievement_definitions
  FOR EACH ROW
  EXECUTE FUNCTION private.prevent_gamification_definition_mutation();

CREATE TRIGGER gamification_achievement_states_set_updated_at
  BEFORE UPDATE ON public.gamification_achievement_states
  FOR EACH ROW
  EXECUTE FUNCTION private.set_updated_at();

CREATE TRIGGER gamification_command_results_append_only
  BEFORE DELETE OR UPDATE ON public.gamification_command_results
  FOR EACH ROW
  EXECUTE FUNCTION private.guard_gamification_append_only();

CREATE TRIGGER gamification_household_challenge_definitions_immutable
  BEFORE DELETE OR UPDATE ON public.gamification_household_challenge_definitions
  FOR EACH ROW
  EXECUTE FUNCTION private.prevent_gamification_definition_mutation();

CREATE TRIGGER gamification_household_challenge_instances_set_updated_at
  BEFORE UPDATE ON public.gamification_household_challenge_instances
  FOR EACH ROW
  EXECUTE FUNCTION private.set_updated_at();

CREATE TRIGGER gamification_household_challenge_snapshots_immutable
  BEFORE DELETE OR UPDATE ON public.gamification_household_challenge_snapshots
  FOR EACH ROW
  EXECUTE FUNCTION private.prevent_gamification_definition_mutation();

CREATE TRIGGER gamification_household_evidence_append_only
  BEFORE DELETE OR UPDATE ON public.gamification_household_evidence
  FOR EACH ROW
  EXECUTE FUNCTION private.guard_gamification_append_only();

CREATE TRIGGER gamification_household_intervals_append_only
  BEFORE DELETE OR UPDATE ON public.gamification_household_intervals
  FOR EACH ROW
  EXECUTE FUNCTION private.guard_gamification_append_only();

CREATE TRIGGER gamification_household_outcome_events_guard_source
  BEFORE INSERT OR UPDATE ON public.gamification_household_outcome_events
  FOR EACH ROW
  EXECUTE FUNCTION private.guard_gamification_household_event();

CREATE TRIGGER gamification_household_outcome_events_set_updated_at
  BEFORE UPDATE ON public.gamification_household_outcome_events
  FOR EACH ROW
  EXECUTE FUNCTION private.set_updated_at();

CREATE TRIGGER gamification_household_participation_set_updated_at
  BEFORE UPDATE ON public.gamification_household_participation
  FOR EACH ROW
  EXECUTE FUNCTION private.set_updated_at();

CREATE TRIGGER gamification_household_progress_weeks_set_updated_at
  BEFORE UPDATE ON public.gamification_household_progress_weeks
  FOR EACH ROW
  EXECUTE FUNCTION private.set_updated_at();

CREATE TRIGGER gamification_household_timezone_versions_append_only
  BEFORE DELETE OR UPDATE ON public.gamification_household_timezone_versions
  FOR EACH ROW
  EXECUTE FUNCTION private.guard_gamification_append_only();

CREATE TRIGGER gamification_personal_contributions_guard_source
  BEFORE INSERT OR UPDATE ON public.gamification_personal_contributions
  FOR EACH ROW
  EXECUTE FUNCTION private.guard_gamification_personal_contribution();

CREATE TRIGGER gamification_personal_contributions_set_updated_at
  BEFORE UPDATE ON public.gamification_personal_contributions
  FOR EACH ROW
  EXECUTE FUNCTION private.set_updated_at();

CREATE TRIGGER gamification_personal_intervals_append_only
  BEFORE DELETE OR UPDATE ON public.gamification_personal_intervals
  FOR EACH ROW
  EXECUTE FUNCTION private.guard_gamification_append_only();

CREATE TRIGGER gamification_personal_participation_set_updated_at
  BEFORE UPDATE ON public.gamification_personal_participation
  FOR EACH ROW
  EXECUTE FUNCTION private.set_updated_at();

CREATE TRIGGER gamification_personal_streaks_set_updated_at
  BEFORE UPDATE ON public.gamification_personal_streaks
  FOR EACH ROW
  EXECUTE FUNCTION private.set_updated_at();

CREATE TRIGGER gamification_private_challenge_definitions_immutable
  BEFORE DELETE OR UPDATE ON public.gamification_private_challenge_definitions
  FOR EACH ROW
  EXECUTE FUNCTION private.prevent_gamification_definition_mutation();

CREATE TRIGGER gamification_private_challenge_instances_set_updated_at
  BEFORE UPDATE ON public.gamification_private_challenge_instances
  FOR EACH ROW
  EXECUTE FUNCTION private.set_updated_at();

CREATE TRIGGER gamification_private_challenge_snapshots_immutable
  BEFORE DELETE OR UPDATE ON public.gamification_private_challenge_snapshots
  FOR EACH ROW
  EXECUTE FUNCTION private.prevent_gamification_definition_mutation();

CREATE TRIGGER gamification_private_evidence_append_only
  BEFORE DELETE OR UPDATE ON public.gamification_private_evidence
  FOR EACH ROW
  EXECUTE FUNCTION private.guard_gamification_append_only();

CREATE TRIGGER gamification_projection_jobs_set_updated_at
  BEFORE UPDATE ON public.gamification_projection_jobs
  FOR EACH ROW
  EXECUTE FUNCTION private.set_updated_at();

CREATE TRIGGER gamification_source_definitions_immutable
  BEFORE DELETE OR UPDATE ON public.gamification_source_definitions
  FOR EACH ROW
  EXECUTE FUNCTION private.prevent_gamification_definition_mutation();

CREATE TRIGGER gamification_source_operations_append_only
  BEFORE DELETE OR UPDATE ON public.gamification_source_operations
  FOR EACH ROW
  EXECUTE FUNCTION private.guard_gamification_append_only();

CREATE TRIGGER gamification_source_outcomes_set_updated_at
  BEFORE UPDATE ON public.gamification_source_outcomes
  FOR EACH ROW
  EXECUTE FUNCTION private.set_updated_at();

CREATE TRIGGER gamification_xp_grants_guard_source
  BEFORE INSERT OR UPDATE ON public.gamification_xp_grants
  FOR EACH ROW
  EXECUTE FUNCTION private.guard_gamification_xp_grant();

CREATE TRIGGER gamification_xp_grants_set_updated_at
  BEFORE UPDATE ON public.gamification_xp_grants
  FOR EACH ROW
  EXECUTE FUNCTION private.set_updated_at();

CREATE TRIGGER gamification_xp_rules_immutable
  BEFORE DELETE OR UPDATE ON public.gamification_xp_rules
  FOR EACH ROW
  EXECUTE FUNCTION private.prevent_gamification_definition_mutation();

CREATE TRIGGER meal_plan_entries_guard_completion
  BEFORE INSERT OR DELETE OR UPDATE ON public.meal_plan_entries
  FOR EACH ROW
  EXECUTE FUNCTION private.guard_meal_plan_entry_changes();

CREATE TRIGGER meal_plans_guard_completion
  BEFORE DELETE OR UPDATE ON public.meal_plans
  FOR EACH ROW
  EXECUTE FUNCTION private.guard_meal_plan_changes();

CREATE TRIGGER private_meal_logs_set_updated_at
  BEFORE UPDATE ON public.private_meal_logs
  FOR EACH ROW
  EXECUTE FUNCTION private.set_updated_at();

CREATE POLICY "gamification_account_timezone_versions_own_read" ON "public"."gamification_account_timezone_versions"
  FOR SELECT
  TO "authenticated"
  USING ((owner_account_id = ( SELECT auth.uid() AS uid)));

CREATE POLICY "gamification_achievement_definitions_read" ON "public"."gamification_achievement_definitions"
  FOR SELECT
  TO "authenticated"
  USING (true);

CREATE POLICY "gamification_achievement_states_own_read" ON "public"."gamification_achievement_states"
  FOR SELECT
  TO "authenticated"
  USING ((owner_account_id = ( SELECT auth.uid() AS uid)));

CREATE POLICY "gamification_household_challenge_definitions_read" ON "public"."gamification_household_challenge_definitions"
  FOR SELECT
  TO "authenticated"
  USING (true);

CREATE POLICY "gamification_household_challenge_inputs_participant_read" ON "public"."gamification_household_challenge_inputs"
  FOR SELECT
  TO "authenticated"
  USING (( SELECT private.is_gamification_household_participant(gamification_household_challenge_inputs.household_id) AS is_gamification_household_participant));

CREATE POLICY "gamification_household_challenge_instances_participant_read" ON "public"."gamification_household_challenge_instances"
  FOR SELECT
  TO "authenticated"
  USING (( SELECT private.is_gamification_household_participant(gamification_household_challenge_instances.household_id) AS is_gamification_household_participant));

CREATE POLICY "gamification_household_challenge_snapshots_participant_read" ON "public"."gamification_household_challenge_snapshots"
  FOR SELECT
  TO "authenticated"
  USING (( SELECT private.is_gamification_household_participant(gamification_household_challenge_snapshots.household_id) AS is_gamification_household_participant));

CREATE POLICY "gamification_household_intervals_own_read" ON "public"."gamification_household_intervals"
  FOR SELECT
  TO "authenticated"
  USING ((owner_account_id = ( SELECT auth.uid() AS uid)));

CREATE POLICY "gamification_household_outcome_events_participant_read" ON "public"."gamification_household_outcome_events"
  FOR SELECT
  TO "authenticated"
  USING (( SELECT private.is_gamification_household_participant(gamification_household_outcome_events.household_id) AS is_gamification_household_participant));

CREATE POLICY "gamification_household_participation_own_read" ON "public"."gamification_household_participation"
  FOR SELECT
  TO "authenticated"
  USING ((owner_account_id = ( SELECT auth.uid() AS uid)));

CREATE POLICY "gamification_household_progress_participant_read" ON "public"."gamification_household_progress_weeks"
  FOR SELECT
  TO "authenticated"
  USING (( SELECT private.is_gamification_household_participant(gamification_household_progress_weeks.household_id) AS is_gamification_household_participant));

CREATE POLICY "gamification_household_timezone_participant_read" ON "public"."gamification_household_timezone_versions"
  FOR SELECT
  TO "authenticated"
  USING (( SELECT private.is_gamification_household_participant(gamification_household_timezone_versions.household_id) AS is_gamification_household_participant));

CREATE POLICY "gamification_legacy_migrations_own_read" ON "public"."gamification_legacy_migrations"
  FOR SELECT
  TO "authenticated"
  USING ((owner_account_id = ( SELECT auth.uid() AS uid)));

CREATE POLICY "gamification_personal_active_days_own_read" ON "public"."gamification_personal_active_days"
  FOR SELECT
  TO "authenticated"
  USING ((owner_account_id = ( SELECT auth.uid() AS uid)));

CREATE POLICY "gamification_personal_contributions_own_read" ON "public"."gamification_personal_contributions"
  FOR SELECT
  TO "authenticated"
  USING ((owner_account_id = ( SELECT auth.uid() AS uid)));

CREATE POLICY "gamification_personal_intervals_own_read" ON "public"."gamification_personal_intervals"
  FOR SELECT
  TO "authenticated"
  USING ((owner_account_id = ( SELECT auth.uid() AS uid)));

CREATE POLICY "gamification_personal_participation_own_read" ON "public"."gamification_personal_participation"
  FOR SELECT
  TO "authenticated"
  USING ((owner_account_id = ( SELECT auth.uid() AS uid)));

CREATE POLICY "gamification_personal_streaks_own_read" ON "public"."gamification_personal_streaks"
  FOR SELECT
  TO "authenticated"
  USING ((owner_account_id = ( SELECT auth.uid() AS uid)));

CREATE POLICY "gamification_private_challenge_definitions_read" ON "public"."gamification_private_challenge_definitions"
  FOR SELECT
  TO "authenticated"
  USING (true);

CREATE POLICY "gamification_private_challenge_inputs_own_read" ON "public"."gamification_private_challenge_inputs"
  FOR SELECT
  TO "authenticated"
  USING ((owner_account_id = ( SELECT auth.uid() AS uid)));

CREATE POLICY "gamification_private_challenge_instances_own_read" ON "public"."gamification_private_challenge_instances"
  FOR SELECT
  TO "authenticated"
  USING ((owner_account_id = ( SELECT auth.uid() AS uid)));

CREATE POLICY "gamification_private_challenge_snapshots_own_read" ON "public"."gamification_private_challenge_snapshots"
  FOR SELECT
  TO "authenticated"
  USING ((owner_account_id = ( SELECT auth.uid() AS uid)));

CREATE POLICY "gamification_private_evidence_own_read" ON "public"."gamification_private_evidence"
  FOR SELECT
  TO "authenticated"
  USING ((owner_account_id = ( SELECT auth.uid() AS uid)));

CREATE POLICY "gamification_protection_days_own_read" ON "public"."gamification_protection_days"
  FOR SELECT
  TO "authenticated"
  USING ((owner_account_id = ( SELECT auth.uid() AS uid)));

CREATE POLICY "gamification_source_definitions_read" ON "public"."gamification_source_definitions"
  FOR SELECT
  TO "authenticated"
  USING (true);

CREATE POLICY "gamification_source_outcomes_private_read" ON "public"."gamification_source_outcomes"
  FOR SELECT
  TO "authenticated"
  USING (((scope_type = 'account'::text) AND (scope_id = ( SELECT auth.uid() AS uid))));

CREATE POLICY "gamification_xp_grants_own_read" ON "public"."gamification_xp_grants"
  FOR SELECT
  TO "authenticated"
  USING ((owner_account_id = ( SELECT auth.uid() AS uid)));

CREATE POLICY "gamification_xp_rules_read" ON "public"."gamification_xp_rules"
  FOR SELECT
  TO "authenticated"
  USING (true);

CREATE POLICY "private_meal_logs_own" ON "public"."private_meal_logs"
  FOR SELECT
  TO "authenticated"
  USING ((owner_account_id = ( SELECT auth.uid() AS uid)));

COMMENT ON COLUMN "public"."transactions"."consume_action" IS 'Consume-Provenienz: consume, undo oder redo.';

COMMENT ON COLUMN "public"."transactions"."consume_operation_id" IS 'Stabile fachliche Consume-Quelle über Consume, Undo und Redo.';

COMMENT ON COLUMN "public"."transactions"."operation_id" IS 'Idempotenz-ID genau einer Bestandsoperation, z. B. eines Move oder Consume.';

COMMENT ON TABLE "public"."gamification_household_evidence" IS 'Serverinterne Household Evidence. Normale Clients erhalten keinen Zugriff.';

COMMENT ON TABLE "public"."gamification_household_progress_weeks" IS 'Haushaltsaggregate ohne sichtbare Mitgliedzuordnung oder Einzelbeiträge.';

COMMENT ON TABLE "public"."gamification_private_evidence" IS 'Private Source Evidence des eigenen Accounts. Projection Jobs bleiben serverintern.';

COMMENT ON TABLE "public"."gamification_source_outcomes" IS 'Logischer Source Outcome mit Scope, Logical Source Key, Zustand und serverautoritativem Source Revision.';

COMMENT ON TABLE "public"."meal_plan_completion_operations" IS 'Serverinterner Idempotenznachweis fuer Complete, Reopen und Re-complete eines Meal Plans.';

COMMENT ON TABLE "public"."private_meal_log_operations" IS 'Serverinterner Idempotenznachweis fuer Whole-Log-Save, Delete und Restore.';

COMMENT ON TABLE "public"."private_meal_logs" IS 'Accountweites Whole-Log-Aggregat ohne Household-ID und ohne Child Profile.';

REVOKE ALL ON FUNCTION "private"."guard_gamification_append_only"() FROM PUBLIC;

REVOKE ALL ON FUNCTION "private"."guard_gamification_household_event"() FROM PUBLIC;

REVOKE ALL ON FUNCTION "private"."guard_gamification_personal_contribution"() FROM PUBLIC;

REVOKE ALL ON FUNCTION "private"."guard_gamification_xp_grant"() FROM PUBLIC;

REVOKE ALL ON FUNCTION "private"."guard_private_meal_log_food_entry"() FROM PUBLIC;

REVOKE ALL ON FUNCTION "private"."is_gamification_household_participant"(uuid) FROM PUBLIC;

GRANT EXECUTE ON FUNCTION "private"."is_gamification_household_participant"(uuid) TO "authenticated", "service_role";

REVOKE ALL ON FUNCTION "private"."is_valid_iana_timezone"(text) FROM PUBLIC;

GRANT EXECUTE ON FUNCTION "private"."is_valid_iana_timezone"(text) TO "service_role";

REVOKE ALL ON FUNCTION "private"."prevent_gamification_definition_mutation"() FROM PUBLIC;

GRANT EXECUTE ON FUNCTION "public"."consume_fridge_item_quantity"(uuid, uuid, uuid, uuid, uuid, bigint, timestamp WITH time zone) TO "authenticated";

REVOKE ALL ON FUNCTION "public"."consume_fridge_item_quantity"(uuid, uuid, uuid, uuid, uuid, bigint, timestamp WITH time zone) FROM "postgres";

GRANT EXECUTE ON FUNCTION "public"."consume_fridge_item_quantity"(uuid, uuid, uuid, uuid, uuid, bigint, timestamp WITH time zone) TO "postgres";

GRANT EXECUTE ON FUNCTION "public"."consume_fridge_item_quantity"(uuid, uuid, uuid, uuid, uuid, bigint, timestamp WITH time zone) TO "service_role";

GRANT EXECUTE ON FUNCTION "public"."delete_fridge_item_quantity"(uuid, uuid, uuid, uuid, timestamp WITH time zone) TO "authenticated";

REVOKE ALL ON FUNCTION "public"."delete_fridge_item_quantity"(uuid, uuid, uuid, uuid, timestamp WITH time zone) FROM "postgres";

GRANT EXECUTE ON FUNCTION "public"."delete_fridge_item_quantity"(uuid, uuid, uuid, uuid, timestamp WITH time zone) TO "postgres";

GRANT EXECUTE ON FUNCTION "public"."delete_fridge_item_quantity"(uuid, uuid, uuid, uuid, timestamp WITH time zone) TO "service_role";

GRANT EXECUTE ON FUNCTION "public"."restore_inventory_consume_transaction"(uuid, uuid, uuid, uuid, uuid, uuid, timestamp WITH time zone) TO "authenticated";

REVOKE ALL ON FUNCTION "public"."restore_inventory_consume_transaction"(uuid, uuid, uuid, uuid, uuid, uuid, timestamp WITH time zone) FROM "postgres";

GRANT EXECUTE ON FUNCTION "public"."restore_inventory_consume_transaction"(uuid, uuid, uuid, uuid, uuid, uuid, timestamp WITH time zone) TO "postgres";

GRANT EXECUTE ON FUNCTION "public"."restore_inventory_consume_transaction"(uuid, uuid, uuid, uuid, uuid, uuid, timestamp WITH time zone) TO "service_role";

GRANT EXECUTE ON FUNCTION "public"."reverse_inventory_consume_transaction"(uuid, uuid, uuid, uuid, uuid, uuid, timestamp WITH time zone) TO "authenticated";

REVOKE ALL ON FUNCTION "public"."reverse_inventory_consume_transaction"(uuid, uuid, uuid, uuid, uuid, uuid, timestamp WITH time zone) FROM "postgres";

GRANT EXECUTE ON FUNCTION "public"."reverse_inventory_consume_transaction"(uuid, uuid, uuid, uuid, uuid, uuid, timestamp WITH time zone) TO "postgres";

GRANT EXECUTE ON FUNCTION "public"."reverse_inventory_consume_transaction"(uuid, uuid, uuid, uuid, uuid, uuid, timestamp WITH time zone) TO "service_role";

GRANT EXECUTE ON FUNCTION "public"."save_private_meal_log"(uuid, uuid, text, timestamp WITH time zone, date, bigint, date, jsonb) TO "authenticated";

REVOKE ALL ON FUNCTION "public"."save_private_meal_log"(uuid, uuid, text, timestamp WITH time zone, date, bigint, date, jsonb) FROM "postgres";

GRANT EXECUTE ON FUNCTION "public"."save_private_meal_log"(uuid, uuid, text, timestamp WITH time zone, date, bigint, date, jsonb) TO "postgres";

GRANT EXECUTE ON FUNCTION "public"."save_private_meal_log"(uuid, uuid, text, timestamp WITH time zone, date, bigint, date, jsonb) TO "service_role";

GRANT EXECUTE ON FUNCTION "public"."set_meal_plan_completion"(uuid, uuid, uuid, date, text, timestamp WITH time zone) TO "authenticated";

REVOKE ALL ON FUNCTION "public"."set_meal_plan_completion"(uuid, uuid, uuid, date, text, timestamp WITH time zone) FROM "postgres";

GRANT EXECUTE ON FUNCTION "public"."set_meal_plan_completion"(uuid, uuid, uuid, date, text, timestamp WITH time zone) TO "postgres";

GRANT EXECUTE ON FUNCTION "public"."set_meal_plan_completion"(uuid, uuid, uuid, date, text, timestamp WITH time zone) TO "service_role";

REVOKE ALL ON SEQUENCE "public"."meal_plan_completion_operations_id_seq" FROM "anon";

GRANT SELECT, UPDATE, USAGE ON SEQUENCE "public"."meal_plan_completion_operations_id_seq" TO "anon";

REVOKE ALL ON SEQUENCE "public"."meal_plan_completion_operations_id_seq" FROM "authenticated";

GRANT SELECT, UPDATE, USAGE ON SEQUENCE "public"."meal_plan_completion_operations_id_seq" TO "authenticated";

REVOKE ALL ON SEQUENCE "public"."meal_plan_completion_operations_id_seq" FROM "postgres";

GRANT SELECT, UPDATE, USAGE ON SEQUENCE "public"."meal_plan_completion_operations_id_seq" TO "postgres";

REVOKE ALL ON SEQUENCE "public"."meal_plan_completion_operations_id_seq" FROM "service_role";

GRANT SELECT, UPDATE, USAGE ON SEQUENCE "public"."meal_plan_completion_operations_id_seq" TO "service_role";

REVOKE ALL ON SEQUENCE "public"."private_meal_log_operations_id_seq" FROM "anon";

GRANT SELECT, UPDATE, USAGE ON SEQUENCE "public"."private_meal_log_operations_id_seq" TO "anon";

REVOKE ALL ON SEQUENCE "public"."private_meal_log_operations_id_seq" FROM "authenticated";

GRANT SELECT, UPDATE, USAGE ON SEQUENCE "public"."private_meal_log_operations_id_seq" TO "authenticated";

REVOKE ALL ON SEQUENCE "public"."private_meal_log_operations_id_seq" FROM "postgres";

GRANT SELECT, UPDATE, USAGE ON SEQUENCE "public"."private_meal_log_operations_id_seq" TO "postgres";

REVOKE ALL ON SEQUENCE "public"."private_meal_log_operations_id_seq" FROM "service_role";

GRANT SELECT, UPDATE, USAGE ON SEQUENCE "public"."private_meal_log_operations_id_seq" TO "service_role";

REVOKE ALL ON TABLE "public"."gamification_account_timezone_versions" FROM "authenticated";

GRANT SELECT ON TABLE "public"."gamification_account_timezone_versions" TO "authenticated";

GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON TABLE "public"."gamification_account_timezone_versions" TO "service_role";

REVOKE ALL ON TABLE "public"."gamification_achievement_definitions" FROM "authenticated";

GRANT SELECT ON TABLE "public"."gamification_achievement_definitions" TO "authenticated";

GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON TABLE "public"."gamification_achievement_definitions" TO "service_role";

REVOKE ALL ON TABLE "public"."gamification_achievement_states" FROM "authenticated";

GRANT SELECT ON TABLE "public"."gamification_achievement_states" TO "authenticated";

GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON TABLE "public"."gamification_achievement_states" TO "service_role";

GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON TABLE "public"."gamification_command_results" TO "service_role";

REVOKE ALL ON TABLE "public"."gamification_household_challenge_definitions" FROM "authenticated";

GRANT SELECT ON TABLE "public"."gamification_household_challenge_definitions" TO "authenticated";

GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON TABLE "public"."gamification_household_challenge_definitions" TO "service_role";

REVOKE ALL ON TABLE "public"."gamification_household_challenge_inputs" FROM "authenticated";

REVOKE ALL ("household_event_id") ON TABLE "public"."gamification_household_challenge_inputs" FROM "authenticated";

GRANT SELECT ("household_event_id") ON TABLE "public"."gamification_household_challenge_inputs" TO "authenticated";

REVOKE ALL ("household_id") ON TABLE "public"."gamification_household_challenge_inputs" FROM "authenticated";

GRANT SELECT ("household_id") ON TABLE "public"."gamification_household_challenge_inputs" TO "authenticated";

REVOKE ALL ("id") ON TABLE "public"."gamification_household_challenge_inputs" FROM "authenticated";

GRANT SELECT ("id") ON TABLE "public"."gamification_household_challenge_inputs" TO "authenticated";

REVOKE ALL ("instance_id") ON TABLE "public"."gamification_household_challenge_inputs" FROM "authenticated";

GRANT SELECT ("instance_id") ON TABLE "public"."gamification_household_challenge_inputs" TO "authenticated";

REVOKE ALL ("occurred_at") ON TABLE "public"."gamification_household_challenge_inputs" FROM "authenticated";

GRANT SELECT ("occurred_at") ON TABLE "public"."gamification_household_challenge_inputs" TO "authenticated";

REVOKE ALL ("projection_revision") ON TABLE "public"."gamification_household_challenge_inputs" FROM "authenticated";

GRANT SELECT ("projection_revision") ON TABLE "public"."gamification_household_challenge_inputs" TO "authenticated";

REVOKE ALL ("source_type") ON TABLE "public"."gamification_household_challenge_inputs" FROM "authenticated";

GRANT SELECT ("source_type") ON TABLE "public"."gamification_household_challenge_inputs" TO "authenticated";

REVOKE ALL ("state") ON TABLE "public"."gamification_household_challenge_inputs" FROM "authenticated";

GRANT SELECT ("state") ON TABLE "public"."gamification_household_challenge_inputs" TO "authenticated";

REVOKE ALL ("sync_revision") ON TABLE "public"."gamification_household_challenge_inputs" FROM "authenticated";

GRANT SELECT ("sync_revision") ON TABLE "public"."gamification_household_challenge_inputs" TO "authenticated";

GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON TABLE "public"."gamification_household_challenge_inputs" TO "service_role";

REVOKE ALL ON TABLE "public"."gamification_household_challenge_instances" FROM "authenticated";

GRANT SELECT ON TABLE "public"."gamification_household_challenge_instances" TO "authenticated";

GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON TABLE "public"."gamification_household_challenge_instances" TO "service_role";

REVOKE ALL ON TABLE "public"."gamification_household_challenge_snapshots" FROM "authenticated";

GRANT SELECT ON TABLE "public"."gamification_household_challenge_snapshots" TO "authenticated";

GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON TABLE "public"."gamification_household_challenge_snapshots" TO "service_role";

GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON TABLE "public"."gamification_household_evidence" TO "service_role";

REVOKE ALL ON TABLE "public"."gamification_household_intervals" FROM "authenticated";

GRANT SELECT ON TABLE "public"."gamification_household_intervals" TO "authenticated";

GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON TABLE "public"."gamification_household_intervals" TO "service_role";

REVOKE ALL ON TABLE "public"."gamification_household_outcome_events" FROM "authenticated";

REVOKE ALL ("domain_day") ON TABLE "public"."gamification_household_outcome_events" FROM "authenticated";

GRANT SELECT ("domain_day") ON TABLE "public"."gamification_household_outcome_events" TO "authenticated";

REVOKE ALL ("household_id") ON TABLE "public"."gamification_household_outcome_events" FROM "authenticated";

GRANT SELECT ("household_id") ON TABLE "public"."gamification_household_outcome_events" TO "authenticated";

REVOKE ALL ("id") ON TABLE "public"."gamification_household_outcome_events" FROM "authenticated";

GRANT SELECT ("id") ON TABLE "public"."gamification_household_outcome_events" TO "authenticated";

REVOKE ALL ("occurred_at") ON TABLE "public"."gamification_household_outcome_events" FROM "authenticated";

GRANT SELECT ("occurred_at") ON TABLE "public"."gamification_household_outcome_events" TO "authenticated";

REVOKE ALL ("projection_revision") ON TABLE "public"."gamification_household_outcome_events" FROM "authenticated";

GRANT SELECT ("projection_revision") ON TABLE "public"."gamification_household_outcome_events" TO "authenticated";

REVOKE ALL ("source_type") ON TABLE "public"."gamification_household_outcome_events" FROM "authenticated";

GRANT SELECT ("source_type") ON TABLE "public"."gamification_household_outcome_events" TO "authenticated";

REVOKE ALL ("state") ON TABLE "public"."gamification_household_outcome_events" FROM "authenticated";

GRANT SELECT ("state") ON TABLE "public"."gamification_household_outcome_events" TO "authenticated";

REVOKE ALL ("sync_revision") ON TABLE "public"."gamification_household_outcome_events" FROM "authenticated";

GRANT SELECT ("sync_revision") ON TABLE "public"."gamification_household_outcome_events" TO "authenticated";

GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON TABLE "public"."gamification_household_outcome_events" TO "service_role";

REVOKE ALL ON TABLE "public"."gamification_household_participation" FROM "authenticated";

GRANT SELECT ON TABLE "public"."gamification_household_participation" TO "authenticated";

GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON TABLE "public"."gamification_household_participation" TO "service_role";

REVOKE ALL ON TABLE "public"."gamification_household_progress_weeks" FROM "authenticated";

GRANT SELECT ON TABLE "public"."gamification_household_progress_weeks" TO "authenticated";

GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON TABLE "public"."gamification_household_progress_weeks" TO "service_role";

REVOKE ALL ON TABLE "public"."gamification_household_timezone_versions" FROM "authenticated";

GRANT SELECT ON TABLE "public"."gamification_household_timezone_versions" TO "authenticated";

GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON TABLE "public"."gamification_household_timezone_versions" TO "service_role";

REVOKE ALL ON TABLE "public"."gamification_legacy_migrations" FROM "authenticated";

GRANT SELECT ON TABLE "public"."gamification_legacy_migrations" TO "authenticated";

GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON TABLE "public"."gamification_legacy_migrations" TO "service_role";

REVOKE ALL ON TABLE "public"."gamification_personal_active_days" FROM "authenticated";

GRANT SELECT ON TABLE "public"."gamification_personal_active_days" TO "authenticated";

GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON TABLE "public"."gamification_personal_active_days" TO "service_role";

REVOKE ALL ON TABLE "public"."gamification_personal_contributions" FROM "authenticated";

GRANT SELECT ON TABLE "public"."gamification_personal_contributions" TO "authenticated";

GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON TABLE "public"."gamification_personal_contributions" TO "service_role";

REVOKE ALL ON TABLE "public"."gamification_personal_intervals" FROM "authenticated";

GRANT SELECT ON TABLE "public"."gamification_personal_intervals" TO "authenticated";

GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON TABLE "public"."gamification_personal_intervals" TO "service_role";

REVOKE ALL ON TABLE "public"."gamification_personal_participation" FROM "authenticated";

GRANT SELECT ON TABLE "public"."gamification_personal_participation" TO "authenticated";

GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON TABLE "public"."gamification_personal_participation" TO "service_role";

REVOKE ALL ON TABLE "public"."gamification_personal_streaks" FROM "authenticated";

GRANT SELECT ON TABLE "public"."gamification_personal_streaks" TO "authenticated";

GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON TABLE "public"."gamification_personal_streaks" TO "service_role";

REVOKE ALL ON TABLE "public"."gamification_private_challenge_definitions" FROM "authenticated";

GRANT SELECT ON TABLE "public"."gamification_private_challenge_definitions" TO "authenticated";

GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON TABLE "public"."gamification_private_challenge_definitions" TO "service_role";

REVOKE ALL ON TABLE "public"."gamification_private_challenge_inputs" FROM "authenticated";

GRANT SELECT ON TABLE "public"."gamification_private_challenge_inputs" TO "authenticated";

GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON TABLE "public"."gamification_private_challenge_inputs" TO "service_role";

REVOKE ALL ON TABLE "public"."gamification_private_challenge_instances" FROM "authenticated";

GRANT SELECT ON TABLE "public"."gamification_private_challenge_instances" TO "authenticated";

GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON TABLE "public"."gamification_private_challenge_instances" TO "service_role";

REVOKE ALL ON TABLE "public"."gamification_private_challenge_snapshots" FROM "authenticated";

GRANT SELECT ON TABLE "public"."gamification_private_challenge_snapshots" TO "authenticated";

GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON TABLE "public"."gamification_private_challenge_snapshots" TO "service_role";

GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON TABLE "public"."gamification_private_evidence" TO "service_role";

GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON TABLE "public"."gamification_projection_jobs" TO "service_role";

REVOKE ALL ON TABLE "public"."gamification_protection_days" FROM "authenticated";

GRANT SELECT ON TABLE "public"."gamification_protection_days" TO "authenticated";

GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON TABLE "public"."gamification_protection_days" TO "service_role";

REVOKE ALL ON TABLE "public"."gamification_source_definitions" FROM "authenticated";

GRANT SELECT ON TABLE "public"."gamification_source_definitions" TO "authenticated";

GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON TABLE "public"."gamification_source_definitions" TO "service_role";

GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON TABLE "public"."gamification_source_operations" TO "service_role";

REVOKE ALL ON TABLE "public"."gamification_source_outcomes" FROM "authenticated";

REVOKE ALL ("domain_day") ON TABLE "public"."gamification_source_outcomes" FROM "authenticated";

GRANT SELECT ("domain_day") ON TABLE "public"."gamification_source_outcomes" TO "authenticated";

REVOKE ALL ("id") ON TABLE "public"."gamification_source_outcomes" FROM "authenticated";

GRANT SELECT ("id") ON TABLE "public"."gamification_source_outcomes" TO "authenticated";

REVOKE ALL ("occurred_at") ON TABLE "public"."gamification_source_outcomes" FROM "authenticated";

GRANT SELECT ("occurred_at") ON TABLE "public"."gamification_source_outcomes" TO "authenticated";

REVOKE ALL ("scope_id") ON TABLE "public"."gamification_source_outcomes" FROM "authenticated";

GRANT SELECT ("scope_id") ON TABLE "public"."gamification_source_outcomes" TO "authenticated";

REVOKE ALL ("scope_type") ON TABLE "public"."gamification_source_outcomes" FROM "authenticated";

GRANT SELECT ("scope_type") ON TABLE "public"."gamification_source_outcomes" TO "authenticated";

REVOKE ALL ("source_completion_id") ON TABLE "public"."gamification_source_outcomes" FROM "authenticated";

GRANT SELECT ("source_completion_id") ON TABLE "public"."gamification_source_outcomes" TO "authenticated";

REVOKE ALL ("source_definition_version") ON TABLE "public"."gamification_source_outcomes" FROM "authenticated";

GRANT SELECT ("source_definition_version") ON TABLE "public"."gamification_source_outcomes" TO "authenticated";

REVOKE ALL ("source_revision") ON TABLE "public"."gamification_source_outcomes" FROM "authenticated";

GRANT SELECT ("source_revision") ON TABLE "public"."gamification_source_outcomes" TO "authenticated";

REVOKE ALL ("source_type") ON TABLE "public"."gamification_source_outcomes" FROM "authenticated";

GRANT SELECT ("source_type") ON TABLE "public"."gamification_source_outcomes" TO "authenticated";

REVOKE ALL ("state") ON TABLE "public"."gamification_source_outcomes" FROM "authenticated";

GRANT SELECT ("state") ON TABLE "public"."gamification_source_outcomes" TO "authenticated";

REVOKE ALL ("sync_revision") ON TABLE "public"."gamification_source_outcomes" FROM "authenticated";

GRANT SELECT ("sync_revision") ON TABLE "public"."gamification_source_outcomes" TO "authenticated";

REVOKE ALL ("timezone_revision") ON TABLE "public"."gamification_source_outcomes" FROM "authenticated";

GRANT SELECT ("timezone_revision") ON TABLE "public"."gamification_source_outcomes" TO "authenticated";

GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON TABLE "public"."gamification_source_outcomes" TO "service_role";

REVOKE ALL ON TABLE "public"."gamification_xp_grants" FROM "authenticated";

GRANT SELECT ON TABLE "public"."gamification_xp_grants" TO "authenticated";

GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON TABLE "public"."gamification_xp_grants" TO "service_role";

REVOKE ALL ON TABLE "public"."gamification_xp_rules" FROM "authenticated";

GRANT SELECT ON TABLE "public"."gamification_xp_rules" TO "authenticated";

GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON TABLE "public"."gamification_xp_rules" TO "service_role";

REVOKE ALL ON TABLE "public"."meal_plans" FROM "authenticated";

REVOKE ALL ("created_at") ON TABLE "public"."meal_plans" FROM "authenticated";

GRANT INSERT ("created_at") ON TABLE "public"."meal_plans" TO "authenticated";

REVOKE ALL ("created_by") ON TABLE "public"."meal_plans" FROM "authenticated";

GRANT INSERT ("created_by") ON TABLE "public"."meal_plans" TO "authenticated";

REVOKE ALL ("deleted_at") ON TABLE "public"."meal_plans" FROM "authenticated";

GRANT INSERT ("deleted_at"), UPDATE ("deleted_at") ON TABLE "public"."meal_plans" TO "authenticated";

REVOKE ALL ("household_id") ON TABLE "public"."meal_plans" FROM "authenticated";

GRANT INSERT ("household_id") ON TABLE "public"."meal_plans" TO "authenticated";

REVOKE ALL ("id") ON TABLE "public"."meal_plans" FROM "authenticated";

GRANT INSERT ("id") ON TABLE "public"."meal_plans" TO "authenticated";

REVOKE ALL ("name") ON TABLE "public"."meal_plans" FROM "authenticated";

GRANT INSERT ("name"), UPDATE ("name") ON TABLE "public"."meal_plans" TO "authenticated";

REVOKE ALL ("week_start_date") ON TABLE "public"."meal_plans" FROM "authenticated";

GRANT INSERT ("week_start_date") ON TABLE "public"."meal_plans" TO "authenticated";

GRANT DELETE, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE ON TABLE "public"."meal_plans" TO "authenticated";

REVOKE ALL ON TABLE "public"."private_meal_logs" FROM "authenticated";

GRANT SELECT ON TABLE "public"."private_meal_logs" TO "authenticated";

REVOKE ALL ON TABLE "public"."private_meal_logs" FROM "service_role";

GRANT SELECT ON TABLE "public"."private_meal_logs" TO "service_role";

REVOKE ALL ON TABLE "public"."gamification_household_challenge_inputs_v" FROM "authenticated";

GRANT SELECT ON TABLE "public"."gamification_household_challenge_inputs_v" TO "authenticated";

GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON TABLE "public"."gamification_household_challenge_inputs_v" TO "service_role";

REVOKE ALL ON TABLE "public"."gamification_household_outcome_events_v" FROM "authenticated";

GRANT SELECT ON TABLE "public"."gamification_household_outcome_events_v" TO "authenticated";

GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON TABLE "public"."gamification_household_outcome_events_v" TO "service_role";

REVOKE ALL ON TABLE "public"."gamification_private_source_outcomes_v" FROM "authenticated";

GRANT SELECT ON TABLE "public"."gamification_private_source_outcomes_v" TO "authenticated";

GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON TABLE "public"."gamification_private_source_outcomes_v" TO "service_role";

GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON TABLE "public"."gamification_source_evidence_v" TO "service_role";

ALTER TABLE "public"."gamification_account_timezone_versions"
  ADD CONSTRAINT "gamification_account_timezone_versions_timezone_name_check" CHECK (private.is_valid_iana_timezone(timezone_name));

ALTER TABLE "public"."gamification_household_challenge_instances"
  ADD CONSTRAINT "gamification_household_challenge_instances_timezone_name_check" CHECK (private.is_valid_iana_timezone(timezone_name));

ALTER TABLE "public"."gamification_household_timezone_versions"
  ADD CONSTRAINT "gamification_household_timezone_versions_timezone_name_check" CHECK (private.is_valid_iana_timezone(timezone_name));

ALTER TABLE "public"."gamification_private_challenge_instances"
  ADD CONSTRAINT "gamification_private_challenge_instances_timezone_name_check" CHECK (private.is_valid_iana_timezone(timezone_name));
