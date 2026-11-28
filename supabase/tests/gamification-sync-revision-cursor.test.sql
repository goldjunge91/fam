-- Fix #2 (Grok-Review): Interval-Close, Command-Promotion und Legacy-Clear
-- muessen den Sync-Cursor bewegen. Die Guards (append-only) lassen genau
-- diese Revisionsspruenge zu und bleiben fuer alles andere scharf.
\ir helpers.sql
begin;
select plan(20);

select tests.create_user('a3100000-0000-4000-8000-000000000001', 'cursor-account@fam.test');
select tests.authenticate_as('a3100000-0000-4000-8000-000000000001');
select public.set_gamification_timezone(
  'account', 'a3100000-0000-4000-8000-000000000001'::uuid, 'UTC'
);
select public.apply_gamification_command(
  'a3100000-0000-4000-8000-000000000011'::uuid,
  '{"kind":"personal_participation.enable"}'::jsonb
);
select tests.as_postgres();

-- 1) Neue Zeilen bekommen wachsende sync_revision.
select (select sync_revision from public.gamification_personal_intervals
        where owner_account_id = 'a3100000-0000-4000-8000-000000000001'::uuid)
  as interval_rev_before \gset
select ok(
  :'interval_rev_before'::bigint > 0,
  'Interval startet mit einer positiven sync_revision'
);

-- 2) Interval-Close (Opt-out) ist erlaubt und erhoeht die sync_revision.
select tests.authenticate_as('a3100000-0000-4000-8000-000000000001');
select public.apply_gamification_command(
  'a3100000-0000-4000-8000-000000000012'::uuid,
  '{"kind":"personal_participation.disable"}'::jsonb
);
select tests.as_postgres();
select is(
  (select sync_revision from public.gamification_personal_intervals
   where owner_account_id = 'a3100000-0000-4000-8000-000000000001'::uuid
     and ended_at is not null
   order by started_at desc limit 1)::text,
  (select greatest(:'interval_rev_before'::bigint + 1, sync_revision)::text
   from public.gamification_personal_intervals
   where owner_account_id = 'a3100000-0000-4000-8000-000000000001'::uuid),
  'Interval-Close erhoeht die sync_revision ueber den Stand davor'
);
select ok(
  exists (
    select 1 from public.gamification_personal_intervals
    where owner_account_id = 'a3100000-0000-4000-8000-000000000001'::uuid
      and ended_at is not null
  ),
  'Der Guard laesst den einmaligen Interval-Close zu'
);

-- 3) Der Guard bleibt fuer alle anderen Mutationen scharf.
select throws_ok(
  $$ update public.gamification_personal_intervals
       set started_at = started_at + interval '1 hour'
     where owner_account_id = 'a3100000-0000-4000-8000-000000000001'::uuid $$,
  '55000',
  'Participation Interval ist append-only; nur einmal schliessbar',
  'Der Guard blockiert weiterhin andere Interval-Mutationen'
);

-- 4) Promotion (projection_pending -> accepted) ist erlaubt und erhoeht die
-- sync_revision; die Digest-Identitaet bleibt append-only.
insert into public.gamification_command_results (
  actor_account_id, operation_id, command_kind, payload_digest,
  normalized_command, result_payload, result_code
) values (
  'a3100000-0000-4000-8000-000000000001'::uuid,
  'a3100000-0000-4000-8000-000000000021'::uuid,
  'source_outcome.complete',
  'digest-1',
  '{"kind":"source_outcome.complete"}'::jsonb,
  '{"state":"projection_pending"}'::jsonb,
  'projection_pending'
);
select (select sync_revision from public.gamification_command_results
        where operation_id = 'a3100000-0000-4000-8000-000000000021'::uuid)
  as result_rev_before \gset
update public.gamification_command_results
  set result_code = 'accepted',
      result_payload = '{"state":"active"}'::jsonb
  where operation_id = 'a3100000-0000-4000-8000-000000000021'::uuid;
select ok(
  (select sync_revision from public.gamification_command_results
   where operation_id = 'a3100000-0000-4000-8000-000000000021'::uuid)
    > :'result_rev_before'::bigint,
  'Promotion erhoeht die sync_revision des Command Results'
);
select throws_ok(
  $$ update public.gamification_command_results
       set payload_digest = 'digest-2'
     where operation_id = 'a3100000-0000-4000-8000-000000000021'::uuid $$,
  '55000',
  'Gamification Command Result ist append-only',
  'Die Digest-Identitaet bleibt append-only'
);

-- 5) Legacy-Import und Reset-Clear: beide Schritte erhoehen die Revision.
select tests.authenticate_as('a3100000-0000-4000-8000-000000000001');
select public.apply_gamification_command(
  'a3100000-0000-4000-8000-000000000031'::uuid,
  jsonb_build_object(
    'kind', 'legacy.import',
    'payload', jsonb_build_object('count', 3, 'best', 5, 'lastDate', (current_date - 1)::text)
  )
);
select tests.as_postgres();
select (select sync_revision from public.gamification_legacy_migrations
        where owner_account_id = 'a3100000-0000-4000-8000-000000000001'::uuid)
  as legacy_rev_before \gset
select tests.authenticate_as('a3100000-0000-4000-8000-000000000001');
select public.apply_gamification_command(
  'a3100000-0000-4000-8000-000000000032'::uuid,
  '{"kind":"personal_progress.reset"}'::jsonb
);
select tests.as_postgres();
select ok(
  (select sync_revision from public.gamification_legacy_migrations
   where owner_account_id = 'a3100000-0000-4000-8000-000000000001'::uuid)
    > :'legacy_rev_before'::bigint,
  'Das Reset-Clear des Legacy Snapshots erhoeht die sync_revision'
);
select is(
  (select legacy_count::text from public.gamification_legacy_migrations
   where owner_account_id = 'a3100000-0000-4000-8000-000000000001'::uuid),
  null,
  'Der Reset loescht den Snapshot, die Decision bleibt'
);

-- 6) Cursor-Sicht: eine Pull-Reihenfolge (sync_revision, id) sieht jede
-- veraenderte Zeile hinter dem vorherigen Cursorstand.
select ok(
  (select count(*) from public.gamification_personal_intervals
   where owner_account_id = 'a3100000-0000-4000-8000-000000000001'::uuid
     and sync_revision > :'interval_rev_before'::bigint) >= 1,
  'Der Cursor sieht das geschlossene Intervall hinter dem alten Stand'
);
select ok(
  (select count(*) from public.gamification_command_results
   where actor_account_id = 'a3100000-0000-4000-8000-000000000001'::uuid
     and sync_revision > :'result_rev_before'::bigint) >= 1,
  'Der Cursor sieht das promovierte Command Result hinter dem alten Stand'
);
select ok(
  (select count(*) from public.gamification_legacy_migrations
   where owner_account_id = 'a3100000-0000-4000-8000-000000000001'::uuid
     and sync_revision > :'legacy_rev_before'::bigint) = 1,
  'Der Cursor sieht das geloeschte Legacy Clear hinter dem alten Stand'
);

-- 7) Geteilter Participation-Cursor (Grok-Review #3): Household A treibt die
-- Revision voran; Household B bleibt dahinter sichtbar, weil der Cursor ueber
-- die monotone sync_revision ordnet — nicht ueber den Zeilenzaehler.
select tests.create_user('a3200000-0000-4000-8000-000000000001', 'cursor-multi@fam.test');
select tests.authenticate_as('a3200000-0000-4000-8000-000000000001');
select public.create_household('Cursor Household A') as cursor_household_a \gset
select public.create_household('Cursor Household B') as cursor_household_b \gset
select public.set_gamification_timezone('household', :'cursor_household_a'::uuid, 'UTC');
select public.set_gamification_timezone('household', :'cursor_household_b'::uuid, 'UTC');
-- Household A: enable, disable, enable (Revision 3).
select public.apply_gamification_command(
  'a3200000-0000-4000-8000-000000000011'::uuid,
  jsonb_build_object('kind', 'household_participation.enable', 'householdId', :'cursor_household_a')
);
select public.apply_gamification_command(
  'a3200000-0000-4000-8000-000000000012'::uuid,
  jsonb_build_object('kind', 'household_participation.disable', 'householdId', :'cursor_household_a')
);
select public.apply_gamification_command(
  'a3200000-0000-4000-8000-000000000013'::uuid,
  jsonb_build_object('kind', 'household_participation.enable', 'householdId', :'cursor_household_a')
);
-- Household B erst danach: eigene Revision 1, weit hinter A.
select public.apply_gamification_command(
  'a3200000-0000-4000-8000-000000000014'::uuid,
  jsonb_build_object('kind', 'household_participation.enable', 'householdId', :'cursor_household_b')
);
select tests.as_postgres();
select (select sync_revision from public.gamification_household_participation
        where owner_account_id = 'a3200000-0000-4000-8000-000000000001'::uuid
          and household_id = :'cursor_household_a'::uuid)
  as household_a_sync \gset
select is(
  (select participation_revision::text from public.gamification_household_participation
   where owner_account_id = 'a3200000-0000-4000-8000-000000000001'::uuid
     and household_id = :'cursor_household_a'::uuid),
  '3',
  'Household A steht bei Participation-Revision 3'
);
select ok(
  (select sync_revision from public.gamification_household_participation
   where owner_account_id = 'a3200000-0000-4000-8000-000000000001'::uuid
     and household_id = :'cursor_household_b'::uuid)
    > (select sync_revision from public.gamification_household_participation
       where owner_account_id = 'a3200000-0000-4000-8000-000000000001'::uuid
         and household_id = :'cursor_household_a'::uuid
       order by sync_revision desc limit 1),
  'Household B liegt hinter Household A in der Cursor-Ordnung'
);
select ok(
  (select count(*) from public.gamification_household_participation
   where owner_account_id = 'a3200000-0000-4000-8000-000000000001'::uuid
     and household_id = :'cursor_household_b'::uuid
     and sync_revision > 0) = 1,
  'Household B bleibt trotz niedriger Zeilenrevision pullbar'
);

-- 8) No-Op-Folds ruecken die Revision nicht vor (Grok-Review #9): ein
-- unveraenderter Projektionslauf haelt sync_revision stabil, eine echte
-- Aenderung erhoeht sie.
select tests.create_user('a3300000-0000-4000-8000-000000000001', 'cursor-noop@fam.test');
select tests.authenticate_as('a3300000-0000-4000-8000-000000000001');
select public.create_household('Noop Household') as noop_household \gset
select public.set_gamification_timezone('household', :'noop_household'::uuid, 'UTC');
select public.apply_gamification_command(
  'a3300000-0000-4000-8000-000000000011'::uuid,
  jsonb_build_object('kind', 'household_participation.enable', 'householdId', :'noop_household')
);
select tests.as_postgres();
insert into public.gamification_household_evidence (
  id, household_id, actor_account_id, source_type, source_definition_version,
  source_completion_id, operation_id, action, occurred_at, domain_day,
  timezone_revision, payload
) values (
  gen_random_uuid(), :'noop_household'::uuid,
  'a3300000-0000-4000-8000-000000000001'::uuid,
  'cooking_session_completed', 1,
  'c3300000-0000-4000-8000-000000000001'::uuid,
  'c3300000-0000-4000-8000-000000000011'::uuid,
  'complete',
  date_trunc('milliseconds', clock_timestamp() + interval '5 seconds'),
  current_date, 1, '{}'::jsonb
);
select (occurred_at)::text as noop_occurred
from public.gamification_household_evidence
where operation_id = 'c3300000-0000-4000-8000-000000000011'::uuid \gset
select tests.authenticate_as('a3300000-0000-4000-8000-000000000001');
select public.apply_gamification_command(
  'c3300000-0000-4000-8000-000000000011'::uuid,
  jsonb_build_object(
    'kind', 'source_outcome.complete', 'scopeType', 'household',
    'scopeId', :'noop_household',
    'sourceType', 'cooking_session_completed',
    'sourceCompletionId', 'c3300000-0000-4000-8000-000000000001',
    'occurredAt', :'noop_occurred',
    'domainDay', current_date::text, 'timezoneRevision', 1, 'payload', '{}'::jsonb
  )
);
select tests.as_postgres();
select (select sync_revision from public.gamification_household_progress_weeks
        where household_id = :'noop_household'::uuid)
  as week_rev_before \gset
-- No-Op: derselbe Stand erneut gefaltet. now() ist transaktionskonstant —
-- ein aelterer updated_at simuliert den frueheren Schreiblauf.
update public.gamification_household_progress_weeks
  set updated_at = updated_at - interval '1 hour'
  where household_id = :'noop_household'::uuid;
select private.fold_gamification_household_progress(:'noop_household'::uuid);
select private.fold_gamification_household_progress(:'noop_household'::uuid);
select is(
  (select sync_revision from public.gamification_household_progress_weeks
   where household_id = :'noop_household'::uuid)::text,
  :'week_rev_before'::text,
  'No-Op-Fold laesst die sync_revision unveraendert'
);
-- Echte Aenderung: zweites Cooking-Outcome in derselben Woche.
insert into public.gamification_household_evidence (
  id, household_id, actor_account_id, source_type, source_definition_version,
  source_completion_id, operation_id, action, occurred_at, domain_day,
  timezone_revision, payload
) values (
  gen_random_uuid(), :'noop_household'::uuid,
  'a3300000-0000-4000-8000-000000000001'::uuid,
  'cooking_session_completed', 1,
  'c3300000-0000-4000-8000-000000000002'::uuid,
  'c3300000-0000-4000-8000-000000000012'::uuid,
  'complete',
  date_trunc('milliseconds', clock_timestamp() + interval '6 seconds'),
  current_date, 1, '{}'::jsonb
);
select (occurred_at)::text as noop_occurred_2
from public.gamification_household_evidence
where operation_id = 'c3300000-0000-4000-8000-000000000012'::uuid \gset
select tests.authenticate_as('a3300000-0000-4000-8000-000000000001');
select public.apply_gamification_command(
  'c3300000-0000-4000-8000-000000000012'::uuid,
  jsonb_build_object(
    'kind', 'source_outcome.complete', 'scopeType', 'household',
    'scopeId', :'noop_household',
    'sourceType', 'cooking_session_completed',
    'sourceCompletionId', 'c3300000-0000-4000-8000-000000000002',
    'occurredAt', :'noop_occurred_2',
    'domainDay', current_date::text, 'timezoneRevision', 1, 'payload', '{}'::jsonb
  )
);
select tests.as_postgres();
select ok(
  (select sync_revision from public.gamification_household_progress_weeks
   where household_id = :'noop_household'::uuid) > :'week_rev_before'::bigint,
  'Echte Wochen-Aenderung erhoeht die sync_revision'
);

-- 9) Timezone idempotent (Grok-Review #5): derselbe Name ist ein No-Op,
-- ein Wechsel versioniert, der Effective-At-Guard bleibt scharf.
select tests.create_user('a3400000-0000-4000-8000-000000000001', 'tz-account@fam.test');
select tests.authenticate_as('a3400000-0000-4000-8000-000000000001');
select public.set_gamification_timezone(
  'account', 'a3400000-0000-4000-8000-000000000001'::uuid, 'UTC'
) as tz_first \gset
select public.set_gamification_timezone(
  'account', 'a3400000-0000-4000-8000-000000000001'::uuid, 'UTC'
) as tz_second \gset
select is(
  (:'tz_second'::jsonb ->> 'revision')::text,
  (:'tz_first'::jsonb ->> 'revision')::text,
  'Dieselbe Zeitzone erneut setzen ist ein No-Op mit derselben Revision'
);
select is(
  (select count(*)::text from public.gamification_account_timezone_versions
   where owner_account_id = 'a3400000-0000-4000-8000-000000000001'::uuid),
  '1',
  'Keine doppelte Version fuer ein zweites Geraet mit derselben Zone'
);
select (public.set_gamification_timezone(
  'account', 'a3400000-0000-4000-8000-000000000001'::uuid, 'Europe/Berlin'
) ->> 'revision')::text as tz_change_revision \gset
select is(
  :'tz_change_revision'::text,
  '2',
  'Ein Zonenwechsel erzeugt die naechste Version'
);
select is(
  (select count(*)::text from public.gamification_account_timezone_versions
   where owner_account_id = 'a3400000-0000-4000-8000-000000000001'::uuid),
  '2',
  'Beide Versionen bleiben als Historie erhalten'
);

select * from finish();
rollback;
