SET local check_function_bodies = off;

CREATE OR REPLACE FUNCTION private.reject_shared_text_violation()
  RETURNS TRIGGER
  LANGUAGE plpgsql
  SECURITY DEFINER
  SET search_path TO ''
  AS $function$
declare
  field_name text;
  next_value jsonb;
  item jsonb;
  uid uuid := (select auth.uid());
begin
  if uid is not null and exists (
    select 1 from auth.users where id = uid and banned_until > now()
  ) then
    raise exception using errcode = '42501', message = 'Konto gesperrt';
  end if;

  -- Entfernen bleibt auch fuer bereits vorhandene Inhalte moeglich.
  if tg_table_name = 'assistant_threads' and pg_catalog.to_jsonb(new) ->> 'deleted_at' is not null then return new; end if;
  if tg_table_name = 'products' and (
    pg_catalog.to_jsonb(new) ->> 'source' <> 'manual'
    or pg_catalog.to_jsonb(new) ->> 'moderation_hidden_at' is not null
  ) then return new; end if;

  foreach field_name in array tg_argv loop
    next_value := pg_catalog.to_jsonb(new) -> field_name;
    if tg_table_name = 'assistant_threads' and field_name = 'messages' and tg_op = 'UPDATE' then
      -- Bestehende unveraenderte Nachrichten hindern den Betreiber nicht am Entfernen.
      for item in select items.value from pg_catalog.jsonb_array_elements(next_value) as items loop
        if not exists (
          select 1 from pg_catalog.jsonb_array_elements(old.messages) as previous
          where previous.value = item
        ) and private.shared_text_violation(item) is not null then
          raise exception using errcode = '23514', message = 'Geteilter Text verletzt die Inhaltsregeln';
        end if;
      end loop;
      continue;
    end if;
    if (tg_op = 'INSERT' or next_value is distinct from pg_catalog.to_jsonb(old) -> field_name)
      and private.shared_text_violation(next_value) is not null then
      raise exception using errcode = '23514', message = 'Geteilter Text verletzt die Inhaltsregeln';
    end if;
  end loop;
  return new;
end;
$function$;

CREATE TRIGGER household_invites_reject_banned_write
  BEFORE INSERT OR UPDATE ON public.household_invites
  FOR EACH ROW
  EXECUTE FUNCTION private.reject_shared_text_violation();

CREATE TRIGGER household_member_blocks_reject_banned_write
  BEFORE INSERT OR UPDATE ON public.household_member_blocks
  FOR EACH ROW
  EXECUTE FUNCTION private.reject_shared_text_violation();

CREATE TRIGGER household_members_reject_banned_write
  BEFORE INSERT OR UPDATE ON public.household_members
  FOR EACH ROW
  EXECUTE FUNCTION private.reject_shared_text_violation();

REVOKE ALL ON FUNCTION "private"."reject_shared_text_violation"() FROM PUBLIC;

REVOKE ALL ON FUNCTION "private"."shared_text_violation"(jsonb) FROM PUBLIC;
