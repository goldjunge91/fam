-- fam-gqde Task 11.7: Property 19 — Zeitversionen halten historische Tage stabil.
-- 100 akzeptierte Outcomes vor und nach einer Timezone-Revision plus 50
-- nachtraegliche (backdated) Outcomes in der historischen Version. Erwartung:
-- der Domain Day folgt der zum occurred_at wirksamen IANA-Version; spaetere
-- Timezone-Wechsel verschieben gespeicherte Tage nicht; Future Days bleiben
-- aus der Tagesprojektion ausgeschlossen. Die zweite Version wird mit
-- synthetischem effective_at eingespielt, damit die Epochenfenster nicht von
-- der Wanduhr abhaengen.
begin;
\ir helpers.sql
select plan(10);

select tests.create_user('a1900000-0000-4000-8000-000000000001', 'p19-account@fam.test');
select tests.authenticate_as('a1900000-0000-4000-8000-000000000001');
select public.set_gamification_timezone(
  'account', 'a1900000-0000-4000-8000-000000000001'::uuid, 'UTC'
);
select public.apply_gamification_command(
  'a2900000-0000-4000-8000-000000000001'::uuid,
  '{"kind":"personal_participation.enable"}'::jsonb
);
select tests.as_postgres();

-- Version 2 mit synthetischem Wirksamkeitszeitpunkt (eine Stunde in der
-- Zukunft): das Epochenfenster [Intervallstart, v2_eff) ist deterministisch.
insert into public.gamification_account_timezone_versions (
  owner_account_id, timezone_name, effective_at, timezone_revision
) values (
  'a1900000-0000-4000-8000-000000000001'::uuid,
  'Europe/Berlin',
  clock_timestamp() + interval '1 hour',
  2
);

create temp table p19_results (
  tag text not null,
  iteration integer not null,
  accepted boolean not null,
  day_ok boolean not null,
  revision_ok boolean not null,
  primary key (tag, iteration)
) on commit drop;

-- Phase 1: 50 Outcomes unter Version 1 (UTC), occurred innerhalb der Epoche.
do $$
declare
  i integer;
  v_actor uuid := 'a1900000-0000-4000-8000-000000000001';
  v_epoch_start timestamptz;
  v_occurred timestamptz;
  v_completion uuid;
  v_operation uuid;
  v_command jsonb;
  v_result jsonb;
  v_stored_day date;
  v_stored_rev bigint;
begin
  select greatest(
      (select min(timezone_version.effective_at)
       from public.gamification_account_timezone_versions as timezone_version
       where timezone_version.owner_account_id = v_actor),
      (select min(personal_interval.started_at)
       from public.gamification_personal_intervals as personal_interval
       where personal_interval.owner_account_id = v_actor)
    ) into v_epoch_start;
  for i in 1..50 loop
    v_occurred := date_trunc('milliseconds', v_epoch_start + make_interval(secs => i));
    v_completion := ('c1900000-0000-4000-8000-' || lpad(to_hex(i), 12, '0'))::uuid;
    v_operation := ('c6900000-0000-4000-8000-' || lpad(to_hex(i), 12, '0'))::uuid;
    insert into public.gamification_private_evidence (
      id, owner_account_id, source_type, source_definition_version,
      source_completion_id, operation_id, action, occurred_at, domain_day, payload
    ) values (
      gen_random_uuid(), v_actor, 'private_meal_log_saved', 1,
      v_completion, v_operation, 'complete', v_occurred,
      (v_occurred at time zone 'UTC')::date,
      jsonb_build_object('iteration', i)
    );
    v_command := jsonb_build_object(
      'kind', 'source_outcome.complete',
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
    v_result := public.apply_gamification_command(v_operation, v_command);
    perform tests.as_postgres();
    select outcome.domain_day, outcome.timezone_revision
      into v_stored_day, v_stored_rev
    from public.gamification_source_outcomes as outcome
    where outcome.scope_type = 'account'
      and outcome.scope_id = v_actor
      and outcome.source_completion_id = v_completion;
    insert into p19_results values (
      'phase1', i,
      (v_result ->> 'resultCode') = 'accepted',
      v_stored_day = (v_occurred at time zone 'UTC')::date,
      v_stored_rev = 1
    );
  end loop;
end;
$$;

-- Phase 2: 50 Outcomes unter Version 2 (Europe/Berlin) plus Stabilitaets-
-- und Backdated-Lauf in der historischen Version.
do $$
declare
  i integer;
  v_actor uuid := 'a1900000-0000-4000-8000-000000000001';
  v_interval_start timestamptz;
  v_eff2 timestamptz;
  v_occurred timestamptz;
  v_backdated timestamptz;
  v_completion uuid;
  v_operation uuid;
  v_command jsonb;
  v_result jsonb;
  v_stored_day date;
  v_stored_rev bigint;
  v_phase1_day date;
  v_phase1_expected date;
  v_phase1_occurred timestamptz;
begin
  select personal_interval.started_at into v_interval_start
  from public.gamification_personal_intervals as personal_interval
  where personal_interval.owner_account_id = v_actor
    and personal_interval.ended_at is null;
  select timezone_version.effective_at into v_eff2
  from public.gamification_account_timezone_versions as timezone_version
  where timezone_version.owner_account_id = v_actor
    and timezone_version.timezone_revision = 2;
  for i in 51..100 loop
    v_occurred := date_trunc('milliseconds', v_eff2 + make_interval(secs => i));
    v_completion := ('c1900000-0000-4000-8000-' || lpad(to_hex(i), 12, '0'))::uuid;
    v_operation := ('c6900000-0000-4000-8000-' || lpad(to_hex(i), 12, '0'))::uuid;
    insert into public.gamification_private_evidence (
      id, owner_account_id, source_type, source_definition_version,
      source_completion_id, operation_id, action, occurred_at, domain_day, payload
    ) values (
      gen_random_uuid(), v_actor, 'private_meal_log_saved', 1,
      v_completion, v_operation, 'complete', v_occurred,
      (v_occurred at time zone 'Europe/Berlin')::date,
      jsonb_build_object('iteration', i)
    );
    v_command := jsonb_build_object(
      'kind', 'source_outcome.complete',
      'scopeType', 'account',
      'scopeId', v_actor::text,
      'sourceType', 'private_meal_log_saved',
      'sourceCompletionId', v_completion::text,
      'occurredAt', v_occurred::text,
      'domainDay', ((v_occurred at time zone 'Europe/Berlin')::date)::text,
      'timezoneRevision', 2,
      'payload', jsonb_build_object('iteration', i)
    );
    perform tests.authenticate_as(v_actor);
    v_result := public.apply_gamification_command(v_operation, v_command);
    perform tests.as_postgres();
    select outcome.domain_day, outcome.timezone_revision
      into v_stored_day, v_stored_rev
    from public.gamification_source_outcomes as outcome
    where outcome.scope_type = 'account'
      and outcome.scope_id = v_actor
      and outcome.source_completion_id = v_completion;
    insert into p19_results values (
      'phase2', i,
      (v_result ->> 'resultCode') = 'accepted',
      v_stored_day = (v_occurred at time zone 'Europe/Berlin')::date,
      v_stored_rev = 2
    );

    -- Stabilitaet: der gespeicherte Phase-1-Tag bleibt unveraendert.
    v_phase1_occurred := date_trunc(
      'milliseconds',
      v_interval_start + make_interval(secs => i - 50)
    );
    select outcome.domain_day into v_phase1_day
    from public.gamification_source_outcomes as outcome
    where outcome.scope_type = 'account'
      and outcome.scope_id = v_actor
      and outcome.source_completion_id =
        ('c1900000-0000-4000-8000-' || lpad(to_hex(i - 50), 12, '0'))::uuid;
    v_phase1_expected := (v_phase1_occurred at time zone 'UTC')::date;
    insert into p19_results values (
      'stable', i - 50, true, v_phase1_day = v_phase1_expected, true
    );

    -- Backdated: neuer Vorgang mit occurred_at in der historischen Version,
    -- innerhalb des bestaetigten Intervalls [Intervallstart, v_eff2).
    v_backdated := date_trunc(
      'milliseconds',
      v_interval_start + make_interval(secs => 100 + i - 50)
    );
    v_completion := ('c1910000-0000-4000-8000-' || lpad(to_hex(i - 50), 12, '0'))::uuid;
    v_operation := ('c6910000-0000-4000-8000-' || lpad(to_hex(i - 50), 12, '0'))::uuid;
    insert into public.gamification_private_evidence (
      id, owner_account_id, source_type, source_definition_version,
      source_completion_id, operation_id, action, occurred_at, domain_day, payload
    ) values (
      gen_random_uuid(), v_actor, 'private_meal_log_saved', 1,
      v_completion, v_operation, 'complete', v_backdated,
      (v_backdated at time zone 'UTC')::date,
      jsonb_build_object('iteration', i - 50, 'backdated', true)
    );
    v_command := jsonb_build_object(
      'kind', 'source_outcome.complete',
      'scopeType', 'account',
      'scopeId', v_actor::text,
      'sourceType', 'private_meal_log_saved',
      'sourceCompletionId', v_completion::text,
      'occurredAt', v_backdated::text,
      'domainDay', ((v_backdated at time zone 'UTC')::date)::text,
      'timezoneRevision', 1,
      'payload', jsonb_build_object('iteration', i - 50, 'backdated', true)
    );
    perform tests.authenticate_as(v_actor);
    v_result := public.apply_gamification_command(v_operation, v_command);
    perform tests.as_postgres();
    select outcome.domain_day, outcome.timezone_revision
      into v_stored_day, v_stored_rev
    from public.gamification_source_outcomes as outcome
    where outcome.scope_type = 'account'
      and outcome.scope_id = v_actor
      and outcome.source_completion_id = v_completion;
    insert into p19_results values (
      'backdated', i - 50,
      (v_result ->> 'resultCode') = 'accepted',
      v_stored_day = (v_backdated at time zone 'UTC')::date,
      v_stored_rev = 1
    );
  end loop;

  -- Future Day: akzeptiertes Outcome drei Tage in der Zukunft; die
  -- Tagesprojektion darf es nicht vor Tagesbeginn zaehlen (Req. 20.9).
  v_occurred := date_trunc('milliseconds', v_eff2 + interval '3 days');
  v_completion := 'c1920000-0000-4000-8000-000000000001'::uuid;
  v_operation := 'c6920000-0000-4000-8000-000000000001'::uuid;
  insert into public.gamification_private_evidence (
    id, owner_account_id, source_type, source_definition_version,
    source_completion_id, operation_id, action, occurred_at, domain_day, payload
  ) values (
    gen_random_uuid(), v_actor, 'private_meal_log_saved', 1,
    v_completion, v_operation, 'complete', v_occurred,
    (v_occurred at time zone 'Europe/Berlin')::date,
    '{"future": true}'::jsonb
  );
  v_command := jsonb_build_object(
    'kind', 'source_outcome.complete',
    'scopeType', 'account',
    'scopeId', v_actor::text,
    'sourceType', 'private_meal_log_saved',
    'sourceCompletionId', v_completion::text,
    'occurredAt', v_occurred::text,
    'domainDay', ((v_occurred at time zone 'Europe/Berlin')::date)::text,
    'timezoneRevision', 2,
    'payload', '{"future": true}'::jsonb
  );
  perform tests.authenticate_as(v_actor);
  v_result := public.apply_gamification_command(v_operation, v_command);
  perform tests.as_postgres();
  insert into p19_results values (
    'future', 1, (v_result ->> 'resultCode') = 'accepted', true, true
  );
end;
$$;

select is(
  (select count(*) from p19_results where tag in ('phase1', 'phase2', 'backdated', 'future')),
  151::bigint,
  '100 Versions-Outcomes plus 50 Backdated-Outcomes plus ein Future-Outcome geliefert'
);
select is(
  (select count(*) from p19_results where not accepted),
  0::bigint,
  'Jede Operation nutzt die zum occurred_at wirksame Zeitversion (accepted)'
);
select is(
  (select count(*) from p19_results where not day_ok),
  0::bigint,
  'Domain Day folgt der zum occurred_at wirksamen IANA-Version'
);
select is(
  (select count(*) from p19_results where not revision_ok),
  0::bigint,
  'Gespeicherte Timezone-Revision ist die wirksame Version'
);
select is(
  (select count(*) from p19_results where tag = 'stable' and not day_ok),
  0::bigint,
  'Spaeterer Timezone-Wechsel verschiebt gespeicherte historische Tage nicht'
);
select is(
  (select coalesce(
      max(active_day.domain_day),
      (now() at time zone 'Europe/Berlin')::date - 1
    ) <= (now() at time zone 'Europe/Berlin')::date
   from public.gamification_personal_active_days as active_day
   where active_day.owner_account_id = 'a1900000-0000-4000-8000-000000000001'::uuid
     and active_day.state = 'active'),
  true,
  'Future Days bleiben aus der Tagesprojektion ausgeschlossen'
);

-- Gezielte Grenzfaelle: veraltete Revision, falscher Domain Day, Backdated
-- ohne passende Evidence-Zeit.
select tests.authenticate_as('a1900000-0000-4000-8000-000000000001');
select throws_ok(
  $$ select public.apply_gamification_command(
    'a7900000-0000-4000-8000-000000000001'::uuid,
    format(
      '{"kind":"source_outcome.complete","scopeType":"account","scopeId":"a1900000-0000-4000-8000-000000000001","sourceType":"private_meal_log_saved","sourceCompletionId":"c9900000-0000-4000-8000-000000000001","occurredAt":"%s","domainDay":"%s","timezoneRevision":1,"payload":{}}',
      (select (effective_at + interval '2 hours')::text
       from public.gamification_account_timezone_versions
       where owner_account_id = 'a1900000-0000-4000-8000-000000000001'::uuid
         and timezone_revision = 2),
      (select ((effective_at + interval '2 hours') at time zone 'Europe/Berlin')::date
       from public.gamification_account_timezone_versions
       where owner_account_id = 'a1900000-0000-4000-8000-000000000001'::uuid
         and timezone_revision = 2)
    )::jsonb
  ) $$,
  '22023',
  'gamification_timezone_revision_stale',
  'Veraltete Timezone-Revision wird abgelehnt'
);
select throws_ok(
  $$ select public.apply_gamification_command(
    'a7900000-0000-4000-8000-000000000002'::uuid,
    format(
      '{"kind":"source_outcome.complete","scopeType":"account","scopeId":"a1900000-0000-4000-8000-000000000001","sourceType":"private_meal_log_saved","sourceCompletionId":"c9900000-0000-4000-8000-000000000002","occurredAt":"%s","domainDay":"%s","timezoneRevision":2,"payload":{}}',
      (select (effective_at + interval '2 hours')::text
       from public.gamification_account_timezone_versions
       where owner_account_id = 'a1900000-0000-4000-8000-000000000001'::uuid
         and timezone_revision = 2),
      (select (((effective_at + interval '2 hours') at time zone 'Europe/Berlin')::date - 1)::text
       from public.gamification_account_timezone_versions
       where owner_account_id = 'a1900000-0000-4000-8000-000000000001'::uuid
         and timezone_revision = 2)
    )::jsonb
  ) $$,
  '22023',
  'gamification_domain_day_mismatch',
  'Domain Day muss zur wirksamen Zeitversion passen'
);
select tests.as_postgres();
insert into public.gamification_private_evidence (
  id, owner_account_id, source_type, source_definition_version,
  source_completion_id, operation_id, action, occurred_at, domain_day, payload
)
select
  gen_random_uuid(),
  'a1900000-0000-4000-8000-000000000001'::uuid,
  'private_meal_log_saved',
  1,
  'c9900000-0000-4000-8000-000000000003'::uuid,
  'a7900000-0000-4000-8000-000000000003'::uuid,
  'complete',
  date_trunc('milliseconds', effective_at + interval '2 hours'),
  (date_trunc('milliseconds', effective_at + interval '2 hours')
    at time zone 'Europe/Berlin')::date,
  '{}'::jsonb
from public.gamification_account_timezone_versions
where owner_account_id = 'a1900000-0000-4000-8000-000000000001'::uuid
  and timezone_revision = 2;
select tests.authenticate_as('a1900000-0000-4000-8000-000000000001');
select throws_ok(
  $$ select public.apply_gamification_command(
    'a7900000-0000-4000-8000-000000000003'::uuid,
    format(
      '{"kind":"source_outcome.complete","scopeType":"account","scopeId":"a1900000-0000-4000-8000-000000000001","sourceType":"private_meal_log_saved","sourceCompletionId":"c9900000-0000-4000-8000-000000000003","occurredAt":"%s","domainDay":"%s","timezoneRevision":2,"payload":{}}',
      (select date_trunc('milliseconds', effective_at + interval '3 hours')::text
       from public.gamification_account_timezone_versions
       where owner_account_id = 'a1900000-0000-4000-8000-000000000001'::uuid
         and timezone_revision = 2),
      (select (date_trunc('milliseconds', effective_at + interval '3 hours')
         at time zone 'Europe/Berlin')::date
       from public.gamification_account_timezone_versions
       where owner_account_id = 'a1900000-0000-4000-8000-000000000001'::uuid
         and timezone_revision = 2)
    )::jsonb
  ) $$,
  '22023',
  'gamification_evidence_mismatch',
  'Backdated ohne passende Evidence-Zeit wird abgelehnt'
);
select tests.as_postgres();

select is(
  (select count(*) from public.gamification_command_results as results
   where results.actor_account_id = 'a1900000-0000-4000-8000-000000000001'::uuid
     and results.command_kind like 'source_outcome.%'),
  151::bigint,
  'Ledger enthaelt nur die akzeptierten Versions-Operationen'
);

select * from finish();
rollback;
