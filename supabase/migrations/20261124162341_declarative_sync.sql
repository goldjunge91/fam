SET local check_function_bodies = off;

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
