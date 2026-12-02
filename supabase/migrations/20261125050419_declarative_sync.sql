SET local check_function_bodies = off;

CREATE OR REPLACE FUNCTION private.recipe_publication_snapshot_is_complete (
  p_snapshot     jsonb,
  p_recipe_id    uuid,
  p_household_id uuid
)
  RETURNS boolean
  LANGUAGE plpgsql
  IMMUTABLE
  SET search_path TO ''
  AS $function$
declare
  v_component jsonb;
  v_item jsonb;
  v_step jsonb;
  v_component_id text;
  v_item_count integer;
begin
  if p_snapshot is null or jsonb_typeof(p_snapshot) <> 'object'
     or p_snapshot ->> 'recipeId' is distinct from p_recipe_id::text
     or p_snapshot ->> 'householdId' is distinct from p_household_id::text
     or nullif(trim(p_snapshot ->> 'title'), '') is null
     or coalesce((p_snapshot ->> 'templateCopyUnchanged')::boolean, false) then
    return false;
  end if;
  if not (p_snapshot ? 'instructions')
     or jsonb_typeof(p_snapshot -> 'instructions') not in ('string', 'null') then
    return false;
  end if;
  if jsonb_typeof(p_snapshot -> 'components') <> 'array'
     or jsonb_typeof(p_snapshot -> 'items') <> 'array'
     or jsonb_typeof(p_snapshot -> 'steps') <> 'array'
     or jsonb_array_length(p_snapshot -> 'components') = 0
     or jsonb_array_length(p_snapshot -> 'items') = 0
     or jsonb_array_length(p_snapshot -> 'steps') = 0 then
    return false;
  end if;

  if (select count(*) from jsonb_array_elements(p_snapshot -> 'components'))
     <> (select count(distinct value ->> 'id') from jsonb_array_elements(p_snapshot -> 'components')) then
    return false;
  end if;
  if (select count(*) from jsonb_array_elements(p_snapshot -> 'items'))
     <> (select count(distinct value ->> 'id') from jsonb_array_elements(p_snapshot -> 'items')) then
    return false;
  end if;
  if (select count(*) from jsonb_array_elements(p_snapshot -> 'steps'))
     <> (select count(distinct value ->> 'id') from jsonb_array_elements(p_snapshot -> 'steps')) then
    return false;
  end if;

  for v_component in select value from jsonb_array_elements(p_snapshot -> 'components') loop
    if jsonb_typeof(v_component -> 'id') <> 'string'
       or nullif(trim(v_component ->> 'id'), '') is null
       or nullif(trim(v_component ->> 'name'), '') is null then
      return false;
    end if;
    v_component_id := v_component ->> 'id';
    select count(*) into v_item_count
    from jsonb_array_elements(p_snapshot -> 'items') as item(value)
    where item.value ->> 'componentId' = v_component_id;
    if v_item_count = 0 then
      return false;
    end if;
  end loop;

  for v_item in select value from jsonb_array_elements(p_snapshot -> 'items') loop
    if jsonb_typeof(v_item -> 'id') <> 'string'
       or jsonb_typeof(v_item -> 'componentId') <> 'string'
       or not exists (
         select 1 from jsonb_array_elements(p_snapshot -> 'components') as component(value)
         where component.value ->> 'id' = v_item ->> 'componentId'
       )
       or jsonb_typeof(v_item -> 'quantity') <> 'number'
       or (v_item ->> 'quantity')::numeric <= 0
       or nullif(trim(v_item ->> 'unit'), '') is null
       or num_nonnulls(nullif(trim(v_item ->> 'productId'), ''), nullif(trim(v_item ->> 'subComponentId'), '')) <> 1 then
      return false;
    end if;
  end loop;

  for v_step in select value from jsonb_array_elements(p_snapshot -> 'steps') loop
    if jsonb_typeof(v_step -> 'id') <> 'string'
       or nullif(trim(v_step ->> 'id'), '') is null
       or nullif(trim(v_step ->> 'text'), '') is null
       or not (v_step ? 'timerMinutes')
       or jsonb_typeof(v_step -> 'timerMinutes') not in ('number', 'null') then
      return false;
    end if;
  end loop;

  return true;
exception
  when invalid_text_representation or numeric_value_out_of_range then
    return false;
end;
$function$;

CREATE OR REPLACE FUNCTION public.save_private_meal_log (
  p_operation_id      uuid,
  p_meal_log_id       uuid,
  p_action            text,
  p_occurred_at       timestamp with time zone,
  p_domain_day        date,
  p_timezone_revision bigint,
  p_logged_on         date,
  p_entries           jsonb
)
  RETURNS TABLE (
    owner_account_id   uuid,
    meal_log_id        uuid,
    state              text,
    logged_on          date,
    saved_at           timestamp with time zone,
    domain_day         date,
    save_revision      bigint,
    source_state       text,
    source_type        text,
    command_kind       text,
    source_occurred_at timestamp with time zone,
    source_domain_day  date,
    logical_source_key text,
    operation_id       uuid,
    entry_ids          jsonb,
    updated_at         timestamp with time zone
  )
  LANGUAGE plpgsql
  SECURITY DEFINER
  SET search_path TO ''
  AS $function$
declare
  uid uuid := (select auth.uid());
  normalized_entries jsonb := coalesce(p_entries, '[]'::jsonb);
  request_payload jsonb;
  existing_operation public.private_meal_log_operations%rowtype;
  meal_log public.private_meal_logs%rowtype;
  previous_deleted_at timestamptz;
  resulting_entry_ids jsonb;
  result_logged_on date;
  total_position_count integer;
  total_active_position_count integer;
  existing_meal_log boolean;
  entry_count integer;
  unique_entry_count integer;
begin
  if uid is null then
    raise exception using errcode = '42501', message = 'Nicht angemeldet';
  end if;

  if p_operation_id is null
    or p_meal_log_id is null
    or p_action is null
    or p_occurred_at is null
    or p_domain_day is null
    or p_timezone_revision is null
    or p_timezone_revision < 1 then
    raise exception using
      errcode = '22023',
      message = 'Private-Meal-Log-Payload ist unvollständig';
  end if;

  if p_operation_id = p_meal_log_id then
    raise exception using
      errcode = '22023',
      message = 'Meal-Log-ID und Operation-ID müssen verschieden sein';
  end if;

  if p_action not in ('save', 'delete', 'restore') then
    raise exception using
      errcode = '22023',
      message = 'Private-Meal-Log-Aktion ist nicht erlaubt';
  end if;

  if jsonb_typeof(normalized_entries) <> 'array' then
    raise exception using
      errcode = '22023',
      message = 'Food Entries müssen als Array übertragen werden';
  end if;

  if p_action = 'save' then
    if p_logged_on is null or jsonb_array_length(normalized_entries) = 0 then
      raise exception using
        errcode = '22023',
        message = 'Ein Whole-Log-Save benötigt mindestens eine aktive Position';
    end if;

    select count(*)::integer,
           count(distinct item->>'id')::integer
      into entry_count, unique_entry_count
      from jsonb_array_elements(normalized_entries) as entries(item);

    if entry_count <> unique_entry_count then
      raise exception using
        errcode = '22023',
        message = 'Ein Meal Log darf keine Food-Entry-ID doppelt enthalten';
    end if;

    if exists (
      select 1
        from jsonb_array_elements(normalized_entries) as entries(item)
       where jsonb_typeof(item) <> 'object'
          or item->>'id' is null
          or item->>'logged_on' is null
          or item->>'logged_on' <> p_logged_on::text
          or item->>'meal_type' is null
          or item->>'name' is null
          or length(trim(item->>'name')) = 0
          or item->>'quantity' is null
          or item->>'child_profile_id' is not null
          or item->>'deleted_at' is not null
          or coalesce(item->>'active', 'true') = 'false'
          or item ? 'household_id'
          or (
            item ? 'meal_log_id'
            and item->>'meal_log_id' is distinct from p_meal_log_id::text
          )
      ) then
      raise exception using
        errcode = '22023',
        message = 'Whole-Log-Save enthält eine ungültige oder ausgeschlossene Position';
    end if;
  elsif jsonb_array_length(normalized_entries) <> 0 then
    raise exception using
      errcode = '22023',
      message = 'Delete und Restore benötigen keine Einzel-Entry-Aktion';
  end if;

  request_payload := jsonb_build_object(
    'operation_id', p_operation_id,
    'meal_log_id', p_meal_log_id,
    'action', p_action,
    'occurred_at', p_occurred_at,
    'domain_day', p_domain_day,
    'timezone_revision', p_timezone_revision,
    'logged_on', p_logged_on,
    'entries', normalized_entries
  );

  select * into existing_operation
    from public.private_meal_log_operations
   where actor_account_id = uid
     and operation_id = p_operation_id;

  if found then
    if existing_operation.request_payload is distinct from request_payload then
      raise exception using
        errcode = '22023',
        message = 'Private-Meal-Log-Operation passt nicht zum vorhandenen Ergebnis';
    end if;

    return query
    select existing_operation.actor_account_id,
           existing_operation.meal_log_id,
           existing_operation.result_state,
           existing_operation.result_logged_on,
           existing_operation.result_source_occurred_at,
           existing_operation.result_source_domain_day,
           existing_operation.result_save_revision,
           existing_operation.result_source_state,
           existing_operation.result_source_type,
           existing_operation.command_kind,
           existing_operation.result_source_occurred_at,
           existing_operation.result_source_domain_day,
           existing_operation.result_logical_source_key,
           existing_operation.operation_id,
           existing_operation.result_entry_ids,
           existing_operation.result_updated_at;
    return;
  end if;

  -- Dieser Lock deckt auch den ersten Save ab, bevor die Log-Zeile existiert.
  perform pg_catalog.pg_advisory_xact_lock(
    pg_catalog.hashtextextended('private_meal_log:' || p_meal_log_id::text, 0)
  );

  -- Ein konkurrierender Retry kann das Ledger erst nach dem Lock sehen.
  select * into existing_operation
    from public.private_meal_log_operations
   where actor_account_id = uid
     and operation_id = p_operation_id
   for update;

  if found then
    if existing_operation.request_payload is distinct from request_payload then
      raise exception using
        errcode = '22023',
        message = 'Private-Meal-Log-Operation passt nicht zum vorhandenen Ergebnis';
    end if;

    return query
    select existing_operation.actor_account_id,
           existing_operation.meal_log_id,
           existing_operation.result_state,
           existing_operation.result_logged_on,
           existing_operation.result_source_occurred_at,
           existing_operation.result_source_domain_day,
           existing_operation.result_save_revision,
           existing_operation.result_source_state,
           existing_operation.result_source_type,
           existing_operation.command_kind,
           existing_operation.result_source_occurred_at,
           existing_operation.result_source_domain_day,
           existing_operation.result_logical_source_key,
           existing_operation.operation_id,
           existing_operation.result_entry_ids,
           existing_operation.result_updated_at;
    return;
  end if;

  select * into meal_log
    from public.private_meal_logs
   where id = p_meal_log_id
   for update;

  existing_meal_log := found;

  if existing_meal_log and meal_log.owner_account_id is distinct from uid then
    raise exception using errcode = '42501', message = 'Private Meal Log gehört einem anderen Account';
  end if;

  if p_action = 'save' then
    if existing_meal_log and meal_log.state = 'deleted' then
      raise exception using
        errcode = '55000',
        message = 'Ein gelöschtes Meal Log muss zuerst restauriert werden';
    end if;

    if not existing_meal_log then
      insert into public.private_meal_logs (
        id, owner_account_id, state, occurred_at, domain_day,
        timezone_revision, source_revision
      )
      values (
        p_meal_log_id, uid, 'active', p_occurred_at, p_domain_day,
        p_timezone_revision, 1
      );
    else
      update public.food_entries
         set deleted_at = p_occurred_at
       where meal_log_id = p_meal_log_id
         and deleted_at is null
         and not exists (
           select 1
             from jsonb_array_elements(normalized_entries) as entries(item)
            where (entries.item->>'id')::uuid = public.food_entries.id
         );
    end if;

    if exists (
      select 1
        from public.food_entries food
        join jsonb_to_recordset(normalized_entries) as entries(id uuid)
          on entries.id = food.id
       where food.user_id is distinct from uid
          or food.meal_log_id is distinct from p_meal_log_id
      ) then
      raise exception using
        errcode = '22023',
        message = 'Food Entry gehört zu einem anderen Meal Log';
    end if;

    insert into public.food_entries (
      id, user_id, meal_log_id, child_profile_id, product_id, logged_on, logged_at,
      meal_type, quantity, unit, name, kcal, protein_g, carbs_g, fat_g, fiber_g
    )
    select entries.id,
           uid,
           p_meal_log_id,
           null,
           entries.product_id,
           coalesce(entries.logged_on, p_logged_on),
           coalesce(entries.logged_at, p_occurred_at),
           entries.meal_type,
           entries.quantity,
           coalesce(entries.unit, 'g'),
           entries.name,
           entries.kcal,
           entries.protein_g,
           entries.carbs_g,
           entries.fat_g,
           entries.fiber_g
      from jsonb_to_recordset(normalized_entries) as entries(
        id uuid,
        product_id uuid,
        logged_on date,
        logged_at timestamptz,
        meal_type text,
        quantity numeric,
        unit text,
        name text,
        kcal numeric,
        protein_g numeric,
        carbs_g numeric,
        fat_g numeric,
        fiber_g numeric
      )
    on conflict (id) do update
      set meal_log_id = excluded.meal_log_id,
          child_profile_id = null,
          product_id = excluded.product_id,
          logged_on = excluded.logged_on,
          logged_at = excluded.logged_at,
          meal_type = excluded.meal_type,
          quantity = excluded.quantity,
          unit = excluded.unit,
          name = excluded.name,
          kcal = excluded.kcal,
          protein_g = excluded.protein_g,
          carbs_g = excluded.carbs_g,
          fat_g = excluded.fat_g,
          fiber_g = excluded.fiber_g,
          deleted_at = null;
  elsif p_action = 'delete' then
    if not existing_meal_log or meal_log.state <> 'active' then
      raise exception using errcode = '55000', message = 'Nur ein aktives Meal Log kann gelöscht werden';
    end if;

    update public.food_entries
       set deleted_at = p_occurred_at
     where meal_log_id = p_meal_log_id
       and deleted_at is null;

    update public.private_meal_logs
       set state = 'deleted',
           deleted_at = p_occurred_at,
           source_revision = meal_log.source_revision + 1
     where id = p_meal_log_id;
  else
    if not existing_meal_log or meal_log.state <> 'deleted' then
      raise exception using errcode = '55000', message = 'Nur ein gelöschtes Meal Log kann restauriert werden';
    end if;

    previous_deleted_at := meal_log.deleted_at;
    if not exists (
      select 1
        from public.food_entries
       where meal_log_id = p_meal_log_id
         and deleted_at = previous_deleted_at
    ) then
      raise exception using
        errcode = '55000',
        message = 'Das gelöschte Meal Log enthält keine restaurierbare Position';
    end if;

    update public.private_meal_logs
       set state = 'active',
           deleted_at = null,
           source_revision = meal_log.source_revision + 1
     where id = p_meal_log_id;

    update public.food_entries
       set deleted_at = null
     where meal_log_id = p_meal_log_id
       and deleted_at = previous_deleted_at;
  end if;

  if p_action = 'save' and existing_meal_log then
    update public.private_meal_logs
       set source_revision = meal_log.source_revision + 1
     where id = p_meal_log_id;
  end if;

  select count(*)::integer,
         count(*) filter (where deleted_at is null)::integer,
         coalesce(min(logged_on), meal_log.domain_day)
    into total_position_count, total_active_position_count, result_logged_on
    from public.food_entries
   where meal_log_id = p_meal_log_id;

  update public.private_meal_logs
     set position_count = total_position_count,
         active_position_count = total_active_position_count,
         last_operation_id = p_operation_id
   where id = p_meal_log_id;

  select * into meal_log
    from public.private_meal_logs
   where id = p_meal_log_id;

  select coalesce(jsonb_agg(food.id order by food.id), '[]'::jsonb)
    into resulting_entry_ids
    from public.food_entries food
   where food.meal_log_id = p_meal_log_id
     and food.deleted_at is null;

  insert into public.private_meal_log_operations (
    actor_account_id,
    operation_id,
    meal_log_id,
    action,
    command_kind,
    request_payload,
    occurred_at,
    domain_day,
    result_logged_on,
    result_state,
    result_save_revision,
    result_source_state,
    result_source_type,
    result_source_occurred_at,
    result_source_domain_day,
    result_logical_source_key,
    result_entry_ids,
    result_updated_at
  )
  values (
    uid,
    p_operation_id,
    meal_log.id,
    p_action,
    case
      when p_action = 'save' and not existing_meal_log then 'complete'
      when p_action = 'save' then 'edit'
      when p_action = 'delete' then 'reverse'
      else 'restore'
    end,
    request_payload,
    p_occurred_at,
    p_domain_day,
    result_logged_on,
    meal_log.state,
    meal_log.source_revision,
    case when meal_log.state = 'active' then 'active' else 'reversed' end,
    'private_meal_log_saved',
    meal_log.occurred_at,
    meal_log.domain_day,
    'account:' || uid::text || ':private_meal_log_saved:' || meal_log.id::text,
    resulting_entry_ids,
    meal_log.updated_at
  );

  return query
  select meal_log.owner_account_id,
         meal_log.id,
         meal_log.state,
         result_logged_on,
         meal_log.occurred_at,
         meal_log.domain_day,
         meal_log.source_revision,
         case when meal_log.state = 'active' then 'active' else 'reversed' end,
         'private_meal_log_saved',
         case
           when p_action = 'save' and not existing_meal_log then 'complete'
           when p_action = 'save' then 'edit'
           when p_action = 'delete' then 'reverse'
           else 'restore'
         end,
         meal_log.occurred_at,
         meal_log.domain_day,
         'account:' || uid::text || ':private_meal_log_saved:' || meal_log.id::text,
         p_operation_id,
         resulting_entry_ids,
         meal_log.updated_at;
end;
$function$;
