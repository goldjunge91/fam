-- fam-2j83: focused command-boundary and source-revision evidence.
--
-- Aufbau: Setup laeuft committet (Autocommit), weil die Admin-Fernsession
-- Trigger, Sequenz und Aufräumfunktion nur committet sehen kann. Die
-- Assertionstransaktion beginnt danach. Der Teardown am Dateiende baut
-- alles committete wieder ab, damit der CI-Check 'Schema-Diff muss leer
-- sein' kein Test-Doppel sieht (urspruengliche Ursache des roten Jobs).
drop schema if exists tests cascade;
create schema tests;

create extension if not exists dblink with schema extensions;

create or replace function tests.wait_for_session_wait_event(
  p_application_name text,
  p_wait_event text
)
returns boolean
language plpgsql
as $$
declare
  v_deadline timestamptz := pg_catalog.clock_timestamp() + interval '3 seconds';
begin
  loop
    if exists (
      select 1
      from pg_catalog.pg_stat_activity as activity
      where activity.application_name = p_application_name
        and activity.wait_event = p_wait_event
    ) then
      return true;
    end if;

    exit when pg_catalog.clock_timestamp() >= v_deadline;
    perform pg_catalog.pg_sleep(0.02);
  end loop;

  return false;
end;
$$;

-- dblink_get_result kann die Schlussmeldung der Fernsession ungelesen
-- zuruecklassen; ein direkter Folgebefehl scheitert dann mit "another command
-- is already in progress". Der Retry wartet mit einem Socket-Drain, bis die
-- Fernsession wirklich bereit ist (Muster aus 12_meal_plan_completion.test.sql).
create or replace function tests.dblink_exec_with_drain(
  p_connection text,
  p_sql text
)
returns text
language plpgsql
as $$
declare
  attempt integer;
begin
  for attempt in 1..40 loop
    begin
      return extensions.dblink_exec(p_connection, p_sql);
    exception
      when others then
        if sqlerrm not like '%another command is already in progress%' then
          raise;
        end if;
        perform extensions.dblink_is_busy(p_connection);
        perform pg_catalog.pg_sleep(0.05);
    end;
  end loop;

  raise exception 'dblink_exec auf Verbindung % blieb blockiert', p_connection;
end;
$$;

-- Race-Restdaten: Die Fernsessions committen ihre Daten ausserhalb der
-- Testtransaktion. Der Append-only-Guard der Intervalle sperrt jedes Delete.
-- Der Aufruf laeuft ueber supabase_admin mit pausierten Triggern; diese
-- Funktion enthaelt nur die feste Loeschreihenfolge der Testreste.
create or replace function tests.cleanup_gamification_race_data(
  p_user_id uuid,
  p_household_id uuid
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  delete from public.gamification_projection_jobs
  where household_evidence_id in (
    select id from public.gamification_household_evidence
    where household_id = p_household_id
  );
  delete from public.gamification_source_outcomes
  where scope_type = 'household' and scope_id = p_household_id;
  delete from public.gamification_source_operations
  where actor_account_id = p_user_id;
  delete from public.gamification_command_results
  where actor_account_id = p_user_id;
  delete from public.gamification_household_evidence
  where household_id = p_household_id;
  delete from public.gamification_household_intervals
  where household_id = p_household_id;
  delete from public.gamification_household_participation
  where household_id = p_household_id;
  delete from public.gamification_household_timezone_versions
  where household_id = p_household_id;
  delete from public.household_members
  where household_id = p_household_id;
  delete from public.households
  where id = p_household_id;
  delete from public.profiles
  where id = p_user_id;
  delete from auth.users
  where id = p_user_id;
end;
$$;

-- Erzwungener Projection-Fehler: Das Test-DDL laeuft committet ueber eine
-- Admin-Fernsession. CREATE TRIGGER in der Haupttransaktion wuerde die
-- Job-Tabelle bis zum Rollback sperren und dblink-Fernsessions blockieren.
-- Der Trigger laesst nur den ersten Completed-Insert zur Test-Evidence
-- scheitern. Der Block entfernt Restdaten frueherer Laeufe; der Abbau am
-- Dateiende raeumt die committeten Objekte wieder ab, damit die lokale
-- Datenbank dem deklarierten Schema entspricht (CI: Schema-Diff muss leer
-- sein). Die Fernsession braucht ihr eigenes committetes Schema `tests`,
-- weil sie das uncommittete Schema der Haupttransaktion nicht sieht.
-- Die Verbindung nutzt supabase_admin, weil nur diese Rolle Trigger pausieren
-- und Append-only-Restdaten entfernen darf.

select extensions.dblink_connect(
  'gamification_admin',
  pg_catalog.format(
    'host=supabase_db_fam port=5432 dbname=%s user=supabase_admin password=postgres connect_timeout=3 application_name=gamification_admin',
    pg_catalog.current_database()
  )
);
select extensions.dblink_exec(
  'gamification_admin',
  $ddl$
    drop trigger if exists tests_fail_first_projection_job on public.gamification_projection_jobs;
    drop function if exists tests.fail_first_projection_job();
    drop sequence if exists tests.gamification_projection_failure_once;
    create schema if not exists tests;
    create sequence tests.gamification_projection_failure_once;
    create function tests.fail_first_projection_job()
    returns trigger
    language plpgsql
    security definer
    set search_path = ''
    as $body$
    begin
      if new.household_evidence_id = 'b4000000-0000-4000-8000-000000000003'::uuid
         and new.status = 'completed' then
        if pg_catalog.nextval('tests.gamification_projection_failure_once'::regclass) = 1 then
          raise exception 'forced projection failure';
        end if;
      end if;
      return new;
    end;
    $body$;
    create trigger tests_fail_first_projection_job
      before insert on public.gamification_projection_jobs
      for each row execute function tests.fail_first_projection_job();
  $ddl$
);

begin;

\ir helpers.sql

select no_plan();
select tests.as_postgres();

select tests.create_user(
  'b1000000-0000-4000-8000-000000000001',
  'gamification-command-alice@example.invalid'
);
select tests.authenticate_as('b1000000-0000-4000-8000-000000000001');

select is(
  (
    select string_agg(source_type || ':' || scope_type, ',' order by source_type)
    from public.gamification_source_definitions
    where version = 1
  ),
  'cooking_session_completed:household,inventory_consumed:household,inventory_wasted:household,meal_plan_completed:household,private_meal_log_saved:account,recipe_contributed:household,shopping_run_completed:household',
  'SQL seed contract uses the TypeScript source scopes'
);
select throws_ok(
  $$ select public.apply_gamification_command(
    'b9000000-0000-4000-8000-000000000001'::uuid,
    '{"kind":"source_outcome.complete","scopeType":"account","scopeId":"b1000000-0000-4000-8000-000000000001","sourceType":"cooking_session_completed","sourceCompletionId":"b9000000-0000-4000-8000-000000000011","occurredAt":"2026-11-24T12:00:00Z","domainDay":"2026-11-24","timezoneRevision":1,"payload":{}}'::jsonb
  ) $$,
  '22023',
  'invalid_payload: Source Scope passt nicht zum Source Type',
  'SQL weist Household Source mit Account Scope ab'
);
select throws_ok(
  $$ select public.apply_gamification_command(
    'b9000000-0000-4000-8000-000000000002'::uuid,
    '{"kind":"source_outcome.complete","scopeType":"household","scopeId":"b1000000-0000-4000-8000-000000000001","sourceType":"private_meal_log_saved","sourceCompletionId":"b1000000-0000-4000-8000-000000000012","occurredAt":"2026-11-24T12:00:00Z","domainDay":"2026-11-24","timezoneRevision":1,"payload":{}}'::jsonb
  ) $$,
  '22023',
  'invalid_payload: Source Scope passt nicht zum Source Type',
  'SQL weist Account Source mit Household Scope ab'
);

select ok(
  has_function_privilege(
    'authenticated',
    'public.apply_gamification_command(uuid,jsonb)',
    'execute'
  ),
  'authenticated kann die einzige generische Boundary ausfuehren'
);
select ok(
  position(
    'pg_advisory_xact_lock' in pg_get_functiondef('public.apply_gamification_command(uuid,jsonb)'::regprocedure)
  ) > 0,
  'die Boundary verwendet einen Advisory Lock'
);
select ok(
  position(
    'projection_pending' in pg_get_functiondef('public.apply_gamification_command(uuid,jsonb)'::regprocedure)
  ) > 0,
  'die Boundary enthaelt den Projection-Pending-Recovery-Pfad'
);
select ok(
  position(
    'normalized_command' in pg_get_functiondef('public.apply_gamification_command(uuid,jsonb)'::regprocedure)
  ) > 0,
  'die Boundary persistiert den normalisierten Command'
);
select ok(
  to_regclass('public.gamification_projection_jobs')
    = 'public.gamification_projection_jobs'::regclass,
  'Projection Jobs sind in der geschuetzten Command-Owner-Datei deklariert'
);
select ok(
  (select relrowsecurity
   from pg_catalog.pg_class
   where oid = 'public.gamification_projection_jobs'::regclass),
  'Projection Jobs erzwingen RLS'
);
select ok(
  not has_table_privilege(
    'authenticated',
    'public.gamification_projection_jobs',
    'insert'
  )
  and not has_table_privilege(
    'authenticated',
    'public.gamification_projection_jobs',
    'select'
  )
  and has_table_privilege(
    'service_role',
    'public.gamification_projection_jobs',
    'insert'
  )
  and has_table_privilege(
    'service_role',
    'public.gamification_projection_jobs',
    'update'
  ),
  'Projection Jobs bleiben serverseitig und fuer Clients nicht schreibbar'
);
select ok(
  exists (
    select 1
    from pg_catalog.pg_constraint
    where conrelid = 'public.gamification_projection_jobs'::regclass
      and conname = 'gamification_projection_jobs_one_evidence_check'
      and pg_get_constraintdef(oid) like '%household_evidence_id%'
      and pg_get_constraintdef(oid) like '%private_evidence_id%'
  )
  and exists (
    select 1
    from pg_catalog.pg_constraint
    where conrelid = 'public.gamification_projection_jobs'::regclass
      and conname = 'gamification_projection_jobs_status_check'
      and pg_get_constraintdef(oid) like '%pending%'
      and pg_get_constraintdef(oid) like '%completed%'
  ),
  'Projection Job Constraints sichern genau eine Evidence und projection_pending-Recovery'
);
select ok(
  position(
    'gamification_projection_jobs' in pg_get_functiondef(
      'private.apply_gamification_projection(text,uuid,text,uuid,uuid,bigint,text)'::regprocedure
    )
  ) > 0
  and position(
    'projection_pending' in pg_get_functiondef(
      'private.apply_gamification_projection(text,uuid,text,uuid,uuid,bigint,text)'::regprocedure
    )
  ) > 0,
  'Projection Savepoint schreibt Pending Jobs fuer die spaetere Reconciliation'
);

select public.set_gamification_timezone(
  'account',
  'b1000000-0000-4000-8000-000000000001'::uuid,
  'UTC'
) as account_timezone;
select is(
  (select max(timezone_revision)::text from public.gamification_account_timezone_versions
   where owner_account_id = 'b1000000-0000-4000-8000-000000000001'::uuid),
  '1',
  'Account-Timezone startet mit Revision 1'
);

select (public.apply_gamification_command(
  'b2000000-0000-4000-8000-000000000001'::uuid,
  '{"kind":"personal_participation.enable"}'::jsonb
)->>'resultCode') as personal_enable_result \gset
select is(:'personal_enable_result'::text, 'accepted'::text, 'Personal Enable wird ueber die Boundary angenommen');
select is(
  (select state from public.gamification_personal_participation
   where owner_account_id = 'b1000000-0000-4000-8000-000000000001'::uuid),
  'enabled',
  'Personal Participation ist nach Enable aktiv'
);
select is(
  (select participation_revision::text from public.gamification_personal_participation
   where owner_account_id = 'b1000000-0000-4000-8000-000000000001'::uuid),
  '1',
  'Personal Enable erzeugt Revision 1'
);
select is(
  (select count(*)::text from public.gamification_personal_intervals
   where owner_account_id = 'b1000000-0000-4000-8000-000000000001'::uuid),
  '1',
  'Personal Enable oeffnet genau ein Intervall'
);

select (public.apply_gamification_command(
  'b2000000-0000-4000-8000-000000000001'::uuid,
  '{"kind":"personal_participation.enable"}'::jsonb
)->>'resultCode') as personal_retry_result \gset
select is(:'personal_retry_result'::text, 'accepted'::text, 'Identischer Personal Retry liefert das gespeicherte Ergebnis');
select tests.as_postgres();
select is(
  (select count(*)::text from public.gamification_command_results
   where actor_account_id = 'b1000000-0000-4000-8000-000000000001'::uuid
     and operation_id = 'b2000000-0000-4000-8000-000000000001'::uuid),
  '1',
  'Identischer Retry erzeugt kein zweites Command Result'
);
select tests.authenticate_as('b1000000-0000-4000-8000-000000000001');
select throws_ok(
  $$ select public.apply_gamification_command(
    'b2000000-0000-4000-8000-000000000001'::uuid,
    '{"kind":"personal_participation.disable"}'::jsonb
  ) $$,
  '23505',
  'operation_payload_mismatch',
  'Geaenderter Payload mit derselben Operation ID wird dauerhaft abgelehnt'
);

select (public.apply_gamification_command(
  'b2000000-0000-4000-8000-000000000002'::uuid,
  '{"kind":"personal_participation.disable"}'::jsonb
)->>'resultCode') as personal_disable_result \gset
select is(:'personal_disable_result'::text, 'accepted'::text, 'Personal Disable wird angenommen');
select is(
  (select participation_revision::text from public.gamification_personal_participation
   where owner_account_id = 'b1000000-0000-4000-8000-000000000001'::uuid),
  '2',
  'Personal Disable erzeugt Revision 2'
);
select is(
  (select count(*)::text from public.gamification_personal_intervals
   where owner_account_id = 'b1000000-0000-4000-8000-000000000001'::uuid
     and ended_at is not null),
  '1',
  'Personal Disable schliesst das bestaetigte Intervall'
);

select public.create_household('Gamification Command Household') as household_id \gset
select public.set_gamification_timezone('household', :'household_id'::uuid, 'UTC');
select public.apply_gamification_command(
  'b3000000-0000-4000-8000-000000000001'::uuid,
  jsonb_build_object('kind', 'household_participation.enable', 'householdId', :'household_id')
) as household_enable_response \gset
select is(
  (:'household_enable_response'::jsonb ->> 'resultCode'),
  'accepted',
  'Household Enable wird ueber dieselbe Boundary angenommen'
);
select (
  date_trunc(
    'milliseconds',
    (:'household_enable_response'::jsonb -> 'response' ->> 'effectiveAt')::timestamptz
      + interval '1 millisecond'
  )
)::text as household_source_at \gset
select (
  (:'household_source_at'::timestamptz at time zone 'UTC')::date
)::text as household_source_day \gset
select is(
  (select state from public.gamification_household_participation
   where owner_account_id = 'b1000000-0000-4000-8000-000000000001'::uuid
     and household_id = :'household_id'::uuid),
  'enabled',
  'Household Participation ist aktiv'
);
select is(
  (select participation_revision::text from public.gamification_household_participation
   where owner_account_id = 'b1000000-0000-4000-8000-000000000001'::uuid
     and household_id = :'household_id'::uuid),
  '1',
  'Household Participation startet mit eigener Revision 1'
);

select tests.as_postgres();
insert into public.gamification_household_evidence (
  id,
  household_id,
  actor_account_id,
  source_type,
  source_definition_version,
  source_completion_id,
  operation_id,
  action,
  occurred_at,
  domain_day,
  timezone_revision,
  payload
) values (
  'b4000000-0000-4000-8000-000000000001'::uuid,
  :'household_id'::uuid,
  'b1000000-0000-4000-8000-000000000001'::uuid,
  'cooking_session_completed',
  1,
  'b5000000-0000-4000-8000-000000000001'::uuid,
  'b6000000-0000-4000-8000-000000000001'::uuid,
  'complete',
  :'household_source_at'::timestamptz,
  :'household_source_day'::date,
  1,
  '{"evidence":"source-1"}'::jsonb
);
select tests.authenticate_as('b1000000-0000-4000-8000-000000000001');
select is(
  (public.apply_gamification_command(
    'b6000000-0000-4000-8000-000000000001'::uuid,
    jsonb_build_object(
      'kind', 'source_outcome.complete',
      'scopeType', 'household',
      'scopeId', :'household_id',
      'sourceType', 'cooking_session_completed',
      'sourceCompletionId', 'b5000000-0000-4000-8000-000000000001',
      'occurredAt', :'household_source_at',
      'domainDay', :'household_source_day',
      'timezoneRevision', 1,
      'payload', jsonb_build_object('evidence', 'source-1')
    )
  )->'response'->>'sourceRevision'),
  '1',
  'Complete speichert die erste serverautoritativa Source Revision'
);
select tests.as_postgres();
select is(
  (select state from public.gamification_source_outcomes
   where scope_type = 'household' and scope_id = :'household_id'::uuid
     and source_completion_id = 'b5000000-0000-4000-8000-000000000001'::uuid),
  'active',
  'Complete erzeugt ein aktives Source Outcome'
);
select is(
  (select projection_state from public.gamification_household_evidence
   where id = 'b4000000-0000-4000-8000-000000000001'::uuid),
  'projection_confirmed',
  'Erfolgreicher Fold bestaetigt die Evidence'
);
select is(
  (select status from public.gamification_projection_jobs
   where household_evidence_id = 'b4000000-0000-4000-8000-000000000001'::uuid),
  'completed',
  'Erfolgreicher Fold markiert den Projection Job als erledigt'
);
select is(
  (select count(*)::text from public.gamification_source_operations
   where actor_account_id = 'b1000000-0000-4000-8000-000000000001'::uuid),
  '1',
  'Complete schreibt genau eine Source Operation'
);

select tests.as_postgres();
insert into public.gamification_household_evidence (
  id, household_id, actor_account_id, source_type, source_definition_version,
  source_completion_id, operation_id, action, occurred_at, domain_day,
  timezone_revision, payload
) values (
  'b4000000-0000-4000-8000-000000000002'::uuid,
  :'household_id'::uuid,
  'b1000000-0000-4000-8000-000000000001'::uuid,
  'cooking_session_completed', 1,
  'b5000000-0000-4000-8000-000000000001'::uuid,
  'b6000000-0000-4000-8000-000000000002'::uuid,
  'reverse', :'household_source_at'::timestamptz, :'household_source_day'::date,
  1, '{"evidence":"source-1"}'::jsonb
);
select tests.authenticate_as('b1000000-0000-4000-8000-000000000001');
select is(
  (public.apply_gamification_command(
    'b6000000-0000-4000-8000-000000000002'::uuid,
    jsonb_build_object(
      'kind', 'source_outcome.reverse',
      'scopeType', 'household',
      'scopeId', :'household_id',
      'sourceType', 'cooking_session_completed',
      'sourceCompletionId', 'b5000000-0000-4000-8000-000000000001',
      'occurredAt', :'household_source_at',
      'domainDay', :'household_source_day',
      'timezoneRevision', 1,
      'payload', jsonb_build_object('evidence', 'source-1')
    )
  )->'response'->>'sourceRevision'),
  '2',
  'Reverse erhoeht die Source Revision'
);
select tests.as_postgres();
select is(
  (select state from public.gamification_source_outcomes
   where scope_type = 'household' and scope_id = :'household_id'::uuid
     and source_completion_id = 'b5000000-0000-4000-8000-000000000001'::uuid),
  'reversed',
  'Reverse setzt denselben logischen Vorgang auf reversed'
);
select is(
  (select count(*)::text from public.gamification_source_operations
   where logical_source_key = 'household:' || :'household_id' || ':cooking_session_completed:b5000000-0000-4000-8000-000000000001'),
  '2',
  'Complete und Reverse behalten denselben Logical Source Key'
);

select tests.as_postgres();
insert into public.gamification_household_evidence (
  id, household_id, actor_account_id, source_type, source_definition_version,
  source_completion_id, operation_id, action, occurred_at, domain_day,
  timezone_revision, payload
) values (
  'b4000000-0000-4000-8000-000000000004'::uuid,
  :'household_id'::uuid,
  'b1000000-0000-4000-8000-000000000001'::uuid,
  'cooking_session_completed', 1,
  'b5000000-0000-4000-8000-000000000001'::uuid,
  'b6000000-0000-4000-8000-000000000004'::uuid,
  'restore', :'household_source_at'::timestamptz, :'household_source_day'::date,
  1, '{"evidence":"source-1"}'::jsonb
);
select tests.authenticate_as('b1000000-0000-4000-8000-000000000001');
select is(
  (public.apply_gamification_command(
    'b6000000-0000-4000-8000-000000000004'::uuid,
    jsonb_build_object(
      'kind', 'source_outcome.restore',
      'scopeType', 'household',
      'scopeId', :'household_id',
      'sourceType', 'cooking_session_completed',
      'sourceCompletionId', 'b5000000-0000-4000-8000-000000000001',
      'occurredAt', :'household_source_at',
      'domainDay', :'household_source_day',
      'timezoneRevision', 1,
      'payload', jsonb_build_object('evidence', 'source-1')
    )
  )->'response'->>'sourceRevision'),
  '3',
  'Restore erzeugt die dritte Source Revision'
);
select tests.as_postgres();
select is(
  (select state from public.gamification_source_outcomes
   where scope_type = 'household' and scope_id = :'household_id'::uuid
     and source_completion_id = 'b5000000-0000-4000-8000-000000000001'::uuid),
  'active',
  'Restore setzt denselben logischen Vorgang wieder auf active'
);
select is(
  (select count(*)::text from public.gamification_source_operations
   where logical_source_key = 'household:' || :'household_id' || ':cooking_session_completed:b5000000-0000-4000-8000-000000000001'),
  '3',
  'Complete, Reverse und Restore behalten denselben Logical Source Key'
);
select tests.as_postgres();
insert into public.gamification_household_evidence (
  id, household_id, actor_account_id, source_type, source_definition_version,
  source_completion_id, operation_id, action, occurred_at, domain_day,
  timezone_revision, payload
) values (
  'b4000000-0000-4000-8000-000000000003'::uuid,
  :'household_id'::uuid,
  'b1000000-0000-4000-8000-000000000001'::uuid,
  'cooking_session_completed', 1,
  'b5000000-0000-4000-8000-000000000002'::uuid,
  'b6000000-0000-4000-8000-000000000003'::uuid,
  'complete', :'household_source_at'::timestamptz, :'household_source_day'::date,
  1, '{"evidence":"source-2"}'::jsonb
);
select tests.authenticate_as('b1000000-0000-4000-8000-000000000001');
select (public.apply_gamification_command(
  'b6000000-0000-4000-8000-000000000003'::uuid,
  jsonb_build_object(
    'kind', 'source_outcome.complete',
    'scopeType', 'household',
    'scopeId', :'household_id',
    'sourceType', 'cooking_session_completed',
    'sourceCompletionId', 'b5000000-0000-4000-8000-000000000002',
    'occurredAt', :'household_source_at',
    'domainDay', :'household_source_day',
    'timezoneRevision', 1,
    'payload', jsonb_build_object('evidence', 'source-2')
  )
)->>'resultCode') as pending_result \gset
select is(:'pending_result'::text, 'projection_pending'::text, 'Subblock-Fehler erhaelt Projection Pending');
select tests.as_postgres();
select is(
  (select state from public.gamification_source_outcomes
   where scope_type = 'household' and scope_id = :'household_id'::uuid
     and source_completion_id = 'b5000000-0000-4000-8000-000000000002'::uuid),
  'active',
  'Source Outcome bleibt trotz Projection-Fehler aktiv'
);
select is(
  (select projection_state from public.gamification_household_evidence
   where id = 'b4000000-0000-4000-8000-000000000003'::uuid),
  'projection_pending',
  'Evidence markiert den recoverable Projection Pending Zustand'
);
select is(
  (select status from public.gamification_projection_jobs
   where household_evidence_id = 'b4000000-0000-4000-8000-000000000003'::uuid),
  'pending',
  'Projection Job bleibt fuer Reconciliation pending'
);
select is(
  (select result_code from public.gamification_command_results
   where operation_id = 'b6000000-0000-4000-8000-000000000003'::uuid),
  'projection_pending',
  'Command Result speichert die Pending-Antwort'
);
select is(
  (select count(*)::text from public.gamification_source_operations
   where operation_id = 'b6000000-0000-4000-8000-000000000003'::uuid),
  '1',
  'Source Operation bleibt trotz Projection-Fehler genau einmal erhalten'
);
set local role service_role;
set local request.jwt.claim.role = 'service_role';
select (public.reconcile_gamification_projection(
  'b4000000-0000-4000-8000-000000000003'::uuid
)->>'projectionState') as reconciliation_state \gset
select is(:'reconciliation_state'::text, 'projection_confirmed'::text, 'Reconciliation verarbeitet gespeicherte Pending Evidence');
select tests.as_postgres();
select is(
  (select projection_state from public.gamification_household_evidence
   where id = 'b4000000-0000-4000-8000-000000000003'::uuid),
  'projection_confirmed',
  'Reconciliation bestaetigt die Evidence'
);
select is(
  (select status from public.gamification_projection_jobs
   where household_evidence_id = 'b4000000-0000-4000-8000-000000000003'::uuid),
  'completed',
  'Reconciliation schliesst den Projection Job'
);
select is(
  (select result_code from public.gamification_command_results
   where operation_id = 'b6000000-0000-4000-8000-000000000003'::uuid),
  'accepted',
  'Reconciliation aktualisiert das gespeicherte Command Result'
);
select tests.authenticate_as('b1000000-0000-4000-8000-000000000001');
select (public.apply_gamification_command(
  'b6000000-0000-4000-8000-000000000003'::uuid,
  jsonb_build_object(
    'kind', 'source_outcome.complete',
    'scopeType', 'household',
    'scopeId', :'household_id',
    'sourceType', 'cooking_session_completed',
    'sourceCompletionId', 'b5000000-0000-4000-8000-000000000002',
    'occurredAt', :'household_source_at',
    'domainDay', :'household_source_day',
    'timezoneRevision', 1,
    'payload', jsonb_build_object('evidence', 'source-2')
  )
)->>'resultCode') as reconciled_retry_result \gset
select is(:'reconciled_retry_result'::text, 'accepted'::text, 'Retry liefert die gespeicherte reconciled Antwort');
select tests.as_postgres();
select is(
  (select count(*)::text from public.gamification_source_operations
   where operation_id = 'b6000000-0000-4000-8000-000000000003'::uuid),
  '1',
  'Retry nach Reconciliation replayt die Source Operation nicht'
);
select tests.authenticate_as('b1000000-0000-4000-8000-000000000001');
select public.create_household('Gamification Interval Boundary Household') as interval_household_id \gset
select public.set_gamification_timezone('household', :'interval_household_id'::uuid, 'UTC');
select public.apply_gamification_command(
  'b8000000-0000-4000-8000-000000000001'::uuid,
  jsonb_build_object('kind', 'household_participation.enable', 'householdId', :'interval_household_id')
) as interval_enable;
select pg_sleep(0.01);
select started_at::text as interval_started_at,
       ((started_at at time zone 'UTC')::date)::text as interval_started_day
  from public.gamification_household_intervals
 where household_id = :'interval_household_id'::uuid
   and owner_account_id = 'b1000000-0000-4000-8000-000000000001'::uuid
 \gset
select public.apply_gamification_command(
  'b8000000-0000-4000-8000-000000000002'::uuid,
  jsonb_build_object('kind', 'household_participation.disable', 'householdId', :'interval_household_id')
) as interval_disable;
select ended_at::text as interval_ended_at,
       ((ended_at at time zone 'UTC')::date)::text as interval_ended_day
  from public.gamification_household_intervals
 where household_id = :'interval_household_id'::uuid
   and owner_account_id = 'b1000000-0000-4000-8000-000000000001'::uuid
 \gset
select (
  date_trunc('milliseconds', :'interval_ended_at'::timestamptz) + interval '1 millisecond'
)::text as interval_after_end_at \gset
select (
  date_trunc(
    'milliseconds',
    :'interval_started_at'::timestamptz
      + (:'interval_ended_at'::timestamptz - :'interval_started_at'::timestamptz) / 2
  )
)::text as interval_source_at \gset
select tests.as_postgres();
insert into public.gamification_household_evidence (
  id, household_id, actor_account_id, source_type, source_definition_version,
  source_completion_id, operation_id, action, occurred_at, domain_day,
  timezone_revision, payload
) values (
  'b8000000-0000-4000-8000-000000000011'::uuid,
  :'interval_household_id'::uuid,
  'b1000000-0000-4000-8000-000000000001'::uuid,
  'cooking_session_completed', 1,
  'b8000000-0000-4000-8000-000000000021'::uuid,
  'b8000000-0000-4000-8000-000000000031'::uuid,
  'complete', :'interval_source_at'::timestamptz, :'interval_started_day'::date,
  1, '{"evidence":"late-source"}'::jsonb
);
select tests.authenticate_as('b1000000-0000-4000-8000-000000000001');
select ok(
  exists (
    select 1
    from public.gamification_household_intervals
    where household_id = :'interval_household_id'::uuid
      and owner_account_id = 'b1000000-0000-4000-8000-000000000001'::uuid
      and started_at <= :'interval_source_at'::timestamptz
      and (ended_at is null or :'interval_source_at'::timestamptz < ended_at)
  ),
  'Das gespeicherte Intervall umfasst den verspaeteten Occurred At Zeitpunkt'
);
select is(
  (public.apply_gamification_command(
    'b8000000-0000-4000-8000-000000000031'::uuid,
    jsonb_build_object(
      'kind', 'source_outcome.complete',
      'scopeType', 'household',
      'scopeId', :'interval_household_id',
      'sourceType', 'cooking_session_completed',
      'sourceCompletionId', 'b8000000-0000-4000-8000-000000000021',
      'occurredAt', :'interval_source_at',
      'domainDay', :'interval_started_day',
      'timezoneRevision', 1,
      'payload', jsonb_build_object('evidence', 'late-source')
    )
  )->>'resultCode'),
  'accepted',
  'Late Source innerhalb des bestaetigten Intervalls bleibt nach Opt-out zulaessig'
);
select tests.as_postgres();
insert into public.gamification_household_evidence (
  id, household_id, actor_account_id, source_type, source_definition_version,
  source_completion_id, operation_id, action, occurred_at, domain_day,
  timezone_revision, payload
) values (
  'b8000000-0000-4000-8000-000000000012'::uuid,
  :'interval_household_id'::uuid,
  'b1000000-0000-4000-8000-000000000001'::uuid,
  'cooking_session_completed', 1,
  'b8000000-0000-4000-8000-000000000022'::uuid,
  'b8000000-0000-4000-8000-000000000032'::uuid,
  'complete', :'interval_after_end_at'::timestamptz, :'interval_ended_day'::date,
  1, '{"evidence":"disable-boundary"}'::jsonb
);
select tests.authenticate_as('b1000000-0000-4000-8000-000000000001');
select throws_ok(
  format(
    $$ select public.apply_gamification_command(
      'b8000000-0000-4000-8000-000000000032'::uuid,
      jsonb_build_object(
        'kind', 'source_outcome.complete',
        'scopeType', 'household',
        'scopeId', %L,
        'sourceType', 'cooking_session_completed',
        'sourceCompletionId', 'b8000000-0000-4000-8000-000000000022',
        'occurredAt', %L,
        'domainDay', %L,
        'timezoneRevision', 1,
        'payload', jsonb_build_object('evidence', 'disable-boundary')
      )
    ) $$,
    :'interval_household_id',
    :'interval_after_end_at',
    :'interval_ended_day'
  ),
  '42501',
  'gamification_participation_required',
  'Source am Disable-Endpunkt des Intervalls wird abgelehnt'
);
-- Two real database sessions race Disable against a late Source arrival. The
-- Source occurred_at is one millisecond before the Disable Effective At, so
-- the confirmed half-open interval must accept it even when arrival overlaps.
select tests.as_postgres();
select extensions.dblink_connect(
  'gamification_race_disable',
  pg_catalog.format(
    'host=supabase_db_fam port=5432 dbname=%s user=postgres password=postgres connect_timeout=3 application_name=gamification_race_disable',
    pg_catalog.current_database()
  )
);
select extensions.dblink_connect(
  'gamification_race_source',
  pg_catalog.format(
    'host=supabase_db_fam port=5432 dbname=%s user=postgres password=postgres connect_timeout=3 application_name=gamification_race_source',
    pg_catalog.current_database()
  )
);
-- Restdaten abgebrochener Laeufe entfernt die Admin-Fernsession mit
-- pausierten Triggern. Ein Delete in der Haupttransaktion wuerde
-- zurueckgerollt und scheitert am Append-only-Guard der Intervalle.
select extensions.dblink_exec(
  'gamification_admin',
  $cleanup$
    set session_replication_role = 'replica';
    select tests.cleanup_gamification_race_data(
      'd1000000-0000-4000-8000-000000000001'::uuid,
      'd2000000-0000-4000-8000-000000000001'::uuid
    );
    set session_replication_role = 'origin';
  $cleanup$
);
select extensions.dblink_exec('gamification_race_disable', 'begin');
select extensions.dblink_exec(
  'gamification_race_disable',
  $setup$
    insert into auth.users (
      id, instance_id, aud, role, email, encrypted_password, created_at, updated_at
    ) values (
      'd1000000-0000-4000-8000-000000000001'::uuid,
      '00000000-0000-0000-0000-000000000000'::uuid,
      'authenticated', 'authenticated', 'gamification-race@example.invalid',
      'not-used', now(), now()
    );
    insert into public.households (id, name, created_by)
    values (
      'd2000000-0000-4000-8000-000000000001'::uuid,
      'Gamification Parallel Race Household',
      'd1000000-0000-4000-8000-000000000001'::uuid
    );
    insert into public.household_members (household_id, user_id, role)
    values (
      'd2000000-0000-4000-8000-000000000001'::uuid,
      'd1000000-0000-4000-8000-000000000001'::uuid,
      'admin'
    );
  $setup$
);
select extensions.dblink_exec('gamification_race_disable', 'commit');
select extensions.dblink_exec('gamification_race_disable', 'begin');
select extensions.dblink_exec('gamification_race_disable', 'set local role authenticated');
select extensions.dblink_exec(
  'gamification_race_disable',
  $$ set local "request.jwt.claims" = '{"sub":"d1000000-0000-4000-8000-000000000001","role":"authenticated"}' $$
);
select extensions.dblink_exec(
  'gamification_race_disable',
  $setup$
    do $body$
    begin
      perform public.set_gamification_timezone(
        'household',
        'd2000000-0000-4000-8000-000000000001'::uuid,
        'UTC'
      );
      perform public.apply_gamification_command(
        'd3000000-0000-4000-8000-000000000001'::uuid,
        '{"kind":"household_participation.enable","householdId":"d2000000-0000-4000-8000-000000000001"}'::jsonb
      );
    end;
    $body$
  $setup$
);
select extensions.dblink_exec('gamification_race_disable', 'commit');
select extensions.dblink_exec('gamification_race_disable', 'begin');
select extensions.dblink_exec('gamification_race_disable', 'set local role authenticated');
select extensions.dblink_exec(
  'gamification_race_disable',
  $$ set local "request.jwt.claims" = '{"sub":"d1000000-0000-4000-8000-000000000001","role":"authenticated"}' $$
);
select extensions.dblink_exec(
  'gamification_race_disable',
  $function$
    create or replace function pg_temp.disable_and_hold()
    returns table (result_code text, effective_at timestamptz, participation_revision bigint)
    language plpgsql
    as $body$
    declare
      response jsonb;
    begin
      response := public.apply_gamification_command(
        'd3000000-0000-4000-8000-000000000002'::uuid,
        '{"kind":"household_participation.disable","householdId":"d2000000-0000-4000-8000-000000000001"}'::jsonb
      );
      result_code := response ->> 'resultCode';
      effective_at := (response -> 'response' ->> 'effectiveAt')::timestamptz;
      participation_revision := (response -> 'response' ->> 'revision')::bigint;
      perform pg_catalog.pg_sleep(2);
      return next;
    end;
    $body$;
  $function$
);
select extensions.dblink_send_query(
  'gamification_race_disable',
  'select * from pg_temp.disable_and_hold()'
) as race_disable_query_started \gset
select ok(
  tests.wait_for_session_wait_event('gamification_race_disable', 'PgSleep'),
  'Disable-Transaktion haelt das bestaetigte Intervall vor dem Commit offen'
);
select *
from extensions.dblink_get_result('gamification_race_disable') as result(
  result_code text,
  effective_at timestamptz,
  participation_revision bigint
) \gset race_disable_
select is(:'race_disable_result_code'::text, 'accepted', 'Paralleler Disable wird serverseitig angenommen');
select is(:'race_disable_participation_revision'::text, '2', 'Paralleler Disable erzeugt die naechste Revision');
select (
  date_trunc(
    'milliseconds',
    :'race_disable_effective_at'::timestamptz - interval '1 millisecond'
  )
)::text as race_source_occurred_at \gset
select (
  (:'race_source_occurred_at'::timestamptz at time zone 'UTC')::date
)::text as race_source_domain_day \gset

select extensions.dblink_exec('gamification_race_source', 'begin');
select extensions.dblink_exec(
  'gamification_race_source',
  pg_catalog.format(
    $remote$
      insert into public.gamification_household_evidence (
        id, household_id, actor_account_id, source_type, source_definition_version,
        source_completion_id, operation_id, action, occurred_at, domain_day,
        timezone_revision, payload
      ) values (
        'd4000000-0000-4000-8000-000000000011'::uuid,
        'd2000000-0000-4000-8000-000000000001'::uuid,
        'd1000000-0000-4000-8000-000000000001'::uuid,
        'cooking_session_completed', 1,
        'd4000000-0000-4000-8000-000000000021'::uuid,
        'd4000000-0000-4000-8000-000000000031'::uuid,
        'complete', %L::timestamptz, (%L::timestamptz at time zone 'UTC')::date,
        1, '{"evidence":"parallel-late-source"}'::jsonb
      )
    $remote$,
    :'race_source_occurred_at',
    :'race_source_occurred_at'
  )
);
select extensions.dblink_exec('gamification_race_source', 'set local role authenticated');
select extensions.dblink_exec(
  'gamification_race_source',
  $$ set local "request.jwt.claims" = '{"sub":"d1000000-0000-4000-8000-000000000001","role":"authenticated"}' $$
);
select pg_catalog.pg_advisory_lock(
  pg_catalog.hashtextextended('gamification:f01:source-start', 701)
);
select extensions.dblink_send_query(
  'gamification_race_source',
  pg_catalog.format(
    $remote$
      with gamification_f01_source_start as materialized (
        select pg_catalog.pg_advisory_xact_lock(
          pg_catalog.hashtextextended('gamification:f01:source-start', 701)
        )
      )
      select (public.apply_gamification_command(
        'd4000000-0000-4000-8000-000000000031'::uuid,
        jsonb_build_object(
          'kind', 'source_outcome.complete',
          'scopeType', 'household',
          'scopeId', 'd2000000-0000-4000-8000-000000000001',
          'sourceType', 'cooking_session_completed',
          'sourceCompletionId', 'd4000000-0000-4000-8000-000000000021',
          'occurredAt', %L,
          'domainDay', %L,
          'timezoneRevision', 1,
          'payload', jsonb_build_object('evidence', 'parallel-late-source')
        )
      )->>'resultCode')::text as result_code
      from gamification_f01_source_start
    $remote$,
    :'race_source_occurred_at',
    :'race_source_domain_day'
  )
) as race_source_query_started \gset
select ok(
  tests.wait_for_session_wait_event('gamification_race_source', 'advisory'),
  'Source-Query erreicht die explizite Startbarriere vor dem Disable-Commit'
);
select tests.dblink_exec_with_drain('gamification_race_disable', 'commit');
select ok(
  pg_catalog.pg_advisory_unlock(
    pg_catalog.hashtextextended('gamification:f01:source-start', 701)
  ),
  'Die Startbarriere wird erst nach dem Disable-Commit freigegeben'
);
select *
from extensions.dblink_get_result('gamification_race_source') as result(result_code text)
\gset race_source_
select tests.dblink_exec_with_drain('gamification_race_source', 'commit');
select is(:'race_source_result_code'::text, 'accepted', 'Late Source kurz vor der bestaetigten Disable-Grenze bleibt gueltig');
select ok(
  :'race_source_occurred_at'::timestamptz < :'race_disable_effective_at'::timestamptz,
  'Der parallele Late Source liegt eine Millisekunde innerhalb des bestaetigten Intervalls'
);

select tests.as_postgres();
select is(
  (
    select (ended_at = :'race_disable_effective_at'::timestamptz)::text
    from public.gamification_household_intervals
    where household_id = 'd2000000-0000-4000-8000-000000000001'::uuid
      and owner_account_id = 'd1000000-0000-4000-8000-000000000001'::uuid
      and start_revision = 1
  ),
  'true',
  'Der Disable setzt die bestaetigte Intervallgrenze auf Effective At'
);
select is(
  (
    select (evidence.occurred_at = :'race_source_occurred_at'::timestamptz)::text
    from public.gamification_household_evidence as evidence
    where evidence.id = 'd4000000-0000-4000-8000-000000000011'::uuid
  ),
  'true',
  'Die Evidence bewahrt den Late-Source-Zeitpunkt'
);
select is(
  (
    select state
    from public.gamification_source_outcomes
    where scope_type = 'household'
      and scope_id = 'd2000000-0000-4000-8000-000000000001'::uuid
      and source_completion_id = 'd4000000-0000-4000-8000-000000000021'::uuid
  ),
  'active',
  'Die parallele Source Operation bleibt trotz Disable aktiv'
);
select is(
  (
    select source_revision::text
    from public.gamification_source_outcomes
    where scope_type = 'household'
      and scope_id = 'd2000000-0000-4000-8000-000000000001'::uuid
      and source_completion_id = 'd4000000-0000-4000-8000-000000000021'::uuid
  ),
  '1',
  'Die parallele Source Operation erzeugt genau Revision 1'
);

select extensions.dblink_exec('gamification_race_disable', 'reset role');
select extensions.dblink_exec('gamification_race_source', 'reset role');
-- Die Fernsessions haben die Race-Daten ausserhalb der Testtransaktion
-- committet. Die Bereinigung laeuft deshalb ebenfalls auto-committet.
select extensions.dblink_exec(
  'gamification_admin',
  $cleanup$
    set session_replication_role = 'replica';
    select tests.cleanup_gamification_race_data(
      'd1000000-0000-4000-8000-000000000001'::uuid,
      'd2000000-0000-4000-8000-000000000001'::uuid
    );
    set session_replication_role = 'origin';
  $cleanup$
);
select extensions.dblink_disconnect('gamification_admin');
select extensions.dblink_disconnect('gamification_race_source');
select extensions.dblink_disconnect('gamification_race_disable');
select tests.as_postgres();

select tests.authenticate_as('b1000000-0000-4000-8000-000000000001');
select throws_ok(
  $$ insert into public.gamification_command_results (
       actor_account_id, operation_id, command_kind, payload_digest
     ) values (
       'b1000000-0000-4000-8000-000000000001'::uuid,
       'b7000000-0000-4000-8000-000000000001'::uuid,
       'personal_participation.enable',
       'sha256:forbidden'
     ) $$,
  '42501',
  null,
  'Authentifizierte Clients koennen das Command Ledger nicht direkt beschreiben'
);

select * from finish();
rollback;
-- Teardown ausserhalb der Testtransaktion: Das Setup hat committete Objekte
-- angelegt (Schema, Helfer, Admin-Trigger, dblink-Erweiterung). Das Rollback
-- erreicht sie nicht; ohne diesen Block blieben sie in der lokalen Datenbank
-- liegen und der CI-Check 'Schema-Diff muss leer sein' fiele auf Testreste
-- statt auf echte Schema-Drift herein. `drop schema ... cascade` entfernt
-- Helfer- und Admin-Funktionen samt Sequenz; der explizite Trigger-Drop
-- laeuert vorweg.
drop trigger if exists tests_fail_first_projection_job on public.gamification_projection_jobs;
drop schema if exists tests cascade;
drop extension if exists dblink;
