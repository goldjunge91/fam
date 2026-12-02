-- Task 16.1 owns the Legacy migration boundary: exactly one private
-- Migration Decision per Account with a validated snapshot. The snapshot
-- creates no historical Source Outcomes; only the continuity anchor feeds
-- the existing chronological day fold (Requirements 14.28-14.33 und 15).

create or replace function private.gamification_non_negative_int(
  p_value text,
  p_field text
)
returns integer
language plpgsql
immutable
set search_path = ''
as $$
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
$$;

revoke all on function private.gamification_non_negative_int(text, text)
  from public, anon, authenticated, service_role;

-- Genau eine Decision je Account: import mit validiertem Snapshot oder
-- restart ohne Legacy-Werte. Eine zweite Decision wird dauerhaft abgelehnt.
create or replace function private.apply_gamification_legacy_command(
  p_actor_account_id uuid,
  p_operation_id uuid,
  p_command jsonb
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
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
$$;

revoke all on function private.apply_gamification_legacy_command(uuid, uuid, jsonb)
  from public, anon, authenticated, service_role;
