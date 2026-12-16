SET local check_function_bodies = off;

CREATE TABLE "public"."restock_feedback" (
  "id"           uuid                     NOT NULL,
  "household_id" uuid                     NOT NULL,
  "group_key"    text                     NOT NULL,
  "item_name"    text                     NOT NULL,
  "decision"     text                     NOT NULL,
  "cycle_id"     uuid,
  "until_day"    date,
  "revision"     bigint                   NOT NULL DEFAULT 0,
  "updated_at"   timestamp with time zone NOT NULL DEFAULT now(),
  CONSTRAINT "restock_feedback_check1" CHECK (((decision = 'later'::text) = (until_day IS NOT NULL))),
  CONSTRAINT "restock_feedback_check" CHECK (((decision = ANY (ARRAY['ignore'::text, 'later'::text])) = (cycle_id IS NOT NULL))),
  CONSTRAINT "restock_feedback_decision_check" CHECK ((decision = ANY (ARRAY['ignore'::text, 'later'::text, 'hide'::text, 'clear'::text]))),
  CONSTRAINT "restock_feedback_group_key_check" CHECK (((length(group_key) >= 1) AND (length(group_key) <= 2000))),
  CONSTRAINT "restock_feedback_household_id_group_key_key" UNIQUE (household_id, group_key),
  CONSTRAINT "restock_feedback_item_name_check" CHECK (((length(TRIM(BOTH FROM item_name)) >= 1) AND (length(TRIM(BOTH FROM item_name)) <= 200))),
  CONSTRAINT "restock_feedback_pkey" PRIMARY KEY (id)
);

ALTER TABLE "public"."restock_feedback"
  ENABLE ROW LEVEL SECURITY;

ALTER TABLE "public"."restock_feedback"
  REPLICA IDENTITY FULL;

REVOKE ALL ON TABLE "public"."restock_feedback" FROM "anon";

CREATE OR REPLACE FUNCTION private.check_restock_feedback()
  RETURNS TRIGGER
  LANGUAGE plpgsql
  SET search_path TO ''
  AS $function$
begin
  if tg_op = 'UPDATE' then
    if (new.id,new.household_id,new.group_key) is distinct from (old.id,old.household_id,old.group_key) then
      raise exception using errcode = '22023', message = 'restock_identity_conflict';
    end if;
    -- RETURNING liefert dem Gerät den gültigen Stand auch bei verlorener Antwort.
    if new.revision <> old.revision then return old; end if;
    new.revision := old.revision + 1;
  else
    new.revision := 1;
  end if;
  if new.cycle_id is not null and not exists (
    select 1 from public.shopping_runs where id = new.cycle_id and household_id = new.household_id
  ) then
    raise exception using errcode = '22023', message = 'restock_purchase_missing';
  end if;
  new.updated_at := clock_timestamp();
  return new;
end;
$function$;

ALTER TABLE "public"."restock_feedback"
  ADD CONSTRAINT "restock_feedback_household_id_fkey" FOREIGN KEY (household_id) REFERENCES public.households(id) ON DELETE CASCADE;

CREATE INDEX restock_feedback_pull_idx ON public.restock_feedback USING btree (household_id, updated_at, id);

CREATE TRIGGER restock_feedback_check
  BEFORE INSERT OR UPDATE ON public.restock_feedback
  FOR EACH ROW
  EXECUTE FUNCTION private.check_restock_feedback();

CREATE POLICY "restock_feedback_change" ON "public"."restock_feedback"
  FOR UPDATE
  TO "authenticated"
  USING (( SELECT private.is_household_member(restock_feedback.household_id) AS is_household_member))
  WITH CHECK (( SELECT private.is_household_member(restock_feedback.household_id) AS is_household_member));

CREATE POLICY "restock_feedback_create" ON "public"."restock_feedback"
  FOR INSERT
  TO "authenticated"
  WITH CHECK (( SELECT private.is_household_member(restock_feedback.household_id) AS is_household_member));

CREATE POLICY "restock_feedback_read" ON "public"."restock_feedback"
  FOR SELECT
  TO "authenticated"
  USING (( SELECT private.is_household_member(restock_feedback.household_id) AS is_household_member));

ALTER PUBLICATION "supabase_realtime" ADD TABLE "public"."restock_feedback";

REVOKE ALL ON TABLE "public"."restock_feedback" FROM "authenticated";

GRANT INSERT, SELECT, UPDATE ON TABLE "public"."restock_feedback" TO "authenticated";

GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON TABLE "public"."restock_feedback" TO "service_role";
