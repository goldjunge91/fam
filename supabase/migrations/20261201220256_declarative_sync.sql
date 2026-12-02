SET local check_function_bodies = off;

CREATE OR REPLACE FUNCTION private.ensure_gamification_household_challenge_instances (
  p_household_id uuid
)
  RETURNS void
  LANGUAGE plpgsql
  SECURITY DEFINER
  SET search_path TO ''
  AS $function$
begin
  perform private.generate_gamification_household_weekly_set(p_household_id, now());

  insert into public.gamification_household_challenge_instances (
    household_id, definition_id, definition_version, allowed_source_types,
    target, unit, start_at, end_at, timezone_basis, timezone_name,
    rule_payload, state, progress
  )
  select
    p_household_id,
    definition.definition_id,
    definition.definition_version,
    definition.allowed_source_types,
    definition.target,
    definition.unit,
    definition.start_at,
    definition.end_at,
    definition.timezone_basis,
    coalesce((
      select timezone_version.timezone_name
      from public.gamification_household_timezone_versions as timezone_version
      where timezone_version.household_id = p_household_id
      order by timezone_version.effective_at desc, timezone_version.timezone_revision desc
      limit 1
    ), 'UTC'),
    definition.rule_payload,
    'available',
    0
  from public.gamification_household_challenge_definitions as definition
  where definition.effective_at <= now()
    and definition.definition_id in (
      'household-starter-first-shopping',
      'household-starter-first-plan',
      'household-starter-first-ten-outcomes'
    )
    and not exists (
      select 1
      from public.gamification_household_challenge_instances as existing
      where existing.household_id = p_household_id
        and existing.definition_id = definition.definition_id
        and existing.definition_version = definition.definition_version
    )
  on conflict (household_id, definition_id, definition_version)
    where state = 'available'
  do nothing;
end;
$function$;

CREATE OR REPLACE FUNCTION private.fold_gamification_household_challenges (
  p_household_id uuid
)
  RETURNS void
  LANGUAGE plpgsql
  SECURITY DEFINER
  SET search_path TO ''
  AS $function$
declare
  v_instance record;
  v_progress integer;
  v_new_state text;
begin
  perform private.finalize_due_gamification_challenges(now());

  for v_instance in
    select instance.id, instance.household_id, instance.definition_id,
           instance.definition_version, instance.allowed_source_types,
           instance.target, instance.unit, instance.start_at, instance.end_at,
           instance.state, instance.progress
    from public.gamification_household_challenge_instances as instance
    where instance.household_id = p_household_id
      and instance.state in ('active', 'completed')
      and instance.end_at > now()
    order by instance.created_at, instance.id
  loop
    insert into public.gamification_household_challenge_inputs (
      instance_id, household_id, event_id, state
    )
    select v_instance.id, p_household_id, event.event_id, 'active'
    from public.gamification_household_outcome_events as event
    where event.household_id = p_household_id
      and event.state = 'active'
      and event.source_type = any(v_instance.allowed_source_types)
      and event.occurred_at >= v_instance.start_at
      and event.occurred_at < v_instance.end_at
      and (
        v_instance.definition_id not in ('household-week-rescue', 'household-week-zero-waste')
        or event.source_type <> 'inventory_consumed'
        or exists (
          select 1
          from public.gamification_source_outcomes as outcome
          join private.inventory_consumed_outcome_payloads as payload
            on payload.household_id = p_household_id
            and payload.source_completion_id = outcome.source_completion_id
            and payload.state = 'active'
          where outcome.id = event.event_id
            and outcome.source_type = 'inventory_consumed'
            and private.inventory_consumed_is_rescued(outcome.occurred_at, payload.payload)
        )
      )
    on conflict (instance_id, event_id) do nothing;

    update public.gamification_household_challenge_inputs as input
    set state = 'excluded',
        projection_revision = input.projection_revision + 1,
        updated_at = now()
    from public.gamification_household_outcome_events as event
    where input.instance_id = v_instance.id
      and input.event_id = event.event_id
      and input.state = 'active'
      and (event.state <> 'active' or event.occurred_at >= v_instance.end_at);

    update public.gamification_household_challenge_inputs as input
    set state = 'active',
        projection_revision = input.projection_revision + 1,
        updated_at = now()
    from public.gamification_household_outcome_events as event
    where input.instance_id = v_instance.id
      and input.event_id = event.event_id
      and input.state = 'excluded'
      and event.state = 'active'
      and event.occurred_at >= v_instance.start_at
      and event.occurred_at < v_instance.end_at;

    if v_instance.definition_id = 'household-week-zero-waste' then
      select greatest(
        count(*) filter (where event.source_type = 'inventory_consumed')
        - count(*) filter (where event.source_type = 'inventory_wasted'),
        0
      )::integer
        into v_progress
      from public.gamification_household_challenge_inputs as input
      join public.gamification_household_outcome_events as event
        on event.household_id = input.household_id
        and event.event_id = input.event_id
      where input.instance_id = v_instance.id
        and input.state = 'active';
    else
      select count(*) into v_progress
      from public.gamification_household_challenge_inputs as input
      where input.instance_id = v_instance.id
        and input.state = 'active';
    end if;

    v_new_state := case
      when v_progress >= v_instance.target then 'completed'
      else 'active'
    end;

    update public.gamification_household_challenge_instances as instance
    set progress = v_progress,
        state = v_new_state,
        projection_revision = case
          when (instance.progress, instance.state) is distinct from (v_progress, v_new_state)
            then instance.projection_revision + 1
          else instance.projection_revision
        end,
        updated_at = now()
    where instance.id = v_instance.id;
  end loop;
end;
$function$;

CREATE OR REPLACE FUNCTION private.generate_gamification_household_weekly_set (
  p_household_id uuid,
  p_as_of        timestamp with time zone
)
  RETURNS integer
  LANGUAGE plpgsql
  SECURITY DEFINER
  SET search_path TO ''
  AS $function$
declare
  v_timezone text;
  v_local_date date;
  v_week_start date;
  v_week_start_at timestamptz;
  v_week_end_at timestamptz;
  v_previous_start_at timestamptz;
  v_previous_topics text[] := '{}';
  v_selected_ids text[] := '{}';
  v_candidate_ids text[] := '{}';
  v_weekly_ids text[] := array[
    'household-week-rescue',
    'household-week-cooking',
    'household-week-consumption',
    'household-week-plan',
    'household-week-shopping',
    'household-week-zero-waste'
  ];
  v_pool_ids text[] := array[
    'household-week-cooking',
    'household-week-consumption',
    'household-week-plan',
    'household-week-shopping',
    'household-week-zero-waste'
  ];
  v_at_risk_count integer;
  v_inserted integer := 0;
  v_target integer;
  v_definition record;
begin
  if p_household_id is null or p_as_of is null then
    raise exception using
      errcode = '22023',
      message = 'gamification_weekly_set_input_required';
  end if;

  if not exists (
    select 1
    from public.gamification_household_participation as participation
    where participation.household_id = p_household_id
      and participation.state = 'enabled'
  ) then
    return 0;
  end if;

  select timezone_version.timezone_name
    into v_timezone
  from public.gamification_household_timezone_versions as timezone_version
  where timezone_version.household_id = p_household_id
    and timezone_version.effective_at <= p_as_of
  order by timezone_version.effective_at desc, timezone_version.timezone_revision desc
  limit 1;
  if v_timezone is null then
    return 0;
  end if;

  v_local_date := (p_as_of at time zone v_timezone)::date;
  v_week_start := (v_local_date - (extract(isodow from v_local_date)::integer - 1))::date;
  v_week_start_at := v_week_start::timestamp at time zone v_timezone;
  v_week_end_at := (v_week_start + 7)::timestamp at time zone v_timezone;

  perform pg_catalog.pg_advisory_xact_lock(
    pg_catalog.hashtextextended(
      'gamification:weekly-set:' || p_household_id::text || ':' || v_week_start::text,
      701
    )
  );

  if exists (
    select 1
    from public.gamification_household_challenge_instances as instance
    where instance.household_id = p_household_id
      and instance.definition_id = any(v_weekly_ids)
      and instance.start_at = v_week_start_at
  ) then
    return (
      select count(*)::integer
      from public.gamification_household_challenge_instances as instance
      where instance.household_id = p_household_id
        and instance.definition_id = any(v_weekly_ids)
        and instance.start_at = v_week_start_at
    );
  end if;

  if (
    select count(distinct definition.definition_id)
    from public.gamification_household_challenge_definitions as definition
    where definition.definition_id = any(v_weekly_ids)
      and definition.definition_version = 1
      and definition.effective_at <= p_as_of
  ) <> cardinality(v_weekly_ids) then
    return 0;
  end if;

  select least(count(*)::integer, 5)
    into v_at_risk_count
  from public.fridge_items as item
  where item.household_id = p_household_id
    and item.deleted_at is null
    and item.quantity > 0
    and item.expiry_date >= v_local_date
    and item.expiry_date < v_week_start + 7;

  if v_at_risk_count > 0 then
    v_selected_ids := array['household-week-rescue'];
  else
    v_selected_ids := array['household-week-consumption'];
  end if;

  select max(instance.start_at)
    into v_previous_start_at
  from public.gamification_household_challenge_instances as instance
  where instance.household_id = p_household_id
    and instance.definition_id = any(v_pool_ids)
    and instance.start_at < v_week_start_at
    and instance.end_at <= v_week_start_at;

  if v_previous_start_at is not null then
    select coalesce(array_agg(distinct instance.definition_id), '{}')
      into v_previous_topics
    from public.gamification_household_challenge_instances as instance
    where instance.household_id = p_household_id
      and instance.start_at = v_previous_start_at
      and instance.definition_id = any(v_pool_ids);
  end if;

  select coalesce(array_agg(candidate.definition_id order by pg_catalog.random()), '{}')
    into v_candidate_ids
  from public.gamification_household_challenge_definitions as candidate
  where candidate.definition_id = any(v_pool_ids)
    and candidate.definition_version = 1
    and candidate.effective_at <= p_as_of
    and not (candidate.definition_id = any(v_previous_topics))
    and not (candidate.definition_id = any(v_selected_ids));

  if cardinality(v_candidate_ids) < 2 then
    return 0;
  end if;

  v_selected_ids := v_selected_ids || v_candidate_ids[1:2];

  perform private.finalize_due_gamification_challenges(p_as_of);

  -- Expire unstarted weekly instances before adding the next week's copies.
  update public.gamification_household_challenge_instances as instance
  set state = 'expired',
      frozen_at = instance.end_at,
      projection_revision = instance.projection_revision + 1,
      sync_revision = instance.sync_revision + 1,
      updated_at = p_as_of
  where instance.household_id = p_household_id
    and instance.definition_id = any(v_weekly_ids)
    and instance.state = 'available'
    and instance.end_at <= v_week_start_at;

  for v_definition in
    select
      definition.definition_id,
      definition.definition_version,
      definition.allowed_source_types,
      definition.rule_payload,
      case definition.definition_id
        when 'household-week-cooking' then 'cooking_session_completed'
        when 'household-week-consumption' then 'inventory_consumed'
        when 'household-week-plan' then 'meal_plan_completed'
        when 'household-week-shopping' then 'shopping_run_completed'
        when 'household-week-zero-waste' then 'inventory_consumed'
        else null
      end as tier_source_type
    from public.gamification_household_challenge_definitions as definition
    where definition.definition_id = any(v_selected_ids)
      and definition.definition_version = 1
      and definition.effective_at <= p_as_of
  loop
    if v_definition.definition_id = 'household-week-rescue' then
      v_target := v_at_risk_count;
    elsif v_definition.definition_id = 'household-week-zero-waste' then
      v_target := 1;
    else
      select tier.target
        into v_target
      from private.read_gamification_household_activity_tiers(p_household_id, p_as_of) as tier
      where tier.source_type = v_definition.tier_source_type;
    end if;

    if v_target is null or v_target < 1 then
      return 0;
    end if;

    insert into public.gamification_household_challenge_instances (
      household_id,
      definition_id,
      definition_version,
      allowed_source_types,
      target,
      unit,
      start_at,
      end_at,
      timezone_name,
      rule_payload,
      state,
      progress
    ) values (
      p_household_id,
      v_definition.definition_id,
      v_definition.definition_version,
      v_definition.allowed_source_types,
      v_target,
      'active_outcomes',
      v_week_start_at,
      v_week_end_at,
      v_timezone,
      v_definition.rule_payload || jsonb_build_object(
        'weeklySlot', case
          when v_definition.definition_id = 'household-week-rescue' then 'rescue'
          when v_definition.definition_id = 'household-week-consumption'
            and v_at_risk_count = 0 then 'fallback'
          when v_definition.definition_id = 'household-week-zero-waste' then 'zero_waste'
          else 'pool'
        end
      ),
      'available',
      0
    );
    v_inserted := v_inserted + 1;
  end loop;

  return v_inserted;
end;
$function$;

CREATE UNIQUE INDEX gamification_household_challenge_week_start_unique ON public.gamification_household_challenge_instances
  USING btree (household_id, definition_id, definition_version, start_at);

REVOKE ALL ON FUNCTION "private"."generate_gamification_household_weekly_set"(uuid, timestamp WITH time zone) FROM PUBLIC;
