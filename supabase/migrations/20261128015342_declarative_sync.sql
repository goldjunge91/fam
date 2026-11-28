SET local check_function_bodies = off;

CREATE SEQUENCE "public"."gamification_sync_revision_seq" AS bigint INCREMENT BY 1 MINVALUE 1 MAXVALUE 9223372036854775807 START WITH 1 CACHE 1 NO CYCLE;

CREATE OR REPLACE FUNCTION private.assign_gamification_sync_revision()
  RETURNS TRIGGER
  LANGUAGE plpgsql
  SECURITY DEFINER
  SET search_path TO ''
  AS $function$
begin
  new.sync_revision := pg_catalog.nextval('public.gamification_sync_revision_seq');
  return new;
end;
$function$;

CREATE TRIGGER gamification_account_timezone_versions_sync_revision
  BEFORE INSERT ON public.gamification_account_timezone_versions
  FOR EACH ROW
  EXECUTE FUNCTION private.assign_gamification_sync_revision();

CREATE TRIGGER gamification_achievement_definitions_sync_revision
  BEFORE INSERT ON public.gamification_achievement_definitions
  FOR EACH ROW
  EXECUTE FUNCTION private.assign_gamification_sync_revision();

CREATE TRIGGER gamification_command_results_sync_revision
  BEFORE INSERT ON public.gamification_command_results
  FOR EACH ROW
  EXECUTE FUNCTION private.assign_gamification_sync_revision();

CREATE TRIGGER gamification_household_challenge_definitions_sync_revision
  BEFORE INSERT ON public.gamification_household_challenge_definitions
  FOR EACH ROW
  EXECUTE FUNCTION private.assign_gamification_sync_revision();

CREATE TRIGGER gamification_household_intervals_sync_revision
  BEFORE INSERT ON public.gamification_household_intervals
  FOR EACH ROW
  EXECUTE FUNCTION private.assign_gamification_sync_revision();

CREATE TRIGGER gamification_household_outcome_events_sync_revision
  BEFORE INSERT OR UPDATE ON public.gamification_household_outcome_events
  FOR EACH ROW
  EXECUTE FUNCTION private.assign_gamification_sync_revision();

CREATE TRIGGER gamification_household_timezone_versions_sync_revision
  BEFORE INSERT ON public.gamification_household_timezone_versions
  FOR EACH ROW
  EXECUTE FUNCTION private.assign_gamification_sync_revision();

CREATE TRIGGER gamification_legacy_migrations_sync_revision
  BEFORE INSERT ON public.gamification_legacy_migrations
  FOR EACH ROW
  EXECUTE FUNCTION private.assign_gamification_sync_revision();

CREATE TRIGGER gamification_personal_intervals_sync_revision
  BEFORE INSERT ON public.gamification_personal_intervals
  FOR EACH ROW
  EXECUTE FUNCTION private.assign_gamification_sync_revision();

CREATE TRIGGER gamification_private_challenge_definitions_sync_revision
  BEFORE INSERT ON public.gamification_private_challenge_definitions
  FOR EACH ROW
  EXECUTE FUNCTION private.assign_gamification_sync_revision();

CREATE TRIGGER gamification_private_evidence_sync_revision
  BEFORE INSERT ON public.gamification_private_evidence
  FOR EACH ROW
  EXECUTE FUNCTION private.assign_gamification_sync_revision();

CREATE TRIGGER gamification_source_definitions_sync_revision
  BEFORE INSERT ON public.gamification_source_definitions
  FOR EACH ROW
  EXECUTE FUNCTION private.assign_gamification_sync_revision();

CREATE TRIGGER gamification_source_operations_sync_revision
  BEFORE INSERT ON public.gamification_source_operations
  FOR EACH ROW
  EXECUTE FUNCTION private.assign_gamification_sync_revision();

CREATE TRIGGER gamification_source_outcomes_sync_revision
  BEFORE INSERT OR UPDATE ON public.gamification_source_outcomes
  FOR EACH ROW
  EXECUTE FUNCTION private.assign_gamification_sync_revision();

CREATE TRIGGER gamification_xp_rules_sync_revision
  BEFORE INSERT ON public.gamification_xp_rules
  FOR EACH ROW
  EXECUTE FUNCTION private.assign_gamification_sync_revision();

CREATE TRIGGER private_meal_logs_sync_revision
  BEFORE INSERT OR UPDATE ON public.private_meal_logs
  FOR EACH ROW
  EXECUTE FUNCTION private.assign_gamification_sync_revision();

REVOKE ALL ON FUNCTION "private"."assign_gamification_sync_revision"() FROM PUBLIC;

GRANT SELECT, UPDATE, USAGE ON SEQUENCE "public"."gamification_sync_revision_seq" TO "anon", "authenticated";

REVOKE ALL ON SEQUENCE "public"."gamification_sync_revision_seq" FROM "postgres";

GRANT SELECT, UPDATE, USAGE ON SEQUENCE "public"."gamification_sync_revision_seq" TO "postgres";

GRANT SELECT, UPDATE, USAGE ON SEQUENCE "public"."gamification_sync_revision_seq" TO "service_role";
