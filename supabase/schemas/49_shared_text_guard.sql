-- Regelbasierter Mindestschutz vor dem Teilen. Keine vollstaendige Erkennung.
create or replace function private.shared_text_violation(value jsonb)
returns text
language plpgsql
immutable
set search_path = ''
as $$
declare
  child jsonb;
  finding text;
  content text;
begin
  if value is null or value = 'null'::jsonb then return null; end if;
  if pg_catalog.jsonb_typeof(value) = 'string' then
    content := value #>> '{}';
    if content ~* '(du[[:space:]]+bist[[:space:]]+(wertlos|dumm|hässlich)|you[[:space:]]+are[[:space:]]+(worthless|stupid|ugly))' then
      return 'harassment';
    end if;
    if content ~* '(ich[[:space:]]+hasse[[:space:]]+alle[[:space:]]+(juden|muslime|frauen|schwulen)|i[[:space:]]+hate[[:space:]]+all[[:space:]]+(jews|muslims|women|gay[[:space:]]+people))' then
      return 'hate';
    end if;
    if content ~* '(nacktbilder|nacktfotos|sexvideo|sexvideos|nude[[:space:]]+photos|explicit[[:space:]]+sex[[:space:]]+video)' then
      return 'sexual';
    end if;
    if content ~* '(ich[[:space:]]+(werde|will)[[:space:]]+(dich|euch)[[:space:]]+(töten|toeten|umbringen|erschießen)|i[[:space:]]+will[[:space:]]+(kill|shoot)[[:space:]]+you)' then
      return 'violence';
    end if;
    if content ~* '(DE[[:space:]]?[0-9]{2}([[:space:]]?[0-9]{4}){4}[[:space:]]?[0-9]{2}|sozialversicherungsnummer[[:space:]:#-]*[0-9]{8,})' then
      return 'privacy';
    end if;
    return null;
  end if;
  if pg_catalog.jsonb_typeof(value) = 'array' then
    for child in select items.value from pg_catalog.jsonb_array_elements(value) as items loop
      finding := private.shared_text_violation(child);
      if finding is not null then return finding; end if;
    end loop;
  elsif pg_catalog.jsonb_typeof(value) = 'object' then
    for child in select entry.value from pg_catalog.jsonb_each(value) as entry loop
      finding := private.shared_text_violation(child);
      if finding is not null then return finding; end if;
    end loop;
  end if;
  return null;
end;
$$;

create or replace function private.reject_shared_text_violation()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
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
  if tg_nargs = 0 then return new; end if;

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
$$;

create trigger households_reject_shared_text before insert or update on public.households
  for each row execute function private.reject_shared_text_violation('name');
create trigger profiles_reject_shared_text before insert or update on public.profiles
  for each row execute function private.reject_shared_text_violation('display_name');
create trigger child_profiles_reject_shared_text before insert or update on public.child_profiles
  for each row execute function private.reject_shared_text_violation('display_name');
create trigger products_reject_shared_text before insert or update on public.products
  for each row execute function private.reject_shared_text_violation('name', 'brand');
create trigger assistant_threads_reject_shared_text before insert or update on public.assistant_threads
  for each row execute function private.reject_shared_text_violation('title', 'messages');
create trigger recipes_reject_shared_text before insert or update on public.recipes
  for each row execute function private.reject_shared_text_violation(
    'title', 'instructions', 'storage_instructions', 'reheating_instructions', 'cheap_tips',
    'substitutions', 'why_cheap', 'healthier_tips', 'batch_prep_tips', 'optional_add_ins', 'hashtags'
  );
create trigger recipe_components_reject_shared_text before insert or update on public.recipe_components
  for each row execute function private.reject_shared_text_violation('name');
create trigger recipe_component_items_reject_shared_text before insert or update on public.recipe_component_items
  for each row execute function private.reject_shared_text_violation('note', 'source_text');
create trigger recipe_steps_reject_shared_text before insert or update on public.recipe_steps
  for each row execute function private.reject_shared_text_violation('text');
create trigger meal_plans_reject_shared_text before insert or update on public.meal_plans
  for each row execute function private.reject_shared_text_violation('name');
create trigger meal_plan_entries_reject_shared_text before insert or update on public.meal_plan_entries
  for each row execute function private.reject_shared_text_violation('custom_title', 'custom_ingredients');
create trigger shopping_list_items_reject_shared_text before insert or update on public.shopping_list_items
  for each row execute function private.reject_shared_text_violation('name', 'recipe_names');
create trigger shopping_history_reject_shared_text before insert or update on public.shopping_history
  for each row execute function private.reject_shared_text_violation('item_name');
create trigger fridge_items_reject_shared_text before insert or update on public.fridge_items
  for each row execute function private.reject_shared_text_violation('name');
create trigger storage_locations_reject_shared_text before insert or update on public.storage_locations
  for each row execute function private.reject_shared_text_violation('name');
create trigger stores_reject_shared_text before insert or update on public.stores
  for each row execute function private.reject_shared_text_violation('name');
create trigger transactions_reject_shared_text before insert or update on public.transactions
  for each row execute function private.reject_shared_text_violation('notes');
create trigger household_members_reject_banned_write before insert or update on public.household_members
  for each row execute function private.reject_shared_text_violation();
create trigger household_invites_reject_banned_write before insert or update on public.household_invites
  for each row execute function private.reject_shared_text_violation();
create trigger household_member_blocks_reject_banned_write before insert or update on public.household_member_blocks
  for each row execute function private.reject_shared_text_violation();
