SET local check_function_bodies = off;

ALTER TABLE "public"."assistant_message_origins"
  DROP CONSTRAINT "assistant_message_origins_actor_user_id_fkey";

ALTER TABLE "public"."assistant_message_origins"
  DROP COLUMN "actor_user_id";

ALTER TABLE "public"."assistant_message_origins"
  ADD COLUMN "synced_by_user_id" uuid;

CREATE OR REPLACE FUNCTION private.record_assistant_message_origins()
  RETURNS TRIGGER
  LANGUAGE plpgsql
  SECURITY DEFINER
  SET search_path TO ''
  AS $function$
declare
  message jsonb;
  current_message_id text;
  message_role text;
  message_text text;
  fingerprint text;
  prior record;
begin
  if new.deleted_at is not null then
    return new;
  end if;

  for message in select value from jsonb_array_elements(new.messages) loop
    current_message_id := message->>'id';
    message_role := message->>'role';
    message_text := message->>'text';

    if current_message_id is null or length(current_message_id) not between 1 and 128
      or message_role is null or message_role not in ('user', 'assistant')
      or message_text is null then
      raise exception 'Chatnachricht ungueltig';
    end if;

    fingerprint := md5(jsonb_build_array(message_role, message_text)::text);
    select origin.message_role, origin.content_hash into prior
    from public.assistant_message_origins origin
    where origin.household_id = new.household_id
      and origin.thread_id = new.thread_id
      and origin.message_id = current_message_id
    for update;

    if found then
      if prior.message_role <> message_role or prior.content_hash <> fingerprint then
        raise exception 'Gespeicherte Chatnachricht kann nicht geaendert werden';
      end if;
    elsif tg_op = 'INSERT' or not exists (
      select 1 from jsonb_array_elements(old.messages) old_message
      where old_message->>'id' = current_message_id
    ) then
      insert into public.assistant_message_origins (
        household_id, thread_id, message_id, synced_by_user_id, message_role, content_hash
      ) values (
        new.household_id, new.thread_id, current_message_id, (select auth.uid()),
        message_role, fingerprint
      );
    end if;
  end loop;

  return new;
end;
$function$;

ALTER TABLE "public"."assistant_message_origins"
  ADD CONSTRAINT "assistant_message_origins_synced_by_user_id_fkey" FOREIGN KEY (synced_by_user_id) REFERENCES public.profiles(id) ON DELETE SET NULL;
