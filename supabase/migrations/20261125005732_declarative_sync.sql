SET local check_function_bodies = off;

REVOKE ALL ON TABLE "public"."gamification_achievement_definitions" FROM "authenticated";

REVOKE ALL ON TABLE "public"."gamification_household_challenge_definitions" FROM "authenticated";

REVOKE ALL ON TABLE "public"."gamification_private_challenge_definitions" FROM "authenticated";

REVOKE ALL ON TABLE "public"."gamification_source_definitions" FROM "authenticated";

REVOKE ALL ON TABLE "public"."gamification_xp_rules" FROM "authenticated";

COMMENT ON TABLE "public"."gamification_household_evidence" IS NULL;

COMMENT ON TABLE "public"."gamification_private_evidence" IS NULL;

DROP POLICY "gamification_household_challenge_inputs_participant_read" ON "public"."gamification_household_challenge_inputs";

DROP POLICY "gamification_household_challenge_instances_participant_read" ON "public"."gamification_household_challenge_instances";

DROP POLICY "gamification_household_challenge_snapshots_participant_read" ON "public"."gamification_household_challenge_snapshots";

DROP POLICY "gamification_household_outcome_events_participant_read" ON "public"."gamification_household_outcome_events";

DROP POLICY "gamification_household_progress_participant_read" ON "public"."gamification_household_progress_weeks";

DROP POLICY "gamification_household_timezone_participant_read" ON "public"."gamification_household_timezone_versions";

DROP POLICY "gamification_private_evidence_own_read" ON "public"."gamification_private_evidence";

DROP POLICY "private_meal_logs_own" ON "public"."private_meal_logs";

DROP TRIGGER "gamification_household_participation_set_updated_at" ON "public"."gamification_household_participation";

DROP TRIGGER "gamification_personal_participation_set_updated_at" ON "public"."gamification_personal_participation";

DROP TRIGGER "gamification_source_operations_append_only" ON "public"."gamification_source_operations";

DROP INDEX "public"."gamification_private_evidence_owner_idx";

DROP VIEW "public"."gamification_household_challenge_inputs_v";

DROP VIEW "public"."gamification_household_outcome_events_v";

DROP VIEW "public"."gamification_private_source_outcomes_v";

DROP VIEW "public"."gamification_source_evidence_v";

ALTER TABLE "public"."gamification_achievement_states"
  DROP CONSTRAINT "gamification_achievement_states_definition_fk";

ALTER TABLE "public"."gamification_achievement_states"
  DROP CONSTRAINT "gamification_achievement_states_owner_account_id_fkey";

ALTER TABLE "public"."gamification_household_challenge_inputs"
  DROP CONSTRAINT "gamification_household_challenge_inputs_household_event_id_fkey";

ALTER TABLE "public"."gamification_household_challenge_inputs"
  DROP CONSTRAINT "gamification_household_challenge_inputs_household_id_fkey";

ALTER TABLE "public"."gamification_household_challenge_inputs"
  DROP CONSTRAINT "gamification_household_challenge_inputs_instance_id_fkey";

ALTER TABLE "public"."gamification_household_challenge_instances"
  DROP CONSTRAINT "gamification_household_challenge_instances_definition_fk";

ALTER TABLE "public"."gamification_household_challenge_instances"
  DROP CONSTRAINT "gamification_household_challenge_instances_household_id_fkey";

ALTER TABLE "public"."gamification_household_challenge_snapshots"
  DROP CONSTRAINT "gamification_household_challenge_snapshots_household_id_fkey";

ALTER TABLE "public"."gamification_household_challenge_snapshots"
  DROP CONSTRAINT "gamification_household_challenge_snapshots_instance_id_fkey";

ALTER TABLE "public"."gamification_household_outcome_events"
  DROP CONSTRAINT "gamification_household_outcome_events_household_id_fkey";

ALTER TABLE "public"."gamification_household_outcome_events"
  DROP CONSTRAINT "gamification_household_outcome_events_source_outcome_id_fkey";

ALTER TABLE "public"."gamification_household_participation"
  DROP CONSTRAINT "gamification_household_participati_participation_revision_check";

ALTER TABLE "public"."gamification_household_progress_weeks"
  DROP CONSTRAINT "gamification_household_progress_weeks_household_id_fkey";

ALTER TABLE "public"."gamification_household_timezone_versions"
  DROP CONSTRAINT "gamification_household_timezone_versions_timezone_name_check";

ALTER TABLE "public"."gamification_legacy_migrations"
  DROP CONSTRAINT "gamification_legacy_migrations_owner_account_id_fkey";

ALTER TABLE "public"."gamification_personal_active_days"
  DROP CONSTRAINT "gamification_personal_active_days_owner_account_id_fkey";

ALTER TABLE "public"."gamification_personal_contributions"
  DROP CONSTRAINT "gamification_personal_contributions_household_id_fkey";

ALTER TABLE "public"."gamification_personal_contributions"
  DROP CONSTRAINT "gamification_personal_contributions_household_outcome_id_fkey";

ALTER TABLE "public"."gamification_personal_contributions"
  DROP CONSTRAINT "gamification_personal_contributions_owner_account_id_fkey";

ALTER TABLE "public"."gamification_personal_participation"
  DROP CONSTRAINT "gamification_personal_participati_personal_reset_revision_check";

ALTER TABLE "public"."gamification_personal_participation"
  DROP CONSTRAINT "gamification_personal_participatio_participation_revision_check";

ALTER TABLE "public"."gamification_personal_streaks"
  DROP CONSTRAINT "gamification_personal_streaks_owner_account_id_fkey";

ALTER TABLE "public"."gamification_private_challenge_inputs"
  DROP CONSTRAINT "gamification_private_challenge_i_private_source_outcome_id_fkey";

ALTER TABLE "public"."gamification_private_challenge_inputs"
  DROP CONSTRAINT "gamification_private_challenge_in_personal_contribution_id_fkey";

ALTER TABLE "public"."gamification_private_challenge_inputs"
  DROP CONSTRAINT "gamification_private_challenge_inputs_instance_id_fkey";

ALTER TABLE "public"."gamification_private_challenge_inputs"
  DROP CONSTRAINT "gamification_private_challenge_inputs_owner_account_id_fkey";

ALTER TABLE "public"."gamification_private_challenge_instances"
  DROP CONSTRAINT "gamification_private_challenge_instances_definition_fk";

ALTER TABLE "public"."gamification_private_challenge_instances"
  DROP CONSTRAINT "gamification_private_challenge_instances_owner_account_id_fkey";

ALTER TABLE "public"."gamification_private_challenge_snapshots"
  DROP CONSTRAINT "gamification_private_challenge_snapshots_instance_id_fkey";

ALTER TABLE "public"."gamification_private_challenge_snapshots"
  DROP CONSTRAINT "gamification_private_challenge_snapshots_owner_account_id_fkey";

ALTER TABLE "public"."gamification_projection_jobs"
  DROP CONSTRAINT "gamification_projection_jobs_household_evidence_id_fkey";

ALTER TABLE "public"."gamification_projection_jobs"
  DROP CONSTRAINT "gamification_projection_jobs_private_evidence_id_fkey";

ALTER TABLE "public"."gamification_protection_days"
  DROP CONSTRAINT "gamification_protection_days_owner_account_id_fkey";

ALTER TABLE "public"."gamification_source_outcomes"
  DROP CONSTRAINT "gamification_source_outcomes_actor_account_id_fkey";

ALTER TABLE "public"."gamification_source_outcomes"
  DROP CONSTRAINT "gamification_source_outcomes_source_definition_fk";

ALTER TABLE "public"."gamification_xp_grants"
  DROP CONSTRAINT "gamification_xp_grants_owner_account_id_fkey";

ALTER TABLE "public"."gamification_xp_grants"
  DROP CONSTRAINT "gamification_xp_grants_personal_contribution_id_fkey";

ALTER TABLE "public"."gamification_xp_grants"
  DROP CONSTRAINT "gamification_xp_grants_private_source_outcome_id_fkey";

DROP FUNCTION "private"."is_gamification_household_participant"(uuid);

DROP TABLE "public"."gamification_achievement_states";

DROP TABLE "public"."gamification_household_challenge_inputs";

DROP TABLE "public"."gamification_household_challenge_instances";

DROP TABLE "public"."gamification_household_challenge_snapshots";

DROP TABLE "public"."gamification_household_outcome_events";

DROP FUNCTION "private"."guard_gamification_household_event"();

DROP TABLE "public"."gamification_household_progress_weeks";

DROP TABLE "public"."gamification_legacy_migrations";

DROP TABLE "public"."gamification_personal_active_days";

DROP TABLE "public"."gamification_personal_contributions";

DROP FUNCTION "private"."guard_gamification_personal_contribution"();

DROP TABLE "public"."gamification_personal_streaks";

DROP TABLE "public"."gamification_private_challenge_inputs";

DROP TABLE "public"."gamification_private_challenge_instances";

DROP TABLE "public"."gamification_private_challenge_snapshots";

DROP TABLE "public"."gamification_projection_jobs";

DROP TABLE "public"."gamification_protection_days";

DROP TABLE "public"."gamification_source_outcomes";

DROP TABLE "public"."gamification_xp_grants";

DROP FUNCTION "private"."guard_gamification_xp_grant"();

ALTER TABLE "public"."gamification_household_participation"
  ADD CONSTRAINT "gamification_household_participation_participation_revision_che" CHECK ((participation_revision >= 0));

ALTER TABLE "public"."gamification_personal_participation"
  ADD CONSTRAINT "gamification_personal_participation_participation_revision_chec" CHECK ((participation_revision >= 0));

ALTER TABLE "public"."gamification_personal_participation"
  ADD CONSTRAINT "gamification_personal_participation_personal_reset_revision_che" CHECK ((personal_reset_revision >= 0));

CREATE VIEW "public"."gamification_achievement_definitions_v" WITH (security_invoker=true) AS  SELECT id,
    definition_id,
    definition_version,
    threshold,
    unit,
    allowed_source_types,
    effective_at,
    sync_revision
   FROM public.gamification_achievement_definitions definition;

REVOKE ALL ON TABLE "public"."gamification_achievement_definitions_v" FROM "anon";

CREATE VIEW "public"."gamification_household_challenge_definitions_v" WITH (security_invoker=true) AS  SELECT id,
    definition_id,
    definition_version,
    allowed_source_types,
    target,
    unit,
    start_at,
    end_at,
    timezone_basis,
    rule_payload,
    effective_at,
    sync_revision
   FROM public.gamification_household_challenge_definitions definition;

REVOKE ALL ON TABLE "public"."gamification_household_challenge_definitions_v" FROM "anon";

CREATE VIEW "public"."gamification_private_challenge_definitions_v" WITH (security_invoker=true) AS  SELECT id,
    definition_id,
    definition_version,
    allowed_source_types,
    target,
    unit,
    start_at,
    end_at,
    timezone_basis,
    rule_payload,
    effective_at,
    sync_revision
   FROM public.gamification_private_challenge_definitions definition;

REVOKE ALL ON TABLE "public"."gamification_private_challenge_definitions_v" FROM "anon";

CREATE VIEW "public"."gamification_source_definitions_v" WITH (security_invoker=true) AS  SELECT id,
    source_type,
    scope_type,
    version,
    completion_id_kind,
    effective_at,
    sync_revision
   FROM public.gamification_source_definitions definition;

REVOKE ALL ON TABLE "public"."gamification_source_definitions_v" FROM "anon";

CREATE VIEW "public"."gamification_xp_rules_v" WITH (security_invoker=true) AS  SELECT id,
    rule_id,
    rule_version,
    awarded_xp,
    allowed_source_types,
    effective_at,
    sync_revision
   FROM public.gamification_xp_rules rule;

REVOKE ALL ON TABLE "public"."gamification_xp_rules_v" FROM "anon";

CREATE POLICY "gamification_household_timezone_participant_read" ON "public"."gamification_household_timezone_versions"
  FOR SELECT
  TO "authenticated"
  USING ((( SELECT private.is_household_member(gamification_household_timezone_versions.household_id) AS is_household_member) AND (EXISTS ( SELECT 1
   FROM public.gamification_household_participation participation
  WHERE
    ((participation.owner_account_id = ( SELECT auth.uid() AS uid)) AND (participation.household_id = gamification_household_timezone_versions.household_id) AND
    (participation.state = 'enabled'::text))))));

COMMENT ON TABLE "public"."gamification_achievement_definitions" IS 'Versionierte Achievement-Regeln ohne direkte Client-Schreibrechte.';

COMMENT ON TABLE "public"."gamification_household_challenge_definitions" IS 'Allgemeine Regeln fuer Household Challenges; Instanzen gehoeren einem spaeteren Owner.';

COMMENT ON TABLE "public"."gamification_private_challenge_definitions" IS 'Allgemeine Regeln fuer private Challenges; Instanzen gehoeren einem spaeteren Owner.';

COMMENT ON TABLE "public"."gamification_source_definitions" IS 'Versionierte Source-Vertraege. Neue Versionen werden eingefuegt; vorhandene Zeilen bleiben unveraenderlich.';

COMMENT ON TABLE "public"."gamification_xp_rules" IS 'Versionierte XP-Regeln ohne direkte Client-Schreibrechte.';

COMMENT ON TABLE "public"."private_meal_logs" IS 'Privates Account-Aggregat fuer einen Whole-Log-Save. Kein Household- oder Child-Scope.';

REVOKE ALL ON FUNCTION "private"."guard_private_meal_log_food_entry"() FROM PUBLIC;

GRANT EXECUTE ON FUNCTION "private"."guard_private_meal_log_food_entry"() TO PUBLIC;

REVOKE ALL ("allowed_source_types") ON TABLE "public"."gamification_achievement_definitions" FROM "authenticated";

GRANT SELECT ("allowed_source_types") ON TABLE "public"."gamification_achievement_definitions" TO "authenticated";

REVOKE ALL ("definition_id") ON TABLE "public"."gamification_achievement_definitions" FROM "authenticated";

GRANT SELECT ("definition_id") ON TABLE "public"."gamification_achievement_definitions" TO "authenticated";

REVOKE ALL ("definition_version") ON TABLE "public"."gamification_achievement_definitions" FROM "authenticated";

GRANT SELECT ("definition_version") ON TABLE "public"."gamification_achievement_definitions" TO "authenticated";

REVOKE ALL ("effective_at") ON TABLE "public"."gamification_achievement_definitions" FROM "authenticated";

GRANT SELECT ("effective_at") ON TABLE "public"."gamification_achievement_definitions" TO "authenticated";

REVOKE ALL ("id") ON TABLE "public"."gamification_achievement_definitions" FROM "authenticated";

GRANT SELECT ("id") ON TABLE "public"."gamification_achievement_definitions" TO "authenticated";

REVOKE ALL ("sync_revision") ON TABLE "public"."gamification_achievement_definitions" FROM "authenticated";

GRANT SELECT ("sync_revision") ON TABLE "public"."gamification_achievement_definitions" TO "authenticated";

REVOKE ALL ("threshold") ON TABLE "public"."gamification_achievement_definitions" FROM "authenticated";

GRANT SELECT ("threshold") ON TABLE "public"."gamification_achievement_definitions" TO "authenticated";

REVOKE ALL ("unit") ON TABLE "public"."gamification_achievement_definitions" FROM "authenticated";

GRANT SELECT ("unit") ON TABLE "public"."gamification_achievement_definitions" TO "authenticated";

REVOKE ALL ON TABLE "public"."gamification_achievement_definitions" FROM "service_role";

GRANT INSERT, SELECT ON TABLE "public"."gamification_achievement_definitions" TO "service_role";

REVOKE ALL ("allowed_source_types") ON TABLE "public"."gamification_household_challenge_definitions" FROM "authenticated";

GRANT SELECT ("allowed_source_types") ON TABLE "public"."gamification_household_challenge_definitions" TO "authenticated";

REVOKE ALL ("definition_id") ON TABLE "public"."gamification_household_challenge_definitions" FROM "authenticated";

GRANT SELECT ("definition_id") ON TABLE "public"."gamification_household_challenge_definitions" TO "authenticated";

REVOKE ALL ("definition_version") ON TABLE "public"."gamification_household_challenge_definitions" FROM "authenticated";

GRANT SELECT ("definition_version") ON TABLE "public"."gamification_household_challenge_definitions" TO "authenticated";

REVOKE ALL ("effective_at") ON TABLE "public"."gamification_household_challenge_definitions" FROM "authenticated";

GRANT SELECT ("effective_at") ON TABLE "public"."gamification_household_challenge_definitions" TO "authenticated";

REVOKE ALL ("end_at") ON TABLE "public"."gamification_household_challenge_definitions" FROM "authenticated";

GRANT SELECT ("end_at") ON TABLE "public"."gamification_household_challenge_definitions" TO "authenticated";

REVOKE ALL ("id") ON TABLE "public"."gamification_household_challenge_definitions" FROM "authenticated";

GRANT SELECT ("id") ON TABLE "public"."gamification_household_challenge_definitions" TO "authenticated";

REVOKE ALL ("rule_payload") ON TABLE "public"."gamification_household_challenge_definitions" FROM "authenticated";

GRANT SELECT ("rule_payload") ON TABLE "public"."gamification_household_challenge_definitions" TO "authenticated";

REVOKE ALL ("start_at") ON TABLE "public"."gamification_household_challenge_definitions" FROM "authenticated";

GRANT SELECT ("start_at") ON TABLE "public"."gamification_household_challenge_definitions" TO "authenticated";

REVOKE ALL ("sync_revision") ON TABLE "public"."gamification_household_challenge_definitions" FROM "authenticated";

GRANT SELECT ("sync_revision") ON TABLE "public"."gamification_household_challenge_definitions" TO "authenticated";

REVOKE ALL ("target") ON TABLE "public"."gamification_household_challenge_definitions" FROM "authenticated";

GRANT SELECT ("target") ON TABLE "public"."gamification_household_challenge_definitions" TO "authenticated";

REVOKE ALL ("timezone_basis") ON TABLE "public"."gamification_household_challenge_definitions" FROM "authenticated";

GRANT SELECT ("timezone_basis") ON TABLE "public"."gamification_household_challenge_definitions" TO "authenticated";

REVOKE ALL ("unit") ON TABLE "public"."gamification_household_challenge_definitions" FROM "authenticated";

GRANT SELECT ("unit") ON TABLE "public"."gamification_household_challenge_definitions" TO "authenticated";

REVOKE ALL ON TABLE "public"."gamification_household_challenge_definitions" FROM "service_role";

GRANT INSERT, SELECT ON TABLE "public"."gamification_household_challenge_definitions" TO "service_role";

REVOKE ALL ("allowed_source_types") ON TABLE "public"."gamification_private_challenge_definitions" FROM "authenticated";

GRANT SELECT ("allowed_source_types") ON TABLE "public"."gamification_private_challenge_definitions" TO "authenticated";

REVOKE ALL ("definition_id") ON TABLE "public"."gamification_private_challenge_definitions" FROM "authenticated";

GRANT SELECT ("definition_id") ON TABLE "public"."gamification_private_challenge_definitions" TO "authenticated";

REVOKE ALL ("definition_version") ON TABLE "public"."gamification_private_challenge_definitions" FROM "authenticated";

GRANT SELECT ("definition_version") ON TABLE "public"."gamification_private_challenge_definitions" TO "authenticated";

REVOKE ALL ("effective_at") ON TABLE "public"."gamification_private_challenge_definitions" FROM "authenticated";

GRANT SELECT ("effective_at") ON TABLE "public"."gamification_private_challenge_definitions" TO "authenticated";

REVOKE ALL ("end_at") ON TABLE "public"."gamification_private_challenge_definitions" FROM "authenticated";

GRANT SELECT ("end_at") ON TABLE "public"."gamification_private_challenge_definitions" TO "authenticated";

REVOKE ALL ("id") ON TABLE "public"."gamification_private_challenge_definitions" FROM "authenticated";

GRANT SELECT ("id") ON TABLE "public"."gamification_private_challenge_definitions" TO "authenticated";

REVOKE ALL ("rule_payload") ON TABLE "public"."gamification_private_challenge_definitions" FROM "authenticated";

GRANT SELECT ("rule_payload") ON TABLE "public"."gamification_private_challenge_definitions" TO "authenticated";

REVOKE ALL ("start_at") ON TABLE "public"."gamification_private_challenge_definitions" FROM "authenticated";

GRANT SELECT ("start_at") ON TABLE "public"."gamification_private_challenge_definitions" TO "authenticated";

REVOKE ALL ("sync_revision") ON TABLE "public"."gamification_private_challenge_definitions" FROM "authenticated";

GRANT SELECT ("sync_revision") ON TABLE "public"."gamification_private_challenge_definitions" TO "authenticated";

REVOKE ALL ("target") ON TABLE "public"."gamification_private_challenge_definitions" FROM "authenticated";

GRANT SELECT ("target") ON TABLE "public"."gamification_private_challenge_definitions" TO "authenticated";

REVOKE ALL ("timezone_basis") ON TABLE "public"."gamification_private_challenge_definitions" FROM "authenticated";

GRANT SELECT ("timezone_basis") ON TABLE "public"."gamification_private_challenge_definitions" TO "authenticated";

REVOKE ALL ("unit") ON TABLE "public"."gamification_private_challenge_definitions" FROM "authenticated";

GRANT SELECT ("unit") ON TABLE "public"."gamification_private_challenge_definitions" TO "authenticated";

REVOKE ALL ON TABLE "public"."gamification_private_challenge_definitions" FROM "service_role";

GRANT INSERT, SELECT ON TABLE "public"."gamification_private_challenge_definitions" TO "service_role";

REVOKE ALL ("completion_id_kind") ON TABLE "public"."gamification_source_definitions" FROM "authenticated";

GRANT SELECT ("completion_id_kind") ON TABLE "public"."gamification_source_definitions" TO "authenticated";

REVOKE ALL ("effective_at") ON TABLE "public"."gamification_source_definitions" FROM "authenticated";

GRANT SELECT ("effective_at") ON TABLE "public"."gamification_source_definitions" TO "authenticated";

REVOKE ALL ("id") ON TABLE "public"."gamification_source_definitions" FROM "authenticated";

GRANT SELECT ("id") ON TABLE "public"."gamification_source_definitions" TO "authenticated";

REVOKE ALL ("scope_type") ON TABLE "public"."gamification_source_definitions" FROM "authenticated";

GRANT SELECT ("scope_type") ON TABLE "public"."gamification_source_definitions" TO "authenticated";

REVOKE ALL ("source_type") ON TABLE "public"."gamification_source_definitions" FROM "authenticated";

GRANT SELECT ("source_type") ON TABLE "public"."gamification_source_definitions" TO "authenticated";

REVOKE ALL ("sync_revision") ON TABLE "public"."gamification_source_definitions" FROM "authenticated";

GRANT SELECT ("sync_revision") ON TABLE "public"."gamification_source_definitions" TO "authenticated";

REVOKE ALL ("version") ON TABLE "public"."gamification_source_definitions" FROM "authenticated";

GRANT SELECT ("version") ON TABLE "public"."gamification_source_definitions" TO "authenticated";

REVOKE ALL ON TABLE "public"."gamification_source_definitions" FROM "service_role";

GRANT INSERT, SELECT ON TABLE "public"."gamification_source_definitions" TO "service_role";

REVOKE ALL ("allowed_source_types") ON TABLE "public"."gamification_xp_rules" FROM "authenticated";

GRANT SELECT ("allowed_source_types") ON TABLE "public"."gamification_xp_rules" TO "authenticated";

REVOKE ALL ("awarded_xp") ON TABLE "public"."gamification_xp_rules" FROM "authenticated";

GRANT SELECT ("awarded_xp") ON TABLE "public"."gamification_xp_rules" TO "authenticated";

REVOKE ALL ("effective_at") ON TABLE "public"."gamification_xp_rules" FROM "authenticated";

GRANT SELECT ("effective_at") ON TABLE "public"."gamification_xp_rules" TO "authenticated";

REVOKE ALL ("id") ON TABLE "public"."gamification_xp_rules" FROM "authenticated";

GRANT SELECT ("id") ON TABLE "public"."gamification_xp_rules" TO "authenticated";

REVOKE ALL ("rule_id") ON TABLE "public"."gamification_xp_rules" FROM "authenticated";

GRANT SELECT ("rule_id") ON TABLE "public"."gamification_xp_rules" TO "authenticated";

REVOKE ALL ("rule_version") ON TABLE "public"."gamification_xp_rules" FROM "authenticated";

GRANT SELECT ("rule_version") ON TABLE "public"."gamification_xp_rules" TO "authenticated";

REVOKE ALL ("sync_revision") ON TABLE "public"."gamification_xp_rules" FROM "authenticated";

GRANT SELECT ("sync_revision") ON TABLE "public"."gamification_xp_rules" TO "authenticated";

REVOKE ALL ON TABLE "public"."gamification_xp_rules" FROM "service_role";

GRANT INSERT, SELECT ON TABLE "public"."gamification_xp_rules" TO "service_role";

REVOKE ALL ON TABLE "public"."gamification_achievement_definitions_v" FROM "authenticated";

GRANT SELECT ON TABLE "public"."gamification_achievement_definitions_v" TO "authenticated";

REVOKE ALL ON TABLE "public"."gamification_achievement_definitions_v" FROM "service_role";

GRANT SELECT ON TABLE "public"."gamification_achievement_definitions_v" TO "service_role";

REVOKE ALL ON TABLE "public"."gamification_household_challenge_definitions_v" FROM "authenticated";

GRANT SELECT ON TABLE "public"."gamification_household_challenge_definitions_v" TO "authenticated";

REVOKE ALL ON TABLE "public"."gamification_household_challenge_definitions_v" FROM "service_role";

GRANT SELECT ON TABLE "public"."gamification_household_challenge_definitions_v" TO "service_role";

REVOKE ALL ON TABLE "public"."gamification_private_challenge_definitions_v" FROM "authenticated";

GRANT SELECT ON TABLE "public"."gamification_private_challenge_definitions_v" TO "authenticated";

REVOKE ALL ON TABLE "public"."gamification_private_challenge_definitions_v" FROM "service_role";

GRANT SELECT ON TABLE "public"."gamification_private_challenge_definitions_v" TO "service_role";

REVOKE ALL ON TABLE "public"."gamification_source_definitions_v" FROM "authenticated";

GRANT SELECT ON TABLE "public"."gamification_source_definitions_v" TO "authenticated";

REVOKE ALL ON TABLE "public"."gamification_source_definitions_v" FROM "service_role";

GRANT SELECT ON TABLE "public"."gamification_source_definitions_v" TO "service_role";

REVOKE ALL ON TABLE "public"."gamification_xp_rules_v" FROM "authenticated";

GRANT SELECT ON TABLE "public"."gamification_xp_rules_v" TO "authenticated";

REVOKE ALL ON TABLE "public"."gamification_xp_rules_v" FROM "service_role";

GRANT SELECT ON TABLE "public"."gamification_xp_rules_v" TO "service_role";
