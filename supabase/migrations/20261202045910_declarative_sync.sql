SET local check_function_bodies = off;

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
  v_completed_challenges_before uuid[] := '{}'::uuid[];
  v_completed_challenges_after uuid[] := '{}'::uuid[];
begin
  -- This nested block is the projection savepoint. Source state and source
  -- operations are written by the caller before this block is entered.
  begin
    -- Personal projections (Task 13.1): Contributions, XP and Achievements
    -- fold inside the same savepoint; a fold failure only marks the Evidence
    -- projection_pending via the exception path below.
    perform private.fold_gamification_personal_projection(
      p_scope_type,
      p_scope_id,
      p_source_type,
      p_source_completion_id,
      p_evidence_id,
      p_result_state
    );

    -- Household projections (Tasks 15.1/15.2): opaker Event-Spiegel,
    -- Wochenaggregate und Household Challenges im selben Savepoint.
    if p_scope_type = 'household' then
      perform pg_catalog.pg_advisory_xact_lock(
        pg_catalog.hashtextextended('gamification:projection:household:' || p_scope_id::text, 701)
      );
      select coalesce(array_agg(instance.id), '{}'::uuid[])
        into v_completed_challenges_before
      from public.gamification_household_challenge_instances as instance
      where instance.household_id = p_scope_id
        and instance.state = 'completed';
      perform private.fold_gamification_household_progress(p_scope_id);
      perform private.fold_gamification_household_challenges(p_scope_id);
      select coalesce(array_agg(instance.id), '{}'::uuid[])
        into v_completed_challenges_after
      from public.gamification_household_challenge_instances as instance
      where instance.household_id = p_scope_id
        and instance.state = 'completed'
        and not (instance.id = any(v_completed_challenges_before));
    end if;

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
      'projectionState', 'projection_confirmed',
      'newlyCompletedHouseholdChallengeInstanceIds',
        to_jsonb(v_completed_challenges_after)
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
