-- Task 15.2 owns the privacy-minimized Household projections: Household
-- Outcome Events (opaque, no actor, no raw completion id) and the
-- Monday-to-Monday Household Progress weeks (Design 9.8, Requirements 13
-- und 18). Raw Household Evidence stays server-internal; member pulls read
-- only these minimized surfaces.

-- Household Outcome Events: je bestaetigtem Household Source Outcome genau
-- ein opaker Event-Datensatz ohne Akteur und ohne Source Completion ID.
create table if not exists public.gamification_household_outcome_events (
  id uuid primary key default gen_random_uuid(),
  household_id uuid not null,
  event_id uuid not null,
  source_type text not null,
  occurred_at timestamptz not null,
  domain_day date not null,
  state text not null,
  sync_revision bigint not null default 1,
  constraint gamification_household_outcome_events_household_id_fkey
    foreign key (household_id) references public.households(id) on delete cascade,
  constraint gamification_household_outcome_events_event_unique
    unique (household_id, event_id),
  constraint gamification_household_outcome_events_source_type_check
    check (source_type in (
      'cooking_session_completed',
      'shopping_run_completed',
      'meal_plan_completed',
      'inventory_consumed',
      'inventory_wasted',
      'recipe_contributed'
    )),
  constraint gamification_household_outcome_events_state_check
    check (state in ('active', 'reversed')),
  constraint gamification_household_outcome_events_sync_revision_check
    check (sync_revision > 0)
);

alter table public.gamification_household_outcome_events enable row level security;
revoke all on table public.gamification_household_outcome_events
  from public, anon, authenticated, service_role;
-- Die security-invoker View liest die Basistabelle mit den Rechten des
-- Aufrufers: genau die opaken Spalten des Event-Spiegels.
grant select (
  id, household_id, event_id, source_type, occurred_at, domain_day, state, sync_revision
) on public.gamification_household_outcome_events to authenticated;
create policy gamification_household_outcome_events_participant_read
  on public.gamification_household_outcome_events
  for select to authenticated
  using (
    (select private.is_household_member(gamification_household_outcome_events.household_id))
    and exists (
      select 1
      from public.gamification_household_participation as participation
      where participation.owner_account_id = (select auth.uid())
        and participation.household_id = gamification_household_outcome_events.household_id
        and participation.state = 'enabled'
    )
  );
grant delete, insert, maintain, references, select, trigger, truncate, update
  on table public.gamification_household_outcome_events to service_role;

create index if not exists gamification_household_outcome_events_cursor_idx
  on public.gamification_household_outcome_events (household_id, sync_revision, id);
create index if not exists gamification_household_outcome_events_week_idx
  on public.gamification_household_outcome_events (household_id, domain_day);

-- Household Progress Weeks: fuenf Counts und distinct aktive Tage je Woche
-- (Montag bis Montag, wirksame Household-Zeitzone). Keine Mitgliedzuordnung.
create table if not exists public.gamification_household_progress_weeks (
  id uuid primary key default gen_random_uuid(),
  household_id uuid not null,
  week_start date not null,
  cooking_session_count integer not null default 0,
  shopping_run_count integer not null default 0,
  meal_plan_count integer not null default 0,
  inventory_consume_count integer not null default 0,
  recipe_contribution_count integer not null default 0,
  active_days integer not null default 0,
  projection_revision bigint not null default 1,
  sync_revision bigint not null default 1,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint gamification_household_progress_weeks_household_id_fkey
    foreign key (household_id) references public.households(id) on delete cascade,
  constraint gamification_household_progress_weeks_week_unique
    unique (household_id, week_start),
  constraint gamification_household_progress_weeks_counts_check
    check (
      cooking_session_count >= 0 and shopping_run_count >= 0 and meal_plan_count >= 0
      and inventory_consume_count >= 0 and recipe_contribution_count >= 0 and active_days >= 0
    ),
  constraint gamification_household_progress_weeks_projection_revision_check
    check (projection_revision >= 0),
  constraint gamification_household_progress_weeks_sync_revision_check
    check (sync_revision > 0)
);

alter table public.gamification_household_progress_weeks enable row level security;
revoke all on table public.gamification_household_progress_weeks
  from public, anon, authenticated, service_role;
create policy gamification_household_progress_weeks_participant_read
  on public.gamification_household_progress_weeks
  for select to authenticated
  using (
    (select private.is_household_member(gamification_household_progress_weeks.household_id))
    and exists (
      select 1
      from public.gamification_household_participation as participation
      where participation.owner_account_id = (select auth.uid())
        and participation.household_id = gamification_household_progress_weeks.household_id
        and participation.state = 'enabled'
    )
  );
grant select on table public.gamification_household_progress_weeks to authenticated;
grant delete, insert, maintain, references, select, trigger, truncate, update
  on table public.gamification_household_progress_weeks to service_role;

create index if not exists gamification_household_progress_weeks_cursor_idx
  on public.gamification_household_progress_weeks (household_id, projection_revision, id);

-- Minimierte Pull-View (Design 12.2.1): nur die opaken Felder, RLS der
-- Basistabelle gilt ueber security_invoker mit den Rechten des Aufrufers.
create or replace view public.gamification_household_outcome_events_v
with (security_invoker = true)
as
  select
    id,
    household_id,
    event_id,
    source_type,
    occurred_at,
    domain_day,
    state,
    sync_revision
  from public.gamification_household_outcome_events;

revoke all on public.gamification_household_outcome_events_v
  from public, anon, authenticated, service_role;
grant select on public.gamification_household_outcome_events_v
  to authenticated, service_role;

-- Der Household-Fold (Design 9.8): Event-Spiegel und Wochenprojektion aus
-- bestaetigten Outcomes. Reversed zaehlt null, restored zaehlt genau
-- einmal, mehrere Outcomes an einem Tag zaehlen einen aktiven Tag.
create or replace function private.fold_gamification_household_progress(
  p_household_id uuid
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_tz text;
  v_week record;
begin
  -- Event-Spiegel: neue aktive Outcomes aufnehmen, Reversals markieren.
  insert into public.gamification_household_outcome_events (
    household_id, event_id, source_type, occurred_at, domain_day, state
  )
  select
    outcome.scope_id,
    outcome.id,
    outcome.source_type,
    outcome.occurred_at,
    outcome.domain_day,
    outcome.state
  from public.gamification_source_outcomes as outcome
  where outcome.scope_type = 'household'
    and outcome.scope_id = p_household_id
    and outcome.state = 'active'
  on conflict (household_id, event_id) do update
    set state = excluded.state,
        domain_day = excluded.domain_day
    where public.gamification_household_outcome_events.state is distinct from excluded.state
       or public.gamification_household_outcome_events.domain_day is distinct from excluded.domain_day;

  update public.gamification_household_outcome_events as event
  set state = 'reversed',
      domain_day = outcome.domain_day
  from public.gamification_source_outcomes as outcome
  where outcome.scope_type = 'household'
    and outcome.scope_id = p_household_id
    and outcome.state = 'reversed'
    and event.household_id = outcome.scope_id
    and event.event_id = outcome.id
    and (
      event.state <> 'reversed'
      or event.domain_day is distinct from outcome.domain_day
    );

  -- Wirksame Household-Zeitzone (letzte Version); ohne sie keine Wochen.
  select timezone_version.timezone_name into v_tz
  from public.gamification_household_timezone_versions as timezone_version
  where timezone_version.household_id = p_household_id
  order by timezone_version.effective_at desc, timezone_version.timezone_revision desc
  limit 1;
  if v_tz is null then
    return;
  end if;

  -- Betroffene Wochen neu falten (Montag als Wochenstart).
  for v_week in
    select distinct (event.domain_day - (extract(isodow from event.domain_day)::int - 1))::date as week_start
    from public.gamification_household_outcome_events as event
    where event.household_id = p_household_id
    union
    select (current_date - (extract(isodow from current_date)::int - 1))::date as week_start
  loop
    insert into public.gamification_household_progress_weeks (
      household_id,
      week_start,
      cooking_session_count,
      shopping_run_count,
      meal_plan_count,
      inventory_consume_count,
      recipe_contribution_count,
      active_days,
      projection_revision
    )
    select
      p_household_id,
      v_week.week_start,
      count(*) filter (where event.source_type = 'cooking_session_completed' and event.state = 'active'),
      count(*) filter (where event.source_type = 'shopping_run_completed' and event.state = 'active'),
      count(*) filter (where event.source_type = 'meal_plan_completed' and event.state = 'active'),
      count(*) filter (where event.source_type = 'inventory_consumed' and event.state = 'active'),
      count(*) filter (where event.source_type = 'recipe_contributed' and event.state = 'active'),
      -- Wegwerfen ist keine positive Haushaltsaktivitaet. inventory_wasted
      -- bleibt im Event-Spiegel, zaehlt aber keinen aktiven Tag.
      count(distinct event.domain_day) filter (
        where event.state = 'active' and event.source_type <> 'inventory_wasted'
      ),
      1
    from public.gamification_household_outcome_events as event
    where event.household_id = p_household_id
      and event.domain_day >= v_week.week_start
      and event.domain_day < v_week.week_start + 7
    on conflict (household_id, week_start) do update
      set cooking_session_count = excluded.cooking_session_count,
          shopping_run_count = excluded.shopping_run_count,
          meal_plan_count = excluded.meal_plan_count,
          inventory_consume_count = excluded.inventory_consume_count,
          recipe_contribution_count = excluded.recipe_contribution_count,
          active_days = excluded.active_days,
          projection_revision = case
            when (
              public.gamification_household_progress_weeks.cooking_session_count,
              public.gamification_household_progress_weeks.shopping_run_count,
              public.gamification_household_progress_weeks.meal_plan_count,
              public.gamification_household_progress_weeks.inventory_consume_count,
              public.gamification_household_progress_weeks.recipe_contribution_count,
              public.gamification_household_progress_weeks.active_days
            ) is distinct from (
              excluded.cooking_session_count,
              excluded.shopping_run_count,
              excluded.meal_plan_count,
              excluded.inventory_consume_count,
              excluded.recipe_contribution_count,
              excluded.active_days
            )
              then public.gamification_household_progress_weeks.projection_revision + 1
            else public.gamification_household_progress_weeks.projection_revision
          end,
          updated_at = now();
  end loop;
end;
$$;

revoke all on function private.fold_gamification_household_progress(uuid)
  from public, anon, authenticated, service_role;
