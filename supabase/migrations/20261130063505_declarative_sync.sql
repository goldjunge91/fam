SET local check_function_bodies = off;

CREATE TABLE "private"."inventory_waste_projection_jobs" (
  "household_id" uuid                     NOT NULL,
  "status"       text                     NOT NULL DEFAULT 'pending'::text,
  "attempts"     integer                  NOT NULL DEFAULT 0,
  "last_error"   text,
  "updated_at"   timestamp with time zone NOT NULL DEFAULT now(),
  CONSTRAINT "inventory_waste_projection_jobs_attempts_check" CHECK ((attempts >= 0)),
  CONSTRAINT "inventory_waste_projection_jobs_pkey" PRIMARY KEY (household_id),
  CONSTRAINT "inventory_waste_projection_jobs_status_check" CHECK ((status = ANY (ARRAY['pending'::text, 'completed'::text])))
);

ALTER TABLE "private"."inventory_waste_projection_jobs"
  ENABLE ROW LEVEL SECURITY;

CREATE OR REPLACE FUNCTION private.fold_gamification_household_progress (
  p_household_id uuid
)
  RETURNS void
  LANGUAGE plpgsql
  SECURITY DEFINER
  SET search_path TO ''
  AS $function$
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
$function$;

CREATE OR REPLACE FUNCTION private.fold_inventory_waste_from_timezone()
  RETURNS TRIGGER
  LANGUAGE plpgsql
  SECURITY DEFINER
  SET search_path TO ''
  AS $function$
begin
  perform private.project_inventory_waste_sources(new.household_id);
  return null;
end;
$function$;

CREATE OR REPLACE FUNCTION private.fold_inventory_waste_from_transaction()
  RETURNS TRIGGER
  LANGUAGE plpgsql
  SECURITY DEFINER
  SET search_path TO ''
  AS $function$
declare
  v_fold boolean;
begin
  v_fold := new.type = 'waste';
  if not v_fold and new.reversal_of is not null then
    select exists (
      select 1
      from public.transactions as original
      where original.id = new.reversal_of
        and original.household_id = new.household_id
        and original.type = 'waste'
    )
    into v_fold;
  end if;

  if v_fold then
    perform private.project_inventory_waste_sources(new.household_id);
  end if;
  return null;
end;
$function$;

CREATE OR REPLACE FUNCTION private.fold_inventory_waste_sources (
  p_household_id uuid
)
  RETURNS TABLE (
    active_count   integer,
    reversed_count integer
  )
  LANGUAGE plpgsql
  SECURITY DEFINER
  SET search_path TO ''
  AS $function$
begin
  if p_household_id is null then
    return query select 0, 0;
    return;
  end if;

  perform pg_catalog.pg_advisory_xact_lock(
    pg_catalog.hashtextextended('gamification:inventory_wasted:' || p_household_id::text, 701)
  );

  insert into public.gamification_source_outcomes (
    scope_type,
    scope_id,
    actor_account_id,
    source_type,
    source_definition_version,
    source_completion_id,
    occurred_at,
    domain_day,
    timezone_revision,
    state,
    source_revision,
    last_operation_id
  )
  select
    'household',
    waste.household_id,
    waste.actor,
    'inventory_wasted',
    1,
    waste.id,
    waste.occurred_at,
    (waste.occurred_at at time zone timezone_version.timezone_name)::date,
    timezone_version.timezone_revision,
    case when waste.undone or waste.reversal_id is not null then 'reversed' else 'active' end,
    1,
    coalesce(waste.reversal_id, waste.id)
  from (
    select
      transaction.id,
      transaction.household_id,
      transaction.actor,
      date_trunc('milliseconds', transaction.created_at) as occurred_at,
      transaction.undone,
      (
        select reversal.id
        from public.transactions as reversal
        where reversal.household_id = transaction.household_id
          and reversal.reversal_of = transaction.id
        order by reversal.created_at, reversal.id
        limit 1
      ) as reversal_id
    from public.transactions as transaction
    where transaction.household_id = p_household_id
      and transaction.type = 'waste'
      and transaction.reason in ('expired', 'spoiled', 'other')
  ) as waste
  join lateral (
    select
      version.timezone_name,
      version.timezone_revision
    from public.gamification_household_timezone_versions as version
    where version.household_id = waste.household_id
      and version.effective_at <= waste.occurred_at
    order by version.effective_at desc, version.timezone_revision desc
    limit 1
  ) as timezone_version on true
  on conflict (scope_type, scope_id, source_type, source_completion_id) do update
    set state = excluded.state,
        occurred_at = excluded.occurred_at,
        domain_day = excluded.domain_day,
        timezone_revision = excluded.timezone_revision,
        actor_account_id = excluded.actor_account_id,
        last_operation_id = excluded.last_operation_id,
        source_revision = public.gamification_source_outcomes.source_revision + 1,
        updated_at = pg_catalog.now()
    where public.gamification_source_outcomes.state is distinct from excluded.state
       or public.gamification_source_outcomes.occurred_at is distinct from excluded.occurred_at
       or public.gamification_source_outcomes.domain_day is distinct from excluded.domain_day
       or public.gamification_source_outcomes.timezone_revision is distinct from excluded.timezone_revision;

  if exists (
    select 1
    from public.gamification_source_outcomes as outcome
    where outcome.scope_type = 'household'
      and outcome.scope_id = p_household_id
      and outcome.source_type = 'inventory_wasted'
  ) then
    perform private.fold_gamification_household_progress(p_household_id);
  end if;

  return query
  select
    count(*) filter (where outcome.state = 'active')::integer,
    count(*) filter (where outcome.state = 'reversed')::integer
  from public.gamification_source_outcomes as outcome
  where outcome.scope_type = 'household'
    and outcome.scope_id = p_household_id
    and outcome.source_type = 'inventory_wasted';
end;
$function$;

CREATE OR REPLACE FUNCTION private.project_inventory_waste_sources (
  p_household_id uuid
)
  RETURNS void
  LANGUAGE plpgsql
  SECURITY DEFINER
  SET search_path TO ''
  AS $function$
declare
  v_error text;
begin
  if p_household_id is null then
    return;
  end if;

  begin
    perform private.fold_inventory_waste_sources(p_household_id);
    update private.inventory_waste_projection_jobs as job
    set status = 'completed',
        last_error = null,
        updated_at = pg_catalog.now()
    where job.household_id = p_household_id
      and job.status is distinct from 'completed';
  exception when others then
    v_error := sqlerrm;
    insert into private.inventory_waste_projection_jobs (
      household_id, status, attempts, last_error
    ) values (p_household_id, 'pending', 1, v_error)
    on conflict (household_id) do update
      set status = 'pending',
          attempts = private.inventory_waste_projection_jobs.attempts + 1,
          last_error = excluded.last_error,
          updated_at = pg_catalog.now();
  end;
end;
$function$;

ALTER TABLE "private"."inventory_waste_projection_jobs"
  ADD CONSTRAINT "inventory_waste_projection_jobs_household_id_fkey" FOREIGN KEY (household_id) REFERENCES public.households(id) ON DELETE CASCADE;

CREATE TRIGGER gamification_household_timezone_fold_inventory_waste
  AFTER INSERT ON public.gamification_household_timezone_versions
  FOR EACH ROW
  EXECUTE FUNCTION private.fold_inventory_waste_from_timezone();

CREATE POLICY "inventory_waste_projection_jobs_deny" ON "private"."inventory_waste_projection_jobs"
  FOR ALL
  TO PUBLIC
  USING (false)
  WITH CHECK (false);

COMMENT ON FUNCTION "private"."fold_inventory_waste_sources"(uuid) IS 'Faltet Waste-Transaktionen eines Haushalts zu inventory_wasted. Die Zeitzonenversion gilt nur, wenn effective_at <= occurred_at. Reversed zaehlt nicht als aktiv. Kein Client-Grant.';

REVOKE ALL ON FUNCTION "private"."fold_inventory_waste_from_timezone"() FROM PUBLIC;

REVOKE ALL ON FUNCTION "private"."project_inventory_waste_sources"(uuid) FROM PUBLIC;
