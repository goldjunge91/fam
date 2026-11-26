SET local check_function_bodies = off;

DROP TRIGGER "gamification_household_evidence_append_only" ON "public"."gamification_household_evidence";

DROP TRIGGER "gamification_private_evidence_append_only" ON "public"."gamification_private_evidence";

ALTER TABLE "public"."gamification_command_results"
  DROP CONSTRAINT "gamification_command_results_result_code_check";

ALTER TABLE "public"."gamification_command_results"
  ADD COLUMN "normalized_command" jsonb NOT NULL DEFAULT '{}'::jsonb;

ALTER TABLE "public"."gamification_household_evidence"
  ADD COLUMN "timezone_revision" bigint NOT NULL DEFAULT 1;

ALTER TABLE "public"."gamification_private_evidence"
  ADD COLUMN "timezone_revision" bigint NOT NULL DEFAULT 1;

ALTER TABLE "public"."gamification_source_operations"
  ADD COLUMN "logical_source_key" text GENERATED ALWAYS AS
    (((((((scope_type || ':'::text) || (scope_id)::text) || ':'::text) || source_type) || ':'::text) || (source_completion_id)::text)) STORED;

CREATE OR REPLACE FUNCTION private.apply_gamification_participation_command (
  p_actor_account_id uuid,
  p_operation_id     uuid,
  p_command          jsonb
)
  RETURNS jsonb
  LANGUAGE plpgsql
  SECURITY DEFINER
  SET search_path TO ''
  AS $function$
declare
  kind text := p_command ->> 'kind';
  participation_state text := case when kind like '%.enable' then 'enabled' else 'disabled' end;
  effective_at timestamptz := clock_timestamp();
  participation_revision bigint;
  timezone_revision bigint;
  household_id uuid;
  previous_state text;
  previous_revision bigint;
  response jsonb;
begin
  if kind like 'household_participation.%' then
    household_id := private.gamification_uuid(p_command ->> 'householdId', 'householdId');
    if not exists (
      select 1
      from public.household_members
      where household_members.household_id = apply_gamification_participation_command.household_id
        and household_members.user_id = p_actor_account_id
    ) then
      raise exception using errcode = '42501', message = 'gamification_membership_required';
    end if;

    insert into public.gamification_household_participation (
      owner_account_id,
      household_id,
      state,
      participation_revision,
      effective_at
    ) values (
      p_actor_account_id,
      household_id,
      'disabled',
      0,
      effective_at
    ) on conflict (owner_account_id, household_id) do nothing;

    select state, participation_revision
      into previous_state, previous_revision
    from public.gamification_household_participation
    where owner_account_id = p_actor_account_id
      and gamification_household_participation.household_id = apply_gamification_participation_command.household_id
    for update;

    if previous_state = participation_state then
      response := jsonb_build_object(
        'kind', kind,
        'state', previous_state,
        'revision', previous_revision,
        'operationId', p_operation_id::text,
        'effectiveAt', effective_at
      );
      return jsonb_build_object('resultCode', 'noop', 'response', response);
    end if;

    if participation_state = 'enabled' then
      select timezone_revision
        into timezone_revision
      from public.gamification_household_timezone_versions
      where gamification_household_timezone_versions.household_id = apply_gamification_participation_command.household_id
        and effective_at <= apply_gamification_participation_command.effective_at
      order by effective_at desc, timezone_revision desc
      limit 1;
      if timezone_revision is null then
        raise exception using errcode = '22023', message = 'gamification_household_timezone_required';
      end if;
    end if;

    participation_revision := previous_revision + 1;
    update public.gamification_household_participation
    set state = participation_state,
        participation_revision = participation_revision,
        last_operation_id = p_operation_id,
        effective_at = effective_at
    where owner_account_id = p_actor_account_id
      and household_id = apply_gamification_participation_command.household_id;

    if participation_state = 'enabled' then
      insert into public.gamification_household_intervals (
        owner_account_id,
        household_id,
        start_revision,
        started_at,
        timezone_revision
      ) values (
        p_actor_account_id,
        household_id,
        participation_revision,
        effective_at,
        timezone_revision
      );
    else
      update public.gamification_household_intervals
      set ended_at = effective_at
      where owner_account_id = p_actor_account_id
        and gamification_household_intervals.household_id = apply_gamification_participation_command.household_id
        and ended_at is null;
    end if;

    response := jsonb_build_object(
      'kind', kind,
      'state', participation_state,
      'revision', participation_revision,
      'operationId', p_operation_id::text,
      'effectiveAt', effective_at
    );
    return jsonb_build_object('resultCode', 'accepted', 'response', response);
  end if;

  insert into public.gamification_personal_participation (
    owner_account_id,
    state,
    participation_revision,
    effective_at
  ) values (
    p_actor_account_id,
    'disabled',
    0,
    effective_at
  ) on conflict (owner_account_id) do nothing;

  select state, participation_revision
    into previous_state, previous_revision
  from public.gamification_personal_participation
  where owner_account_id = p_actor_account_id
  for update;

  if previous_state = participation_state then
    response := jsonb_build_object(
      'kind', kind,
      'state', previous_state,
      'revision', previous_revision,
      'operationId', p_operation_id::text,
      'effectiveAt', effective_at
    );
    return jsonb_build_object('resultCode', 'noop', 'response', response);
  end if;

  if participation_state = 'enabled' then
    select timezone_revision
      into timezone_revision
    from public.gamification_account_timezone_versions
    where owner_account_id = p_actor_account_id
      and effective_at <= apply_gamification_participation_command.effective_at
    order by effective_at desc, timezone_revision desc
    limit 1;
    if timezone_revision is null then
      raise exception using errcode = '22023', message = 'gamification_account_timezone_required';
    end if;
  end if;

  participation_revision := previous_revision + 1;
  update public.gamification_personal_participation
  set state = participation_state,
      participation_revision = participation_revision,
      last_operation_id = p_operation_id,
      effective_at = effective_at
  where owner_account_id = p_actor_account_id;

  if participation_state = 'enabled' then
    insert into public.gamification_personal_intervals (
      owner_account_id,
      start_revision,
      started_at,
      timezone_revision
    ) values (
      p_actor_account_id,
      participation_revision,
      effective_at,
      timezone_revision
    );
  else
    update public.gamification_personal_intervals
    set ended_at = effective_at
    where owner_account_id = p_actor_account_id
      and ended_at is null;
  end if;

  response := jsonb_build_object(
    'kind', kind,
    'state', participation_state,
    'revision', participation_revision,
    'operationId', p_operation_id::text,
    'effectiveAt', effective_at
  );
  return jsonb_build_object('resultCode', 'accepted', 'response', response);
end;
$function$;

CREATE OR REPLACE FUNCTION private.apply_gamification_source_command (
  p_actor_account_id uuid,
  p_operation_id     uuid,
  p_command          jsonb,
  p_payload_digest   text
)
  RETURNS jsonb
  LANGUAGE plpgsql
  SECURITY DEFINER
  SET search_path TO ''
  AS $function$
declare
  scope_type text := p_command ->> 'scopeType';
  scope_id uuid := private.gamification_uuid(p_command ->> 'scopeId', 'scopeId');
  source_type text := p_command ->> 'sourceType';
  source_completion_id uuid := private.gamification_uuid(p_command ->> 'sourceCompletionId', 'sourceCompletionId');
  action text := split_part(p_command ->> 'kind', '.', 2);
  occurred_at timestamptz := private.gamification_timestamptz(p_command ->> 'occurredAt', 'occurredAt');
  domain_day date := private.gamification_date(p_command ->> 'domainDay', 'domainDay');
  timezone_revision bigint := private.gamification_bigint(p_command ->> 'timezoneRevision', 'timezoneRevision');
  timezone_name text;
  expected_domain_day date;
  evidence_id uuid;
  evidence_actor uuid;
  evidence_source_type text;
  evidence_completion_id uuid;
  evidence_action text;
  evidence_occurred_at timestamptz;
  evidence_domain_day date;
  evidence_payload jsonb;
  evidence_projection_state text;
  outcome_id uuid;
  previous_state text;
  previous_revision bigint;
  source_revision bigint;
  result_state text;
  projection_error text;
  response jsonb;
begin
  if scope_type = 'account' and scope_id <> p_actor_account_id then
    raise exception using errcode = '42501', message = 'gamification_scope_forbidden';
  end if;

  if scope_type = 'household' then
    if not exists (
      select 1 from public.household_members
      where household_id = scope_id and user_id = p_actor_account_id
    ) then
      raise exception using errcode = '42501', message = 'gamification_membership_required';
    end if;
    if not exists (
      select 1 from public.gamification_household_participation
      where owner_account_id = p_actor_account_id
        and household_id = scope_id
        and state = 'enabled'
        and effective_at <= occurred_at
    ) then
      raise exception using errcode = '42501', message = 'gamification_participation_required';
    end if;
    select timezone_name
      into timezone_name
    from public.gamification_household_timezone_versions
    where household_id = scope_id
      and timezone_revision = apply_gamification_source_command.timezone_revision
      and effective_at <= occurred_at;
    select id, actor_account_id, source_type, source_completion_id, action,
           occurred_at, domain_day, payload, projection_state
      into evidence_id, evidence_actor, evidence_source_type,
           evidence_completion_id, evidence_action, evidence_occurred_at,
           evidence_domain_day, evidence_payload, evidence_projection_state
    from public.gamification_household_evidence
    where household_id = scope_id
      and operation_id = p_operation_id
    for update;
  else
    if not exists (
      select 1 from public.gamification_personal_participation
      where owner_account_id = p_actor_account_id
        and state = 'enabled'
        and effective_at <= occurred_at
    ) then
      raise exception using errcode = '42501', message = 'gamification_participation_required';
    end if;
    select timezone_name
      into timezone_name
    from public.gamification_account_timezone_versions
    where owner_account_id = scope_id
      and timezone_revision = apply_gamification_source_command.timezone_revision
      and effective_at <= occurred_at;
    select id, owner_account_id, source_type, source_completion_id, action,
           occurred_at, domain_day, payload, projection_state
      into evidence_id, evidence_actor, evidence_source_type,
           evidence_completion_id, evidence_action, evidence_occurred_at,
           evidence_domain_day, evidence_payload, evidence_projection_state
    from public.gamification_private_evidence
    where owner_account_id = scope_id
      and operation_id = p_operation_id
    for update;
  end if;

  if timezone_name is null then
    raise exception using errcode = '22023', message = 'gamification_timezone_revision_missing';
  end if;
  expected_domain_day := (occurred_at at time zone timezone_name)::date;
  if expected_domain_day <> domain_day then
    raise exception using errcode = '22023', message = 'gamification_domain_day_mismatch';
  end if;
  if evidence_id is null then
    raise exception using errcode = '22023', message = 'gamification_evidence_required';
  end if;
  if evidence_actor is not null and evidence_actor <> p_actor_account_id then
    raise exception using errcode = '42501', message = 'gamification_evidence_owner_forbidden';
  end if;
  if evidence_source_type <> source_type
     or evidence_completion_id <> source_completion_id
     or evidence_action <> action
     or evidence_occurred_at <> occurred_at
     or evidence_domain_day <> domain_day
     or evidence_payload is distinct from p_command -> 'payload' then
    raise exception using errcode = '22023', message = 'gamification_evidence_mismatch';
  end if;

  select id, state, source_revision
    into outcome_id, previous_state, previous_revision
  from public.gamification_source_outcomes
  where scope_type = apply_gamification_source_command.scope_type
    and scope_id = apply_gamification_source_command.scope_id
    and source_type = apply_gamification_source_command.source_type
    and source_completion_id = apply_gamification_source_command.source_completion_id
  for update;

  if action = 'complete' then
    if outcome_id is not null then
      raise exception using errcode = '22023', message = 'gamification_invalid_source_transition';
    end if;
    result_state := 'active';
  elsif action = 'reverse' then
    if outcome_id is null or previous_state <> 'active' then
      raise exception using errcode = '22023', message = 'gamification_invalid_source_transition';
    end if;
    result_state := 'reversed';
  elsif action = 'restore' then
    if outcome_id is null or previous_state <> 'reversed' then
      raise exception using errcode = '22023', message = 'gamification_invalid_source_transition';
    end if;
    result_state := 'active';
  else
    raise exception using errcode = '22023', message = 'gamification_invalid_source_action';
  end if;
  source_revision := coalesce(previous_revision, 0) + 1;

  -- This nested block is the projection savepoint. A fold failure is retained
  -- as recoverable Evidence and a Projection Job without losing Source success.
  begin
    if outcome_id is null then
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
        last_operation_id,
        evidence_id
      ) values (
        scope_type,
        scope_id,
        p_actor_account_id,
        source_type,
        1,
        source_completion_id,
        occurred_at,
        domain_day,
        timezone_revision,
        result_state,
        source_revision,
        p_operation_id,
        evidence_id
      );
    else
      update public.gamification_source_outcomes
      set state = result_state,
          occurred_at = occurred_at,
          domain_day = domain_day,
          timezone_revision = timezone_revision,
          source_revision = source_revision,
          last_operation_id = p_operation_id,
          evidence_id = evidence_id,
          actor_account_id = p_actor_account_id
      where id = outcome_id;
    end if;

    insert into public.gamification_source_operations (
      actor_account_id,
      operation_id,
      scope_type,
      scope_id,
      source_type,
      source_definition_version,
      source_completion_id,
      action,
      occurred_at,
      domain_day,
      payload_digest,
      source_revision,
      result_state
    ) values (
      p_actor_account_id,
      p_operation_id,
      scope_type,
      scope_id,
      source_type,
      1,
      source_completion_id,
      action,
      occurred_at,
      domain_day,
      p_payload_digest,
      source_revision,
      result_state
    );

    if scope_type = 'household' then
      update public.gamification_household_evidence
      set projection_state = 'projection_confirmed', source_revision = source_revision
      where id = evidence_id;
      insert into public.gamification_projection_jobs (household_evidence_id, status, attempts)
      values (evidence_id, 'completed', 1)
      on conflict (household_evidence_id) do update
        set status = 'completed', attempts = greatest(public.gamification_projection_jobs.attempts, 1),
            updated_at = now();
    else
      update public.gamification_private_evidence
      set projection_state = 'projection_confirmed', source_revision = source_revision
      where id = evidence_id;
      insert into public.gamification_projection_jobs (private_evidence_id, status, attempts)
      values (evidence_id, 'completed', 1)
      on conflict (private_evidence_id) do update
        set status = 'completed', attempts = greatest(public.gamification_projection_jobs.attempts, 1),
            updated_at = now();
    end if;

    response := jsonb_build_object(
      'logicalSourceKey', scope_type || ':' || scope_id::text || ':' || source_type || ':' || source_completion_id::text,
      'sourceRevision', source_revision,
      'state', result_state,
      'projectionState', 'projection_confirmed'
    );
    return jsonb_build_object('resultCode', 'accepted', 'response', response);
  exception when others then
    projection_error := sqlerrm;
    if evidence_projection_state is distinct from 'projection_pending' then
      if scope_type = 'household' then
        update public.gamification_household_evidence
        set projection_state = 'projection_pending'
        where id = evidence_id;
        insert into public.gamification_projection_jobs (household_evidence_id, status, attempts, last_error)
        values (evidence_id, 'pending', 1, projection_error)
        on conflict (household_evidence_id) do update
          set status = 'pending', attempts = public.gamification_projection_jobs.attempts + 1,
              last_error = excluded.last_error, updated_at = now();
      else
        update public.gamification_private_evidence
        set projection_state = 'projection_pending'
        where id = evidence_id;
        insert into public.gamification_projection_jobs (private_evidence_id, status, attempts, last_error)
        values (evidence_id, 'pending', 1, projection_error)
        on conflict (private_evidence_id) do update
          set status = 'pending', attempts = public.gamification_projection_jobs.attempts + 1,
              last_error = excluded.last_error, updated_at = now();
      end if;
    end if;
    response := jsonb_build_object(
      'logicalSourceKey', scope_type || ':' || scope_id::text || ':' || source_type || ':' || source_completion_id::text,
      'projectionState', 'projection_pending',
      'reason', projection_error
    );
    return jsonb_build_object('resultCode', 'projection_pending', 'response', response);
  end;
end;
$function$;

CREATE OR REPLACE FUNCTION private.gamification_bigint (
  p_value text,
  p_field text
)
  RETURNS bigint
  LANGUAGE plpgsql
  IMMUTABLE
  SET search_path TO ''
  AS $function$
declare
  result bigint;
begin
  if p_value is null or length(trim(p_value)) = 0 then
    raise exception using errcode = '22023', message = 'invalid_payload: ' || p_field || ' fehlt';
  end if;
  result := p_value::bigint;
  if result < 1 then
    raise exception using errcode = '22023', message = 'invalid_payload: ' || p_field || ' muss positiv sein';
  end if;
  return result;
exception
  when invalid_text_representation or numeric_value_out_of_range then
    raise exception using errcode = '22023', message = 'invalid_payload: ' || p_field || ' ist ungueltig';
end;
$function$;

CREATE OR REPLACE FUNCTION private.gamification_command_has_only (
  p_command jsonb,
  p_allowed text[]
)
  RETURNS boolean
  LANGUAGE sql
  IMMUTABLE
  SET search_path TO 'pg_catalog'
  AS $function$
  select not exists (
    select 1
    from jsonb_object_keys(p_command) as key
    where key <> all (p_allowed)
  );
$function$;

CREATE OR REPLACE FUNCTION private.gamification_date (
  p_value text,
  p_field text
)
  RETURNS date
  LANGUAGE plpgsql
  IMMUTABLE
  SET search_path TO ''
  AS $function$
begin
  if p_value is null or length(trim(p_value)) = 0 then
    raise exception using errcode = '22023', message = 'invalid_payload: ' || p_field || ' fehlt';
  end if;
  return p_value::date;
exception
  when invalid_text_representation then
    raise exception using errcode = '22023', message = 'invalid_payload: ' || p_field || ' ist ungueltig';
end;
$function$;

CREATE OR REPLACE FUNCTION private.gamification_payload_digest (
  p_command jsonb
)
  RETURNS text
  LANGUAGE sql
  IMMUTABLE
  SET search_path TO ''
  AS $function$
  select 'sha256:' || encode(extensions.digest(convert_to(p_command::text, 'UTF8'), 'sha256'), 'hex');
$function$;

CREATE OR REPLACE FUNCTION private.gamification_timestamptz (
  p_value text,
  p_field text
)
  RETURNS timestamp WITH time zone
  LANGUAGE plpgsql
  STABLE
  SET search_path TO ''
  AS $function$
begin
  if p_value is null or length(trim(p_value)) = 0 then
    raise exception using errcode = '22023', message = 'invalid_payload: ' || p_field || ' fehlt';
  end if;
  return p_value::timestamptz;
exception
  when invalid_text_representation then
    raise exception using errcode = '22023', message = 'invalid_payload: ' || p_field || ' ist ungueltig';
end;
$function$;

CREATE OR REPLACE FUNCTION private.gamification_uuid (
  p_value text,
  p_field text
)
  RETURNS uuid
  LANGUAGE plpgsql
  IMMUTABLE
  SET search_path TO ''
  AS $function$
begin
  if p_value is null or length(trim(p_value)) = 0 then
    raise exception using errcode = '22023', message = 'invalid_payload: ' || p_field || ' fehlt';
  end if;
  return p_value::uuid;
exception
  when invalid_text_representation then
    raise exception using errcode = '22023', message = 'invalid_payload: ' || p_field || ' ist keine UUID';
end;
$function$;

CREATE OR REPLACE FUNCTION private.guard_gamification_evidence_revision()
  RETURNS TRIGGER
  LANGUAGE plpgsql
  SECURITY DEFINER
  SET search_path TO ''
  AS $function$
begin
  if row(
    new.id,
    new.household_id,
    new.owner_account_id,
    new.source_type,
    new.source_definition_version,
    new.source_completion_id,
    new.operation_id,
    new.action,
    new.occurred_at,
    new.domain_day,
    new.payload,
    new.created_at,
    new.sync_revision
  ) is distinct from row(
    old.id,
    old.household_id,
    old.owner_account_id,
    old.source_type,
    old.source_definition_version,
    old.source_completion_id,
    old.operation_id,
    old.action,
    old.occurred_at,
    old.domain_day,
    old.payload,
    old.created_at,
    old.sync_revision
  ) then
    raise exception using
      errcode = '55000',
      message = 'Gamification Evidence ist append-only';
  end if;

  if new.projection_state is distinct from old.projection_state
     and new.projection_state not in ('projection_pending', 'projection_confirmed', 'projection_failed') then
    raise exception using
      errcode = '23514',
      message = 'Ungueltiger Projection State';
  end if;

  if new.source_revision is not null
     and (new.source_revision <= 0 or (old.source_revision is not null and new.source_revision < old.source_revision)) then
    raise exception using
      errcode = '23514',
      message = 'Source Revision muss steigen';
  end if;

  return new;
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

CREATE OR REPLACE FUNCTION public.apply_gamification_command (
  p_operation_id uuid,
  p_command      jsonb
)
  RETURNS jsonb
  LANGUAGE plpgsql
  SECURITY DEFINER
  SET search_path TO ''
  AS $function$
declare
  actor_account_id uuid := (select auth.uid());
  normalized_command jsonb;
  payload_digest text;
  kind text;
  lock_key text;
  stored_digest text;
  stored_result_code text;
  stored_response jsonb;
  result jsonb;
  result_code text;
  response jsonb;
begin
  if actor_account_id is null then
    raise exception using errcode = '42501', message = 'gamification_auth_required';
  end if;
  if p_operation_id is null then
    raise exception using errcode = '22023', message = 'invalid_payload: operation_id fehlt';
  end if;

  normalized_command := private.normalize_gamification_command(p_command);
  payload_digest := private.gamification_payload_digest(normalized_command);
  kind := normalized_command ->> 'kind';
  lock_key := case
    when kind like 'personal_participation.%'
      then 'gamification:participation:personal:' || actor_account_id::text
    when kind like 'household_participation.%'
      then 'gamification:participation:household:' || actor_account_id::text || ':' || (normalized_command ->> 'householdId')
    when kind like 'source_outcome.%'
      then 'gamification:source:' || (normalized_command ->> 'scopeType') || ':' || (normalized_command ->> 'scopeId')
        || ':' || (normalized_command ->> 'sourceType') || ':' || (normalized_command ->> 'sourceCompletionId')
    else 'gamification:command:' || actor_account_id::text || ':' || kind
  end;
  perform pg_advisory_xact_lock(pg_catalog.hashtextextended(lock_key, 701));

  select payload_digest, result_code, result_payload
    into stored_digest, stored_result_code, stored_response
  from public.gamification_command_results
  where actor_account_id = actor_account_id
    and operation_id = p_operation_id
  for update;
  if found then
    if stored_digest <> payload_digest then
      raise exception using errcode = '23505', message = 'operation_payload_mismatch';
    end if;
    return jsonb_build_object(
      'operationId', p_operation_id::text,
      'payloadDigest', stored_digest,
      'resultCode', stored_result_code,
      'response', stored_response
    );
  end if;

  if kind like 'personal_participation.%' or kind like 'household_participation.%' then
    result := private.apply_gamification_participation_command(
      actor_account_id,
      p_operation_id,
      normalized_command
    );
  elsif kind like 'source_outcome.%' then
    result := private.apply_gamification_source_command(
      actor_account_id,
      p_operation_id,
      normalized_command,
      payload_digest
    );
  else
    raise exception using errcode = '0A000', message = 'gamification_command_handler_not_registered';
  end if;

  result_code := result ->> 'resultCode';
  response := result -> 'response';
  insert into public.gamification_command_results (
    actor_account_id,
    operation_id,
    command_kind,
    payload_digest,
    normalized_command,
    result_payload,
    result_code
  ) values (
    actor_account_id,
    p_operation_id,
    kind,
    payload_digest,
    normalized_command,
    response,
    result_code
  );

  return jsonb_build_object(
    'operationId', p_operation_id::text,
    'payloadDigest', payload_digest,
    'resultCode', result_code,
    'response', response
  );
end;
$function$;

REVOKE ALL ON FUNCTION "public"."apply_gamification_command"(uuid, jsonb) FROM PUBLIC, "anon";

CREATE OR REPLACE FUNCTION public.reconcile_gamification_projection (
  p_evidence_id uuid
)
  RETURNS jsonb
  LANGUAGE plpgsql
  SECURITY DEFINER
  SET search_path TO ''
  AS $function$
declare
  evidence_scope text;
  actor_account_id uuid;
  operation_id uuid;
  source_type text;
  source_completion_id uuid;
  action text;
  occurred_at timestamptz;
  domain_day date;
  timezone_revision bigint;
  payload jsonb;
  projection_state text;
  command jsonb;
  result jsonb;
begin
  if (select auth.uid()) is null then
    raise exception using errcode = '42501', message = 'gamification_auth_required';
  end if;
  select case when household_id is null then 'account' else 'household' end,
         coalesce(household_id, owner_account_id),
         coalesce(actor_account_id, owner_account_id),
         operation_id, source_type, source_completion_id, action,
         occurred_at, domain_day, source_revision, payload, projection_state
    into evidence_scope, actor_account_id, actor_account_id, operation_id,
         source_type, source_completion_id, action, occurred_at, domain_day,
         timezone_revision, payload, projection_state
  from public.gamification_source_evidence_v
  where id = p_evidence_id;
  if projection_state is null then
    raise exception using errcode = '02000', message = 'gamification_evidence_not_found';
  end if;
  if projection_state <> 'projection_pending' then
    return jsonb_build_object('projectionState', projection_state);
  end if;
  command := jsonb_build_object(
    'kind', 'source_outcome.' || action,
    'scopeType', evidence_scope,
    'scopeId', (select scope_id from public.gamification_source_evidence_v where id = p_evidence_id),
    'sourceType', source_type,
    'sourceCompletionId', source_completion_id,
    'occurredAt', occurred_at,
    'domainDay', domain_day,
    'timezoneRevision', timezone_revision,
    'payload', payload
  );
  result := private.apply_gamification_source_command(
    actor_account_id,
    operation_id,
    private.normalize_gamification_command(command),
    private.gamification_payload_digest(private.normalize_gamification_command(command))
  );
  return result -> 'response';
end;
$function$;

REVOKE ALL ON FUNCTION "public"."reconcile_gamification_projection"(uuid) FROM PUBLIC, "anon", "authenticated";

CREATE OR REPLACE FUNCTION public.set_gamification_timezone (
  p_scope_type    text,
  p_scope_id      uuid,
  p_timezone_name text
)
  RETURNS jsonb
  LANGUAGE plpgsql
  SECURITY DEFINER
  SET search_path TO ''
  AS $function$
declare
  actor_account_id uuid := (select auth.uid());
  effective_at timestamptz := clock_timestamp();
  timezone_revision bigint;
  lock_key text;
begin
  if actor_account_id is null then
    raise exception using errcode = '42501', message = 'gamification_auth_required';
  end if;
  if p_scope_type not in ('account', 'household') then
    raise exception using errcode = '22023', message = 'gamification_timezone_scope_invalid';
  end if;
  if not private.is_valid_iana_timezone(p_timezone_name) then
    raise exception using errcode = '22023', message = 'gamification_timezone_invalid';
  end if;

  if p_scope_type = 'account' then
    if p_scope_id <> actor_account_id then
      raise exception using errcode = '42501', message = 'gamification_scope_forbidden';
    end if;
    lock_key := 'gamification:timezone:account:' || p_scope_id::text;
    perform pg_advisory_xact_lock(pg_catalog.hashtextextended(lock_key, 701));
    select coalesce(max(timezone_revision), 0) + 1
      into timezone_revision
    from public.gamification_account_timezone_versions
    where owner_account_id = p_scope_id;
    insert into public.gamification_account_timezone_versions (
      owner_account_id,
      timezone_name,
      effective_at,
      timezone_revision
    ) values (p_scope_id, p_timezone_name, effective_at, timezone_revision);
  else
    if not private.is_household_admin(p_scope_id) then
      raise exception using errcode = '42501', message = 'gamification_household_admin_required';
    end if;
    lock_key := 'gamification:timezone:household:' || p_scope_id::text;
    perform pg_advisory_xact_lock(pg_catalog.hashtextextended(lock_key, 701));
    select coalesce(max(timezone_revision), 0) + 1
      into timezone_revision
    from public.gamification_household_timezone_versions
    where household_id = p_scope_id;
    insert into public.gamification_household_timezone_versions (
      household_id,
      timezone_name,
      effective_at,
      timezone_revision
    ) values (p_scope_id, p_timezone_name, effective_at, timezone_revision);
  end if;

  return jsonb_build_object(
    'scopeType', p_scope_type,
    'scopeId', p_scope_id::text,
    'timezoneName', p_timezone_name,
    'effectiveAt', effective_at,
    'revision', timezone_revision
  );
end;
$function$;

REVOKE ALL ON FUNCTION "public"."set_gamification_timezone"(text, uuid, text) FROM PUBLIC, "anon";

ALTER TABLE "public"."gamification_command_results"
  ADD CONSTRAINT "gamification_command_results_result_code_check" CHECK ((result_code = ANY (ARRAY['accepted'::text, 'rejected'::text, 'noop'::text, 'projection_pending'::text])));

ALTER TABLE "public"."gamification_household_evidence"
  ADD CONSTRAINT "gamification_household_evidence_timezone_revision_check" CHECK ((timezone_revision > 0));

ALTER TABLE "public"."gamification_private_evidence"
  ADD CONSTRAINT "gamification_private_evidence_timezone_revision_check" CHECK ((timezone_revision > 0));

CREATE INDEX gamification_account_timezone_effective_idx ON public.gamification_account_timezone_versions USING btree (owner_account_id, effective_at DESC);

CREATE INDEX gamification_household_intervals_active_idx ON public.gamification_household_intervals USING btree (owner_account_id, household_id, started_at)
  WHERE (ended_at IS NULL);

CREATE INDEX gamification_household_participation_revision_idx ON public.gamification_household_participation USING btree (owner_account_id, household_id, participation_revision);

CREATE INDEX gamification_household_timezone_effective_idx ON public.gamification_household_timezone_versions USING btree (household_id, effective_at DESC);

CREATE INDEX gamification_personal_intervals_active_idx ON public.gamification_personal_intervals USING btree (owner_account_id, started_at)
  WHERE (ended_at IS NULL);

CREATE INDEX gamification_personal_participation_revision_idx ON public.gamification_personal_participation USING btree (owner_account_id, participation_revision);

CREATE INDEX gamification_source_operations_logical_key_idx ON public.gamification_source_operations USING btree (logical_source_key, source_revision);

CREATE TRIGGER gamification_household_evidence_revision_guard
  BEFORE DELETE OR UPDATE ON public.gamification_household_evidence
  FOR EACH ROW
  EXECUTE FUNCTION private.guard_gamification_evidence_revision();

CREATE TRIGGER gamification_private_evidence_revision_guard
  BEFORE DELETE OR UPDATE ON public.gamification_private_evidence
  FOR EACH ROW
  EXECUTE FUNCTION private.guard_gamification_evidence_revision();

REVOKE ALL ON FUNCTION "private"."apply_gamification_participation_command"(uuid, uuid, jsonb) FROM PUBLIC;

REVOKE ALL ON FUNCTION "private"."apply_gamification_source_command"(uuid, uuid, jsonb, text) FROM PUBLIC;

REVOKE ALL ON FUNCTION "private"."gamification_bigint"(text, text) FROM PUBLIC;

REVOKE ALL ON FUNCTION "private"."gamification_command_has_only"(jsonb, text[]) FROM PUBLIC;

REVOKE ALL ON FUNCTION "private"."gamification_date"(text, text) FROM PUBLIC;

REVOKE ALL ON FUNCTION "private"."gamification_payload_digest"(jsonb) FROM PUBLIC;

REVOKE ALL ON FUNCTION "private"."gamification_timestamptz"(text, text) FROM PUBLIC;

REVOKE ALL ON FUNCTION "private"."gamification_uuid"(text, text) FROM PUBLIC;

REVOKE ALL ON FUNCTION "private"."guard_gamification_evidence_revision"() FROM PUBLIC;

REVOKE ALL ON FUNCTION "private"."normalize_gamification_command"(jsonb) FROM PUBLIC;

GRANT EXECUTE ON FUNCTION "public"."apply_gamification_command"(uuid, jsonb) TO "authenticated";

REVOKE ALL ON FUNCTION "public"."apply_gamification_command"(uuid, jsonb) FROM "postgres";

GRANT EXECUTE ON FUNCTION "public"."apply_gamification_command"(uuid, jsonb) TO "postgres";

GRANT EXECUTE ON FUNCTION "public"."apply_gamification_command"(uuid, jsonb) TO "service_role";

REVOKE ALL ON FUNCTION "public"."reconcile_gamification_projection"(uuid) FROM "postgres";

GRANT EXECUTE ON FUNCTION "public"."reconcile_gamification_projection"(uuid) TO "postgres";

GRANT EXECUTE ON FUNCTION "public"."reconcile_gamification_projection"(uuid) TO "service_role";

GRANT EXECUTE ON FUNCTION "public"."set_gamification_timezone"(text, uuid, text) TO "authenticated";

REVOKE ALL ON FUNCTION "public"."set_gamification_timezone"(text, uuid, text) FROM "postgres";

GRANT EXECUTE ON FUNCTION "public"."set_gamification_timezone"(text, uuid, text) TO "postgres";

GRANT EXECUTE ON FUNCTION "public"."set_gamification_timezone"(text, uuid, text) TO "service_role";
