SET local check_function_bodies = off;

CREATE OR REPLACE FUNCTION private.reject_shared_text_violation()
  RETURNS TRIGGER
  LANGUAGE plpgsql
  SET search_path TO ''
  AS $function$
declare
  field_name text;
  next_value jsonb;
  item jsonb;
begin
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

CREATE OR REPLACE FUNCTION private.shared_text_violation (
  value jsonb
)
  RETURNS text
  LANGUAGE plpgsql
  IMMUTABLE
  SET search_path TO ''
  AS $function$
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
$function$;

CREATE TRIGGER assistant_threads_reject_shared_text
  BEFORE INSERT OR UPDATE ON public.assistant_threads
  FOR EACH ROW
  EXECUTE FUNCTION private.reject_shared_text_violation('title', 'messages');

CREATE TRIGGER child_profiles_reject_shared_text
  BEFORE INSERT OR UPDATE ON public.child_profiles
  FOR EACH ROW
  EXECUTE FUNCTION private.reject_shared_text_violation('display_name');

CREATE TRIGGER fridge_items_reject_shared_text
  BEFORE INSERT OR UPDATE ON public.fridge_items
  FOR EACH ROW
  EXECUTE FUNCTION private.reject_shared_text_violation('name');

CREATE TRIGGER households_reject_shared_text
  BEFORE INSERT OR UPDATE ON public.households
  FOR EACH ROW
  EXECUTE FUNCTION private.reject_shared_text_violation('name');

CREATE TRIGGER meal_plan_entries_reject_shared_text
  BEFORE INSERT OR UPDATE ON public.meal_plan_entries
  FOR EACH ROW
  EXECUTE FUNCTION private.reject_shared_text_violation('custom_title', 'custom_ingredients');

CREATE TRIGGER meal_plans_reject_shared_text
  BEFORE INSERT OR UPDATE ON public.meal_plans
  FOR EACH ROW
  EXECUTE FUNCTION private.reject_shared_text_violation('name');

CREATE TRIGGER products_reject_shared_text
  BEFORE INSERT OR UPDATE ON public.products
  FOR EACH ROW
  EXECUTE FUNCTION private.reject_shared_text_violation('name', 'brand');

CREATE TRIGGER profiles_reject_shared_text
  BEFORE INSERT OR UPDATE ON public.profiles
  FOR EACH ROW
  EXECUTE FUNCTION private.reject_shared_text_violation('display_name');

CREATE TRIGGER recipe_component_items_reject_shared_text
  BEFORE INSERT OR UPDATE ON public.recipe_component_items
  FOR EACH ROW
  EXECUTE FUNCTION private.reject_shared_text_violation('note', 'source_text');

CREATE TRIGGER recipe_components_reject_shared_text
  BEFORE INSERT OR UPDATE ON public.recipe_components
  FOR EACH ROW
  EXECUTE FUNCTION private.reject_shared_text_violation('name');

CREATE TRIGGER recipe_steps_reject_shared_text
  BEFORE INSERT OR UPDATE ON public.recipe_steps
  FOR EACH ROW
  EXECUTE FUNCTION private.reject_shared_text_violation('text');

CREATE TRIGGER recipes_reject_shared_text
  BEFORE INSERT OR UPDATE ON public.recipes
  FOR EACH ROW
  EXECUTE FUNCTION
    private.reject_shared_text_violation('title', 'instructions', 'storage_instructions', 'reheating_instructions', 'cheap_tips', 'substitutions', 'why_cheap', 'healthier_tips',
    'batch_prep_tips', 'optional_add_ins', 'hashtags');

CREATE TRIGGER shopping_history_reject_shared_text
  BEFORE INSERT OR UPDATE ON public.shopping_history
  FOR EACH ROW
  EXECUTE FUNCTION private.reject_shared_text_violation('item_name');

CREATE TRIGGER shopping_list_items_reject_shared_text
  BEFORE INSERT OR UPDATE ON public.shopping_list_items
  FOR EACH ROW
  EXECUTE FUNCTION private.reject_shared_text_violation('name', 'recipe_names');

CREATE TRIGGER storage_locations_reject_shared_text
  BEFORE INSERT OR UPDATE ON public.storage_locations
  FOR EACH ROW
  EXECUTE FUNCTION private.reject_shared_text_violation('name');

CREATE TRIGGER stores_reject_shared_text
  BEFORE INSERT OR UPDATE ON public.stores
  FOR EACH ROW
  EXECUTE FUNCTION private.reject_shared_text_violation('name');

CREATE TRIGGER transactions_reject_shared_text
  BEFORE INSERT OR UPDATE ON public.transactions
  FOR EACH ROW
  EXECUTE FUNCTION private.reject_shared_text_violation('notes');
