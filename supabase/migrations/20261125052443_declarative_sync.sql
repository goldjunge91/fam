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

ALTER TABLE "public"."gamification_projection_jobs"
  ADD CONSTRAINT "gamification_projection_jobs_household_evidence_id_fkey" FOREIGN KEY (household_evidence_id) REFERENCES public.gamification_household_evidence(id)
    ON DELETE CASCADE;

ALTER TABLE "public"."gamification_projection_jobs"
  ADD CONSTRAINT "gamification_projection_jobs_private_evidence_id_fkey" FOREIGN KEY (private_evidence_id) REFERENCES public.gamification_private_evidence(id) ON DELETE CASCADE;

GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON TABLE "public"."gamification_projection_jobs" TO "service_role";
