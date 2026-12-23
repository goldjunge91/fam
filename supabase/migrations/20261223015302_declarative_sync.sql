SET local check_function_bodies = off;

DROP POLICY "feedback_tickets_insert_own" ON "public"."feedback_tickets";

ALTER TABLE "public"."feedback_tickets"
  DROP CONSTRAINT "feedback_tickets_type_check";

ALTER TABLE "public"."feedback_tickets"
  ADD COLUMN "report_kind" text;

ALTER TABLE "public"."feedback_tickets"
  ADD COLUMN "report_target_id" text;

ALTER TABLE "public"."feedback_tickets"
  ADD COLUMN "report_subtarget_id" text;

ALTER TABLE "public"."feedback_tickets"
  ADD COLUMN "report_household_id" uuid;

CREATE OR REPLACE FUNCTION public.report_shared_content (
  p_kind         text,
  p_target_id    text,
  p_household_id uuid,
  p_subtarget_id text,
  p_reason       text
)
  RETURNS uuid
  LANGUAGE plpgsql
  SECURITY DEFINER
  SET search_path TO ''
  AS $function$
declare
  uid uuid := (select auth.uid());
  ticket_id uuid;
begin
  if uid is null then
    raise exception 'Nicht angemeldet';
  end if;

  if p_reason is null
    or p_reason not in ('harassment', 'hate', 'sexual', 'violence', 'privacy', 'other') then
    raise exception 'Meldegrund ungueltig';
  end if;

  if p_kind = 'chat_message' then
    if p_household_id is null or p_subtarget_id is null
      or not (select private.is_household_member(p_household_id))
      or not exists (
        select 1 from public.assistant_threads thread,
          jsonb_array_elements(thread.messages) message
        where thread.household_id = p_household_id
          and thread.thread_id = p_target_id
          and thread.deleted_at is null
          and message->>'id' = p_subtarget_id
      ) then
      raise exception 'Meldeziel nicht gefunden';
    end if;
  elsif p_kind in ('recipe', 'recipe_image') then
    if p_household_id is null
      or not (select private.is_household_member(p_household_id))
      or not exists (
        select 1 from public.recipes recipe
        where recipe.id = p_target_id::uuid
          and recipe.household_id = p_household_id
          and recipe.deleted_at is null
      ) then
      raise exception 'Meldeziel nicht gefunden';
    end if;

    if p_kind = 'recipe' and p_subtarget_id is not null then
      raise exception 'Meldeziel nicht gefunden';
    end if;

    if p_kind = 'recipe_image' and (
      p_subtarget_id is null
      or not (
        exists (
          select 1 from public.recipes recipe
          where recipe.id = p_target_id::uuid
            and recipe.cover_image_path = p_subtarget_id
        )
        or exists (
          select 1 from public.recipe_steps step
          where step.recipe_id = p_target_id::uuid
            and step.image_path = p_subtarget_id
            and step.deleted_at is null
        )
        or exists (
          select 1 from public.recipe_step_images image
          where image.recipe_id = p_target_id::uuid
            and image.storage_path = p_subtarget_id
            and image.deleted_at is null
        )
      )
    ) then
      raise exception 'Meldeziel nicht gefunden';
    end if;
  elsif p_kind = 'product' then
    if p_household_id is not null or p_subtarget_id is not null
      or not exists (
        select 1 from public.products product
        where product.id = p_target_id::uuid and product.source = 'manual'
      ) then
      raise exception 'Meldeziel nicht gefunden';
    end if;
  elsif p_kind = 'household' then
    if p_household_id is null or p_target_id <> p_household_id::text
      or p_subtarget_id is not null
      or not (select private.is_household_member(p_household_id)) then
      raise exception 'Meldeziel nicht gefunden';
    end if;
  else
    raise exception 'Meldeziel nicht gefunden';
  end if;

  insert into public.feedback_tickets (
    user_id, type, subject, report_kind, report_target_id,
    report_subtarget_id, report_household_id
  ) values (
    uid, 'report', 'Inhalt melden', p_kind, p_target_id,
    p_subtarget_id, p_household_id
  ) returning id into ticket_id;

  insert into public.feedback_messages (ticket_id, author_type, author_id, body)
  values (ticket_id, 'user', uid, p_reason);

  return ticket_id;
end;
$function$;

REVOKE ALL ON FUNCTION "public"."report_shared_content"(text, text, uuid, text, text) FROM PUBLIC, "anon";

ALTER TABLE "public"."feedback_tickets"
  ADD CONSTRAINT "feedback_tickets_report_kind_check"
    CHECK ((report_kind = ANY (ARRAY['chat_message'::text, 'recipe'::text, 'recipe_image'::text, 'product'::text, 'household'::text])));

ALTER TABLE "public"."feedback_tickets"
  ADD CONSTRAINT "feedback_tickets_report_reference" CHECK ((((type = 'report'::text) AND (report_kind IS NOT NULL) AND (report_target_id IS
    NOT NULL)) OR ((type <> 'report'::text) AND (report_kind IS NULL) AND (report_target_id IS NULL) AND (report_subtarget_id IS NULL) AND (report_household_id IS NULL))));

ALTER TABLE "public"."feedback_tickets"
  ADD CONSTRAINT "feedback_tickets_report_subtarget_id_check" CHECK (((length(report_subtarget_id) >= 1) AND (length(report_subtarget_id) <= 500)));

ALTER TABLE "public"."feedback_tickets"
  ADD CONSTRAINT "feedback_tickets_report_target_id_check" CHECK (((length(report_target_id) >= 1) AND (length(report_target_id) <= 200)));

ALTER TABLE "public"."feedback_tickets"
  ADD CONSTRAINT "feedback_tickets_type_check" CHECK ((type = ANY (ARRAY['bug'::text, 'suggestion'::text, 'other'::text, 'report'::text])));

CREATE POLICY "feedback_tickets_insert_own" ON "public"."feedback_tickets"
  FOR INSERT
  TO "authenticated"
  WITH CHECK (((user_id = ( SELECT auth.uid() AS uid)) AND (type <> 'report'::text)));

GRANT EXECUTE ON FUNCTION "public"."report_shared_content"(text, text, uuid, text, text) TO "authenticated";

REVOKE ALL ON FUNCTION "public"."report_shared_content"(text, text, uuid, text, text) FROM "postgres";

GRANT EXECUTE ON FUNCTION "public"."report_shared_content"(text, text, uuid, text, text) TO "postgres";

GRANT EXECUTE ON FUNCTION "public"."report_shared_content"(text, text, uuid, text, text) TO "service_role";
