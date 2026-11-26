SET local check_function_bodies = off;

DROP TRIGGER "gamification_command_results_append_only" ON "public"."gamification_command_results";

DROP TRIGGER "gamification_household_evidence_revision_guard" ON "public"."gamification_household_evidence";

DROP TRIGGER "gamification_private_evidence_revision_guard" ON "public"."gamification_private_evidence";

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
  v_kind text := p_command ->> 'kind';
  v_state text := case when v_kind like '%.enable' then 'enabled' else 'disabled' end;
  v_effective_at timestamptz := clock_timestamp();
  v_participation_revision bigint;
  v_timezone_revision bigint;
  v_household_id uuid;
  v_previous_state text;
  v_previous_revision bigint;
  v_response jsonb;
begin
  if v_kind like 'household_participation.%' then
    v_household_id := private.gamification_uuid(p_command ->> 'householdId', 'householdId');
    if not exists (
      select 1
      from public.household_members as member
      where member.household_id = v_household_id
        and member.user_id = p_actor_account_id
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
      v_household_id,
      'disabled',
      0,
      v_effective_at
    ) on conflict (owner_account_id, household_id) do nothing;

    select participation.state, participation.participation_revision
      into v_previous_state, v_previous_revision
    from public.gamification_household_participation as participation
    where participation.owner_account_id = p_actor_account_id
      and participation.household_id = v_household_id
    for update;

    if v_previous_state = v_state then
      v_response := jsonb_build_object(
        'kind', v_kind,
        'state', v_previous_state,
        'revision', v_previous_revision,
        'operationId', p_operation_id::text,
        'effectiveAt', v_effective_at
      );
      return jsonb_build_object('resultCode', 'noop', 'response', v_response);
    end if;

    if v_state = 'enabled' then
      select timezone_version.timezone_revision
        into v_timezone_revision
      from public.gamification_household_timezone_versions as timezone_version
      where timezone_version.household_id = v_household_id
        and timezone_version.effective_at <= v_effective_at
      order by timezone_version.effective_at desc, timezone_version.timezone_revision desc
      limit 1;
      if v_timezone_revision is null then
        raise exception using errcode = '22023', message = 'gamification_household_timezone_required';
      end if;
    end if;

    v_participation_revision := v_previous_revision + 1;
    update public.gamification_household_participation as participation
    set state = v_state,
        participation_revision = v_participation_revision,
        last_operation_id = p_operation_id,
        effective_at = v_effective_at
    where participation.owner_account_id = p_actor_account_id
      and participation.household_id = v_household_id;

    if v_state = 'enabled' then
      insert into public.gamification_household_intervals (
        owner_account_id,
        household_id,
        start_revision,
        started_at,
        timezone_revision
      ) values (
        p_actor_account_id,
        v_household_id,
        v_participation_revision,
        v_effective_at,
        v_timezone_revision
      );
    else
      update public.gamification_household_intervals as interval_row
      set ended_at = v_effective_at
      where interval_row.owner_account_id = p_actor_account_id
        and interval_row.household_id = v_household_id
        and interval_row.ended_at is null;
    end if;

    v_response := jsonb_build_object(
      'kind', v_kind,
      'state', v_state,
      'revision', v_participation_revision,
      'operationId', p_operation_id::text,
      'effectiveAt', v_effective_at
    );
    return jsonb_build_object('resultCode', 'accepted', 'response', v_response);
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
    v_effective_at
  ) on conflict (owner_account_id) do nothing;

  select participation.state, participation.participation_revision
    into v_previous_state, v_previous_revision
  from public.gamification_personal_participation as participation
  where participation.owner_account_id = p_actor_account_id
  for update;

  if v_previous_state = v_state then
    v_response := jsonb_build_object(
      'kind', v_kind,
      'state', v_previous_state,
      'revision', v_previous_revision,
      'operationId', p_operation_id::text,
      'effectiveAt', v_effective_at
    );
    return jsonb_build_object('resultCode', 'noop', 'response', v_response);
  end if;

  if v_state = 'enabled' then
    select timezone_version.timezone_revision
      into v_timezone_revision
    from public.gamification_account_timezone_versions as timezone_version
    where timezone_version.owner_account_id = p_actor_account_id
      and timezone_version.effective_at <= v_effective_at
    order by timezone_version.effective_at desc, timezone_version.timezone_revision desc
    limit 1;
    if v_timezone_revision is null then
      raise exception using errcode = '22023', message = 'gamification_account_timezone_required';
    end if;
  end if;

  v_participation_revision := v_previous_revision + 1;
  update public.gamification_personal_participation as participation
  set state = v_state,
      participation_revision = v_participation_revision,
      last_operation_id = p_operation_id,
      effective_at = v_effective_at
  where participation.owner_account_id = p_actor_account_id;

  if v_state = 'enabled' then
    insert into public.gamification_personal_intervals (
      owner_account_id,
      start_revision,
      started_at,
      timezone_revision
    ) values (
      p_actor_account_id,
      v_participation_revision,
      v_effective_at,
      v_timezone_revision
    );
  else
    update public.gamification_personal_intervals as interval_row
    set ended_at = v_effective_at
    where interval_row.owner_account_id = p_actor_account_id
      and interval_row.ended_at is null;
  end if;

  v_response := jsonb_build_object(
    'kind', v_kind,
    'state', v_state,
    'revision', v_participation_revision,
    'operationId', p_operation_id::text,
    'effectiveAt', v_effective_at
  );
  return jsonb_build_object('resultCode', 'accepted', 'response', v_response);
end;
$function$;

CREATE OR REPLACE FUNCTION private.apply_gamification_projection (
  p_scope_type           text,
  p_scope_id             uuid,
  p_source_type          text,
  p_source_completion_id uuid,
  p_evidence_id          uuid,
  p_source_revision      bigint,
  p_result_state         text
)
  RETURNS jsonb
  LANGUAGE plpgsql
  SECURITY DEFINER
  SET search_path TO ''
  AS $function$
declare
  v_projection_error text;
  v_response jsonb;
begin
  -- This nested block is the projection savepoint. Source state and source
  -- operations are written by the caller before this block is entered.
  begin
    if p_scope_type = 'household' then
      update public.gamification_household_evidence as evidence
      set projection_state = 'projection_confirmed',
          source_revision = p_source_revision
      where evidence.id = p_evidence_id;

      insert into public.gamification_projection_jobs (
        household_evidence_id,
        status,
        attempts,
        last_error
      ) values (p_evidence_id, 'completed', 1, null)
      on conflict (household_evidence_id) do update
        set status = 'completed',
            attempts = greatest(public.gamification_projection_jobs.attempts, 1),
            last_error = null,
            updated_at = now();
    else
      update public.gamification_private_evidence as evidence
      set projection_state = 'projection_confirmed',
          source_revision = p_source_revision
      where evidence.id = p_evidence_id;

      insert into public.gamification_projection_jobs (
        private_evidence_id,
        status,
        attempts,
        last_error
      ) values (p_evidence_id, 'completed', 1, null)
      on conflict (private_evidence_id) do update
        set status = 'completed',
            attempts = greatest(public.gamification_projection_jobs.attempts, 1),
            last_error = null,
            updated_at = now();
    end if;

    v_response := jsonb_build_object(
      'logicalSourceKey', p_scope_type || ':' || p_scope_id::text || ':'
        || p_source_type || ':' || p_source_completion_id::text,
      'sourceRevision', p_source_revision,
      'state', p_result_state,
      'projectionState', 'projection_confirmed'
    );
    return jsonb_build_object('resultCode', 'accepted', 'response', v_response);
  exception when others then
    v_projection_error := sqlerrm;

    -- The exception block starts a new subtransaction after the projection
    -- savepoint rollback. Only the recoverable marker and retry job remain.
    if p_scope_type = 'household' then
      update public.gamification_household_evidence as evidence
      set projection_state = 'projection_pending',
          source_revision = p_source_revision
      where evidence.id = p_evidence_id;

      insert into public.gamification_projection_jobs (
        household_evidence_id,
        status,
        attempts,
        last_error
      ) values (p_evidence_id, 'pending', 1, v_projection_error)
      on conflict (household_evidence_id) do update
        set status = 'pending',
            attempts = public.gamification_projection_jobs.attempts + 1,
            last_error = excluded.last_error,
            updated_at = now();
    else
      update public.gamification_private_evidence as evidence
      set projection_state = 'projection_pending',
          source_revision = p_source_revision
      where evidence.id = p_evidence_id;

      insert into public.gamification_projection_jobs (
        private_evidence_id,
        status,
        attempts,
        last_error
      ) values (p_evidence_id, 'pending', 1, v_projection_error)
      on conflict (private_evidence_id) do update
        set status = 'pending',
            attempts = public.gamification_projection_jobs.attempts + 1,
            last_error = excluded.last_error,
            updated_at = now();
    end if;

    v_response := jsonb_build_object(
      'logicalSourceKey', p_scope_type || ':' || p_scope_id::text || ':'
        || p_source_type || ':' || p_source_completion_id::text,
      'sourceRevision', p_source_revision,
      'state', p_result_state,
      'projectionState', 'projection_pending',
      'reason', v_projection_error
    );
    return jsonb_build_object('resultCode', 'projection_pending', 'response', v_response);
  end;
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
  v_scope_type text := p_command ->> 'scopeType';
  v_scope_id uuid := private.gamification_uuid(p_command ->> 'scopeId', 'scopeId');
  v_source_type text := p_command ->> 'sourceType';
  v_source_completion_id uuid := private.gamification_uuid(p_command ->> 'sourceCompletionId', 'sourceCompletionId');
  v_action text := split_part(p_command ->> 'kind', '.', 2);
  v_occurred_at timestamptz := private.gamification_timestamptz(p_command ->> 'occurredAt', 'occurredAt');
  v_domain_day date := private.gamification_date(p_command ->> 'domainDay', 'domainDay');
  v_timezone_revision bigint := private.gamification_bigint(p_command ->> 'timezoneRevision', 'timezoneRevision');
  v_timezone_name text;
  v_expected_domain_day date;
  v_evidence_id uuid;
  v_evidence_actor uuid;
  v_evidence_source_type text;
  v_evidence_completion_id uuid;
  v_evidence_action text;
  v_evidence_occurred_at timestamptz;
  v_evidence_domain_day date;
  v_evidence_payload jsonb;
  v_outcome_id uuid;
  v_previous_state text;
  v_previous_revision bigint;
  v_source_revision bigint;
  v_result_state text;
begin
  if v_scope_type = 'account' and v_scope_id <> p_actor_account_id then
    raise exception using errcode = '42501', message = 'gamification_scope_forbidden';
  end if;

  if v_scope_type = 'household' then
    if not exists (
      select 1
      from public.household_members as member
      where member.household_id = v_scope_id
        and member.user_id = p_actor_account_id
    ) then
      raise exception using errcode = '42501', message = 'gamification_membership_required';
    end if;
    if not exists (
      select 1
      from public.gamification_household_participation as participation
      where participation.owner_account_id = p_actor_account_id
        and participation.household_id = v_scope_id
        and participation.state = 'enabled'
        and participation.effective_at <= v_occurred_at
    ) then
      raise exception using errcode = '42501', message = 'gamification_participation_required';
    end if;

    select timezone_version.timezone_name
      into v_timezone_name
    from public.gamification_household_timezone_versions as timezone_version
    where timezone_version.household_id = v_scope_id
      and timezone_version.timezone_revision = v_timezone_revision
      and timezone_version.effective_at <= v_occurred_at
    order by timezone_version.effective_at desc
    limit 1;

    select evidence.id,
           evidence.actor_account_id,
           evidence.source_type,
           evidence.source_completion_id,
           evidence.action,
           evidence.occurred_at,
           evidence.domain_day,
           evidence.payload
      into v_evidence_id,
           v_evidence_actor,
           v_evidence_source_type,
           v_evidence_completion_id,
           v_evidence_action,
           v_evidence_occurred_at,
           v_evidence_domain_day,
           v_evidence_payload
    from public.gamification_household_evidence as evidence
    where evidence.household_id = v_scope_id
      and evidence.operation_id = p_operation_id
    for update;
  else
    if not exists (
      select 1
      from public.gamification_personal_participation as participation
      where participation.owner_account_id = p_actor_account_id
        and participation.state = 'enabled'
        and participation.effective_at <= v_occurred_at
    ) then
      raise exception using errcode = '42501', message = 'gamification_participation_required';
    end if;

    select timezone_version.timezone_name
      into v_timezone_name
    from public.gamification_account_timezone_versions as timezone_version
    where timezone_version.owner_account_id = v_scope_id
      and timezone_version.timezone_revision = v_timezone_revision
      and timezone_version.effective_at <= v_occurred_at
    order by timezone_version.effective_at desc
    limit 1;

    select evidence.id,
           evidence.owner_account_id,
           evidence.source_type,
           evidence.source_completion_id,
           evidence.action,
           evidence.occurred_at,
           evidence.domain_day,
           evidence.payload
      into v_evidence_id,
           v_evidence_actor,
           v_evidence_source_type,
           v_evidence_completion_id,
           v_evidence_action,
           v_evidence_occurred_at,
           v_evidence_domain_day,
           v_evidence_payload
    from public.gamification_private_evidence as evidence
    where evidence.owner_account_id = v_scope_id
      and evidence.operation_id = p_operation_id
    for update;
  end if;

  if v_timezone_name is null then
    raise exception using errcode = '22023', message = 'gamification_timezone_revision_missing';
  end if;
  v_expected_domain_day := (v_occurred_at at time zone v_timezone_name)::date;
  if v_expected_domain_day <> v_domain_day then
    raise exception using errcode = '22023', message = 'gamification_domain_day_mismatch';
  end if;
  if v_evidence_id is null then
    raise exception using errcode = '22023', message = 'gamification_evidence_required';
  end if;
  if v_evidence_actor is not null and v_evidence_actor <> p_actor_account_id then
    raise exception using errcode = '42501', message = 'gamification_evidence_owner_forbidden';
  end if;
  if v_evidence_source_type <> v_source_type
     or v_evidence_completion_id <> v_source_completion_id
     or v_evidence_action <> v_action
     or v_evidence_occurred_at <> v_occurred_at
     or v_evidence_domain_day <> v_domain_day
     or v_evidence_payload is distinct from p_command -> 'payload' then
    raise exception using errcode = '22023', message = 'gamification_evidence_mismatch';
  end if;

  select outcome.id, outcome.state, outcome.source_revision
    into v_outcome_id, v_previous_state, v_previous_revision
  from public.gamification_source_outcomes as outcome
  where outcome.scope_type = v_scope_type
    and outcome.scope_id = v_scope_id
    and outcome.source_type = v_source_type
    and outcome.source_completion_id = v_source_completion_id
  for update;

  if v_action = 'complete' then
    if v_outcome_id is not null then
      raise exception using errcode = '22023', message = 'gamification_invalid_source_transition';
    end if;
    v_result_state := 'active';
  elsif v_action = 'reverse' then
    if v_outcome_id is null or v_previous_state <> 'active' then
      raise exception using errcode = '22023', message = 'gamification_invalid_source_transition';
    end if;
    v_result_state := 'reversed';
  elsif v_action = 'restore' then
    if v_outcome_id is null or v_previous_state <> 'reversed' then
      raise exception using errcode = '22023', message = 'gamification_invalid_source_transition';
    end if;
    v_result_state := 'active';
  else
    raise exception using errcode = '22023', message = 'gamification_invalid_source_action';
  end if;
  v_source_revision := coalesce(v_previous_revision, 0) + 1;

  -- Source state and Source Operation remain outside the projection savepoint.
  if v_outcome_id is null then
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
      v_scope_type,
      v_scope_id,
      p_actor_account_id,
      v_source_type,
      1,
      v_source_completion_id,
      v_occurred_at,
      v_domain_day,
      v_timezone_revision,
      v_result_state,
      v_source_revision,
      p_operation_id,
      v_evidence_id
    );
  else
    update public.gamification_source_outcomes as outcome
    set state = v_result_state,
        occurred_at = v_occurred_at,
        domain_day = v_domain_day,
        timezone_revision = v_timezone_revision,
        source_revision = v_source_revision,
        last_operation_id = p_operation_id,
        evidence_id = v_evidence_id,
        actor_account_id = p_actor_account_id
    where outcome.id = v_outcome_id;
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
    v_scope_type,
    v_scope_id,
    v_source_type,
    1,
    v_source_completion_id,
    v_action,
    v_occurred_at,
    v_domain_day,
    p_payload_digest,
    v_source_revision,
    v_result_state
  );

  return private.apply_gamification_projection(
    v_scope_type,
    v_scope_id,
    v_source_type,
    v_source_completion_id,
    v_evidence_id,
    v_source_revision,
    v_result_state
  );
end;
$function$;

CREATE OR REPLACE FUNCTION private.guard_gamification_command_result_revision()
  RETURNS TRIGGER
  LANGUAGE plpgsql
  SECURITY DEFINER
  SET search_path TO ''
  AS $function$
begin
  if new.actor_account_id is distinct from old.actor_account_id
     or new.operation_id is distinct from old.operation_id
     or new.command_kind is distinct from old.command_kind
     or new.payload_digest is distinct from old.payload_digest
     or new.normalized_command is distinct from old.normalized_command
     or new.accepted_at is distinct from old.accepted_at
     or new.sync_revision is distinct from old.sync_revision
     or old.result_code <> 'projection_pending'
     or new.result_code <> 'accepted' then
    raise exception using
      errcode = '55000',
      message = 'Gamification Command Result ist append-only';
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
declare
  v_actor_account_id uuid := (select auth.uid());
  v_normalized_command jsonb;
  v_payload_digest text;
  v_kind text;
  v_lock_key text;
  v_stored_digest text;
  v_stored_result_code text;
  v_stored_response jsonb;
  v_result jsonb;
  v_result_code text;
  v_response jsonb;
begin
  if v_actor_account_id is null then
    raise exception using errcode = '42501', message = 'gamification_auth_required';
  end if;
  if p_operation_id is null then
    raise exception using errcode = '22023', message = 'invalid_payload: operation_id fehlt';
  end if;

  v_normalized_command := private.normalize_gamification_command(p_command);
  v_payload_digest := private.gamification_payload_digest(v_normalized_command);
  v_kind := v_normalized_command ->> 'kind';
  v_lock_key := case
    when v_kind like 'personal_participation.%'
      then 'gamification:participation:personal:' || v_actor_account_id::text
    when v_kind like 'household_participation.%'
      then 'gamification:participation:household:' || v_actor_account_id::text || ':'
        || (v_normalized_command ->> 'householdId')
    when v_kind like 'source_outcome.%'
      then 'gamification:source:' || (v_normalized_command ->> 'scopeType') || ':'
        || (v_normalized_command ->> 'scopeId') || ':'
        || (v_normalized_command ->> 'sourceType') || ':'
        || (v_normalized_command ->> 'sourceCompletionId')
    else 'gamification:command:' || v_actor_account_id::text || ':' || v_kind
  end;
  perform pg_advisory_xact_lock(pg_catalog.hashtextextended(v_lock_key, 701));

  -- The command ledger is read before any domain handler can mutate state.
  select results.payload_digest, results.result_code, results.result_payload
    into v_stored_digest, v_stored_result_code, v_stored_response
  from public.gamification_command_results as results
  where results.actor_account_id = v_actor_account_id
    and results.operation_id = p_operation_id
  for update;
  if found then
    if v_stored_digest <> v_payload_digest then
      raise exception using errcode = '23505', message = 'operation_payload_mismatch';
    end if;
    return jsonb_build_object(
      'operationId', p_operation_id::text,
      'payloadDigest', v_stored_digest,
      'resultCode', v_stored_result_code,
      'response', v_stored_response
    );
  end if;

  if v_kind like 'personal_participation.%' or v_kind like 'household_participation.%' then
    v_result := private.apply_gamification_participation_command(
      v_actor_account_id,
      p_operation_id,
      v_normalized_command
    );
  elsif v_kind like 'source_outcome.%' then
    v_result := private.apply_gamification_source_command(
      v_actor_account_id,
      p_operation_id,
      v_normalized_command,
      v_payload_digest
    );
  else
    raise exception using errcode = '0A000', message = 'gamification_command_handler_not_registered';
  end if;

  v_result_code := v_result ->> 'resultCode';
  v_response := v_result -> 'response';
  insert into public.gamification_command_results (
    actor_account_id,
    operation_id,
    command_kind,
    payload_digest,
    normalized_command,
    result_payload,
    result_code
  ) values (
    v_actor_account_id,
    p_operation_id,
    v_kind,
    v_payload_digest,
    v_normalized_command,
    v_response,
    v_result_code
  );

  return jsonb_build_object(
    'operationId', p_operation_id::text,
    'payloadDigest', v_payload_digest,
    'resultCode', v_result_code,
    'response', v_response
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
declare
  v_scope_type text;
  v_scope_id uuid;
  v_actor_account_id uuid;
  v_operation_id uuid;
  v_source_type text;
  v_source_completion_id uuid;
  v_projection_state text;
  v_source_revision bigint;
  v_result_state text;
  v_stored_result_code text;
  v_stored_response jsonb;
  v_projection_result jsonb;
  v_lock_key text;
begin
  if (select auth.uid()) is null and coalesce((select auth.role()), '') <> 'service_role' then
    raise exception using errcode = '42501', message = 'gamification_auth_required';
  end if;

  -- Read without a row lock first. This establishes the common lock key before
  -- the evidence row is locked, matching apply_gamification_command ordering.
  select 'household', evidence.household_id, evidence.actor_account_id,
         evidence.operation_id, evidence.source_type, evidence.source_completion_id,
         evidence.projection_state
    into v_scope_type, v_scope_id, v_actor_account_id, v_operation_id,
         v_source_type, v_source_completion_id, v_projection_state
  from public.gamification_household_evidence as evidence
  where evidence.id = p_evidence_id;

  if not found then
    select 'account', evidence.owner_account_id, evidence.owner_account_id,
           evidence.operation_id, evidence.source_type, evidence.source_completion_id,
           evidence.projection_state
      into v_scope_type, v_scope_id, v_actor_account_id, v_operation_id,
           v_source_type, v_source_completion_id, v_projection_state
    from public.gamification_private_evidence as evidence
    where evidence.id = p_evidence_id;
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

  v_lock_key := 'gamification:source:' || v_scope_type || ':' || v_scope_id::text || ':'
    || v_source_type || ':' || v_source_completion_id::text;
  perform pg_advisory_xact_lock(pg_catalog.hashtextextended(v_lock_key, 701));

  -- Re-read after the logical-source lock and lock the Evidence row itself.
  if v_scope_type = 'household' then
    select evidence.projection_state
      into v_projection_state
    from public.gamification_household_evidence as evidence
    where evidence.id = p_evidence_id
    for update;
  else
    select evidence.projection_state
      into v_projection_state
    from public.gamification_private_evidence as evidence
    where evidence.id = p_evidence_id
    for update;
  end if;
  if v_projection_state <> 'projection_pending' then
    return jsonb_build_object('projectionState', v_projection_state);
  end if;

  select results.result_code, results.result_payload
    into v_stored_result_code, v_stored_response
  from public.gamification_command_results as results
  where results.actor_account_id = v_actor_account_id
    and results.operation_id = v_operation_id
  for update;
  if v_stored_result_code is not null and v_stored_result_code <> 'projection_pending' then
    return v_stored_response;
  end if;

  select outcome.source_revision, outcome.state
    into v_source_revision, v_result_state
  from public.gamification_source_outcomes as outcome
  where outcome.evidence_id = p_evidence_id
    and outcome.scope_type = v_scope_type
    and outcome.scope_id = v_scope_id
    and outcome.source_type = v_source_type
    and outcome.source_completion_id = v_source_completion_id
  for update;
  if not found then
    raise exception using errcode = '02000', message = 'gamification_source_outcome_not_found';
  end if;

  v_projection_result := private.apply_gamification_projection(
    v_scope_type,
    v_scope_id,
    v_source_type,
    v_source_completion_id,
    p_evidence_id,
    v_source_revision,
    v_result_state
  );

  if v_projection_result ->> 'resultCode' = 'accepted'
     and v_stored_result_code = 'projection_pending' then
    update public.gamification_command_results as results
    set result_code = 'accepted',
        result_payload = v_projection_result -> 'response'
    where results.actor_account_id = v_actor_account_id
      and results.operation_id = v_operation_id;
  end if;

  return v_projection_result -> 'response';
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
  v_actor_account_id uuid := (select auth.uid());
  v_effective_at timestamptz := clock_timestamp();
  v_timezone_revision bigint;
  v_previous_effective_at timestamptz;
  v_lock_key text;
begin
  if v_actor_account_id is null then
    raise exception using errcode = '42501', message = 'gamification_auth_required';
  end if;
  if p_scope_type not in ('account', 'household') or p_scope_id is null then
    raise exception using errcode = '22023', message = 'gamification_timezone_scope_invalid';
  end if;
  if not private.is_valid_iana_timezone(p_timezone_name) then
    raise exception using errcode = '22023', message = 'gamification_timezone_invalid';
  end if;

  if p_scope_type = 'account' then
    if p_scope_id <> v_actor_account_id then
      raise exception using errcode = '42501', message = 'gamification_scope_forbidden';
    end if;
    v_lock_key := 'gamification:timezone:account:' || p_scope_id::text;
    perform pg_advisory_xact_lock(pg_catalog.hashtextextended(v_lock_key, 701));
    select coalesce(max(timezone_version.timezone_revision), 0) + 1,
           max(timezone_version.effective_at)
      into v_timezone_revision, v_previous_effective_at
    from public.gamification_account_timezone_versions as timezone_version
    where timezone_version.owner_account_id = p_scope_id;
    if v_previous_effective_at is not null and v_effective_at <= v_previous_effective_at then
      raise exception using errcode = '22023', message = 'gamification_timezone_effective_at_not_increasing';
    end if;
    insert into public.gamification_account_timezone_versions (
      owner_account_id,
      timezone_name,
      effective_at,
      timezone_revision
    ) values (p_scope_id, p_timezone_name, v_effective_at, v_timezone_revision);
  else
    if not private.is_household_admin(p_scope_id) then
      raise exception using errcode = '42501', message = 'gamification_household_admin_required';
    end if;
    v_lock_key := 'gamification:timezone:household:' || p_scope_id::text;
    perform pg_advisory_xact_lock(pg_catalog.hashtextextended(v_lock_key, 701));
    select coalesce(max(timezone_version.timezone_revision), 0) + 1,
           max(timezone_version.effective_at)
      into v_timezone_revision, v_previous_effective_at
    from public.gamification_household_timezone_versions as timezone_version
    where timezone_version.household_id = p_scope_id;
    if v_previous_effective_at is not null and v_effective_at <= v_previous_effective_at then
      raise exception using errcode = '22023', message = 'gamification_timezone_effective_at_not_increasing';
    end if;
    insert into public.gamification_household_timezone_versions (
      household_id,
      timezone_name,
      effective_at,
      timezone_revision
    ) values (p_scope_id, p_timezone_name, v_effective_at, v_timezone_revision);
  end if;

  return jsonb_build_object(
    'scopeType', p_scope_type,
    'scopeId', p_scope_id::text,
    'timezoneName', p_timezone_name,
    'effectiveAt', v_effective_at,
    'revision', v_timezone_revision
  );
end;
$function$;

CREATE TRIGGER gamification_command_results_append_only
  BEFORE DELETE OR UPDATE ON public.gamification_command_results
  FOR EACH ROW
  EXECUTE FUNCTION private.guard_gamification_command_result_revision();

CREATE TRIGGER gamification_household_evidence_append_only
  BEFORE DELETE OR UPDATE ON public.gamification_household_evidence
  FOR EACH ROW
  EXECUTE FUNCTION private.guard_gamification_evidence_revision();

CREATE TRIGGER gamification_private_evidence_append_only
  BEFORE DELETE OR UPDATE ON public.gamification_private_evidence
  FOR EACH ROW
  EXECUTE FUNCTION private.guard_gamification_evidence_revision();

REVOKE ALL ON FUNCTION "private"."apply_gamification_projection"(text, uuid, text, uuid, uuid, bigint, text) FROM PUBLIC;

REVOKE ALL ON FUNCTION "private"."guard_gamification_command_result_revision"() FROM PUBLIC;
