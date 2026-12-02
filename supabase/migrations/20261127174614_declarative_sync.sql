REVOKE ALL ("evidence_id") ON TABLE "public"."gamification_source_outcomes" FROM "authenticated";

REVOKE ALL ("last_operation_id") ON TABLE "public"."gamification_source_outcomes" FROM "authenticated";

DROP VIEW "public"."gamification_private_source_outcomes_v";

CREATE VIEW "public"."gamification_private_source_outcomes_v" WITH (security_invoker=true) AS  SELECT id,
    scope_type,
    scope_id,
    source_type,
    source_definition_version,
    source_completion_id,
    logical_source_key,
    occurred_at,
    domain_day,
    timezone_revision,
    state,
    source_revision,
    sync_revision,
    created_at,
    updated_at
   FROM public.gamification_source_outcomes outcome
  WHERE ((scope_type = 'account'::text) AND (scope_id = ( SELECT auth.uid() AS uid)));

REVOKE ALL ON TABLE "public"."gamification_private_source_outcomes_v" FROM "anon";

REVOKE ALL ON TABLE "public"."gamification_private_source_outcomes_v" FROM "authenticated";

GRANT SELECT ON TABLE "public"."gamification_private_source_outcomes_v" TO "authenticated";

REVOKE ALL ON TABLE "public"."gamification_private_source_outcomes_v" FROM "service_role";

GRANT SELECT ON TABLE "public"."gamification_private_source_outcomes_v" TO "service_role";
