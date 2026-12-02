-- Serverautoritatives Meal-Plan-Completion-Command.

begin;
\ir helpers.sql

select plan(75);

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
-- Fernsession wirklich bereit ist.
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

select tests.create_user('11111111-1111-1111-1111-111111111111', 'alice-meal-plan@example.com');
select tests.create_user('22222222-2222-2222-2222-222222222222', 'bob-meal-plan@example.com');
select tests.authenticate_as('11111111-1111-1111-1111-111111111111');
select public.create_household('Meal-Plan-Command-Test') as hid \gset

select tests.as_postgres();
insert into public.household_members (household_id, user_id, role)
values (:'hid', '22222222-2222-2222-2222-222222222222', 'member');
select tests.authenticate_as('11111111-1111-1111-1111-111111111111');

insert into public.meal_plans (household_id, name, week_start_date, created_by)
values (:'hid', 'Abschlusswoche', '2026-09-07', '11111111-1111-1111-1111-111111111111')
returning id as plan_id \gset

insert into public.meal_plan_entries (
  meal_plan_id,
  household_id,
  custom_title,
  custom_ingredients,
  entry_date,
  meal_slot,
  servings_mode,
  portions,
  created_by
)
values (
  :'plan_id',
  :'hid',
  'Linsensuppe',
  '[]'::jsonb,
  '2026-09-08',
  'dinner',
  'portions',
  2,
  '11111111-1111-1111-1111-111111111111'
)
returning id as entry_id \gset

select * from public.set_meal_plan_completion(
  'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',
  :'hid',
  :'plan_id',
  '2026-09-07',
  'complete',
  '2026-09-08T10:00:00Z'
) \gset completed_

select is(:'completed_completion_state'::text, 'completed'::text, 'Complete setzt den serverautoritatieven Zustand');
select ok(:'completed_completion_id' <> '', 'Complete erzeugt genau eine Completion ID');
select is(
  :'completed_logical_source_key'::text,
  ('household:' || :'hid' || ':meal_plan_completed:' || :'completed_completion_id')::text,
  'Complete erzeugt den Logical Source Key aus Haushalt und Completion ID'
);
select is(:'completed_completion_revision'::text, '1'::text, 'der erste Abschluss beginnt mit Revision 1');
select is(:'completed_source_state'::text, 'active'::text, 'ein Abschluss ist eine aktive Source');
select is(:'completed_source_type'::text, 'meal_plan_completed'::text, 'die Source Type bleibt meal_plan_completed');

select * from public.set_meal_plan_completion(
  'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',
  :'hid',
  :'plan_id',
  '2026-09-07',
  'complete',
  '2026-09-08T10:00:00Z'
) \gset retry_

select is(:'retry_completion_id'::text, :'completed_completion_id'::text, 'ein Retry liefert dieselbe Completion ID');
select is(:'retry_completion_revision'::text, '1'::text, 'ein Retry erhöht die Completion Revision nicht');

select tests.authenticate_as('22222222-2222-2222-2222-222222222222');
select * from public.set_meal_plan_completion(
  'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb',
  :'hid',
  :'plan_id',
  '2026-09-07',
  'complete',
  '2026-09-08T10:00:00Z'
) \gset second_device_

select is(:'second_device_completion_id'::text, :'completed_completion_id'::text, 'zwei Geraete erhalten dieselbe Completion ID');
select is(:'second_device_logical_source_key'::text, :'completed_logical_source_key'::text, 'zwei Geraete erhalten denselben Logical Source Key');

select tests.authenticate_as('11111111-1111-1111-1111-111111111111');
select * from public.set_meal_plan_completion(
  'cccccccc-cccc-4ccc-8ccc-cccccccccccc',
  :'hid',
  :'plan_id',
  '2026-09-07',
  'reopen',
  '2026-09-09T10:00:00Z'
) \gset reopened_

select is(:'reopened_completion_state'::text, 'open'::text, 'Reopen oeffnet den Plan');
select is(:'reopened_completion_id'::text, :'completed_completion_id'::text, 'Reopen behaelt die Completion ID');
select is(:'reopened_source_state'::text, 'reversed'::text, 'Reopen reversiert dieselbe Source');
select is(:'reopened_completion_revision'::text, '2'::text, 'Reopen erhoeht die Completion Revision');

select * from public.set_meal_plan_completion(
  'dddddddd-dddd-4ddd-8ddd-dddddddddddd',
  :'hid',
  :'plan_id',
  '2026-09-07',
  'recomplete',
  '2026-09-09T11:00:00Z'
) \gset restored_

select is(:'restored_completion_state'::text, 'completed'::text, 'Re-complete stellt den Abschluss wieder her');
select is(:'restored_completion_id'::text, :'completed_completion_id'::text, 'Re-complete behaelt die Completion ID');
select is(:'restored_source_state'::text, 'active'::text, 'Re-complete stellt dieselbe Source wieder her');
select is(:'restored_completion_revision'::text, '3'::text, 'Re-complete erhoeht die Completion Revision');

select throws_ok(
  format(
    $$ insert into public.meal_plan_entries (
         id, meal_plan_id, household_id, custom_title, custom_ingredients,
         entry_date, meal_slot, servings_mode, portions, created_by
       ) values (
         '33333333-3333-4333-8333-333333333333'::uuid,
         %L::uuid,
         %L::uuid,
         'Direkt gespeicherter Eintrag',
         '[]'::jsonb,
         '2026-09-09',
         'dinner',
         'portions',
         1,
         '11111111-1111-1111-1111-111111111111'::uuid
       ) $$,
    :'plan_id', :'hid'
  ),
  '55000',
  'Abgeschlossener Meal Plan muss zuerst geoeffnet werden',
  'ein neuer Entry-Save verlangt Reopen'
);

select throws_ok(
  format(
    $$ delete from public.meal_plan_entries where id = %L::uuid $$,
    :'entry_id'
  ),
  '55000',
  'Abgeschlossener Meal Plan muss zuerst geoeffnet werden',
  'ein geloeschter Entry-Save verlangt Reopen'
);

insert into public.meal_plans (household_id, name, week_start_date, created_by)
values (:'hid', 'Entry-Save-Pruefung', '2026-10-05', '11111111-1111-1111-1111-111111111111')
returning id as entry_save_plan_id \gset

insert into public.meal_plan_entries (
  meal_plan_id,
  household_id,
  custom_title,
  custom_ingredients,
  entry_date,
  meal_slot,
  servings_mode,
  portions,
  created_by
)
values (
  :'entry_save_plan_id',
  :'hid',
  'Gespeicherte Mahlzeit',
  '[]'::jsonb,
  '2026-10-06',
  'dinner',
  'portions',
  2,
  '11111111-1111-1111-1111-111111111111'
)
returning id as entry_save_entry_id \gset

update public.meal_plan_entries
set custom_title = 'Geaenderte Mahlzeit'
where id = :'entry_save_entry_id';

delete from public.meal_plan_entries
where id = :'entry_save_entry_id';

select is(
  (select completion_state from public.meal_plans where id = :'entry_save_plan_id'),
  'open',
  'Entry-Saves lassen den offenen Plan offen'
);
select is(
  (select completion_id from public.meal_plans where id = :'entry_save_plan_id'),
  null::uuid,
  'Entry-Saves erzeugen keine Completion ID'
);
-- Das Command-Ledger ist serverintern; die Zaehlung laeuft als postgres.
select tests.as_postgres();
select is(
  (select count(*) from public.meal_plan_completion_operations where meal_plan_id = :'entry_save_plan_id'),
  0::bigint,
  'Entry-Saves schreiben keinen Completion-Command'
);
select tests.authenticate_as('11111111-1111-1111-1111-111111111111');

insert into public.meal_plans (household_id, name, week_start_date, created_by)
values (:'hid', 'Kopierquelle', '2026-10-12', '11111111-1111-1111-1111-111111111111')
returning id as copy_source_plan_id \gset

insert into public.meal_plan_entries (
  meal_plan_id,
  household_id,
  custom_title,
  custom_ingredients,
  entry_date,
  meal_slot,
  servings_mode,
  portions,
  created_by
)
values (
  :'copy_source_plan_id',
  :'hid',
  'Kopierbares Gericht',
  '[]'::jsonb,
  '2026-10-13',
  'lunch',
  'portions',
  1,
  '11111111-1111-1111-1111-111111111111'
);

insert into public.meal_plans (household_id, name, week_start_date, created_by)
values (:'hid', 'Kopierziel', '2026-10-19', '11111111-1111-1111-1111-111111111111')
returning id as copy_target_plan_id \gset

insert into public.meal_plan_entries (
  meal_plan_id,
  household_id,
  custom_title,
  custom_ingredients,
  entry_date,
  meal_slot,
  servings_mode,
  portions,
  created_by
)
select
  :'copy_target_plan_id'::uuid,
  household_id,
  custom_title,
  custom_ingredients,
  entry_date + 7,
  meal_slot,
  servings_mode,
  portions,
  created_by
from public.meal_plan_entries
where meal_plan_id = :'copy_source_plan_id'::uuid
  and deleted_at is null;

select is(
  (select count(*) from public.meal_plan_entries where meal_plan_id = :'copy_target_plan_id'),
  1::bigint,
  'Copy uebernimmt den Entry ohne Completion'
);
select is(
  (select completion_id from public.meal_plans where id = :'copy_target_plan_id'),
  null::uuid,
  'Copy erzeugt keine Completion ID'
);
select tests.as_postgres();
select is(
  (select count(*) from public.meal_plan_completion_operations where meal_plan_id = :'copy_target_plan_id'),
  0::bigint,
  'Copy schreibt keinen Completion-Command'
);
select tests.authenticate_as('11111111-1111-1111-1111-111111111111');

insert into public.meal_plans (household_id, name, week_start_date, created_by)
values (:'hid', 'Leerer Plan', '2026-09-14', '11111111-1111-1111-1111-111111111111')
returning id as empty_plan_id \gset

select throws_ok(
  format(
    $$ select * from public.set_meal_plan_completion(%L::uuid, %L::uuid, %L::uuid, %L::date, 'complete', %L::timestamptz) $$,
    'eeeeeeee-eeee-4eee-8eee-eeeeeeeeeeee', :'hid', :'empty_plan_id', '2026-09-14', '2026-09-14T10:00:00Z'
  ),
  '22023',
  'Ein leerer Meal Plan kann nicht abgeschlossen werden',
  'leere Plaene erzeugen keinen Abschluss'
);

insert into public.meal_plans (household_id, name, week_start_date, created_by)
values (:'hid', 'Abgelaufener Plan', '2026-09-21', '11111111-1111-1111-1111-111111111111')
returning id as expired_plan_id \gset
insert into public.meal_plan_entries (
  meal_plan_id, household_id, custom_title, custom_ingredients,
  entry_date, meal_slot, servings_mode, portions, created_by
)
values (
  :'expired_plan_id', :'hid', 'Ablaufgericht', '[]'::jsonb,
  '2026-09-21', 'dinner', 'portions', 1,
  '11111111-1111-1111-1111-111111111111'
);

select throws_ok(
  format(
    $$ select * from public.set_meal_plan_completion(%L::uuid, %L::uuid, %L::uuid, %L::date, 'complete', %L::timestamptz) $$,
    'ffffffff-ffff-4fff-8fff-ffffffffffff', :'hid', :'expired_plan_id', '2026-09-21', '2026-09-28T10:00:00Z'
  ),
  '22023',
  'Meal-Plan-Woche ist abgelaufen',
  'Woche-Expiry erzeugt keinen Abschluss'
);

select throws_ok(
  format(
    $$ select * from public.set_meal_plan_completion(%L::uuid, %L::uuid, %L::uuid, %L::date, 'complete', %L::timestamptz) $$,
    'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', :'hid', :'plan_id', '2026-09-07', '2026-09-08T10:01:00Z'
  ),
  '22023',
  'Meal-Plan-Completion-Operation passt nicht zum vorhandenen Ergebnis',
  'eine Operation ID darf keinen anderen Payload wiederverwenden'
);

select throws_ok(
  format(
    $$ update public.meal_plans set name = 'Direkt editiert' where id = %L::uuid $$,
    :'plan_id'
  ),
  '55000',
  'Abgeschlossener Meal Plan muss zuerst geoeffnet werden',
  'ein abgeschlossener Plan verlangt Reopen vor Plan-Edits'
);

select throws_ok(
  format(
    $$ update public.meal_plan_entries set custom_title = 'Direkt editiert' where id = %L::uuid $$,
    :'entry_id'
  ),
  '55000',
  'Abgeschlossener Meal Plan muss zuerst geoeffnet werden',
  'ein abgeschlossener Plan verlangt Reopen vor Entry-Edits'
);

select * from public.set_meal_plan_completion(
  '12121212-1212-4121-8121-121212121212',
  :'hid',
  :'plan_id',
  '2026-09-07',
  'reopen',
  '2026-09-10T10:00:00Z'
);

update public.meal_plans
set name = 'Nach Reopen editiert'
where id = :'plan_id';
select is(
  (select name from public.meal_plans where id = :'plan_id'),
  'Nach Reopen editiert',
  'Plan-Edits sind nach Reopen wieder erlaubt'
);

update public.meal_plan_entries
set custom_title = 'Nach Reopen editiert'
where id = :'entry_id';
select is(
  (select custom_title from public.meal_plan_entries where id = :'entry_id'),
  'Nach Reopen editiert',
  'Entry-Edits sind nach Reopen wieder erlaubt'
);

-- Der Plan ist jetzt geoeffnet (Revision 4) und behaelt seine Completion ID.
-- Ein erneutes complete ist danach kein gueltiger Weg mehr.
select throws_ok(
  format(
    $$ select * from public.set_meal_plan_completion(%L::uuid, %L::uuid, %L::uuid, %L::date, 'complete', %L::timestamptz) $$,
    'abababab-abab-4bab-8bab-abababababab', :'hid', :'plan_id', '2026-09-07', '2026-09-10T12:30:00Z'
  ),
  '55000',
  'Re-complete ist nach Reopen erforderlich',
  'ein erneutes complete nach Reopen wird abgelehnt'
);

-- Ein Retry muss auch nach der spaeteren Plan-Aenderung sein gespeichertes
-- Ergebnis liefern und darf den geoeffneten Plan nicht anfassen.
select * from public.set_meal_plan_completion(
  'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',
  :'hid',
  :'plan_id',
  '2026-09-07',
  'complete',
  '2026-09-08T10:00:00Z'
) \gset stale_retry_

select is(:'stale_retry_completion_state'::text, 'completed'::text, 'ein Retry nach Reopen liefert das gespeicherte Abschluss-Ergebnis');
select is(:'stale_retry_completion_revision'::text, '1'::text, 'ein Retry nach Reopen liefert die urspruengliche Revision');
select is(:'stale_retry_completion_id'::text, :'completed_completion_id'::text, 'ein Retry nach Reopen liefert dieselbe Completion ID');
select is(
  (select completion_state from public.meal_plans where id = :'plan_id'),
  'open',
  'der gespeicherte Retry aendert den geoeffneten Plan nicht'
);
select is(
  (select completion_revision::text from public.meal_plans where id = :'plan_id'),
  '4',
  'der gespeicherte Retry erhoeht die Plan-Revision nicht'
);

-- Derselbe Idempotenzvertrag gilt fuer den Gegenweg.
select * from public.set_meal_plan_completion(
  '12121212-1212-4121-8121-121212121212',
  :'hid',
  :'plan_id',
  '2026-09-07',
  'reopen',
  '2026-09-10T10:00:00Z'
) \gset reopen_retry_

select is(:'reopen_retry_completion_state'::text, 'open'::text, 'ein Reopen-Retry liefert den gespeicherten offenen Zustand');
select is(:'reopen_retry_completion_revision'::text, '4'::text, 'ein Reopen-Retry liefert die gespeicherte Revision');
select is(:'reopen_retry_source_state'::text, 'reversed'::text, 'ein Reopen-Retry liefert denselben reversierten Source-Zustand');

-- Ein doppeltes Reopen ist ein No-op auf derselben Quelle.
select * from public.set_meal_plan_completion(
  'cdcdcdcd-cdcd-4dcd-8dcd-cdcdcdcdcdcd',
  :'hid',
  :'plan_id',
  '2026-09-07',
  'reopen',
  '2026-09-10T13:00:00Z'
) \gset reopen_again_

select is(:'reopen_again_completion_state'::text, 'open'::text, 'ein doppeltes Reopen bleibt ohne Zustandsaenderung');
select is(:'reopen_again_completion_revision'::text, '4'::text, 'ein doppeltes Reopen erhoeht die Revision nicht');
select is(:'reopen_again_completion_id'::text, :'completed_completion_id'::text, 'ein doppeltes Reopen behaelt die Completion ID');

-- Re-complete stellt denselben logischen Vorgang wieder her.
select * from public.set_meal_plan_completion(
  'efefefef-efef-4fef-8fef-efefefefefef',
  :'hid',
  :'plan_id',
  '2026-09-07',
  'recomplete',
  '2026-09-10T14:00:00Z'
) \gset recomplete_again_

select is(:'recomplete_again_completion_state'::text, 'completed'::text, 'Re-complete schliesst den Plan erneut ab');
select is(:'recomplete_again_completion_revision'::text, '5'::text, 'Re-complete erhoeht die Completion Revision');
select is(:'recomplete_again_completion_id'::text, :'completed_completion_id'::text, 'Re-complete behaelt dieselbe Completion ID');
select is(:'recomplete_again_logical_source_key'::text, :'completed_logical_source_key'::text, 'Re-complete behaelt denselben Logical Source Key');

select * from public.set_meal_plan_completion(
  'efefefef-efef-4fef-8fef-efefefefefef',
  :'hid',
  :'plan_id',
  '2026-09-07',
  'recomplete',
  '2026-09-10T14:00:00Z'
) \gset recomplete_retry_

select is(:'recomplete_retry_completion_revision'::text, '5'::text, 'ein Re-complete-Retry liefert die gespeicherte Revision');
select tests.as_postgres();
select is(
  (select count(*) from public.meal_plan_completion_operations
   where operation_id = 'efefefef-efef-4fef-8fef-efefefefefef'::uuid),
  1::bigint,
  'ein Re-complete-Retry schreibt keinen zweiten Command'
);
select tests.authenticate_as('11111111-1111-1111-1111-111111111111');

-- Der Plan ist wieder abgeschlossen: weder hart noch weich loeschbar.
select throws_ok(
  format(
    $$ delete from public.meal_plans where id = %L::uuid $$,
    :'plan_id'
  ),
  '55000',
  'Abgeschlossener Meal Plan muss zuerst geoeffnet werden',
  'ein abgeschlossener Plan kann nicht geloescht werden'
);

select throws_ok(
  format(
    $$ update public.meal_plans set deleted_at = now() where id = %L::uuid $$,
    :'plan_id'
  ),
  '55000',
  'Abgeschlossener Meal Plan muss zuerst geoeffnet werden',
  'ein abgeschlossener Plan kann nicht soft-geloescht werden'
);

select ok(
  exists (
    select 1
    from pg_catalog.pg_index as index_info
    join pg_catalog.pg_class as index_class on index_class.oid = index_info.indexrelid
    where index_info.indrelid = 'public.meal_plans'::regclass
      and index_class.relname = 'meal_plans_completion_id_unique'
      and index_info.indisunique
  ),
  'die Completion ID bleibt ueber alle Plaene hinweg eindeutig'
);

-- Ein Plan mit nur geloeschtem Eintrag gilt als leer.
insert into public.meal_plans (household_id, name, week_start_date, created_by)
values (:'hid', 'Nur geloeschter Eintrag', '2026-11-09', '11111111-1111-1111-1111-111111111111')
returning id as deleted_entry_plan_id \gset

insert into public.meal_plan_entries (
  meal_plan_id,
  household_id,
  custom_title,
  custom_ingredients,
  entry_date,
  meal_slot,
  servings_mode,
  portions,
  created_by
)
values (
  :'deleted_entry_plan_id',
  :'hid',
  'Entferntes Gericht',
  '[]'::jsonb,
  '2026-11-10',
  'dinner',
  'portions',
  1,
  '11111111-1111-1111-1111-111111111111'
)
returning id as deleted_entry_id \gset

update public.meal_plan_entries
set deleted_at = '2026-11-10T12:00:00Z'
where id = :'deleted_entry_id';

select throws_ok(
  format(
    $$ select * from public.set_meal_plan_completion(%L::uuid, %L::uuid, %L::uuid, %L::date, 'complete', %L::timestamptz) $$,
    'bcbcbcbc-bcbc-4bcb-8bcb-bcbcbcbcbcbc', :'hid', :'deleted_entry_plan_id', '2026-11-09', '2026-11-10T13:00:00Z'
  ),
  '22023',
  'Ein leerer Meal Plan kann nicht abgeschlossen werden',
  'ein Plan mit nur geloeschtem Eintrag gilt als leer'
);

-- Wochenablauf sperrt nur Complete und Re-complete; Reopen bleibt als
-- Gegenweg moeglich.
insert into public.meal_plans (household_id, name, week_start_date, created_by)
values (:'hid', 'Ablauf-Reopen-Plan', '2026-10-26', '11111111-1111-1111-1111-111111111111')
returning id as expiry_plan_id \gset

insert into public.meal_plan_entries (
  meal_plan_id,
  household_id,
  custom_title,
  custom_ingredients,
  entry_date,
  meal_slot,
  servings_mode,
  portions,
  created_by
)
values (
  :'expiry_plan_id',
  :'hid',
  'Ablaufgericht Zwei',
  '[]'::jsonb,
  '2026-10-27',
  'dinner',
  'portions',
  1,
  '11111111-1111-1111-1111-111111111111'
);

select * from public.set_meal_plan_completion(
  'dadadada-dada-4dad-8dad-dadadadadada',
  :'hid',
  :'expiry_plan_id',
  '2026-10-26',
  'complete',
  '2026-10-27T10:00:00Z'
) \gset expiry_completed_

select is(:'expiry_completed_completion_state'::text, 'completed'::text, 'der Abschluss innerhalb der Woche gilt');

select * from public.set_meal_plan_completion(
  'eaeaeaea-eaea-4eae-8eae-eaeaeaeaeaea',
  :'hid',
  :'expiry_plan_id',
  '2026-10-26',
  'reopen',
  '2026-11-03T10:00:00Z'
) \gset expiry_reopened_

select is(:'expiry_reopened_completion_state'::text, 'open'::text, 'Reopen bleibt nach Wochenablauf moeglich');
select is(:'expiry_reopened_source_state'::text, 'reversed'::text, 'Reopen nach Wochenablauf reversiert dieselbe Source');

select throws_ok(
  format(
    $$ select * from public.set_meal_plan_completion(%L::uuid, %L::uuid, %L::uuid, %L::date, 'recomplete', %L::timestamptz) $$,
    'fafafafa-fafa-4faf-8faf-fafafafafafa', :'hid', :'expiry_plan_id', '2026-10-26', '2026-11-03T11:00:00Z'
  ),
  '22023',
  'Meal-Plan-Woche ist abgelaufen',
  'Re-complete nach Wochenablauf erzeugt keinen Abschluss'
);

-- Reopen und Re-complete brauchen einen vorherigen Abschluss.
select throws_ok(
  format(
    $$ select * from public.set_meal_plan_completion(%L::uuid, %L::uuid, %L::uuid, %L::date, 'reopen', %L::timestamptz) $$,
    'acacacac-acac-4cac-8cac-acacacacacac', :'hid', :'entry_save_plan_id', '2026-10-05', '2026-10-06T10:00:00Z'
  ),
  '55000',
  'Ein nicht abgeschlossener Meal Plan kann nicht geoeffnet werden',
  'Reopen ohne vorherigen Abschluss wird abgelehnt'
);

select throws_ok(
  format(
    $$ select * from public.set_meal_plan_completion(%L::uuid, %L::uuid, %L::uuid, %L::date, 'recomplete', %L::timestamptz) $$,
    'adadadad-adad-4dad-8dad-adadadadadad', :'hid', :'entry_save_plan_id', '2026-10-05', '2026-10-06T10:00:00Z'
  ),
  '55000',
  'Re-complete erfordert einen vorherigen Abschluss',
  'Re-complete ohne vorherigen Abschluss wird abgelehnt'
);

-- Ein Abschluss zaehlt weder das enthaltene Rezept noch die Eintraege erneut.
insert into public.recipes (household_id, title, created_by)
values (:'hid', 'Rezept fuer Abschluss', '11111111-1111-1111-1111-111111111111')
returning id as completion_recipe_id \gset

insert into public.meal_plans (household_id, name, week_start_date, created_by)
values (:'hid', 'Rezept-Abschluss-Plan', '2026-11-16', '11111111-1111-1111-1111-111111111111')
returning id as recipe_plan_id \gset

insert into public.meal_plan_entries (
  meal_plan_id,
  household_id,
  recipe_id,
  entry_date,
  meal_slot,
  servings_mode,
  portions,
  created_by
)
values (
  :'recipe_plan_id',
  :'hid',
  :'completion_recipe_id',
  '2026-11-17',
  'dinner',
  'portions',
  2,
  '11111111-1111-1111-1111-111111111111'
);

select updated_at as recipe_updated_before
from public.recipes
where id = :'completion_recipe_id' \gset

select * from public.set_meal_plan_completion(
  'bdbdbdbd-bdbd-4dbd-8dbd-bdbdbdbdbdbd',
  :'hid',
  :'recipe_plan_id',
  '2026-11-16',
  'complete',
  '2026-11-17T10:00:00Z'
) \gset recipe_completed_

select is(:'recipe_completed_source_state'::text, 'active'::text, 'der Abschluss eines Rezept-Plans ist aktiv');
select is(
  (select updated_at from public.recipes where id = :'completion_recipe_id'),
  :'recipe_updated_before'::timestamptz,
  'der Abschluss veraendert das enthaltene Rezept nicht'
);
select is(
  (select count(*) from public.meal_plan_entries where meal_plan_id = :'recipe_plan_id'),
  1::bigint,
  'der Abschluss erzeugt keine weiteren Eintraege'
);
select tests.as_postgres();
select is(
  (select count(*) from public.meal_plan_completion_operations where meal_plan_id = :'recipe_plan_id'),
  1::bigint,
  'der Abschluss schreibt genau einen Completion-Command'
);
select tests.authenticate_as('11111111-1111-1111-1111-111111111111');

-- Zwei echte DB-Sessions halten denselben Plan parallel. Der zweite Aufruf
-- muss am Plan-Lock warten und danach dieselbe serverseitige Quelle erhalten.
select tests.as_postgres();

select extensions.dblink_connect(
  'meal_plan_parallel_first',
  pg_catalog.format(
    'host=supabase_db_fam port=5432 dbname=%s user=postgres password=postgres connect_timeout=3 application_name=meal_plan_parallel_first',
    pg_catalog.current_database()
  )
);
select extensions.dblink_connect(
  'meal_plan_parallel_second',
  pg_catalog.format(
    'host=supabase_db_fam port=5432 dbname=%s user=postgres password=postgres connect_timeout=3 application_name=meal_plan_parallel_second',
    pg_catalog.current_database()
  )
);

select extensions.dblink_exec(
  'meal_plan_parallel_first',
  $cleanup$
    -- Ein frueherer abgebrochener Lauf kann den Plan abgeschlossen
    -- zuruecklassen; die Waechter wuerden sonst die Cascade-Loeschung
    -- blockieren.
    update public.meal_plans
    set completion_state = 'open',
        completed_at = null,
        completion_id = null,
        completion_revision = 0
    where id = 'a3000000-0000-4000-8000-000000000001'::uuid;
    delete from public.households
    where id = 'a2000000-0000-4000-8000-000000000001'::uuid;
    delete from auth.users
    where id in (
      'a1000000-0000-4000-8000-000000000001'::uuid,
      'a1000000-0000-4000-8000-000000000002'::uuid
    );
  $cleanup$
);

select extensions.dblink_exec(
  'meal_plan_parallel_first',
  $setup$
    insert into auth.users (
      id, instance_id, aud, role, email, encrypted_password, created_at, updated_at
    )
    values
      (
        'a1000000-0000-4000-8000-000000000001'::uuid,
        '00000000-0000-0000-0000-000000000000'::uuid,
        'authenticated', 'authenticated', 'meal-plan-parallel-first@example.invalid',
        'not-used', now(), now()
      ),
      (
        'a1000000-0000-4000-8000-000000000002'::uuid,
        '00000000-0000-0000-0000-000000000000'::uuid,
        'authenticated', 'authenticated', 'meal-plan-parallel-second@example.invalid',
        'not-used', now(), now()
      );

    insert into public.households (id, name, created_by)
    values (
      'a2000000-0000-4000-8000-000000000001'::uuid,
      'Meal-Plan-Parallel-Test',
      'a1000000-0000-4000-8000-000000000001'::uuid
    );

    insert into public.household_members (household_id, user_id, role)
    values
      (
        'a2000000-0000-4000-8000-000000000001'::uuid,
        'a1000000-0000-4000-8000-000000000001'::uuid,
        'admin'
      ),
      (
        'a2000000-0000-4000-8000-000000000001'::uuid,
        'a1000000-0000-4000-8000-000000000002'::uuid,
        'member'
      );

    insert into public.meal_plans (
      id, household_id, name, week_start_date, created_by
    )
    values (
      'a3000000-0000-4000-8000-000000000001'::uuid,
      'a2000000-0000-4000-8000-000000000001'::uuid,
      'Parallele Abschlusswoche',
      '2026-11-02',
      'a1000000-0000-4000-8000-000000000001'::uuid
    );

    insert into public.meal_plan_entries (
      id, meal_plan_id, household_id, custom_title, custom_ingredients,
      entry_date, meal_slot, servings_mode, portions, created_by
    )
    values (
      'a4000000-0000-4000-8000-000000000001'::uuid,
      'a3000000-0000-4000-8000-000000000001'::uuid,
      'a2000000-0000-4000-8000-000000000001'::uuid,
      'Paralleles Gericht',
      '[]'::jsonb,
      '2026-11-03',
      'dinner',
      'portions',
      2,
      'a1000000-0000-4000-8000-000000000001'::uuid
    );
  $setup$
);
select extensions.dblink_exec('meal_plan_parallel_first', 'commit');

select extensions.dblink_exec('meal_plan_parallel_first', 'begin');
select extensions.dblink_exec('meal_plan_parallel_first', 'set local role authenticated');
select extensions.dblink_exec(
  'meal_plan_parallel_first',
  $$ set local "request.jwt.claims" = '{"sub":"a1000000-0000-4000-8000-000000000001","role":"authenticated"}' $$
);
select extensions.dblink_exec(
  'meal_plan_parallel_first',
  $function$
    create function pg_temp.complete_and_hold()
    returns table (
      household_id uuid,
      meal_plan_id uuid,
      week_start_date date,
      completion_id uuid,
      completion_state text,
      completed_at timestamptz,
      completion_revision bigint,
      source_state text,
      logical_source_key text,
      source_type text,
      operation_id uuid,
      updated_at timestamptz
    )
    language plpgsql
    as $body$
    begin
      return query
      select * from public.set_meal_plan_completion(
        'a5000000-0000-4000-8000-000000000001'::uuid,
        'a2000000-0000-4000-8000-000000000001'::uuid,
        'a3000000-0000-4000-8000-000000000001'::uuid,
        '2026-11-02'::date,
        'complete',
        '2026-11-03T10:00:00Z'::timestamptz
      );
      perform pg_catalog.pg_sleep(2);
    end;
    $body$;
  $function$
);
select extensions.dblink_send_query(
  'meal_plan_parallel_first',
  'select * from pg_temp.complete_and_hold()'
);
select ok(
  tests.wait_for_session_wait_event('meal_plan_parallel_first', 'PgSleep'),
  'der erste parallele Complete-Aufruf haelt den Plan-Lock'
);

select extensions.dblink_exec('meal_plan_parallel_second', 'begin');
select extensions.dblink_exec('meal_plan_parallel_second', 'set local role authenticated');
select extensions.dblink_exec(
  'meal_plan_parallel_second',
  $$ set local "request.jwt.claims" = '{"sub":"a1000000-0000-4000-8000-000000000002","role":"authenticated"}' $$
);
select extensions.dblink_send_query(
  'meal_plan_parallel_second',
  $$
    select * from public.set_meal_plan_completion(
      'a5000000-0000-4000-8000-000000000002'::uuid,
      'a2000000-0000-4000-8000-000000000001'::uuid,
      'a3000000-0000-4000-8000-000000000001'::uuid,
      '2026-11-02'::date,
      'complete',
      '2026-11-03T10:01:00Z'::timestamptz
    )
  $$
);
select ok(
  tests.wait_for_session_wait_event('meal_plan_parallel_second', 'transactionid'),
  'der zweite parallele Complete-Aufruf wartet am Plan-Lock'
);
select is(
  extensions.dblink_is_busy('meal_plan_parallel_second'),
  1,
  'der zweite Complete-Aufruf ist vor dem ersten Commit noch nicht fertig'
);

select *
from extensions.dblink_get_result('meal_plan_parallel_first') as result(
  household_id uuid,
  meal_plan_id uuid,
  week_start_date date,
  completion_id uuid,
  completion_state text,
  completed_at timestamptz,
  completion_revision bigint,
  source_state text,
  logical_source_key text,
  source_type text,
  operation_id uuid,
  updated_at timestamptz
) \gset parallel_first_

select is(:'parallel_first_completion_state'::text, 'completed'::text, 'der erste parallele Aufruf schliesst den Plan ab');
select is(:'parallel_first_completion_revision'::text, '1'::text, 'der erste parallele Aufruf erzeugt Revision 1');
select tests.dblink_exec_with_drain('meal_plan_parallel_first', 'commit');

select *
from extensions.dblink_get_result('meal_plan_parallel_second') as result(
  household_id uuid,
  meal_plan_id uuid,
  week_start_date date,
  completion_id uuid,
  completion_state text,
  completed_at timestamptz,
  completion_revision bigint,
  source_state text,
  logical_source_key text,
  source_type text,
  operation_id uuid,
  updated_at timestamptz
) \gset parallel_second_

-- Erst jetzt wird die zweite Operation fuer alle sichtbar.
select tests.dblink_exec_with_drain('meal_plan_parallel_second', 'commit');

select is(
  :'parallel_second_completion_id'::text,
  :'parallel_first_completion_id'::text,
  'parallele Geräte erhalten dieselbe Completion ID'
);
select is(
  :'parallel_second_logical_source_key'::text,
  :'parallel_first_logical_source_key'::text,
  'parallele Geräte erhalten denselben Logical Source Key'
);
select is(
  :'parallel_second_completion_revision'::text,
  :'parallel_first_completion_revision'::text,
  'der parallele No-op erhöht die Completion Revision nicht'
);
select is(
  (select count(*) from public.meal_plan_completion_operations
   where meal_plan_id = 'a3000000-0000-4000-8000-000000000001'::uuid),
  2::bigint,
  'zwei parallele Operationen schreiben nur einen Planabschluss'
);
select is(
  (select completion_id from public.meal_plans
   where id = 'a3000000-0000-4000-8000-000000000001'::uuid),
  :'parallel_first_completion_id'::uuid,
  'der persistierte Plan behält die gemeinsame Completion ID'
);

select extensions.dblink_exec(
  'meal_plan_parallel_first',
  $cleanup$
    update public.meal_plans
    set completion_state = 'open',
        completed_at = null,
        completion_id = null,
        completion_revision = 0
    where id = 'a3000000-0000-4000-8000-000000000001'::uuid;
    delete from public.households
    where id = 'a2000000-0000-4000-8000-000000000001'::uuid;
    delete from auth.users
    where id in (
      'a1000000-0000-4000-8000-000000000001'::uuid,
      'a1000000-0000-4000-8000-000000000002'::uuid
    );
  $cleanup$
);
select extensions.dblink_disconnect('meal_plan_parallel_first');
select extensions.dblink_disconnect('meal_plan_parallel_second');

select * from finish();
rollback;
