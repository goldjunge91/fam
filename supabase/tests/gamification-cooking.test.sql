-- fam-hrci: bounded Cooking Source RPC and Evidence contract.
-- Local SQLite, shared Sync, Query invalidation, and runtime pull remain later gates.
\ir helpers.sql

begin;
select plan(23);
select tests.as_postgres();

select tests.create_user(
  'c1000000-0000-4000-8000-000000000001',
  'cooking-source-alice@example.invalid'
);
select tests.create_user(
  'c1000000-0000-4000-8000-000000000002',
  'cooking-source-bob@example.invalid'
);
select tests.authenticate_as('c1000000-0000-4000-8000-000000000001');
select public.create_household('Cooking Source Household') as household_id \gset

select tests.as_postgres();
insert into public.household_members (household_id, user_id, role)
values (:'household_id', 'c1000000-0000-4000-8000-000000000002', 'member');
insert into public.recipes (id, household_id, title, created_by)
values (
  'c2000000-0000-4000-8000-000000000001',
  :'household_id',
  'Cooking Source Recipe',
  'c1000000-0000-4000-8000-000000000001'
);
select tests.authenticate_as('c1000000-0000-4000-8000-000000000001');

select public.set_gamification_timezone('household', :'household_id'::uuid, 'UTC');
select public.apply_gamification_command(
  'c3000000-0000-4000-8000-000000000001'::uuid,
  jsonb_build_object('kind', 'household_participation.enable', 'householdId', :'household_id')
) as participation_enable_response \gset
select (:'participation_enable_response'::jsonb ->> 'resultCode') as participation_result \gset
select is(:'participation_result'::text, 'accepted'::text, 'Cooking-Actor aktiviert Household Participation');

-- Session-Zeiten muessen im bestaetigten Participation-Intervall liegen (Property 4).
-- Alle occurred_at-Werte folgen dem effectiveAt der Enable-Response.
select (
  date_trunc('milliseconds', (:'participation_enable_response'::jsonb -> 'response' ->> 'effectiveAt')::timestamptz)
  - interval '30 minutes'
)::text as session1_started_at \gset
select (
  date_trunc('milliseconds', (:'participation_enable_response'::jsonb -> 'response' ->> 'effectiveAt')::timestamptz)
  + interval '1 millisecond'
)::text as session1_completed_at \gset
select ((:'session1_completed_at'::timestamptz at time zone 'UTC')::date)::text as session1_domain_day \gset
select (:'session1_started_at'::timestamptz + interval '1 day')::text as session2_started_at \gset
select (:'session1_completed_at'::timestamptz + interval '1 day')::text as session2_completed_at \gset
select ((:'session2_completed_at'::timestamptz at time zone 'UTC')::date)::text as session2_domain_day \gset
select to_char(:'session1_started_at'::timestamptz at time zone 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"') as session1_started_z \gset
select to_char(:'session1_completed_at'::timestamptz at time zone 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"') as session1_completed_z \gset
select to_char(:'session2_started_at'::timestamptz at time zone 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"') as session2_started_z \gset
select to_char(:'session2_completed_at'::timestamptz at time zone 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"') as session2_completed_z \gset

select has_table('public', 'cooking_sessions', 'Cooking Session Evidence besitzt eine Remote-Tabelle');
select has_function(
  'public',
  'complete_cooking_session',
  array['uuid', 'uuid', 'uuid', 'uuid', 'text', 'uuid', 'timestamp with time zone', 'timestamp with time zone', 'date', 'bigint', 'jsonb'],
  'Cooking Source besitzt genau einen RPC-Dispatcher'
);
select ok(
  has_function_privilege(
    'authenticated',
    'public.complete_cooking_session(uuid,uuid,uuid,uuid,text,uuid,timestamptz,timestamptz,date,bigint,jsonb)',
    'execute'
  ),
  'Household Members duerfen den Cooking RPC aufrufen'
);
select ok(
  not has_table_privilege('authenticated', 'public.cooking_sessions', 'insert'),
  'Clients duerfen Cooking Evidence nicht direkt einfuegen'
);
select ok(
  position('apply_gamification_command' in pg_get_functiondef(
    'public.complete_cooking_session(uuid,uuid,uuid,uuid,text,uuid,timestamptz,timestamptz,date,bigint,jsonb)'::regprocedure
  )) > 0
  and position('projection_pending' in pg_get_functiondef(
    'public.apply_gamification_command(uuid,jsonb)'::regprocedure
  )) > 0,
  'Der Source RPC bewahrt projection_pending als Ergebnis'
);

select throws_ok(
  format(
    $$ select public.complete_cooking_session(
      'c4000000-0000-4000-8000-000000000007'::uuid,
      %L::uuid,
      'c5000000-0000-4000-8000-000000000007'::uuid,
      'c2000000-0000-4000-8000-000000000001'::uuid,
      NULL,
      'c6000000-0000-4000-8000-000000000007'::uuid,
      '2026-11-24T10:00:00.000Z'::timestamptz,
      '2026-11-24T10:30:00.000Z'::timestamptz,
      '2026-11-24'::date,
      1,
      '{}'::jsonb
    ) $$,
    :'household_id'
  ),
  '22023',
  'invalid_payload: Cooking Session Action ist ungueltig',
  'NULL als Cooking Session Action wird explizit abgelehnt'
);

select (
  public.complete_cooking_session(
    'c4000000-0000-4000-8000-000000000001'::uuid,
    :'household_id'::uuid,
    'c5000000-0000-4000-8000-000000000001'::uuid,
    'c2000000-0000-4000-8000-000000000001'::uuid,
    'complete',
    'c6000000-0000-4000-8000-000000000001'::uuid,
    :'session1_started_at'::timestamptz,
    :'session1_completed_at'::timestamptz,
    :'session1_domain_day'::date,
    1,
    jsonb_build_object(
      'evidenceId', 'c6000000-0000-4000-8000-000000000001',
      'cookingSessionId', 'c5000000-0000-4000-8000-000000000001',
      'householdId', :'household_id',
      'recipeId', 'c2000000-0000-4000-8000-000000000001',
      'startedAt', :'session1_started_z',
      'completedAt', :'session1_completed_z',
      'domainDay', :'session1_domain_day',
      'timezoneRevision', 1,
      'sourceType', 'cooking_session_completed'
    )
  )->>'resultCode'
) as first_result_code \gset
select ok(
  :'first_result_code' = any(array['accepted', 'projection_pending']),
  'Expliziter finaler Abschluss erzeugt Source-Evidence'
);
select is(
  (select state from public.cooking_sessions
   where id = 'c5000000-0000-4000-8000-000000000001'::uuid),
  'completed',
  'Der Source-Datensatz steht nach Completion auf completed'
);
-- Server-interne Zaehlungen laufen als postgres; Clients haben keinen Lesezugriff.
select tests.as_postgres();
select is(
  (select count(*)::text from public.gamification_household_evidence
   where household_id = :'household_id'::uuid
     and source_completion_id = 'c5000000-0000-4000-8000-000000000001'::uuid),
  '1',
  'Completion schreibt eine Evidence-Zeile'
);
select tests.authenticate_as('c1000000-0000-4000-8000-000000000001');

select (
  public.complete_cooking_session(
    'c4000000-0000-4000-8000-000000000001'::uuid,
    :'household_id'::uuid,
    'c5000000-0000-4000-8000-000000000001'::uuid,
    'c2000000-0000-4000-8000-000000000001'::uuid,
    'complete',
    'c6000000-0000-4000-8000-000000000001'::uuid,
    :'session1_started_at'::timestamptz,
    :'session1_completed_at'::timestamptz,
    :'session1_domain_day'::date,
    1,
    jsonb_build_object(
      'evidenceId', 'c6000000-0000-4000-8000-000000000001',
      'cookingSessionId', 'c5000000-0000-4000-8000-000000000001',
      'householdId', :'household_id',
      'recipeId', 'c2000000-0000-4000-8000-000000000001',
      'startedAt', :'session1_started_z',
      'completedAt', :'session1_completed_z',
      'domainDay', :'session1_domain_day',
      'timezoneRevision', 1,
      'sourceType', 'cooking_session_completed'
    )
  )->>'resultCode'
) as retry_result_code \gset
select is(:'retry_result_code'::text, :'first_result_code'::text, 'Ein Retry liefert das gespeicherte Ergebnis');
select tests.as_postgres();
select is(
  (select count(*)::text from public.gamification_command_results
   where actor_account_id = 'c1000000-0000-4000-8000-000000000001'::uuid
     and operation_id = 'c4000000-0000-4000-8000-000000000001'::uuid),
  '1',
  'Ein Retry schreibt kein zweites Command Result'
);

select tests.authenticate_as('c1000000-0000-4000-8000-000000000002');
select (
  public.apply_gamification_command(
    'c3000000-0000-4000-8000-000000000002'::uuid,
    jsonb_build_object('kind', 'household_participation.enable', 'householdId', :'household_id')
  )->>'resultCode'
) as second_participation_result \gset
select is(:'second_participation_result'::text, 'accepted'::text, 'Zweites Geraet aktiviert dieselbe Household Participation');
select (
  public.complete_cooking_session(
    'c4000000-0000-4000-8000-000000000002'::uuid,
    :'household_id'::uuid,
    'c5000000-0000-4000-8000-000000000001'::uuid,
    'c2000000-0000-4000-8000-000000000001'::uuid,
    'complete',
    'c6000000-0000-4000-8000-000000000002'::uuid,
    :'session1_started_at'::timestamptz,
    :'session1_completed_at'::timestamptz,
    :'session1_domain_day'::date,
    1,
    jsonb_build_object(
      'evidenceId', 'c6000000-0000-4000-8000-000000000002',
      'cookingSessionId', 'c5000000-0000-4000-8000-000000000001',
      'householdId', :'household_id',
      'recipeId', 'c2000000-0000-4000-8000-000000000001',
      'startedAt', :'session1_started_z',
      'completedAt', :'session1_completed_z',
      'domainDay', :'session1_domain_day',
      'timezoneRevision', 1,
      'sourceType', 'cooking_session_completed'
    )
  )->>'resultCode'
) as second_device_result_code \gset
select is(:'second_device_result_code'::text, 'noop'::text, 'Zwei Geraete behalten ein logisches Cooking Outcome');
select tests.as_postgres();
select is(
  (select count(*)::text from public.gamification_source_outcomes
   where scope_type = 'household'
     and scope_id = :'household_id'::uuid
     and source_type = 'cooking_session_completed'),
  '1',
  'Zwei Geraete erzeugen kein zweites Source Outcome'
);

select tests.authenticate_as('c1000000-0000-4000-8000-000000000001');
select (
  public.complete_cooking_session(
    'c4000000-0000-4000-8000-000000000003'::uuid,
    :'household_id'::uuid,
    'c5000000-0000-4000-8000-000000000001'::uuid,
    'c2000000-0000-4000-8000-000000000001'::uuid,
    'reopen',
    'c6000000-0000-4000-8000-000000000003'::uuid,
    :'session1_started_at'::timestamptz,
    :'session1_completed_at'::timestamptz,
    :'session1_domain_day'::date,
    1,
    jsonb_build_object(
      'evidenceId', 'c6000000-0000-4000-8000-000000000003',
      'cookingSessionId', 'c5000000-0000-4000-8000-000000000001',
      'householdId', :'household_id',
      'recipeId', 'c2000000-0000-4000-8000-000000000001',
      'startedAt', :'session1_started_z',
      'completedAt', :'session1_completed_z',
      'domainDay', :'session1_domain_day',
      'timezoneRevision', 1,
      'sourceType', 'cooking_session_completed'
    )
  )->>'resultCode'
) as reopen_result_code \gset
select ok(
  :'reopen_result_code' = any(array['accepted', 'projection_pending']),
  'Reopen wird als Source Reversal angenommen'
);
select is(
  (select state from public.cooking_sessions
   where id = 'c5000000-0000-4000-8000-000000000001'::uuid),
  'reopened',
  'Reopen setzt denselben Cooking-Datensatz auf reopened'
);

select (
  public.complete_cooking_session(
    'c4000000-0000-4000-8000-000000000004'::uuid,
    :'household_id'::uuid,
    'c5000000-0000-4000-8000-000000000001'::uuid,
    'c2000000-0000-4000-8000-000000000001'::uuid,
    'recomplete',
    'c6000000-0000-4000-8000-000000000004'::uuid,
    :'session1_started_at'::timestamptz,
    :'session1_completed_at'::timestamptz,
    :'session1_domain_day'::date,
    1,
    jsonb_build_object(
      'evidenceId', 'c6000000-0000-4000-8000-000000000004',
      'cookingSessionId', 'c5000000-0000-4000-8000-000000000001',
      'householdId', :'household_id',
      'recipeId', 'c2000000-0000-4000-8000-000000000001',
      'startedAt', :'session1_started_z',
      'completedAt', :'session1_completed_z',
      'domainDay', :'session1_domain_day',
      'timezoneRevision', 1,
      'sourceType', 'cooking_session_completed'
    )
  )->>'resultCode'
) as restore_result_code \gset
select ok(
  :'restore_result_code' = any(array['accepted', 'projection_pending']),
  'Re-complete wird als Source Restoration angenommen'
);
select is(
  (select state from public.cooking_sessions
   where id = 'c5000000-0000-4000-8000-000000000001'::uuid),
  'completed',
  'Re-complete stellt denselben Cooking-Datensatz wieder her'
);
select tests.as_postgres();
select is(
  (select count(*)::text from public.gamification_household_evidence
   where household_id = :'household_id'::uuid
     and source_completion_id = 'c5000000-0000-4000-8000-000000000001'::uuid),
  '4',
  'Completion, zweites Geraet, Reopen und Re-complete besitzen eigene Operation-Evidence'
);

-- Authentifiziert als Mitglied, damit der Aufruf die Payload-Pruefung erreicht.
select tests.authenticate_as('c1000000-0000-4000-8000-000000000001');
select throws_ok(
  format(
    $$ select public.complete_cooking_session(
      'c4000000-0000-4000-8000-000000000006'::uuid,
      %L::uuid,
      'c5000000-0000-4000-8000-000000000003'::uuid,
      'c2000000-0000-4000-8000-000000000001'::uuid,
      'complete',
      'c6000000-0000-4000-8000-000000000006'::uuid,
      '2026-11-24T10:00:00.000Z'::timestamptz,
      '2026-11-24T10:30:00.000Z'::timestamptz,
      '2026-11-24'::date,
      1,
      '{}'::jsonb
    ) $$,
    :'household_id'
  ),
  '22023',
  'cooking_session_evidence_mismatch',
  'Ein Abschluss ohne vollständige Evidence bleibt ausgeschlossen'
);

select tests.authenticate_as('c1000000-0000-4000-8000-000000000001');
select (
  public.complete_cooking_session(
    'c4000000-0000-4000-8000-000000000005'::uuid,
    :'household_id'::uuid,
    'c5000000-0000-4000-8000-000000000005'::uuid,
    'c2000000-0000-4000-8000-000000000001'::uuid,
    'complete',
    'c6000000-0000-4000-8000-000000000005'::uuid,
    :'session2_started_at'::timestamptz,
    :'session2_completed_at'::timestamptz,
    :'session2_domain_day'::date,
    1,
    jsonb_build_object(
      'evidenceId', 'c6000000-0000-4000-8000-000000000005',
      'cookingSessionId', 'c5000000-0000-4000-8000-000000000005',
      'householdId', :'household_id',
      'recipeId', 'c2000000-0000-4000-8000-000000000001',
      'startedAt', :'session2_started_z',
      'completedAt', :'session2_completed_z',
      'domainDay', :'session2_domain_day',
      'timezoneRevision', 1,
      'sourceType', 'cooking_session_completed'
    )
  )->>'resultCode'
) as later_result_code \gset
select ok(
  :'later_result_code' = any(array['accepted', 'projection_pending']),
  'Eine spätere Zubereitung erhält eine neue Session-ID'
);
select is(
  (select count(*)::text from public.cooking_sessions
   where household_id = :'household_id'::uuid),
  '2',
  'Die spätere Zubereitung bleibt eine getrennte logische Quelle'
);

select * from finish();
rollback;
