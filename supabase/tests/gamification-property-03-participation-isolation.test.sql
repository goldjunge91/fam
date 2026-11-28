-- fam-gqde Task 11.4: Property 3 — Participation bleibt pro Schluessel getrennt.
-- 100 gemischte Personal- und Household-Participation-Operationen auf drei
-- Schluessel: personal(A), household(A,H1), household(A,H2). Erwartung:
-- akzeptierte Revisionen oeffnen oder schliessen nur ihr eigenes bestaetigtes
-- Intervall; ein Household-Opt-out veraendert keinen Personal-Zustand.
\ir helpers.sql
begin;
select plan(8);

select tests.create_user('a1100000-0000-4000-8000-000000000001', 'p3-account@fam.test');
select tests.authenticate_as('a1100000-0000-4000-8000-000000000001');
select public.create_household('P3 Household One') as household_one \gset
select public.create_household('P3 Household Two') as household_two \gset
select public.set_gamification_timezone(
  'account', 'a1100000-0000-4000-8000-000000000001'::uuid, 'UTC'
);
select public.set_gamification_timezone('household', :'household_one'::uuid, 'UTC');
select public.set_gamification_timezone('household', :'household_two'::uuid, 'UTC');
select tests.as_postgres();

create temp table p3_results (
  iteration integer primary key,
  key_index integer not null,
  action text not null,
  expected_result text not null,
  actual_result text,
  expected_revision bigint not null,
  actual_revision bigint,
  contamination boolean not null,
  effective_at_match boolean not null
) on commit drop;

create temp table p3_keys (
  key_index integer primary key,
  transitions integer not null,
  enables integer not null,
  final_state text not null,
  final_revision bigint not null
) on commit drop;

create temp table p3_fixture (key text primary key, val text) on commit drop;
insert into p3_fixture values
  ('household_one', :'household_one'),
  ('household_two', :'household_two');

do $$
declare
  i integer;
  v_actor uuid := 'a1100000-0000-4000-8000-000000000001';
  v_households uuid[] := array[
    (select val from p3_fixture where key = 'household_one')::uuid,
    (select val from p3_fixture where key = 'household_two')::uuid
  ];
  v_key integer;
  v_state text[] := array['disabled', 'disabled', 'disabled'];
  v_revision bigint[] := array[0, 0, 0];
  v_effective timestamptz[] := array[null::timestamptz, null::timestamptz, null::timestamptz];
  v_row_effective timestamptz[] := array[null::timestamptz, null::timestamptz, null::timestamptz];
  v_ops integer[] := array[0, 0, 0];
  v_enables integer[] := array[0, 0, 0];
  v_action text;
  v_kind text;
  v_command jsonb;
  v_operation uuid;
  v_result jsonb;
  v_expected_result text;
  v_expected_revision bigint;
  v_other integer;
  v_contamination boolean;
  v_effective_match boolean;
  v_snap_state text;
  v_snap_revision bigint;
  v_snap_effective timestamptz;
  v_actual_state text;
  v_actual_revision bigint;
  v_actual_effective timestamptz;
begin
  for i in 1..100 loop
    v_key := i % 3; -- 0 personal, 1 H1, 2 H2
    v_ops[v_key + 1] := v_ops[v_key + 1] + 1;
    -- Jede fuenfte Operation auf einem Schluessel wiederholt den Stand (noop).
    if v_ops[v_key + 1] % 5 = 0 then
      v_action := case when v_state[v_key + 1] = 'enabled' then 'enable' else 'disable' end;
    else
      v_action := case when v_state[v_key + 1] = 'enabled' then 'disable' else 'enable' end;
    end if;
    v_kind := case
      when v_key = 0 then 'personal_participation.' || v_action
      else 'household_participation.' || v_action
    end;
    v_command := case
      when v_key = 0 then jsonb_build_object('kind', v_kind)
      else jsonb_build_object('kind', v_kind, 'householdId', v_households[v_key]::text)
    end;
    v_operation := ('a6000000-0000-4000-8000-' || lpad(to_hex(i), 12, '0'))::uuid;

    v_expected_result := case
      when v_action = case when v_state[v_key + 1] = 'enabled' then 'enable' else 'disable' end
        then 'noop'
      else 'accepted'
    end;
    v_expected_revision := case
      when v_expected_result = 'noop' then v_revision[v_key + 1]
      else v_revision[v_key + 1] + 1
    end;

    -- Momentaufnahme der anderen Schluessel (state, revision, effective_at).
    v_contamination := false;
    perform tests.authenticate_as(v_actor);
    v_result := public.apply_gamification_command(v_operation, v_command);
    perform tests.as_postgres();

    for v_other in 0..2 loop
      if v_other = v_key then continue; end if;
      if v_other = 0 then
        select state, participation_revision, effective_at
          into v_snap_state, v_snap_revision, v_snap_effective
        from public.gamification_personal_participation
        where owner_account_id = v_actor;
      else
        select state, participation_revision, effective_at
          into v_snap_state, v_snap_revision, v_snap_effective
        from public.gamification_household_participation
        where owner_account_id = v_actor and household_id = v_households[v_other];
      end if;
      -- Ein noch nie beruehrter Schluessel hat noch keine Zeile: er gilt als
      -- unveraenderter Default (disabled, Revision 0, kein Effective At).
      if coalesce(v_snap_state, 'disabled') is distinct from v_state[v_other + 1]
         or coalesce(v_snap_revision, 0) is distinct from v_revision[v_other + 1]
         or v_snap_effective is distinct from v_row_effective[v_other + 1] then
        v_contamination := true;
      end if;
    end loop;

    -- Zielschluessel nach der Operation.
    if v_key = 0 then
      select state, participation_revision, effective_at
        into v_actual_state, v_actual_revision, v_actual_effective
      from public.gamification_personal_participation
      where owner_account_id = v_actor;
    else
      select state, participation_revision, effective_at
        into v_actual_state, v_actual_revision, v_actual_effective
      from public.gamification_household_participation
      where owner_account_id = v_actor and household_id = v_households[v_key];
    end if;

    if v_expected_result = 'accepted' then
      v_effective_match := (v_result -> 'response' ->> 'effectiveAt')::timestamptz
        = v_actual_effective;
      v_state[v_key + 1] := case when v_action = 'enable' then 'enabled' else 'disabled' end;
      v_revision[v_key + 1] := v_expected_revision;
      v_row_effective[v_key + 1] := v_actual_effective;
      if v_action = 'enable' then
        v_enables[v_key + 1] := v_enables[v_key + 1] + 1;
      end if;
    else
      -- noop: Zeile und effektiver Zeitpunkt bleiben unveraendert.
      v_effective_match := v_actual_effective is not distinct from v_row_effective[v_key + 1]
        and v_actual_revision = v_revision[v_key + 1]
        and v_actual_state = v_state[v_key + 1];
    end if;

    insert into p3_results values (
      i, v_key, v_action, v_expected_result,
      v_result ->> 'resultCode', v_expected_revision,
      ((v_result -> 'response' ->> 'revision')::bigint),
      v_contamination, v_effective_match
    );
  end loop;

  for v_key in 0..2 loop
    insert into p3_keys values (
      v_key, v_ops[v_key + 1], v_enables[v_key + 1],
      v_state[v_key + 1], v_revision[v_key + 1]
    );
  end loop;
end;
$$;

select is(
  (select count(*) from p3_results),
  100::bigint,
  '100 gemischte Participation-Operationen wurden geliefert'
);
select is(
  (select count(*) from p3_results where actual_result is distinct from expected_result),
  0::bigint,
  'Jede Operation oeffnet oder schliesst nur ihr eigenes Intervall (accepted/noop)'
);
select is(
  (select count(*) from p3_results where actual_revision is distinct from expected_revision),
  0::bigint,
  'Revisionen zaehlen nur eigene akzeptierte Uebergaenge'
);
select is(
  (select count(*) from p3_results where contamination),
  0::bigint,
  'Kein Household-Opt-out veraendert Personal- oder Fremdschluessel-Zustand'
);
select is(
  (select count(*) from p3_results where not effective_at_match),
  0::bigint,
  'Effective At bleibt schluesseleigen und noop-stabil'
);
select is(
  (select (select enables from p3_keys where key_index = 0)::text
     || '/' || coalesce((
       select count(*)::text from public.gamification_personal_intervals
       where owner_account_id = 'a1100000-0000-4000-8000-000000000001'::uuid
     ), '0')
     || '/' || coalesce((
       select count(*)::text from public.gamification_personal_intervals
       where owner_account_id = 'a1100000-0000-4000-8000-000000000001'::uuid
         and ended_at is null
     ), '0')),
  (select enables::text || '/' || enables::text || '/'
     || case when final_state = 'enabled' then '1' else '0' end
   from p3_keys where key_index = 0),
  'Personal-Intervalle: ein Eintrag je Enable, offener Eintrag nur bei enabled'
);
select is(
  (select count(*)::text from public.gamification_household_intervals
   where owner_account_id = 'a1100000-0000-4000-8000-000000000001'::uuid
     and household_id = :'household_one'::uuid)
  || '/' || coalesce((
    select count(*)::text from public.gamification_household_intervals
    where owner_account_id = 'a1100000-0000-4000-8000-000000000001'::uuid
      and household_id = :'household_one'::uuid and ended_at is null
  ), '0'),
  (select enables::text || '/'
     || case when final_state = 'enabled' then '1' else '0' end
   from p3_keys where key_index = 1),
  'Household-H1-Intervalle folgen nur dem eigenen Schluessel'
);
select is(
  (select count(*)::text from public.gamification_household_intervals
   where owner_account_id = 'a1100000-0000-4000-8000-000000000001'::uuid
     and household_id = :'household_two'::uuid)
  || '/' || coalesce((
    select count(*)::text from public.gamification_household_intervals
    where owner_account_id = 'a1100000-0000-4000-8000-000000000001'::uuid
      and household_id = :'household_two'::uuid and ended_at is null
  ), '0'),
  (select enables::text || '/'
     || case when final_state = 'enabled' then '1' else '0' end
   from p3_keys where key_index = 2),
  'Household-H2-Intervalle folgen nur dem eigenen Schluessel'
);

select * from finish();
rollback;
