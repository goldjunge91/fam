SET local check_function_bodies = off;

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
#variable_conflict use_variable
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
      select gamification_household_timezone_versions.timezone_revision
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
    select gamification_account_timezone_versions.timezone_revision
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
#variable_conflict use_variable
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
    select gamification_household_timezone_versions.timezone_name
      into timezone_name
    from public.gamification_household_timezone_versions
    where gamification_household_timezone_versions.household_id = scope_id
      and gamification_household_timezone_versions.timezone_revision = timezone_revision
      and gamification_household_timezone_versions.effective_at <= occurred_at;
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
    select gamification_account_timezone_versions.timezone_name
      into timezone_name
    from public.gamification_account_timezone_versions
    where gamification_account_timezone_versions.owner_account_id = scope_id
      and gamification_account_timezone_versions.timezone_revision = timezone_revision
      and gamification_account_timezone_versions.effective_at <= occurred_at;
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
  from public.gamification_source_outcomes as outcome
  where outcome.scope_type = scope_type
    and outcome.scope_id = scope_id
    and outcome.source_type = source_type
    and outcome.source_completion_id = source_completion_id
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

CREATE OR REPLACE FUNCTION private.guard_gamification_evidence_revision()
  RETURNS TRIGGER
  LANGUAGE plpgsql
  SECURITY DEFINER
  SET search_path TO ''
  AS $function$
begin
  if (pg_catalog.to_jsonb(new) - array['projection_state', 'source_revision'])
     is distinct from (pg_catalog.to_jsonb(old) - array['projection_state', 'source_revision']) then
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

CREATE OR REPLACE FUNCTION public.apply_gamification_command (
  p_operation_id uuid,
  p_command      jsonb
)
  RETURNS jsonb
  LANGUAGE plpgsql
  SECURITY DEFINER
  SET search_path TO ''
  AS $function$
#variable_conflict use_variable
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

  select results.payload_digest, results.result_code, results.result_payload
    into stored_digest, stored_result_code, stored_response
  from public.gamification_command_results as results
  where results.actor_account_id = actor_account_id
    and results.operation_id = p_operation_id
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

  -- The shared ledger stores accepted, noop, and projection_pending responses.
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

CREATE OR REPLACE FUNCTION public.reconcile_gamification_projection (
  p_evidence_id uuid
)
  RETURNS jsonb
  LANGUAGE plpgsql
  SECURITY DEFINER
  SET search_path TO ''
  AS $function$
#variable_conflict use_variable
declare
  v_scope_type text;
  v_scope_id uuid;
  v_actor_account_id uuid;
  v_operation_id uuid;
  v_source_type text;
  v_source_completion_id uuid;
  v_action text;
  v_occurred_at timestamptz;
  v_domain_day date;
  v_timezone_revision bigint;
  v_payload jsonb;
  v_projection_state text;
  v_command jsonb;
  v_normalized jsonb;
  v_result jsonb;
begin
  if (select auth.uid()) is null and coalesce((select auth.role()), '') <> 'service_role' then
    raise exception using errcode = '42501', message = 'gamification_auth_required';
  end if;

  select 'household', household_id, actor_account_id, operation_id,
         source_type, source_completion_id, action, occurred_at, domain_day,
         timezone_revision, payload, projection_state
    into v_scope_type, v_scope_id, v_actor_account_id, v_operation_id,
         v_source_type, v_source_completion_id, v_action, v_occurred_at,
         v_domain_day, v_timezone_revision, v_payload, v_projection_state
  from public.gamification_household_evidence
  where id = p_evidence_id;

  if not found then
    select 'account', owner_account_id, owner_account_id, operation_id,
           source_type, source_completion_id, action, occurred_at, domain_day,
           timezone_revision, payload, projection_state
      into v_scope_type, v_scope_id, v_actor_account_id, v_operation_id,
           v_source_type, v_source_completion_id, v_action, v_occurred_at,
           v_domain_day, v_timezone_revision, v_payload, v_projection_state
    from public.gamification_private_evidence
    where id = p_evidence_id;
  end if;

  if not found or v_projection_state is null then
    raise exception using errcode = '02000', message = 'gamification_evidence_not_found';
  end if;
  if (select auth.uid()) is not null and v_actor_account_id <> (select auth.uid()) then
    raise exception using errcode = '42501', message = 'gamification_evidence_owner_forbidden';
  end if;
  if v_projection_state <> 'projection_pending' then
    return jsonb_build_object('projectionState', v_projection_state);
  end if;

  v_command := jsonb_build_object(
    'kind', 'source_outcome.' || v_action,
    'scopeType', v_scope_type,
    'scopeId', v_scope_id,
    'sourceType', v_source_type,
    'sourceCompletionId', v_source_completion_id,
    'occurredAt', v_occurred_at,
    'domainDay', v_domain_day,
    'timezoneRevision', v_timezone_revision,
    'payload', v_payload
  );
  v_normalized := private.normalize_gamification_command(v_command);
  v_result := private.apply_gamification_source_command(
    v_actor_account_id,
    v_operation_id,
    v_normalized,
    private.gamification_payload_digest(v_normalized)
  );
  return v_result -> 'response';
end;
$function$;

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
    select coalesce(max(gamification_account_timezone_versions.timezone_revision), 0) + 1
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
    select coalesce(max(gamification_household_timezone_versions.timezone_revision), 0) + 1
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
