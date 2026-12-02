CREATE POLICY "gamification_command_results_own_read" ON "public"."gamification_command_results"
  FOR SELECT
  TO "authenticated"
  USING ((actor_account_id = ( SELECT auth.uid() AS uid)));

CREATE POLICY "gamification_source_operations_own_read" ON "public"."gamification_source_operations"
  FOR SELECT
  TO "authenticated"
  USING ((actor_account_id = ( SELECT auth.uid() AS uid)));

REVOKE ALL ON TABLE "public"."gamification_command_results" FROM "authenticated";

GRANT SELECT ON TABLE "public"."gamification_command_results" TO "authenticated";

REVOKE ALL ON TABLE "public"."gamification_source_operations" FROM "authenticated";

GRANT SELECT ON TABLE "public"."gamification_source_operations" TO "authenticated";
