SET local check_function_bodies = off;

CREATE OR REPLACE FUNCTION private.apply_gamification_legacy_command (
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
  v_payload jsonb;
  v_count integer;
  v_best integer;
  v_last_date date;
  v_tz text;
  v_today date;
  v_response jsonb;
begin
  if exists (
    select 1
    from public.gamification_legacy_migrations as migration
    where migration.owner_account_id = p_actor_account_id
  ) then
    raise exception using errcode = '22023', message = 'gamification_legacy_decision_exists';
  end if;

  if v_kind = 'legacy.restart' then
    insert into public.gamification_legacy_migrations (owner_account_id, decision)
    values (p_actor_account_id, 'restart');
    v_response := jsonb_build_object('kind', v_kind, 'decision', 'restart');
    return jsonb_build_object('resultCode', 'accepted', 'response', v_response);
  end if;

  -- legacy.import: Snapshot-Validierung (Req. 15.1-15.8) vor der Aufnahme.
  v_payload := p_command -> 'payload';
  v_count := private.gamification_non_negative_int(v_payload ->> 'count', 'count');
  v_best := private.gamification_non_negative_int(v_payload ->> 'best', 'best');
  if v_count > v_best then
    raise exception using errcode = '22023', message = 'gamification_legacy_inconsistent';
  end if;
  if v_payload ->> 'lastDate' is not null then
    v_last_date := private.gamification_date(v_payload ->> 'lastDate', 'lastDate');
  end if;
  if v_count > 0 and v_last_date is null then
    raise exception using errcode = '22023', message = 'gamification_legacy_inconsistent';
  end if;

  select timezone_version.timezone_name into v_tz
  from public.gamification_account_timezone_versions as timezone_version
  where timezone_version.owner_account_id = p_actor_account_id
  order by timezone_version.effective_at desc, timezone_version.timezone_revision desc
  limit 1;
  v_today := (now() at time zone coalesce(v_tz, 'UTC'))::date;
  if v_last_date is not null and v_last_date > v_today then
    raise exception using errcode = '22023', message = 'gamification_legacy_future_date';
  end if;

  insert into public.gamification_legacy_migrations (
    owner_account_id, decision, legacy_count, legacy_best, legacy_last_date
  ) values (p_actor_account_id, 'import', v_count, v_best, v_last_date);

  -- Der Continuity Anchor wirkt ueber denselben chronologischen Tages-Fold
  -- (Req. 14.28-14.33) — ohne historische Outcomes zu erzeugen.
  perform private.fold_gamification_personal_streak(p_actor_account_id);

  v_response := jsonb_build_object('kind', v_kind, 'decision', 'import');
  return jsonb_build_object('resultCode', 'accepted', 'response', v_response);
end;
$function$;

CREATE OR REPLACE FUNCTION private.gamification_non_negative_int (
  p_value text,
  p_field text
)
  RETURNS integer
  LANGUAGE plpgsql
  IMMUTABLE
  SET search_path TO ''
  AS $function$
declare
  result integer;
begin
  if p_value is null then
    raise exception using errcode = '22023', message = 'invalid_payload: ' || p_field || ' fehlt';
  end if;
  result := p_value::integer;
  if result < 0 then
    raise exception using errcode = '22023', message = 'invalid_payload: ' || p_field || ' muss nicht negativ sein';
  end if;
  return result;
exception
  when invalid_text_representation or numeric_value_out_of_range then
    raise exception using errcode = '22023', message = 'invalid_payload: ' || p_field || ' ist ungueltig';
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
  elsif v_kind like 'private_challenge.%' then
    v_result := private.apply_gamification_private_challenge_command(
      v_actor_account_id,
      p_operation_id,
      v_normalized_command
    );
  elsif v_kind like 'household_challenge.%' then
    v_result := private.apply_gamification_household_challenge_command(
      v_actor_account_id,
      p_operation_id,
      v_normalized_command
    );
  elsif v_kind like 'legacy.%' then
    v_result := private.apply_gamification_legacy_command(
      v_actor_account_id,
      p_operation_id,
      v_normalized_command
    );
  else
    raise exception using errcode = '0A000', message = 'gamification_command_handler_not_registered';
  end if;

  v_result_code := v_result ->> 'resultCode';
  if v_result_code is null or v_result_code not in ('accepted', 'noop', 'projection_pending') then
    raise exception using errcode = '22023', message = 'gamification_result_code_invalid';
  end if;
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

REVOKE ALL ON FUNCTION "private"."apply_gamification_legacy_command"(uuid, uuid, jsonb) FROM PUBLIC;

REVOKE ALL ON FUNCTION "private"."gamification_non_negative_int"(text, text) FROM PUBLIC;
