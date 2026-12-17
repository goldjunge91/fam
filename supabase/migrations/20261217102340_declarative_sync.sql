SET local check_function_bodies = off;

DROP POLICY "gamification_household_timezone_participant_read" ON "public"."gamification_household_timezone_versions";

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
  v_effective_timezone_revision bigint;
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
    -- Die ursprüngliche Buchung bestimmt die Teilnahme. Bei Gegenaktionen
    -- prüfen wir weiterhin Mitgliedschaft, Beleg, Urheber und Zustand.
    if not (v_source_type = 'shopping_run_completed' and v_action in ('reverse', 'restore'))
      and not exists (
      select 1
      from public.gamification_household_intervals as participation_interval
      where participation_interval.owner_account_id = p_actor_account_id
        and participation_interval.household_id = v_scope_id
        and participation_interval.started_at <= v_occurred_at
        and (
          participation_interval.ended_at is null
          or v_occurred_at < participation_interval.ended_at
        )
    ) then
      raise exception using errcode = '42501', message = 'gamification_participation_required';
    end if;

    select timezone_version.timezone_name,
           timezone_version.timezone_revision
      into v_timezone_name,
           v_effective_timezone_revision
    from public.gamification_household_timezone_versions as timezone_version
    where timezone_version.household_id = v_scope_id
      and timezone_version.effective_at <= v_occurred_at
    order by timezone_version.effective_at desc, timezone_version.timezone_revision desc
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
      from public.gamification_personal_intervals as participation_interval
      where participation_interval.owner_account_id = p_actor_account_id
        and participation_interval.started_at <= v_occurred_at
        and (
          participation_interval.ended_at is null
          or v_occurred_at < participation_interval.ended_at
        )
    ) then
      raise exception using errcode = '42501', message = 'gamification_participation_required';
    end if;

    select timezone_version.timezone_name,
           timezone_version.timezone_revision
      into v_timezone_name,
           v_effective_timezone_revision
    from public.gamification_account_timezone_versions as timezone_version
    where timezone_version.owner_account_id = v_scope_id
      and timezone_version.effective_at <= v_occurred_at
    order by timezone_version.effective_at desc, timezone_version.timezone_revision desc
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
  if v_effective_timezone_revision <> v_timezone_revision then
    raise exception using errcode = '22023', message = 'gamification_timezone_revision_stale';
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

CREATE POLICY "gamification_household_timezone_member_read" ON "public"."gamification_household_timezone_versions"
  FOR SELECT
  TO "authenticated"
  USING (( SELECT private.is_household_member(gamification_household_timezone_versions.household_id) AS is_household_member));
