-- fam-hrci: bounded Cooking Source RPC and Evidence contract.
-- Local SQLite, shared Sync, Query invalidation, and runtime pull remain later gates.
\ir helpers.sql

begin;
select no_plan();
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
select (public.apply_gamification_command(
  'c3000000-0000-4000-8000-000000000001'::uuid,
  jsonb_build_object('kind', 'household_participation.enable', 'householdId', :'household_id')
)->>'resultCode') as participation_result \gset
select is(:'participation_result', 'accepted', 'Cooking-Actor aktiviert Household Participation');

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
  position('projection_pending' in pg_get_functiondef(
    'public.complete_cooking_session(uuid,uuid,uuid,uuid,text,uuid,timestamptz,timestamptz,date,bigint,jsonb)'::regprocedure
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
    '2026-11-24T10:00:00.000Z'::timestamptz,
    '2026-11-24T10:30:00.000Z'::timestamptz,
    '2026-11-24'::date,
    1,
    jsonb_build_object(
      'evidenceId', 'c6000000-0000-4000-8000-000000000001',
      'cookingSessionId', 'c5000000-0000-4000-8000-000000000001',
      'householdId', :'household_id',
      'recipeId', 'c2000000-0000-4000-8000-000000000001',
      'startedAt', '2026-11-24T10:00:00.000Z',
      'completedAt', '2026-11-24T10:30:00.000Z',
      'domainDay', '2026-11-24',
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
select is(
  (select count(*)::text from public.gamification_household_evidence
   where household_id = :'household_id'::uuid
     and source_completion_id = 'c5000000-0000-4000-8000-000000000001'::uuid),
  '1',
  'Completion schreibt eine Evidence-Zeile'
);

select (
  public.complete_cooking_session(
    'c4000000-0000-4000-8000-000000000001'::uuid,
    :'household_id'::uuid,
    'c5000000-0000-4000-8000-000000000001'::uuid,
    'c2000000-0000-4000-8000-000000000001'::uuid,
    'complete',
    'c6000000-0000-4000-8000-000000000001'::uuid,
    '2026-11-24T10:00:00.000Z'::timestamptz,
    '2026-11-24T10:30:00.000Z'::timestamptz,
    '2026-11-24'::date,
    1,
    jsonb_build_object(
      'evidenceId', 'c6000000-0000-4000-8000-000000000001',
      'cookingSessionId', 'c5000000-0000-4000-8000-000000000001',
      'householdId', :'household_id',
      'recipeId', 'c2000000-0000-4000-8000-000000000001',
      'startedAt', '2026-11-24T10:00:00.000Z',
      'completedAt', '2026-11-24T10:30:00.000Z',
      'domainDay', '2026-11-24',
      'timezoneRevision', 1,
      'sourceType', 'cooking_session_completed'
    )
  )->>'resultCode'
) as retry_result_code \gset
select is(:'retry_result_code', :'first_result_code', 'Ein Retry liefert das gespeicherte Ergebnis');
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
select is(:'second_participation_result', 'accepted', 'Zweites Geraet aktiviert dieselbe Household Participation');
select (
  public.complete_cooking_session(
    'c4000000-0000-4000-8000-000000000002'::uuid,
    :'household_id'::uuid,
    'c5000000-0000-4000-8000-000000000001'::uuid,
    'c2000000-0000-4000-8000-000000000001'::uuid,
    'complete',
    'c6000000-0000-4000-8000-000000000002'::uuid,
    '2026-11-24T10:00:00.000Z'::timestamptz,
    '2026-11-24T10:30:00.000Z'::timestamptz,
    '2026-11-24'::date,
    1,
    jsonb_build_object(
      'evidenceId', 'c6000000-0000-4000-8000-000000000002',
      'cookingSessionId', 'c5000000-0000-4000-8000-000000000001',
      'householdId', :'household_id',
      'recipeId', 'c2000000-0000-4000-8000-000000000001',
      'startedAt', '2026-11-24T10:00:00.000Z',
      'completedAt', '2026-11-24T10:30:00.000Z',
      'domainDay', '2026-11-24',
      'timezoneRevision', 1,
      'sourceType', 'cooking_session_completed'
    )
  )->>'resultCode'
) as second_device_result_code \gset
select is(:'second_device_result_code', 'noop', 'Zwei Geraete behalten ein logisches Cooking Outcome');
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
    '2026-11-24T10:00:00.000Z'::timestamptz,
    '2026-11-24T10:30:00.000Z'::timestamptz,
    '2026-11-24'::date,
    1,
    jsonb_build_object(
      'evidenceId', 'c6000000-0000-4000-8000-000000000003',
      'cookingSessionId', 'c5000000-0000-4000-8000-000000000001',
      'householdId', :'household_id',
      'recipeId', 'c2000000-0000-4000-8000-000000000001',
      'startedAt', '2026-11-24T10:00:00.000Z',
      'completedAt', '2026-11-24T10:30:00.000Z',
      'domainDay', '2026-11-24',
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
    '2026-11-24T10:00:00.000Z'::timestamptz,
    '2026-11-24T10:30:00.000Z'::timestamptz,
    '2026-11-24'::date,
    1,
    jsonb_build_object(
      'evidenceId', 'c6000000-0000-4000-8000-000000000004',
      'cookingSessionId', 'c5000000-0000-4000-8000-000000000001',
      'householdId', :'household_id',
      'recipeId', 'c2000000-0000-4000-8000-000000000001',
      'startedAt', '2026-11-24T10:00:00.000Z',
      'completedAt', '2026-11-24T10:30:00.000Z',
      'domainDay', '2026-11-24',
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
select is(
  (select count(*)::text from public.gamification_household_evidence
   where household_id = :'household_id'::uuid
     and source_completion_id = 'c5000000-0000-4000-8000-000000000001'::uuid),
  '4',
  'Completion, zweites Geraet, Reopen und Re-complete besitzen eigene Operation-Evidence'
);

select tests.as_postgres();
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
    '2026-11-25T10:00:00.000Z'::timestamptz,
    '2026-11-25T10:30:00.000Z'::timestamptz,
    '2026-11-25'::date,
    1,
    jsonb_build_object(
      'evidenceId', 'c6000000-0000-4000-8000-000000000005',
      'cookingSessionId', 'c5000000-0000-4000-8000-000000000005',
      'householdId', :'household_id',
      'recipeId', 'c2000000-0000-4000-8000-000000000001',
      'startedAt', '2026-11-25T10:00:00.000Z',
      'completedAt', '2026-11-25T10:30:00.000Z',
      'domainDay', '2026-11-25',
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

rollback;
