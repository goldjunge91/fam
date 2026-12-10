CREATE TABLE "public"."assistant_threads" (
  "household_id" uuid                     NOT NULL,
  "thread_id"    text                     NOT NULL,
  "title"        text                     NOT NULL,
  "model"        text                     NOT NULL,
  "messages"     jsonb                    NOT NULL DEFAULT '[]'::jsonb,
  "created_at"   timestamp with time zone NOT NULL,
  "updated_at"   timestamp with time zone NOT NULL,
  CONSTRAINT "assistant_threads_messages_check" CHECK (((jsonb_typeof(messages) = 'array'::text) AND (jsonb_array_length(messages) <= 60))),
  CONSTRAINT "assistant_threads_model_check" CHECK ((length(model) <= 200)),
  CONSTRAINT "assistant_threads_pkey" PRIMARY KEY (household_id, thread_id),
  CONSTRAINT "assistant_threads_thread_id_check" CHECK (((length(TRIM(BOTH FROM thread_id)) >= 1) AND (length(TRIM(BOTH FROM thread_id)) <= 128))),
  CONSTRAINT "assistant_threads_title_check" CHECK ((length(title) <= 200))
);

ALTER TABLE "public"."assistant_threads"
  ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON TABLE "public"."assistant_threads" FROM "anon";

ALTER TABLE "public"."assistant_threads"
  ADD CONSTRAINT "assistant_threads_household_id_fkey" FOREIGN KEY (household_id) REFERENCES public.households(id) ON DELETE CASCADE;

CREATE INDEX assistant_threads_household_updated_idx ON public.assistant_threads USING btree (household_id, updated_at DESC);

CREATE POLICY "assistant_threads_delete_member" ON "public"."assistant_threads"
  FOR DELETE
  TO "authenticated"
  USING (( SELECT private.is_household_member(assistant_threads.household_id) AS is_household_member));

CREATE POLICY "assistant_threads_insert_member" ON "public"."assistant_threads"
  FOR INSERT
  TO "authenticated"
  WITH CHECK (( SELECT private.is_household_member(assistant_threads.household_id) AS is_household_member));

CREATE POLICY "assistant_threads_select_member" ON "public"."assistant_threads"
  FOR SELECT
  TO "authenticated"
  USING (( SELECT private.is_household_member(assistant_threads.household_id) AS is_household_member));

CREATE POLICY "assistant_threads_update_member" ON "public"."assistant_threads"
  FOR UPDATE
  TO "authenticated"
  USING (( SELECT private.is_household_member(assistant_threads.household_id) AS is_household_member))
  WITH CHECK (( SELECT private.is_household_member(assistant_threads.household_id) AS is_household_member));

COMMENT ON TABLE "public"."assistant_threads" IS 'Assistant-Gespraeche, die alle aktuellen Mitglieder des Haushalts gemeinsam nutzen.';

REVOKE ALL ON TABLE "public"."assistant_threads" FROM "authenticated";

GRANT DELETE, INSERT, SELECT, UPDATE ON TABLE "public"."assistant_threads" TO "authenticated";

REVOKE ALL ON TABLE "public"."assistant_threads" FROM "service_role";

GRANT DELETE, INSERT, SELECT, UPDATE ON TABLE "public"."assistant_threads" TO "service_role";
