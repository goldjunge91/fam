SET local check_function_bodies = off;

CREATE OR REPLACE FUNCTION private.read_gamification_household_activity_tiers (
  p_household_id uuid,
  p_as_of        timestamp with time zone
)
  RETURNS TABLE (
    source_type    text,
    tier           text,
    target         integer,
    valid_month    date,
    weekly_average numeric
  )
  LANGUAGE plpgsql
  SECURITY DEFINER
  SET search_path TO ''
  AS $function$
declare
  v_tz text;
  v_local_date date;
  v_month date;
  v_current_week date;
begin
  if p_household_id is null or p_as_of is null then
    raise exception using
      errcode = '22023',
      message = 'gamification_activity_tier_input_required';
  end if;

  select timezone_version.timezone_name
    into v_tz
  from public.gamification_household_timezone_versions as timezone_version
  where timezone_version.household_id = p_household_id
  order by timezone_version.effective_at desc, timezone_version.timezone_revision desc
  limit 1;
  if v_tz is null then
    v_tz := 'UTC';
  end if;

  v_local_date := (p_as_of at time zone v_tz)::date;
  v_month := pg_catalog.date_trunc('month', v_local_date::timestamp)::date;
  v_current_week := (
    v_local_date - (pg_catalog.date_part('isodow', v_local_date)::integer - 1)
  )::date;

  perform pg_catalog.pg_advisory_xact_lock(
    pg_catalog.hashtextextended(
      'gamification:activity-tier:' || p_household_id::text || ':' || v_month::text,
      701
    )
  );

  insert into public.gamification_household_activity_tiers (
    household_id,
    source_type,
    valid_month,
    tier,
    target,
    weekly_average
  )
  with slots as (
    select (v_current_week - slot.offset_days) as week_start
    from (values (7), (14), (21), (28)) as slot(offset_days)
  ),
  window_weeks as (
    select
      coalesce(week.cooking_session_count, 0) as cooking_session_count,
      coalesce(week.shopping_run_count, 0) as shopping_run_count,
      coalesce(week.meal_plan_count, 0) as meal_plan_count,
      coalesce(week.inventory_consume_count, 0) as inventory_consume_count,
      coalesce(week.recipe_contribution_count, 0) as recipe_contribution_count,
      (week.household_id is not null) as present
    from slots
    left join public.gamification_household_progress_weeks as week
      on week.household_id = p_household_id
      and week.week_start = slots.week_start
  ),
  coverage as (
    select (
      bool_and(window_weeks.present)
      or exists (
        select 1
        from public.gamification_household_progress_weeks as older
        where older.household_id = p_household_id
          and older.week_start < v_current_week - 28
      )
    ) as history_complete
    from window_weeks
  ),
  averages as (
    select
      coalesce(sum(window_weeks.cooking_session_count), 0)::numeric / 4
        as cooking_session_completed,
      coalesce(sum(window_weeks.shopping_run_count), 0)::numeric / 4
        as shopping_run_completed,
      coalesce(sum(window_weeks.meal_plan_count), 0)::numeric / 4
        as meal_plan_completed,
      coalesce(sum(window_weeks.inventory_consume_count), 0)::numeric / 4
        as inventory_consumed,
      coalesce(sum(window_weeks.recipe_contribution_count), 0)::numeric / 4
        as recipe_contributed
    from window_weeks
  )
  select
    p_household_id,
    source.source_type,
    v_month,
    case
      when coverage.history_complete and source.weekly_average >= 8 then 'motor'
      when coverage.history_complete and source.weekly_average >= 4 then 'aktiv'
      else 'ruhig'
    end,
    case
      when coverage.history_complete and source.weekly_average >= 8 then 8
      when coverage.history_complete and source.weekly_average >= 4 then 5
      else 3
    end,
    case
      when coverage.history_complete then source.weekly_average
      else 0::numeric
    end
  from coverage
  cross join averages
  cross join lateral (
    values
      ('cooking_session_completed'::text, averages.cooking_session_completed),
      ('shopping_run_completed'::text, averages.shopping_run_completed),
      ('meal_plan_completed'::text, averages.meal_plan_completed),
      ('inventory_consumed'::text, averages.inventory_consumed),
      ('recipe_contributed'::text, averages.recipe_contributed)
  ) as source(source_type, weekly_average)
  where not exists (
    select 1
    from public.gamification_household_activity_tiers as existing
    where existing.household_id = p_household_id
      and existing.valid_month = v_month
  );

  return query
  select
    stored.source_type,
    stored.tier,
    stored.target,
    stored.valid_month,
    stored.weekly_average
  from public.gamification_household_activity_tiers as stored
  where stored.household_id = p_household_id
    and stored.valid_month = v_month
  order by stored.source_type;
end;
$function$;
