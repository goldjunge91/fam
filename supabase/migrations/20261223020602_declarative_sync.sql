SET local check_function_bodies = off;

CREATE TABLE "public"."assistant_message_origins" (
  "household_id"  uuid                     NOT NULL,
  "thread_id"     text                     NOT NULL,
  "message_id"    text                     NOT NULL,
  "actor_user_id" uuid,
  "message_role"  text                     NOT NULL,
  "content_hash"  text                     NOT NULL,
  "created_at"    timestamp with time zone NOT NULL DEFAULT now(),
  CONSTRAINT "assistant_message_origins_message_id_check" CHECK (((length(message_id) >= 1) AND (length(message_id) <= 128))),
  CONSTRAINT "assistant_message_origins_message_role_check" CHECK ((message_role = ANY (ARRAY['user'::text, 'assistant'::text]))),
  CONSTRAINT "assistant_message_origins_pkey" PRIMARY KEY (household_id, thread_id, message_id)
);

ALTER TABLE "public"."assistant_message_origins"
  ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON TABLE "public"."assistant_message_origins" FROM "anon", "authenticated";

CREATE OR REPLACE FUNCTION private.record_assistant_message_origins()
  RETURNS TRIGGER
  LANGUAGE plpgsql
  SECURITY DEFINER
  SET search_path TO ''
  AS $function$
declare
  message jsonb;
  message_id text;
  message_role text;
  message_text text;
  fingerprint text;
  prior record;
begin
  if new.deleted_at is not null then
    return new;
  end if;

  for message in select value from jsonb_array_elements(new.messages) loop
    message_id := message->>'id';
    message_role := message->>'role';
    message_text := message->>'text';

    if message_id is null or length(message_id) not between 1 and 128
      or message_role is null or message_role not in ('user', 'assistant')
      or message_text is null then
      raise exception 'Chatnachricht ungueltig';
    end if;

    fingerprint := md5(jsonb_build_array(message_role, message_text)::text);
    select origin.message_role, origin.content_hash into prior
    from public.assistant_message_origins origin
    where origin.household_id = new.household_id
      and origin.thread_id = new.thread_id
      and origin.message_id = message_id
    for update;

    if found then
      if prior.message_role <> message_role or prior.content_hash <> fingerprint then
        raise exception 'Gespeicherte Chatnachricht kann nicht geaendert werden';
      end if;
    elsif tg_op = 'INSERT' or not exists (
      select 1 from jsonb_array_elements(old.messages) old_message
      where old_message->>'id' = message_id
    ) then
      insert into public.assistant_message_origins (
        household_id, thread_id, message_id, actor_user_id, message_role, content_hash
      ) values (
        new.household_id, new.thread_id, message_id, (select auth.uid()),
        message_role, fingerprint
      );
    end if;
  end loop;

  return new;
end;
$function$;

ALTER TABLE "public"."assistant_message_origins"
  ADD CONSTRAINT "assistant_message_origins_actor_user_id_fkey" FOREIGN KEY (actor_user_id) REFERENCES public.profiles(id) ON DELETE SET NULL;

ALTER TABLE "public"."assistant_message_origins"
  ADD CONSTRAINT "assistant_message_origins_household_id_thread_id_fkey" FOREIGN KEY (household_id, thread_id) REFERENCES public.assistant_threads(household_id, thread_id)
    ON DELETE CASCADE;

CREATE TRIGGER assistant_threads_record_message_origins
  AFTER INSERT OR UPDATE OF messages ON public.assistant_threads
  FOR EACH ROW
  EXECUTE FUNCTION private.record_assistant_message_origins();

CREATE POLICY "assistant_message_origins_service_read" ON "public"."assistant_message_origins"
  FOR SELECT
  TO "service_role"
  USING (true);

REVOKE ALL ON FUNCTION "private"."record_assistant_message_origins"() FROM PUBLIC;

REVOKE ALL ON TABLE "public"."assistant_message_origins" FROM "service_role";

GRANT SELECT ON TABLE "public"."assistant_message_origins" TO "service_role";
