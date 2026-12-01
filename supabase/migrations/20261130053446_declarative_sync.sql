SET local check_function_bodies = off;

ALTER TABLE "public"."gamification_achievement_definitions"
  DROP CONSTRAINT "gamification_achievement_definitions_source_types_check";

ALTER TABLE "public"."gamification_household_challenge_definitions"
  DROP CONSTRAINT "gamification_household_challenge_definitions_source_types_check";

ALTER TABLE "public"."gamification_household_evidence"
  DROP CONSTRAINT "gamification_household_evidence_source_type_check";

ALTER TABLE "public"."gamification_household_outcome_events"
  DROP CONSTRAINT "gamification_household_outcome_events_source_type_check";

ALTER TABLE "public"."gamification_private_challenge_definitions"
  DROP CONSTRAINT "gamification_private_challenge_definitions_source_types_check";

ALTER TABLE "public"."gamification_source_definitions"
  DROP CONSTRAINT "gamification_source_definitions_source_type_check";

ALTER TABLE "public"."gamification_xp_rules"
  DROP CONSTRAINT "gamification_xp_rules_source_types_check";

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
    set state = excluded.state;

  update public.gamification_household_outcome_events as event
  set state = 'reversed'
  from public.gamification_source_outcomes as outcome
  where outcome.scope_type = 'household'
    and outcome.scope_id = p_household_id
    and outcome.state = 'reversed'
    and event.household_id = outcome.scope_id
    and event.event_id = outcome.id
    and event.state <> 'reversed';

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

CREATE OR REPLACE FUNCTION private.fold_inventory_waste_from_transaction()
  RETURNS TRIGGER
  LANGUAGE plpgsql
  SECURITY DEFINER
  SET search_path TO ''
  AS $function$
begin
  if new.type = 'waste' or new.reversal_of is not null or new.undone then
    perform private.fold_inventory_waste_sources(new.household_id);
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
declare
  v_timezone text := 'UTC';
  v_timezone_revision bigint := 1;
begin
  if p_household_id is null then
    return query select 0, 0;
    return;
  end if;

  perform pg_catalog.pg_advisory_xact_lock(
    pg_catalog.hashtextextended('gamification:inventory_wasted:' || p_household_id::text, 701)
  );

  select timezone_version.timezone_name, timezone_version.timezone_revision
    into v_timezone, v_timezone_revision
  from public.gamification_household_timezone_versions as timezone_version
  where timezone_version.household_id = p_household_id
  order by timezone_version.effective_at desc, timezone_version.timezone_revision desc
  limit 1;
  v_timezone := coalesce(v_timezone, 'UTC');
  v_timezone_revision := coalesce(v_timezone_revision, 1);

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
    date_trunc('milliseconds', waste.created_at),
    (date_trunc('milliseconds', waste.created_at) at time zone v_timezone)::date,
    v_timezone_revision,
    case when waste.undone or waste.reversal_id is not null then 'reversed' else 'active' end,
    1,
    coalesce(waste.reversal_id, waste.id)
  from (
    select
      transaction.id,
      transaction.household_id,
      transaction.actor,
      transaction.created_at,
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
  on conflict (scope_type, scope_id, source_type, source_completion_id) do update
    set state = excluded.state,
        occurred_at = excluded.occurred_at,
        domain_day = excluded.domain_day,
        timezone_revision = excluded.timezone_revision,
        actor_account_id = excluded.actor_account_id,
        last_operation_id = excluded.last_operation_id,
        source_revision = public.gamification_source_outcomes.source_revision + 1,
        updated_at = now()
    where public.gamification_source_outcomes.state is distinct from excluded.state
       or public.gamification_source_outcomes.occurred_at is distinct from excluded.occurred_at;

  perform private.fold_gamification_household_progress(p_household_id);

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

CREATE OR REPLACE FUNCTION private.normalize_gamification_command (
  p_command jsonb
)
  RETURNS jsonb
  LANGUAGE plpgsql
  IMMUTABLE
  SET search_path TO ''
  AS $function$
declare
  kind text;
  scope_type text;
  scope_id uuid;
  source_type text;
  source_completion_id uuid;
  occurred_at timestamptz;
  domain_day date;
  timezone_revision bigint;
  household_id uuid;
  instance_id uuid;
begin
  if p_command is null or jsonb_typeof(p_command) <> 'object' then
    raise exception using errcode = '22023', message = 'invalid_payload: Command muss ein JSON-Objekt sein';
  end if;
  kind := p_command ->> 'kind';
  if kind is null or length(trim(kind)) = 0 then
    raise exception using errcode = '22023', message = 'invalid_payload: kind fehlt';
  end if;

  if kind in ('personal_participation.enable', 'personal_participation.disable') then
    if not private.gamification_command_has_only(p_command, array['kind']) then
      raise exception using errcode = '22023', message = 'invalid_payload: unbekanntes Participation-Feld';
    end if;
    return jsonb_build_object('kind', kind);
  end if;

  if kind in ('household_participation.enable', 'household_participation.disable') then
    if not private.gamification_command_has_only(p_command, array['kind', 'householdId'])
       or not (p_command ? 'householdId') then
      raise exception using errcode = '22023', message = 'invalid_payload: Household Participation Payload ist ungueltig';
    end if;
    household_id := private.gamification_uuid(p_command ->> 'householdId', 'householdId');
    return jsonb_build_object('kind', kind, 'householdId', household_id::text);
  end if;

  if kind in ('source_outcome.complete', 'source_outcome.reverse', 'source_outcome.restore') then
    if not private.gamification_command_has_only(
      p_command,
      array['kind', 'scopeType', 'scopeId', 'sourceType', 'sourceCompletionId', 'occurredAt', 'domainDay', 'timezoneRevision', 'payload']
    ) then
      raise exception using errcode = '22023', message = 'invalid_payload: unbekanntes Source-Feld';
    end if;
    if not (p_command ? 'scopeType') or not (p_command ? 'scopeId')
       or not (p_command ? 'sourceType') or not (p_command ? 'sourceCompletionId')
       or not (p_command ? 'occurredAt') or not (p_command ? 'domainDay')
       or not (p_command ? 'timezoneRevision') or not (p_command ? 'payload') then
      raise exception using errcode = '22023', message = 'invalid_payload: Source Payload ist unvollstaendig';
    end if;
    scope_type := p_command ->> 'scopeType';
    if scope_type not in ('account', 'household') then
      raise exception using errcode = '22023', message = 'invalid_payload: Scope Type ist ungueltig';
    end if;
    scope_id := private.gamification_uuid(p_command ->> 'scopeId', 'scopeId');
    source_type := p_command ->> 'sourceType';
    if source_type not in (
      'cooking_session_completed',
      'shopping_run_completed',
      'meal_plan_completed',
      'inventory_consumed',
      'inventory_wasted',
      'recipe_contributed',
      'private_meal_log_saved'
    ) then
      raise exception using errcode = '22023', message = 'invalid_payload: Source Type ist ungueltig';
    end if;
    if (source_type = 'private_meal_log_saved' and scope_type <> 'account')
       or (source_type <> 'private_meal_log_saved' and scope_type <> 'household') then
      raise exception using errcode = '22023', message = 'invalid_payload: Source Scope passt nicht zum Source Type';
    end if;
    source_completion_id := private.gamification_uuid(p_command ->> 'sourceCompletionId', 'sourceCompletionId');
    occurred_at := private.gamification_timestamptz(p_command ->> 'occurredAt', 'occurredAt');
    domain_day := private.gamification_date(p_command ->> 'domainDay', 'domainDay');
    timezone_revision := private.gamification_bigint(p_command ->> 'timezoneRevision', 'timezoneRevision');
    if jsonb_typeof(p_command -> 'payload') <> 'object' then
      raise exception using errcode = '22023', message = 'invalid_payload: Source Payload muss ein Objekt sein';
    end if;
    return jsonb_build_object(
      'kind', kind,
      'scopeType', scope_type,
      'scopeId', scope_id::text,
      'sourceType', source_type,
      'sourceCompletionId', source_completion_id::text,
      'occurredAt', to_char(occurred_at at time zone 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"'),
      'domainDay', domain_day::text,
      'timezoneRevision', timezone_revision,
      'payload', p_command -> 'payload'
    );
  end if;

  if kind in (
    'private_challenge.start',
    'private_challenge.leave',
    'private_challenge.reset',
    'household_challenge.activate',
    'household_challenge.cancel',
    'household_challenge.reset'
  ) then
    if not private.gamification_command_has_only(p_command, array['kind', 'instanceId'])
       or not (p_command ? 'instanceId') then
      raise exception using errcode = '22023', message = 'invalid_payload: Challenge Payload ist ungueltig';
    end if;
    instance_id := private.gamification_uuid(p_command ->> 'instanceId', 'instanceId');
    return jsonb_build_object('kind', kind, 'instanceId', instance_id::text);
  end if;

  if kind = 'legacy.import' then
    if not private.gamification_command_has_only(p_command, array['kind', 'payload'])
       or jsonb_typeof(p_command -> 'payload') <> 'object' then
      raise exception using errcode = '22023', message = 'invalid_payload: Legacy Import Payload ist ungueltig';
    end if;
    return jsonb_build_object('kind', kind, 'payload', p_command -> 'payload');
  end if;

  if kind in ('legacy.restart', 'personal_progress.reset') then
    if not private.gamification_command_has_only(p_command, array['kind']) then
      raise exception using errcode = '22023', message = 'invalid_payload: Command darf keine Zusatzfelder enthalten';
    end if;
    return jsonb_build_object('kind', kind);
  end if;

  raise exception using errcode = '22023', message = 'invalid_payload: unbekannter Gamification Command';
end;
$function$;

ALTER TABLE "public"."gamification_achievement_definitions"
  ADD CONSTRAINT "gamification_achievement_definitions_source_types_check"
    CHECK
    (((cardinality(allowed_source_types) > 0) AND (allowed_source_types <@ ARRAY['cooking_session_completed'::text, 'shopping_run_completed'::text, 'meal_plan_completed'::text,
    'inventory_consumed'::text, 'inventory_wasted'::text, 'recipe_contributed'::text, 'private_meal_log_saved'::text])));

ALTER TABLE "public"."gamification_household_challenge_definitions"
  ADD CONSTRAINT "gamification_household_challenge_definitions_source_types_check"
    CHECK
    (((cardinality(allowed_source_types) > 0) AND (allowed_source_types <@ ARRAY['cooking_session_completed'::text, 'shopping_run_completed'::text, 'meal_plan_completed'::text,
    'inventory_consumed'::text, 'inventory_wasted'::text, 'recipe_contributed'::text])));

ALTER TABLE "public"."gamification_household_evidence"
  ADD CONSTRAINT "gamification_household_evidence_source_type_check"
    CHECK
    ((source_type = ANY (ARRAY['cooking_session_completed'::text, 'shopping_run_completed'::text, 'meal_plan_completed'::text, 'inventory_consumed'::text, 'inventory_wasted'::text,
    'recipe_contributed'::text])));

ALTER TABLE "public"."gamification_household_outcome_events"
  ADD CONSTRAINT "gamification_household_outcome_events_source_type_check"
    CHECK
    ((source_type = ANY (ARRAY['cooking_session_completed'::text, 'shopping_run_completed'::text, 'meal_plan_completed'::text, 'inventory_consumed'::text, 'inventory_wasted'::text,
    'recipe_contributed'::text])));

ALTER TABLE "public"."gamification_private_challenge_definitions"
  ADD CONSTRAINT "gamification_private_challenge_definitions_source_types_check"
    CHECK
    (((cardinality(allowed_source_types) > 0) AND (allowed_source_types <@ ARRAY['cooking_session_completed'::text, 'shopping_run_completed'::text, 'meal_plan_completed'::text,
    'inventory_consumed'::text, 'inventory_wasted'::text, 'recipe_contributed'::text, 'private_meal_log_saved'::text])));

ALTER TABLE "public"."gamification_source_definitions"
  ADD CONSTRAINT "gamification_source_definitions_source_type_check"
    CHECK
    ((source_type = ANY (ARRAY['cooking_session_completed'::text, 'shopping_run_completed'::text, 'meal_plan_completed'::text, 'inventory_consumed'::text, 'inventory_wasted'::text,
    'recipe_contributed'::text, 'private_meal_log_saved'::text])));

ALTER TABLE "public"."gamification_xp_rules"
  ADD CONSTRAINT "gamification_xp_rules_source_types_check"
    CHECK
    (((cardinality(allowed_source_types) > 0) AND (allowed_source_types <@ ARRAY['cooking_session_completed'::text, 'shopping_run_completed'::text, 'meal_plan_completed'::text,
    'inventory_consumed'::text, 'inventory_wasted'::text, 'recipe_contributed'::text, 'private_meal_log_saved'::text])));

CREATE TRIGGER transactions_fold_inventory_waste
  AFTER INSERT OR UPDATE OF undone, reversal_of ON public.transactions
  FOR EACH ROW
  EXECUTE FUNCTION private.fold_inventory_waste_from_transaction();

COMMENT ON FUNCTION "private"."fold_inventory_waste_sources"(uuid) IS 'Faltet Waste-Transaktionen eines Haushalts zu inventory_wasted. Reversed zaehlt nicht als aktiv. Kein Client-Grant.';

REVOKE ALL ON FUNCTION "private"."fold_inventory_waste_from_transaction"() FROM PUBLIC;

REVOKE ALL ON FUNCTION "private"."fold_inventory_waste_sources"(uuid) FROM PUBLIC;
