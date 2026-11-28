SET local check_function_bodies = off;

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
  v_previous_timezone_name text;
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
    select timezone_version.timezone_revision,
           timezone_version.effective_at,
           timezone_version.timezone_name
      into v_timezone_revision, v_previous_effective_at, v_previous_timezone_name
    from public.gamification_account_timezone_versions as timezone_version
    where timezone_version.owner_account_id = p_scope_id
    order by timezone_version.effective_at desc, timezone_version.timezone_revision desc
    limit 1;
    -- Idempotent (Grok-Review #5): dieselbe Zone erneut zu setzen ist ein
    -- No-Op — sonst erzeugt jedes zweite Geraet eine neue Version.
    if v_previous_timezone_name = p_timezone_name then
      return jsonb_build_object(
        'scopeType', p_scope_type,
        'scopeId', p_scope_id::text,
        'timezoneName', p_timezone_name,
        'effectiveAt', v_previous_effective_at,
        'revision', v_timezone_revision
      );
    end if;
    v_timezone_revision := coalesce(v_timezone_revision, 0) + 1;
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
    select timezone_version.timezone_revision,
           timezone_version.effective_at,
           timezone_version.timezone_name
      into v_timezone_revision, v_previous_effective_at, v_previous_timezone_name
    from public.gamification_household_timezone_versions as timezone_version
    where timezone_version.household_id = p_scope_id
    order by timezone_version.effective_at desc, timezone_version.timezone_revision desc
    limit 1;
    if v_previous_timezone_name = p_timezone_name then
      return jsonb_build_object(
        'scopeType', p_scope_type,
        'scopeId', p_scope_id::text,
        'timezoneName', p_timezone_name,
        'effectiveAt', v_previous_effective_at,
        'revision', v_timezone_revision
      );
    end if;
    v_timezone_revision := coalesce(v_timezone_revision, 0) + 1;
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
