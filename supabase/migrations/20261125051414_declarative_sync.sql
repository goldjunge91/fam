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

ALTER TABLE "public"."gamification_source_outcomes"
  ADD CONSTRAINT "gamification_source_outcomes_actor_account_id_fkey" FOREIGN KEY (actor_account_id) REFERENCES public.profiles(id) ON DELETE SET NULL;

ALTER TABLE "public"."gamification_source_outcomes"
  ADD CONSTRAINT "gamification_source_outcomes_source_definition_fk" FOREIGN KEY (source_type, source_definition_version)
    REFERENCES public.gamification_source_definitions(source_type, VERSION);

CREATE POLICY "gamification_source_outcomes_private_read" ON "public"."gamification_source_outcomes"
  FOR SELECT
  TO "authenticated"
  USING (((scope_type = 'account'::text) AND (scope_id = ( SELECT auth.uid() AS uid))));

COMMENT ON TABLE "public"."gamification_source_outcomes" IS 'Shared logical Source Outcome state with stable identity and server revisions.';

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

REVOKE ALL ON TABLE "public"."gamification_source_outcomes" FROM "service_role";

GRANT DELETE, INSERT, SELECT, UPDATE ON TABLE "public"."gamification_source_outcomes" TO "service_role";
