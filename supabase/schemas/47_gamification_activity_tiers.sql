-- fam-sbfx: Stufen-Leiter je Quelle aus den Haushalts-Wochenaggregaten.
-- Der Schnitt liest die fuenf Zaehlspalten von
-- gamification_household_progress_weeks. inventory_wasted hat dort keine
-- Spalte und bleibt aussen vor.
-- Es zaehlen genau die vier abgeschlossenen Montagswochen vor dem
-- lokalen Wochenstart. Die laufende Woche zaehlt nicht.
-- Die vier Montage werden fest erzeugt und per Left Join gezaehlt.
-- Eine fehlende Woche im Fenster zaehlt als 0, sobald alle vier Zeilen
-- da sind oder eine Wochenzeile strikt vor dem Fenster liegt. Sonst
-- bleibt die Stufe ruhig und der gespeicherte Schnitt ist 0. Ein
-- Teil-Schnitt ohne solche Verankerung darf die Stufe nicht anheben.
-- Schwellen: Schnitt >= 8 ist Motor (Ziel 8), Schnitt >= 4 ist aktiv
-- (Ziel 5), sonst ruhig (Ziel 3). Werte zwischen 3 und 4 bleiben ruhig.
-- Werte zwischen 7 und 8 bleiben aktiv.
-- Die Zeilen eines Kalendermonats werden einmal geschrieben. Ein
-- spaeterer Lauf im selben Monat aendert sie nicht.

create table if not exists public.gamification_household_activity_tiers (
  id uuid primary key default gen_random_uuid(),
  household_id uuid not null,
  source_type text not null,
  valid_month date not null,
  tier text not null,
  target integer not null,
  weekly_average numeric not null,
  classified_at timestamptz not null default now(),
  constraint gamification_household_activity_tiers_household_id_fkey
    foreign key (household_id) references public.households(id) on delete cascade,
  constraint gamification_household_activity_tiers_month_unique
    unique (household_id, valid_month, source_type),
  constraint gamification_household_activity_tiers_source_type_check
    check (source_type in (
      'cooking_session_completed',
      'shopping_run_completed',
      'meal_plan_completed',
      'inventory_consumed',
      'recipe_contributed'
    )),
  constraint gamification_household_activity_tiers_tier_check
    check (tier in ('ruhig', 'aktiv', 'motor')),
  constraint gamification_household_activity_tiers_target_check
    check (
      (tier = 'ruhig' and target = 3)
      or (tier = 'aktiv' and target = 5)
      or (tier = 'motor' and target = 8)
    ),
  constraint gamification_household_activity_tiers_month_check
    check (extract(day from valid_month) = 1),
  constraint gamification_household_activity_tiers_average_check
    check (weekly_average >= 0)
);

alter table public.gamification_household_activity_tiers enable row level security;
revoke all on table public.gamification_household_activity_tiers
  from public, anon, authenticated, service_role;
-- security_invoker liest die Basistabelle mit den Rechten des Aufrufers.
grant select (
  id,
  household_id,
  source_type,
  valid_month,
  tier,
  target,
  weekly_average,
  classified_at
) on public.gamification_household_activity_tiers to authenticated;
create policy gamification_household_activity_tiers_participant_read
  on public.gamification_household_activity_tiers
  for select to authenticated
  using (
    (select private.is_household_member(gamification_household_activity_tiers.household_id))
    and exists (
      select 1
      from public.gamification_household_participation as participation
      where participation.owner_account_id = (select auth.uid())
        and participation.household_id = gamification_household_activity_tiers.household_id
        and participation.state = 'enabled'
    )
  );
grant delete, insert, maintain, references, select, trigger, truncate, update
  on table public.gamification_household_activity_tiers to service_role;

create or replace view public.gamification_household_activity_tiers_v
with (security_invoker = true)
as
  select
    id,
    household_id,
    source_type,
    valid_month,
    tier,
    target,
    weekly_average,
    classified_at
  from public.gamification_household_activity_tiers;

revoke all on public.gamification_household_activity_tiers_v
  from public, anon, authenticated, service_role;
grant select on public.gamification_household_activity_tiers_v
  to authenticated, service_role;

-- Schreibt die Monatszeilen hoechstens einmal und liefert sie zurueck.
-- p_as_of wird in der letzten Haushalts-Zeitzone gelesen. Ohne Version
-- gilt UTC. Fehlende Wochen bleiben ruhig, solange keine aeltere
-- Wochenzeile das Fenster verankert.
create or replace function private.read_gamification_household_activity_tiers(
  p_household_id uuid,
  p_as_of timestamptz
)
returns table (
  source_type text,
  tier text,
  target integer,
  valid_month date,
  weekly_average numeric
)
language plpgsql
security definer
set search_path = ''
as $$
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
$$;

revoke all on function private.read_gamification_household_activity_tiers(uuid, timestamptz)
  from public, anon, authenticated, service_role;
