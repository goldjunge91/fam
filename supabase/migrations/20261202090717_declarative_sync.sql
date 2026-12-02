SET local check_function_bodies = off;

CREATE OR REPLACE FUNCTION private.apply_gamification_household_challenge_command (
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
  v_instance_id uuid := private.gamification_uuid(p_command ->> 'instanceId', 'instanceId');
  v_instance record;
  v_new_instance_id uuid;
  v_response jsonb;
begin
  perform private.finalize_due_gamification_challenges(now());

  select instance.id, instance.household_id, instance.definition_id,
         instance.definition_version, instance.allowed_source_types,
         instance.target, instance.unit, instance.start_at, instance.end_at,
         instance.timezone_basis, instance.timezone_name, instance.rule_payload,
         instance.state, instance.progress
    into v_instance
  from public.gamification_household_challenge_instances as instance
  where instance.id = v_instance_id
  for update;
  if not found then
    raise exception using errcode = '02000', message = 'gamification_challenge_not_found';
  end if;
  if not private.is_household_admin(v_instance.household_id) then
    raise exception using errcode = '42501', message = 'gamification_household_admin_required';
  end if;

  if v_kind = 'household_challenge.activate' then
    if v_instance.state = 'available' then
      update public.gamification_household_challenge_instances as instance
      set state = 'active',
          last_operation_id = p_operation_id,
          projection_revision = instance.projection_revision + 1,
          updated_at = now()
      where instance.id = v_instance_id;
    elsif v_instance.state not in ('active', 'completed') then
      raise exception using errcode = '22023', message = 'gamification_challenge_invalid_transition';
    end if;
  elsif v_kind = 'household_challenge.cancel' then
    if v_instance.state not in ('active', 'completed') then
      raise exception using errcode = '22023', message = 'gamification_challenge_invalid_transition';
    end if;
    update public.gamification_household_challenge_instances as instance
    set state = 'cancelled',
        frozen_at = now(),
        last_operation_id = p_operation_id,
        projection_revision = instance.projection_revision + 1,
        updated_at = now()
    where instance.id = v_instance_id;
  elsif v_kind = 'household_challenge.reset' then
    if v_instance.state not in ('active', 'completed') or v_instance.end_at <= now() then
      raise exception using errcode = '22023', message = 'gamification_challenge_invalid_transition';
    end if;
    update public.gamification_household_challenge_instances as instance
    set state = 'cancelled',
        frozen_at = now(),
        last_operation_id = p_operation_id,
        projection_revision = instance.projection_revision + 1,
        updated_at = now()
    where instance.id = v_instance_id;
    insert into public.gamification_household_challenge_instances (
      household_id, definition_id, definition_version, allowed_source_types,
      target, unit, start_at, end_at, timezone_basis, timezone_name,
      rule_payload, state, progress, last_operation_id
    ) values (
      v_instance.household_id, v_instance.definition_id, v_instance.definition_version,
      v_instance.allowed_source_types, v_instance.target, v_instance.unit,
      now(), v_instance.end_at, v_instance.timezone_basis, v_instance.timezone_name,
      v_instance.rule_payload, 'active', 0, p_operation_id
    )
    returning id into v_new_instance_id;
  else
    raise exception using errcode = '0A000', message = 'gamification_command_handler_not_registered';
  end if;

  v_response := jsonb_build_object(
    'kind', v_kind,
    'instanceId', v_instance_id::text,
    'newInstanceId', v_new_instance_id::text
  );
  return jsonb_build_object('resultCode', 'accepted', 'response', v_response);
end;
$function$;
