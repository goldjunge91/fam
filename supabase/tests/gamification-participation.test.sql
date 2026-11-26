-- fam-2j83: focused Participation and versioned timezone evidence.
\ir helpers.sql

begin;
select no_plan();
select tests.as_postgres();

select tests.create_user(
  'c1000000-0000-4000-8000-000000000001',
  'gamification-participation-alice@example.invalid'
);
select tests.authenticate_as('c1000000-0000-4000-8000-000000000001');

select (public.apply_gamification_command(
  'c2000000-0000-4000-8000-000000000001'::uuid,
  '{"kind":"personal_participation.disable"}'::jsonb
)->'response'->>'state') as initial_personal_state \gset
select is(:'initial_personal_state'::text, 'disabled'::text, 'Personal Participation startet disabled');
select is(
  (select participation_revision::text from public.gamification_personal_participation
   where owner_account_id = 'c1000000-0000-4000-8000-000000000001'::uuid),
  '0',
  'Der disabled Default startet mit Revision 0'
);
select is(
  (select count(*)::text from public.gamification_personal_intervals
   where owner_account_id = 'c1000000-0000-4000-8000-000000000001'::uuid),
  '0',
  'Disabled erzeugt kein Intervall'
);

select throws_ok(
  $$ select public.apply_gamification_command(
    'c2000000-0000-4000-8000-000000000010'::uuid,
    '{"kind":"personal_participation.enable"}'::jsonb
  ) $$,
  '22023',
  'gamification_account_timezone_required',
  'Personal Enable ohne Account-Timezone wird abgelehnt'
);
select is(
  (select count(*)::text from public.gamification_personal_intervals
   where owner_account_id = 'c1000000-0000-4000-8000-000000000001'::uuid),
  '0',
  'Ein abgelehntes Personal Enable erzeugt kein Intervall'
);

select public.set_gamification_timezone(
  'account',
  'c1000000-0000-4000-8000-000000000001'::uuid,
  'Europe/Berlin'
) as account_timezone \gset
select is(
  (select timezone_name from public.gamification_account_timezone_versions
   where owner_account_id = 'c1000000-0000-4000-8000-000000000001'::uuid
   order by timezone_revision desc limit 1),
  'Europe/Berlin',
  'Account speichert die IANA-Zeitzone'
);
select is(
  (:'account_timezone'::jsonb ->> 'revision')::integer,
  1,
  'Account-Timezone liefert die serverautoritativa Revision'
);

select (public.apply_gamification_command(
  'c2000000-0000-4000-8000-000000000002'::uuid,
  '{"kind":"personal_participation.enable"}'::jsonb
)->'response'->>'revision') as personal_enable_revision \gset
select is(:'personal_enable_revision'::text, '1'::text, 'Personal Enable erzeugt Revision 1');
select ok(
  (select effective_at is not null from public.gamification_personal_participation
   where owner_account_id = 'c1000000-0000-4000-8000-000000000001'::uuid),
  'Personal Participation speichert Effective At'
);
select is(
  (select timezone_revision::text from public.gamification_personal_intervals
   where owner_account_id = 'c1000000-0000-4000-8000-000000000001'::uuid),
  '1',
  'Personal Interval uebernimmt die wirksame Timezone Revision'
);

select (public.apply_gamification_command(
  'c2000000-0000-4000-8000-000000000003'::uuid,
  '{"kind":"personal_participation.disable"}'::jsonb
)->'response'->>'revision') as personal_disable_revision \gset
select is(:'personal_disable_revision'::text, '2'::text, 'Personal Disable erzeugt Revision 2');
select is(
  (select count(*)::text from public.gamification_personal_intervals
   where owner_account_id = 'c1000000-0000-4000-8000-000000000001'::uuid
     and ended_at is not null),
  '1',
  'Personal Disable beendet nur das Personal-Intervall'
);

select (public.apply_gamification_command(
  'c2000000-0000-4000-8000-000000000004'::uuid,
  '{"kind":"personal_participation.enable"}'::jsonb
)->'response'->>'revision') as personal_reenable_revision \gset
select is(:'personal_reenable_revision'::text, '3'::text, 'Re-enable erzeugt eine neue Personal Revision');
select is(
  (select count(*)::text from public.gamification_personal_intervals
   where owner_account_id = 'c1000000-0000-4000-8000-000000000001'::uuid),
  '2',
  'Re-enable oeffnet ein neues Personal-Intervall'
);
select is(
  (select count(*)::text from public.gamification_personal_intervals
   where owner_account_id = 'c1000000-0000-4000-8000-000000000001'::uuid
     and ended_at is null),
  '1',
  'Nur das letzte Personal-Intervall bleibt offen'
);

select public.create_household('Gamification Participation Household') as household_id \gset
select throws_ok(
  format(
    $$ select public.apply_gamification_command(
      'c3000000-0000-4000-8000-000000000010'::uuid,
      jsonb_build_object('kind', 'household_participation.enable', 'householdId', %L)
    ) $$,
    :'household_id'
  ),
  '22023',
  'gamification_household_timezone_required',
  'Household Enable ohne Household-Timezone wird abgelehnt'
);
select is(
  (select count(*)::text from public.gamification_household_intervals
   where owner_account_id = 'c1000000-0000-4000-8000-000000000001'::uuid
     and household_id = :'household_id'::uuid),
  '0',
  'Ein abgelehntes Household Enable erzeugt kein Intervall'
);
select public.set_gamification_timezone('household', :'household_id'::uuid, 'UTC');
select (public.apply_gamification_command(
  'c3000000-0000-4000-8000-000000000001'::uuid,
  jsonb_build_object('kind', 'household_participation.disable', 'householdId', :'household_id')
)->'response'->>'state') as initial_household_state \gset
select is(:'initial_household_state'::text, 'disabled'::text, 'Household Participation startet disabled');
select is(
  (select participation_revision::text from public.gamification_household_participation
   where owner_account_id = 'c1000000-0000-4000-8000-000000000001'::uuid
     and household_id = :'household_id'::uuid),
  '0',
  'Household disabled Default startet mit Revision 0'
);
select (public.apply_gamification_command(
  'c3000000-0000-4000-8000-000000000002'::uuid,
  jsonb_build_object('kind', 'household_participation.enable', 'householdId', :'household_id')
)->'response'->>'revision') as household_enable_revision \gset
select is(:'household_enable_revision'::text, '1'::text, 'Household Enable erzeugt eigene Revision 1');
select is(
  (select timezone_revision::text from public.gamification_household_intervals
   where owner_account_id = 'c1000000-0000-4000-8000-000000000001'::uuid
     and household_id = :'household_id'::uuid),
  '1',
  'Household Interval uebernimmt die Household-Timezone Revision'
);
select public.set_gamification_timezone(
  'household',
  :'household_id'::uuid,
  'Europe/Berlin'
) as household_timezone_second \gset
select is(
  (:'household_timezone_second'::jsonb ->> 'revision')::integer,
  2,
  'Eine spaetere Household-Timezone erhaelt Revision 2'
);
select (
  date_trunc(
    'milliseconds',
    (:'household_timezone_second'::jsonb ->> 'effectiveAt')::timestamptz + interval '2 hours'
  )
)::text as household_stale_occurred_at \gset
select (
  (:'household_stale_occurred_at'::timestamptz at time zone 'Europe/Berlin')::date
)::text as household_stale_domain_day \gset
select tests.as_postgres();
insert into public.gamification_household_evidence (
  id, household_id, actor_account_id, source_type, source_definition_version,
  source_completion_id, operation_id, action, occurred_at, domain_day,
  timezone_revision, payload
) values (
  'c1000000-0000-4000-8000-000000000041'::uuid,
  :'household_id'::uuid,
  'c1000000-0000-4000-8000-000000000001'::uuid,
  'cooking_session_completed', 1,
  'c1000000-0000-4000-8000-000000000042'::uuid,
  'c1000000-0000-4000-8000-000000000043'::uuid,
  'complete', :'household_stale_occurred_at'::timestamptz,
  :'household_stale_domain_day'::date,
  1, '{"evidence":"household-stale-timezone"}'::jsonb
);
select tests.authenticate_as('c1000000-0000-4000-8000-000000000001');
select throws_ok(
  format(
    $$ select public.apply_gamification_command(
      'c1000000-0000-4000-8000-000000000043'::uuid,
      jsonb_build_object(
        'kind', 'source_outcome.complete',
        'scopeType', 'household',
        'scopeId', %L,
        'sourceType', 'cooking_session_completed',
        'sourceCompletionId', 'c1000000-0000-4000-8000-000000000042',
        'occurredAt', %L,
        'domainDay', %L,
        'timezoneRevision', 1,
        'payload', jsonb_build_object('evidence', 'household-stale-timezone')
      )
    ) $$,
    :'household_id',
    :'household_stale_occurred_at',
    :'household_stale_domain_day'
  ),
  '22023',
  'gamification_timezone_revision_stale',
  'Eine stale Household-Timezone Revision wird fuer Occurred At abgelehnt'
);
select tests.authenticate_as('c1000000-0000-4000-8000-000000000001');
select is(
  (select participation_revision::text from public.gamification_personal_participation
   where owner_account_id = 'c1000000-0000-4000-8000-000000000001'::uuid),
  '3',
  'Household Enable veraendert Personal Participation nicht'
);

select public.create_household('Gamification Participation Second Household') as second_household_id \gset
select public.set_gamification_timezone('household', :'second_household_id'::uuid, 'UTC');
select (public.apply_gamification_command(
  'c3000000-0000-4000-8000-000000000003'::uuid,
  jsonb_build_object('kind', 'household_participation.enable', 'householdId', :'second_household_id')
)->'response'->>'revision') as second_household_revision \gset
select is(:'second_household_revision'::text, '1'::text, 'Jedes Household-Paar besitzt eine eigene Revision');
select is(
  (select count(*)::text from public.gamification_household_participation
   where owner_account_id = 'c1000000-0000-4000-8000-000000000001'::uuid),
  '2',
  'Household Participation bleibt je Household getrennt'
);

select public.set_gamification_timezone(
  'account',
  'c1000000-0000-4000-8000-000000000001'::uuid,
  'America/New_York'
) as second_account_timezone \gset
select is(
  (:'second_account_timezone'::jsonb ->> 'revision')::integer,
  2,
  'Eine spaetere Account-Timezone erhaelt Revision 2'
);
select is(
  (select timezone_name from public.gamification_account_timezone_versions
   where owner_account_id = 'c1000000-0000-4000-8000-000000000001'::uuid
   order by timezone_revision limit 1),
  'Europe/Berlin',
  'Historische Timezone Version bleibt erhalten'
);
select is(
  (select timezone_revision::text from public.gamification_personal_intervals
   where owner_account_id = 'c1000000-0000-4000-8000-000000000001'::uuid
   order by start_revision limit 1),
  '1',
  'Bestehende Intervalle behalten ihre historische Timezone Revision'
);

select tests.as_postgres();
select tests.create_user(
  'c1000000-0000-4000-8000-000000000002',
  'gamification-participation-bob@example.invalid'
);
select tests.authenticate_as('c1000000-0000-4000-8000-000000000002');
select public.set_gamification_timezone(
  'account',
  'c1000000-0000-4000-8000-000000000002'::uuid,
  'UTC'
) as stale_timezone_first \gset
select public.apply_gamification_command(
  'c2000000-0000-4000-8000-000000000011'::uuid,
  '{"kind":"personal_participation.enable"}'::jsonb
) as stale_participation_enable;
select public.set_gamification_timezone(
  'account',
  'c1000000-0000-4000-8000-000000000002'::uuid,
  'Pacific/Pago_Pago'
) as stale_timezone_second \gset
select (
  date_trunc(
    'milliseconds',
    (:'stale_timezone_second'::jsonb ->> 'effectiveAt')::timestamptz + interval '2 hours'
  )
)::text as stale_occurred_at \gset
select (
  (:'stale_occurred_at'::timestamptz at time zone 'Pacific/Pago_Pago')::date
)::text as stale_domain_day \gset
select tests.as_postgres();
insert into public.gamification_private_evidence (
  id, owner_account_id, source_type, source_definition_version,
  source_completion_id, operation_id, action, occurred_at, domain_day,
  timezone_revision, payload
) values (
  'c1000000-0000-4000-8000-000000000012'::uuid,
  'c1000000-0000-4000-8000-000000000002'::uuid,
  'private_meal_log_saved', 1,
  'c1000000-0000-4000-8000-000000000022'::uuid,
  'c1000000-0000-4000-8000-000000000032'::uuid,
  'complete', :'stale_occurred_at'::timestamptz, :'stale_domain_day'::date,
  2, '{"evidence":"latest-timezone"}'::jsonb
);
select tests.authenticate_as('c1000000-0000-4000-8000-000000000002');
select is(
  (public.apply_gamification_command(
    'c1000000-0000-4000-8000-000000000032'::uuid,
    jsonb_build_object(
      'kind', 'source_outcome.complete',
      'scopeType', 'account',
      'scopeId', 'c1000000-0000-4000-8000-000000000002',
      'sourceType', 'private_meal_log_saved',
      'sourceCompletionId', 'c1000000-0000-4000-8000-000000000022',
      'occurredAt', :'stale_occurred_at',
      'domainDay', :'stale_domain_day',
      'timezoneRevision', 2,
      'payload', jsonb_build_object('evidence', 'latest-timezone')
    )
  )->>'resultCode'),
  'accepted',
  'Die hoechste wirksame Timezone Revision akzeptiert den Source'
);
select tests.as_postgres();
insert into public.gamification_private_evidence (
  id, owner_account_id, source_type, source_definition_version,
  source_completion_id, operation_id, action, occurred_at, domain_day,
  timezone_revision, payload
) values (
  'c1000000-0000-4000-8000-000000000013'::uuid,
  'c1000000-0000-4000-8000-000000000002'::uuid,
  'private_meal_log_saved', 1,
  'c1000000-0000-4000-8000-000000000023'::uuid,
  'c1000000-0000-4000-8000-000000000033'::uuid,
  'complete', :'stale_occurred_at'::timestamptz, :'stale_domain_day'::date,
  1, '{"evidence":"stale-timezone"}'::jsonb
);
select tests.authenticate_as('c1000000-0000-4000-8000-000000000002');
select throws_ok(
  format(
    $$ select public.apply_gamification_command(
      'c1000000-0000-4000-8000-000000000033'::uuid,
      jsonb_build_object(
        'kind', 'source_outcome.complete',
        'scopeType', 'account',
        'scopeId', 'c1000000-0000-4000-8000-000000000002',
        'sourceType', 'private_meal_log_saved',
        'sourceCompletionId', 'c1000000-0000-4000-8000-000000000023',
        'occurredAt', %L,
        'domainDay', %L,
        'timezoneRevision', 1,
        'payload', jsonb_build_object('evidence', 'stale-timezone')
      )
    ) $$,
    :'stale_occurred_at',
    :'stale_domain_day'
  ),
  '22023',
  'gamification_timezone_revision_stale',
  'Eine stale Timezone Revision wird fuer Occurred At abgelehnt'
);
select tests.authenticate_as('c1000000-0000-4000-8000-000000000001');

select throws_ok(
  $$ update public.gamification_personal_participation
     set state = 'disabled'
   where owner_account_id = 'c1000000-0000-4000-8000-000000000001'::uuid $$,
  '42501',
  null,
  'Clients koennen Personal Participation nicht direkt schreiben'
);
select throws_ok(
  $$ insert into public.gamification_account_timezone_versions (
       owner_account_id, timezone_name, effective_at, timezone_revision
     ) values (
       'c1000000-0000-4000-8000-000000000001'::uuid,
       'UTC', now(), 99
     ) $$,
  '42501',
  null,
  'Clients koennen Timezone Versionen nicht direkt schreiben'
);

select * from finish();
rollback;
