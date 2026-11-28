-- fam-gqde Task 13.4: Property 8 — Achievement-State folgt aktiven Schwellen.
-- 100 Outcomes/Reversals/Restorations als Wellen um die Schwelle 7
-- (meal-logger-7 v1) und ab Iteration 51 zusaetzlich Schwelle 3 (v2).
-- Erwartung: Unlock ab Schwelle, Lock darunter, Reaktivierung desselben
-- States; unlocked_at bleibt nach dem ersten Unlock stabil (kein wiederholtes
-- Feedback); die geschlossene Definition-Version 1 wird nicht mutiert.
\ir helpers.sql
begin;
select plan(8);

select tests.create_user('a1600000-0000-4000-8000-000000000001', 'p8-account@fam.test');
select tests.authenticate_as('a1600000-0000-4000-8000-000000000001');
select public.set_gamification_timezone(
  'account', 'a1600000-0000-4000-8000-000000000001'::uuid, 'UTC'
);
select public.apply_gamification_command(
  'a2600000-0000-4000-8000-000000000001'::uuid,
  '{"kind":"personal_participation.enable"}'::jsonb
);
select tests.as_postgres();

create temp table p8_results (
  iteration integer primary key,
  active_count integer not null,
  v1_expected text,
  v1_actual text,
  v2_expected text,
  v2_actual text,
  first_expected text,
  first_actual text,
  unlocked_at_repeat boolean not null,
  revision_ok boolean not null
) on commit drop;

do $$
declare
  i integer;
  v_actor uuid := 'a1600000-0000-4000-8000-000000000001';
  v_block integer;
  v_pos integer;
  v_action text;
  v_completion uuid;
  v_operation uuid;
  v_occurred timestamptz;
  v_command jsonb;
  v_active integer := 0;
  v_v1_state text;
  v_v1_revision bigint;
  v_v1_prev_state text := null;
  v_v1_prev_revision bigint := 0;
  v_v2_state text;
  v_first_state text;
  v_v1_unlocked_at timestamptz;
  v_first_unlock_seen timestamptz := null;
  v_repeat boolean;
  v_revision_ok boolean;
begin
  for i in 1..100 loop
    -- Wellenmuster: Block 0/4/8… complete, 1/5/9… reverse, 2/6… restore, 3/7… reverse.
    v_block := (i - 1) / 10;
    v_pos := (i - 1) % 10 + 1;
    if v_block % 4 = 0 then
      v_action := 'complete';
      v_completion := ('c1600000-0000-4000-8000-' || lpad(to_hex(i), 12, '0'))::uuid;
      v_active := v_active + 1;
    elsif v_block % 4 = 1 then
      -- Reverse der Completions des vorherigen Blocks.
      v_action := 'reverse';
      v_completion := ('c1600000-0000-4000-8000-' || lpad(to_hex((v_block - 1) * 10 + v_pos), 12, '0'))::uuid;
      v_active := v_active - 1;
    elsif v_block % 4 = 2 then
      -- Restore derselben Quellen (Block b-2 wurde zuvor reversed).
      v_action := 'restore';
      v_completion := ('c1600000-0000-4000-8000-' || lpad(to_hex((v_block - 2) * 10 + v_pos), 12, '0'))::uuid;
      v_active := v_active + 1;
    else
      -- Erneutes Reverse der restaurierten Quellen (Block b-3).
      v_action := 'reverse';
      v_completion := ('c1600000-0000-4000-8000-' || lpad(to_hex((v_block - 3) * 10 + v_pos), 12, '0'))::uuid;
      v_active := v_active - 1;
    end if;

    -- Zweite Definition-Version vor dem Command der Iteration 51
    -- (Schwelle 3 statt 7), damit der Fold sie sofort mitfuehrt.
    if i = 51 then
      insert into public.gamification_achievement_definitions (
        definition_id, definition_version, threshold, unit, allowed_source_types
      ) values (
        'meal-logger-7', 2, 3, 'active_meal_logs', array['private_meal_log_saved']::text[]
      );
    end if;

    v_operation := ('c6600000-0000-4000-8000-' || lpad(to_hex(i), 12, '0'))::uuid;
    v_occurred := date_trunc('milliseconds', clock_timestamp() + make_interval(secs => i));

    insert into public.gamification_private_evidence (
      id, owner_account_id, source_type, source_definition_version,
      source_completion_id, operation_id, action, occurred_at, domain_day, payload
    ) values (
      gen_random_uuid(), v_actor, 'private_meal_log_saved', 1,
      v_completion, v_operation, v_action, v_occurred,
      (v_occurred at time zone 'UTC')::date,
      jsonb_build_object('iteration', i)
    );
    v_command := jsonb_build_object(
      'kind', 'source_outcome.' || v_action,
      'scopeType', 'account',
      'scopeId', v_actor::text,
      'sourceType', 'private_meal_log_saved',
      'sourceCompletionId', v_completion::text,
      'occurredAt', v_occurred::text,
      'domainDay', ((v_occurred at time zone 'UTC')::date)::text,
      'timezoneRevision', 1,
      'payload', jsonb_build_object('iteration', i)
    );
    perform tests.authenticate_as(v_actor);
    perform public.apply_gamification_command(v_operation, v_command);
    perform tests.as_postgres();

    select state, projection_revision, unlocked_at
      into v_v1_state, v_v1_revision, v_v1_unlocked_at
    from public.gamification_achievement_states as achievement_state
    where achievement_state.owner_account_id = v_actor
      and achievement_state.definition_id = 'meal-logger-7'
      and achievement_state.definition_version = 1;

    v_repeat := false;
    if v_v1_state = 'unlocked' then
      if v_first_unlock_seen is null then
        v_first_unlock_seen := v_v1_unlocked_at;
      elsif v_v1_unlocked_at is distinct from v_first_unlock_seen then
        v_repeat := true;
      end if;
    end if;

    v_revision_ok := case
      when v_v1_prev_state is null then v_v1_revision >= 1
      when v_v1_prev_state is distinct from v_v1_state then v_v1_revision = v_v1_prev_revision + 1
      else v_v1_revision = v_v1_prev_revision
    end;
    v_v1_prev_state := v_v1_state;
    v_v1_prev_revision := v_v1_revision;

    if i >= 51 then
      select state into v_v2_state
      from public.gamification_achievement_states as achievement_state
      where achievement_state.owner_account_id = v_actor
        and achievement_state.definition_id = 'meal-logger-7'
        and achievement_state.definition_version = 2;
    else
      v_v2_state := null;
    end if;

    select state into v_first_state
    from public.gamification_achievement_states as achievement_state
    where achievement_state.owner_account_id = v_actor
      and achievement_state.definition_id = 'first-outcome'
      and achievement_state.definition_version = 1;

    insert into p8_results values (
      i, v_active,
      case when v_active >= 7 then 'unlocked' else 'locked' end, v_v1_state,
      case when i >= 51 then case when v_active >= 3 then 'unlocked' else 'locked' end end,
      v_v2_state,
      case when v_active >= 1 then 'unlocked' else 'locked' end, v_first_state,
      v_repeat, v_revision_ok
    );
  end loop;
end;
$$;

select is(
  (select count(*) from p8_results),
  100::bigint,
  '100 Outcomes/Reversals/Restorations wurden geliefert'
);
select is(
  (select count(*) from p8_results where v1_actual is distinct from v1_expected),
  0::bigint,
  'v1: Unlock ab Schwelle 7, Lock darunter'
);
select is(
  (select count(*) from p8_results where v2_actual is distinct from v2_expected),
  0::bigint,
  'v2: eigene Schwelle 3 wird unabhaengig gefuehrt'
);
select is(
  (select count(*) from p8_results where first_actual is distinct from first_expected),
  0::bigint,
  'first-outcome folgt derselben Schwellenlogik (Schwelle 1)'
);
select is(
  (select count(*) from p8_results where unlocked_at_repeat),
  0::bigint,
  'Kein wiederholtes Unlock-Feedback: unlocked_at bleibt stabil'
);
select is(
  (select count(*) from p8_results where not revision_ok),
  0::bigint,
  'Projection-Revision steigt nur bei echtem Zustandswechsel'
);
select is(
  (select threshold::text from public.gamification_achievement_definitions
   where definition_id = 'meal-logger-7' and definition_version = 1),
  '7',
  'Geschlossene Definition-Version 1 bleibt unveraendert (Schwelle 7)'
);
select is(
  (select coalesce((
     select achievement_state.state
     from public.gamification_achievement_states as achievement_state
     where achievement_state.owner_account_id = 'a1600000-0000-4000-8000-000000000001'::uuid
       and achievement_state.definition_id = 'household-helper-10'
   ), 'none')),
  'none',
  'Unbeteiligte Definitionen bleiben unberuehrt (kein Household-Beitrag)'
);

select * from finish();
rollback;
