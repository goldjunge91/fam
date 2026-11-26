SET local check_function_bodies = off;

CREATE OR REPLACE FUNCTION public.set_meal_plan_completion (
  p_operation_id    uuid,
  p_household_id    uuid,
  p_meal_plan_id    uuid,
  p_week_start_date date,
  p_action          text,
  p_occurred_at     timestamp with time zone
)
  RETURNS TABLE (
    household_id        uuid,
    meal_plan_id        uuid,
    week_start_date     date,
    completion_id       uuid,
    completion_state    text,
    completed_at        timestamp with time zone,
    completion_revision bigint,
    source_state        text,
    logical_source_key  text,
    source_type         text,
    operation_id        uuid,
    updated_at          timestamp with time zone
  )
  LANGUAGE plpgsql
  SECURITY DEFINER
  SET search_path TO ''
  AS $function$
declare
  uid uuid := (select auth.uid());
  normalized_action text;
  plan public.meal_plans%rowtype;
  existing_operation public.meal_plan_completion_operations%rowtype;
begin
  if uid is null then
    raise exception using errcode = '42501', message = 'Nicht angemeldet';
  end if;

  if p_operation_id is null
    or p_household_id is null
    or p_meal_plan_id is null
    or p_week_start_date is null
    or p_action is null
    or p_occurred_at is null then
    raise exception using
      errcode = '22023',
      message = 'Meal-Plan-Completion-Payload ist unvollstaendig';
  end if;

  normalized_action := case
    when p_action = 're-complete' then 'recomplete'
    else p_action
  end;

  if normalized_action not in ('complete', 'reopen', 'recomplete') then
    raise exception using
      errcode = '22023',
      message = 'Meal-Plan-Completion-Aktion ist nicht erlaubt';
  end if;

  -- Derselbe Actor kann dieselbe Operation parallel aus zwei Aufrufen senden.
  -- Dieser Lock macht den Ledger-Read und den ersten Insert idempotent.
  perform pg_catalog.pg_advisory_xact_lock(
    pg_catalog.hashtextextended(uid::text || ':' || p_operation_id::text, 701)
  );

  -- Ein Retry muss auch nach einer spaeteren Plan-Aenderung sein urspruengliches
  -- Ergebnis erhalten. Deshalb prueft das Ledger vor dem Plan-Lock.
  -- Die RETURNS-TABLE-Ausgabespalten sind PL/pgSQL-Variablen. Alle Spalten-
  -- referenzen auf gleichnamige Tabellenspalten brauchen deshalb einen Alias.
  select * into existing_operation
  from public.meal_plan_completion_operations as completion_operation
  where completion_operation.actor_account_id = uid
    and completion_operation.operation_id = p_operation_id;

  if found then
    if existing_operation.household_id is distinct from p_household_id
      or existing_operation.meal_plan_id is distinct from p_meal_plan_id
      or existing_operation.week_start_date is distinct from p_week_start_date
      or existing_operation.action is distinct from normalized_action
      or existing_operation.occurred_at is distinct from p_occurred_at then
      raise exception using
        errcode = '22023',
        message = 'Meal-Plan-Completion-Operation passt nicht zum vorhandenen Ergebnis';
    end if;

    return query
    select existing_operation.household_id,
           existing_operation.meal_plan_id,
           existing_operation.week_start_date,
           existing_operation.result_completion_id,
           existing_operation.result_completion_state,
           existing_operation.result_completed_at,
           existing_operation.result_completion_revision,
           existing_operation.result_source_state,
           existing_operation.result_logical_source_key,
           existing_operation.source_type,
           existing_operation.operation_id,
           existing_operation.result_updated_at;
    return;
  end if;

  if not exists (
    select 1
    from public.household_members as member
    where member.household_id = p_household_id
      and member.user_id = uid
  ) then
    raise exception using errcode = '42501', message = 'Household-Mitgliedschaft fehlt';
  end if;

  -- Dieser Lock serialisiert zwei Complete-Aufrufe derselben Household-Woche.
  select * into plan
  from public.meal_plans as meal_plan
  where meal_plan.id = p_meal_plan_id
    and meal_plan.household_id = p_household_id
    and meal_plan.deleted_at is null
  for update of meal_plan;

  if not found then
    raise exception using errcode = 'P0002', message = 'Meal Plan nicht gefunden';
  end if;

  if plan.week_start_date is distinct from p_week_start_date then
    raise exception using
      errcode = '22023',
      message = 'Household-Woche passt nicht zum Meal Plan';
  end if;

  if normalized_action in ('complete', 'recomplete')
    and p_occurred_at::date > plan.week_start_date + 6 then
    raise exception using
      errcode = '22023',
      message = 'Meal-Plan-Woche ist abgelaufen';
  end if;

  if normalized_action = 'complete' then
    if plan.completion_state = 'completed' then
      -- Ein zweiter Client bestaetigt denselben Source Key ohne neue Revision.
      null;
    elsif plan.completion_id is not null then
      raise exception using
        errcode = '55000',
        message = 'Re-complete ist nach Reopen erforderlich';
    elsif not exists (
      select 1
      from public.meal_plan_entries as entry
      where entry.meal_plan_id = plan.id
        and entry.household_id = plan.household_id
        and entry.deleted_at is null
    ) then
      raise exception using
        errcode = '22023',
        message = 'Ein leerer Meal Plan kann nicht abgeschlossen werden';
    else
      update public.meal_plans as meal_plan
      set completion_state = 'completed',
          completion_id = pg_catalog.gen_random_uuid(),
          completed_at = p_occurred_at,
          completion_revision = plan.completion_revision + 1
      where meal_plan.id = plan.id;

      select * into plan
      from public.meal_plans as meal_plan
      where meal_plan.id = p_meal_plan_id;
    end if;
  elsif normalized_action = 'reopen' then
    if plan.completion_id is null then
      raise exception using
        errcode = '55000',
        message = 'Ein nicht abgeschlossener Meal Plan kann nicht geoeffnet werden';
    elsif plan.completion_state = 'completed' then
      update public.meal_plans as meal_plan
      set completion_state = 'open',
          completed_at = null,
          completion_revision = plan.completion_revision + 1
      where meal_plan.id = plan.id;

      select * into plan
      from public.meal_plans as meal_plan
      where meal_plan.id = p_meal_plan_id;
    end if;
  else
    if plan.completion_id is null then
      raise exception using
        errcode = '55000',
        message = 'Re-complete erfordert einen vorherigen Abschluss';
    elsif plan.completion_state = 'open' then
      if not exists (
        select 1
        from public.meal_plan_entries as entry
        where entry.meal_plan_id = plan.id
          and entry.household_id = plan.household_id
          and entry.deleted_at is null
      ) then
        raise exception using
          errcode = '22023',
          message = 'Ein leerer Meal Plan kann nicht erneut abgeschlossen werden';
      end if;

      update public.meal_plans as meal_plan
      set completion_state = 'completed',
          completed_at = p_occurred_at,
          completion_revision = plan.completion_revision + 1
      where meal_plan.id = plan.id;

      select * into plan
      from public.meal_plans as meal_plan
      where meal_plan.id = p_meal_plan_id;
    end if;
  end if;

  insert into public.meal_plan_completion_operations (
    actor_account_id,
    operation_id,
    household_id,
    meal_plan_id,
    week_start_date,
    action,
    source_type,
    occurred_at,
    result_completion_id,
    result_completion_state,
    result_completed_at,
    result_completion_revision,
    result_source_state,
    result_logical_source_key,
    result_updated_at
  )
  values (
    uid,
    p_operation_id,
    plan.household_id,
    plan.id,
    plan.week_start_date,
    normalized_action,
    'meal_plan_completed',
    p_occurred_at,
    plan.completion_id,
    plan.completion_state,
    plan.completed_at,
    plan.completion_revision,
    case when plan.completion_state = 'completed' then 'active' else 'reversed' end,
    'household:' || plan.household_id::text || ':meal_plan_completed:' || plan.completion_id::text,
    plan.updated_at
  );

  return query
  select plan.household_id,
         plan.id,
         plan.week_start_date,
         plan.completion_id,
         plan.completion_state,
         plan.completed_at,
         plan.completion_revision,
         case when plan.completion_state = 'completed' then 'active' else 'reversed' end,
         'household:' || plan.household_id::text || ':meal_plan_completed:' || plan.completion_id::text,
         'meal_plan_completed',
         p_operation_id,
         plan.updated_at;
end;
$function$;
