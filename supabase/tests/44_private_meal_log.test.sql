-- Whole-Log-Save, Gegenwege und Scope-Grenzen fuer private Meal Logs.

begin;
\ir helpers.sql

select plan(70);

select is(
  (
    length(pg_get_functiondef(
      'public.save_private_meal_log(uuid, uuid, text, timestamptz, date, bigint, date, jsonb)'::regprocedure
    ))
    - length(replace(
        pg_get_functiondef(
          'public.save_private_meal_log(uuid, uuid, text, timestamptz, date, bigint, date, jsonb)'::regprocedure
        ),
        'select * into existing_operation',
        ''
      ))
  ) / length('select * into existing_operation'),
  2,
  'der RPC liest das Operations-Ledger vor und nach dem Advisory-Lock'
);

select has_column(
  'public',
  'private_meal_logs',
  'evidence_id',
  'das Aggregate verknuepft seine letzte Source Evidence'
);
select ok(
  position('insert into public.gamification_private_evidence' in pg_get_functiondef(
    'public.save_private_meal_log(uuid, uuid, text, timestamptz, date, bigint, date, jsonb)'::regprocedure
  )) > 0,
  'der RPC schreibt private Source Evidence'
);
select ok(
  position('insert into public.gamification_private_evidence' in pg_get_functiondef(
    'public.save_private_meal_log(uuid, uuid, text, timestamptz, date, bigint, date, jsonb)'::regprocedure
  )) > position('set position_count = total_position_count' in pg_get_functiondef(
    'public.save_private_meal_log(uuid, uuid, text, timestamptz, date, bigint, date, jsonb)'::regprocedure
  )),
  'Whole-Log-Aggregat und Positionen werden vor Source Evidence gespeichert'
);

select has_table(
  'public',
  'private_meal_logs',
  'private Meal Logs besitzen ein eigenes Aggregat'
);
select has_column(
  'public',
  'food_entries',
  'meal_log_id',
  'Food Entries verweisen auf ihr Meal-Log-Aggregat'
);
select hasnt_column(
  'public',
  'private_meal_logs',
  'household_id',
  'private Meal Logs besitzen keine Household-ID'
);
select hasnt_column(
  'public',
  'private_meal_logs',
  'child_profile_id',
  'private Meal Logs besitzen keine Child-Profile-ID'
);
select hasnt_column(
  'public',
  'food_entries',
  'household_id',
  'Food Entries besitzen keine Household-ID'
);
select ok(
  (select relrowsecurity from pg_class where oid = 'public.private_meal_logs'::regclass),
  'private Meal Logs verwenden RLS'
);

select tests.create_user('11111111-1111-1111-1111-111111111111', 'alice-meal-log@example.com');
select tests.create_user('22222222-2222-2222-2222-222222222222', 'bob-meal-log@example.com');
select tests.authenticate_as('11111111-1111-1111-1111-111111111111');
select public.create_household('Private Meal Log Test') as household_id \gset

select tests.as_postgres();
insert into public.household_members (household_id, user_id, role)
values (:'household_id', '22222222-2222-2222-2222-222222222222', 'admin');
insert into public.child_profiles (id, household_id, managed_by, display_name)
values (
  'cccccccc-cccc-4ccc-8ccc-cccccccccccc',
  :'household_id',
  '11111111-1111-1111-1111-111111111111',
  'Testprofil'
);
insert into public.gamification_personal_participation (
  owner_account_id, state, participation_revision, effective_at
) values (
  '11111111-1111-1111-1111-111111111111', 'enabled', 1, '2026-01-01T00:00:00Z'
);
insert into public.gamification_personal_intervals (
  owner_account_id, start_revision, started_at, timezone_revision
) values (
  '11111111-1111-1111-1111-111111111111', 1, '2026-01-01T00:00:00Z', 1
);
insert into public.gamification_account_timezone_versions (
  owner_account_id, timezone_name, effective_at, timezone_revision
) values (
  '11111111-1111-1111-1111-111111111111', 'UTC', '2026-01-01T00:00:00Z', 1
);
select tests.authenticate_as('11111111-1111-1111-1111-111111111111');

select throws_ok(
  $$ select * from public.save_private_meal_log(
    '20000000-0000-4000-8000-000000000001'::uuid,
    '20000000-0000-4000-8000-000000000001'::uuid,
    'save', '2026-09-08T10:00:00Z'::timestamptz, '2026-09-08'::date,
    1, '2026-09-08'::date, '[]'::jsonb
  ) $$,
  '22023',
  'Meal-Log-ID und Operation-ID müssen verschieden sein',
  'der SQL-RPC lehnt identische Meal-Log- und Operation-ID ab'
);

-- Ein vollstaendiger Whole-Log-Save gruppiert mehrere Positionen unter einer ID.
select * from public.save_private_meal_log(
  '10000000-0000-4000-8000-000000000001'::uuid,
  '20000000-0000-4000-8000-000000000001'::uuid,
  'save',
  '2026-09-08T10:00:00Z'::timestamptz,
  '2026-09-08'::date,
  1,
  '2026-09-08'::date,
  jsonb_build_array(
    jsonb_build_object(
      'id', '30000000-0000-4000-8000-000000000001'::uuid,
      'meal_log_id', '20000000-0000-4000-8000-000000000001'::uuid,
      'logged_on', '2026-09-08',
      'logged_at', '2026-09-08T10:00:00Z'::timestamptz,
      'meal_type', 'lunch',
      'name', 'Salat',
      'quantity', 1,
      'unit', 'portion',
      'kcal', 320,
      'protein_g', 12,
      'carbs_g', 35,
      'fat_g', 14,
      'fiber_g', 8,
      'product_id', null,
      'child_profile_id', null
    ),
    jsonb_build_object(
      'id', '30000000-0000-4000-8000-000000000002'::uuid,
      'meal_log_id', '20000000-0000-4000-8000-000000000001'::uuid,
      'logged_on', '2026-09-08',
      'logged_at', '2026-09-08T10:01:00Z'::timestamptz,
      'meal_type', 'lunch',
      'name', 'Brot',
      'quantity', 2,
      'unit', 'piece',
      'kcal', 180,
      'protein_g', 6,
      'carbs_g', 32,
      'fat_g', 2,
      'fiber_g', 3,
      'product_id', null,
      'child_profile_id', null
    )
  )
) \gset saved_

select is(:'saved_state', 'active', 'ein vollstaendiger Save aktiviert das Meal Log');
select is(:'saved_command_kind', 'complete', 'der erste Save ist ein Complete');
select is(:'saved_source_type', 'private_meal_log_saved', 'der Save nutzt den privaten Source Type');
select is(:'saved_source_state', 'active', 'der vollstaendige Save erzeugt eine aktive Source');
select is(
  :'saved_logical_source_key',
  'account:11111111-1111-1111-1111-111111111111:private_meal_log_saved:20000000-0000-4000-8000-000000000001',
  'der Logical Source Key bleibt accountweit und stabil'
);
select is(
  (select owner_account_id::text from public.private_meal_logs
   where id = '20000000-0000-4000-8000-000000000001'::uuid),
  '11111111-1111-1111-1111-111111111111',
  'das Meal Log gehoert dem speichernden Account'
);
select is(
  (select count(*)::int from public.private_meal_logs),
  1,
  'der eigene Account sieht genau ein gespeichertes Meal Log'
);
select is(
  (select position_count from public.private_meal_logs
   where id = '20000000-0000-4000-8000-000000000001'::uuid),
  2,
  'das Aggregat zaehlt beide Positionen'
);
select is(
  (select active_position_count from public.private_meal_logs
   where id = '20000000-0000-4000-8000-000000000001'::uuid),
  2,
  'das Aggregat zaehlt beide aktiven Positionen'
);
select is(
  (select count(*)::int from public.food_entries
   where meal_log_id = '20000000-0000-4000-8000-000000000001'::uuid),
  2,
  'beide Food Entries gehoeren zum selben Meal Log'
);
select is(
  (select count(distinct meal_log_id)::int from public.food_entries
   where id in (
     '30000000-0000-4000-8000-000000000001'::uuid,
     '30000000-0000-4000-8000-000000000002'::uuid
   )),
  1,
  'mehrere Positionen teilen genau eine Meal-Log-ID'
);
select is(
  (select count(*)::int from public.food_entries
   where meal_log_id = '20000000-0000-4000-8000-000000000001'::uuid
     and child_profile_id is null),
  2,
  'jede erwachsene Position hat keine Child-Profile-ID'
);
select is(
  (select count(*)::int from public.private_meal_log_operations
   where meal_log_id = '20000000-0000-4000-8000-000000000001'::uuid),
  1,
  'ein Whole-Log-Save schreibt genau eine Operation'
);
select is(
  (select command_kind from public.private_meal_log_operations
   where operation_id = '10000000-0000-4000-8000-000000000001'::uuid),
  'complete',
  'die Operation dokumentiert den vollstaendigen Save'
);
select is(
  (select result_source_type from public.private_meal_log_operations
   where operation_id = '10000000-0000-4000-8000-000000000001'::uuid),
  'private_meal_log_saved',
  'die Operation dokumentiert die private Source'
);
select is(
  (select evidence_id::text from public.private_meal_logs
   where id = '20000000-0000-4000-8000-000000000001'::uuid),
  :'saved_operation_id',
  'das Aggregate speichert die Evidence-ID des vollstaendigen Saves'
);

-- Leere und ausgeschlossene Saves erzeugen keine fachliche Quelle.
select throws_ok(
  $$ select * from public.save_private_meal_log(
    '10000000-0000-4000-8000-000000000010'::uuid,
    '20000000-0000-4000-8000-000000000010'::uuid,
    'save', '2026-09-08T11:00:00Z'::timestamptz, '2026-09-08'::date,
    1, '2026-09-08'::date, '[]'::jsonb
  ) $$,
  '22023',
  'Ein Whole-Log-Save benötigt mindestens eine aktive Position',
  'ein leerer Log wird nicht abgeschlossen'
);
select is(
  (select count(*)::int from public.private_meal_logs
   where id = '20000000-0000-4000-8000-000000000010'::uuid),
  0,
  'ein leerer Log erzeugt keine Aggregatzeile'
);
select is(
  (select count(*)::int from public.private_meal_log_operations
   where operation_id = '10000000-0000-4000-8000-000000000010'::uuid),
  0,
  'ein leerer Log erzeugt keine Operation'
);
select is(
  (select count(*)::int from public.gamification_private_evidence
   where source_completion_id = '20000000-0000-4000-8000-000000000010'::uuid),
  0,
  'ein leerer Log erzeugt keine private Source Evidence'
);

select throws_ok(
  $$ select * from public.save_private_meal_log(
    '10000000-0000-4000-8000-000000000011'::uuid,
    '20000000-0000-4000-8000-000000000011'::uuid,
    'save', '2026-09-08T11:01:00Z'::timestamptz, '2026-09-08'::date,
    1, '2026-09-08'::date,
    jsonb_build_array(jsonb_build_object(
      'id', '30000000-0000-4000-8000-000000000011'::uuid,
      'logged_on', '2026-09-08', 'logged_at', '2026-09-08T11:01:00Z',
      'meal_type', 'lunch', 'name', 'Entwurf', 'quantity', 1,
      'unit', 'portion', 'kcal', 100, 'active', false,
      'child_profile_id', null
    ))
  ) $$,
  '22023',
  'Whole-Log-Save enthält eine ungültige oder ausgeschlossene Position',
  'ein Draft oder eine inaktive Position wird nicht abgeschlossen'
);
select is(
  (select count(*)::int from public.private_meal_log_operations
   where operation_id = '10000000-0000-4000-8000-000000000011'::uuid),
  0,
  'ein Draft erzeugt keine Operation'
);
select is(
  (select count(*)::int from public.gamification_private_evidence
   where source_completion_id = '20000000-0000-4000-8000-000000000011'::uuid),
  0,
  'ein Draft erzeugt keine private Source Evidence'
);

select throws_ok(
  $$ select * from public.save_private_meal_log(
    '10000000-0000-4000-8000-000000000012'::uuid,
    '20000000-0000-4000-8000-000000000012'::uuid,
    'save', '2026-09-08T11:02:00Z'::timestamptz, '2026-09-08'::date,
    1, '2026-09-08'::date,
    jsonb_build_array(jsonb_build_object(
      'id', '30000000-0000-4000-8000-000000000012'::uuid,
      'logged_on', '2026-09-08', 'logged_at', '2026-09-08T11:02:00Z',
      'meal_type', 'lunch', 'name', 'Kindessen', 'quantity', 1,
      'unit', 'portion', 'kcal', 100,
      'child_profile_id', 'cccccccc-cccc-4ccc-8ccc-cccccccccccc'::uuid
    ))
  ) $$,
  '22023',
  'Whole-Log-Save enthält eine ungültige oder ausgeschlossene Position',
  'eine Position mit Child-Profile-ID erzeugt keinen Abschluss'
);
select is(
  (select count(*)::int from public.private_meal_logs
   where id = '20000000-0000-4000-8000-000000000012'::uuid),
  0,
  'ein Child-Log erzeugt keine private Aggregatzeile'
);

select throws_ok(
  $$ insert into public.food_entries (
       id, user_id, meal_log_id, child_profile_id, logged_on, meal_type,
       quantity, unit, name, kcal
     ) values (
       '30000000-0000-4000-8000-000000000099'::uuid,
       '11111111-1111-1111-1111-111111111111'::uuid,
       '20000000-0000-4000-8000-000000000001'::uuid,
       'cccccccc-cccc-4ccc-8ccc-cccccccccccc'::uuid,
       '2026-09-08'::date, 'lunch', 1, 'portion', 'Direktes Kindessen', 100
     ) $$,
  '22023',
  'Ein privates Meal Log darf keine Child-Position enthalten',
  'auch ein direkter Child-Entry kann kein privates Meal Log erweitern'
);

-- Retry und ein zweites Geraet behalten die fachliche Quelle.
select * from public.save_private_meal_log(
  '10000000-0000-4000-8000-000000000001'::uuid,
  '20000000-0000-4000-8000-000000000001'::uuid,
  'save',
  '2026-09-08T10:00:00Z'::timestamptz,
  '2026-09-08'::date,
  1,
  '2026-09-08'::date,
  jsonb_build_array(
    jsonb_build_object(
      'id', '30000000-0000-4000-8000-000000000001'::uuid,
      'meal_log_id', '20000000-0000-4000-8000-000000000001'::uuid,
      'logged_on', '2026-09-08', 'logged_at', '2026-09-08T10:00:00Z'::timestamptz,
      'meal_type', 'lunch', 'name', 'Salat', 'quantity', 1,
      'unit', 'portion', 'kcal', 320, 'protein_g', 12,
      'carbs_g', 35, 'fat_g', 14, 'fiber_g', 8,
      'product_id', null,
      'child_profile_id', null
    ),
    jsonb_build_object(
      'id', '30000000-0000-4000-8000-000000000002'::uuid,
      'meal_log_id', '20000000-0000-4000-8000-000000000001'::uuid,
      'logged_on', '2026-09-08', 'logged_at', '2026-09-08T10:01:00Z'::timestamptz,
      'meal_type', 'lunch', 'name', 'Brot', 'quantity', 2,
      'unit', 'piece', 'kcal', 180, 'protein_g', 6,
      'carbs_g', 32, 'fat_g', 2, 'fiber_g', 3,
      'product_id', null,
      'child_profile_id', null
    )
  )
) \gset retry_
select is(:'retry_operation_id', :'saved_operation_id', 'ein Retry verwendet dieselbe Operation-ID');
select is(:'retry_save_revision', '1', 'ein Retry erzeugt keine neue Revision');
select is(
  (select count(*)::int from public.private_meal_log_operations
   where meal_log_id = '20000000-0000-4000-8000-000000000001'::uuid),
  1,
  'ein Retry dupliziert keine Operation'
);

select * from public.save_private_meal_log(
  '10000000-0000-4000-8000-000000000002'::uuid,
  '20000000-0000-4000-8000-000000000001'::uuid,
  'save',
  '2026-09-08T10:05:00Z'::timestamptz,
  '2026-09-08'::date,
  1,
  '2026-09-08'::date,
  jsonb_build_array(
    jsonb_build_object(
      'id', '30000000-0000-4000-8000-000000000001'::uuid,
      'logged_on', '2026-09-08', 'logged_at', '2026-09-08T10:00:00Z'::timestamptz,
      'meal_type', 'lunch', 'name', 'Geaenderter Salat', 'quantity', 1,
      'unit', 'portion', 'kcal', 330, 'protein_g', 13,
      'carbs_g', 35, 'fat_g', 15, 'fiber_g', 8,
      'child_profile_id', null
    ),
    jsonb_build_object(
      'id', '30000000-0000-4000-8000-000000000002'::uuid,
      'logged_on', '2026-09-08', 'logged_at', '2026-09-08T10:01:00Z'::timestamptz,
      'meal_type', 'lunch', 'name', 'Brot', 'quantity', 2,
      'unit', 'piece', 'kcal', 180, 'protein_g', 6,
      'carbs_g', 32, 'fat_g', 2, 'fiber_g', 3,
      'child_profile_id', null
    )
  )
) \gset edit_
select is(:'edit_command_kind', 'edit', 'ein Einzel-Entry-Edit bleibt ein Edit des Meal Logs');
select is(:'edit_logical_source_key', :'saved_logical_source_key', 'ein Edit behaelt den Logical Source Key');
select is(:'edit_save_revision', '2', 'ein Edit erhoeht die Meal-Log-Revision einmal');
select is(
  (select count(*)::int from public.private_meal_log_operations
   where meal_log_id = '20000000-0000-4000-8000-000000000001'::uuid),
  2,
  'ein Einzel-Entry-Edit erzeugt keine zweite Whole-Log-Quelle'
);
select is(
  (select count(*)::int from public.gamification_private_evidence
   where owner_account_id = '11111111-1111-1111-1111-111111111111'::uuid
     and source_completion_id = '20000000-0000-4000-8000-000000000001'::uuid),
  1,
  'ein Einzel-Entry-Edit erzeugt keine zweite Source Evidence'
);
select is(
  (select evidence_id::text from public.private_meal_logs
   where id = '20000000-0000-4000-8000-000000000001'::uuid),
  :'saved_operation_id',
  'ein Einzel-Entry-Edit behaelt die Evidence-ID des Whole-Log-Saves'
);

update public.food_entries
set name = 'Direkt editiert'
where id = '30000000-0000-4000-8000-000000000001'::uuid;
select is(
  (select count(*)::int from public.private_meal_log_operations
   where meal_log_id = '20000000-0000-4000-8000-000000000001'::uuid),
  2,
  'ein direkter Einzel-Entry-Edit erzeugt keine Meal-Log-Operation'
);
select is(
  (select count(*)::int from public.gamification_private_evidence
   where owner_account_id = '11111111-1111-1111-1111-111111111111'::uuid
     and source_completion_id = '20000000-0000-4000-8000-000000000001'::uuid),
  1,
  'ein direkter Einzel-Entry-Edit erzeugt keine Source Evidence'
);

-- Delete reversiert und Restore reaktiviert dieselbe Quelle.
select * from public.save_private_meal_log(
  '10000000-0000-4000-8000-000000000003'::uuid,
  '20000000-0000-4000-8000-000000000001'::uuid,
  'delete',
  '2026-09-08T12:00:00Z'::timestamptz,
  '2026-09-08'::date,
  1, null, '[]'::jsonb
) \gset deleted_
select is(:'deleted_state', 'deleted', 'Delete loescht den Meal-Log-Zustand');
select is(:'deleted_source_state', 'reversed', 'Delete reversiert dieselbe Source');
select is(:'deleted_command_kind', 'reverse', 'Delete schreibt den Gegenweg');
select is(:'deleted_save_revision', '3', 'Delete erzeugt die dritte Revision');
select is(
  (select count(*)::int from public.food_entries
   where meal_log_id = '20000000-0000-4000-8000-000000000001'::uuid
     and deleted_at is null),
  0,
  'Delete deaktiviert alle Positionen des Meal Logs'
);
select is(
  (select evidence_id::text from public.private_meal_logs
   where id = '20000000-0000-4000-8000-000000000001'::uuid),
  :'deleted_operation_id',
  'Delete speichert die Evidence-ID des Gegenwegs'
);

select * from public.save_private_meal_log(
  '10000000-0000-4000-8000-000000000004'::uuid,
  '20000000-0000-4000-8000-000000000001'::uuid,
  'restore',
  '2026-09-08T13:00:00Z'::timestamptz,
  '2026-09-08'::date,
  1, null, '[]'::jsonb
) \gset restored_
select is(:'restored_state', 'active', 'Restore aktiviert den Meal-Log-Zustand');
select is(:'restored_source_state', 'active', 'Restore reaktiviert dieselbe Source');
select is(:'restored_command_kind', 'restore', 'Restore schreibt den Gegenweg');
select is(:'restored_save_revision', '4', 'Restore erzeugt die vierte Revision');
select is(
  (select count(*)::int from public.food_entries
   where meal_log_id = '20000000-0000-4000-8000-000000000001'::uuid
     and deleted_at is null),
  2,
  'Restore reaktiviert alle Positionen des Meal Logs'
);
select is(
  (select evidence_id::text from public.private_meal_logs
   where id = '20000000-0000-4000-8000-000000000001'::uuid),
  :'restored_operation_id',
  'Restore speichert die Evidence-ID des Gegenwegs'
);
select is(
  (select count(*)::int from public.gamification_private_evidence
   where owner_account_id = '11111111-1111-1111-1111-111111111111'::uuid
     and source_completion_id = '20000000-0000-4000-8000-000000000001'::uuid),
  3,
  'Delete und Restore schreiben Gegenwege fuer dieselbe Source-ID'
);

select * from public.save_private_meal_log(
  '10000000-0000-4000-8000-000000000005'::uuid,
  '20000000-0000-4000-8000-000000000002'::uuid,
  'save',
  '2026-09-09T10:00:00Z'::timestamptz,
  '2026-09-09'::date,
  1,
  '2026-09-09'::date,
  jsonb_build_array(jsonb_build_object(
    'id', '30000000-0000-4000-8000-000000000003'::uuid,
    'logged_on', '2026-09-09', 'logged_at', '2026-09-09T10:00:00Z',
    'meal_type', 'breakfast', 'name', 'Neues Fruehstueck', 'quantity', 1,
    'unit', 'portion', 'kcal', 250, 'child_profile_id', null
  ))
) \gset second_meal_
select ok(
  :'second_meal_logical_source_key' <> :'saved_logical_source_key',
  'ein spaeteres distinctes Meal Log erhaelt eine neue Source-ID'
);
select is(
  (select count(*)::int from public.private_meal_logs),
  2,
  'zwei distincte Mahlzeiten bleiben zwei Aggregate'
);
select is(
  (select count(*)::int from public.private_meal_log_operations),
  5,
  'Retry und Einzel-Edits erhoehen die fachlichen Quellen nicht doppelt'
);

select tests.authenticate_as('22222222-2222-2222-2222-222222222222');
select is(
  (select count(*)::int from public.private_meal_logs),
  0,
  'ein Household-Administrator sieht private Meal Logs eines anderen Accounts nicht'
);
select throws_ok(
  $$ select * from public.save_private_meal_log(
    '10000000-0000-4000-8000-000000000099'::uuid,
    '20000000-0000-4000-8000-000000000001'::uuid,
    'delete', '2026-09-09T11:00:00Z'::timestamptz, '2026-09-09'::date,
    1, null, '[]'::jsonb
  ) $$,
  '42501',
  'Private Meal Log gehört einem anderen Account',
  'ein anderer Account kann das private Meal Log nicht löschen'
);

select tests.as_postgres();
select is(
  (select count(*)::int from public.food_entries
   where meal_log_id in (
     '20000000-0000-4000-8000-000000000001'::uuid,
     '20000000-0000-4000-8000-000000000002'::uuid
   )
   and child_profile_id is not null),
  0,
  'kein gespeicherter Meal-Log-Eintrag besitzt eine Child-Profile-ID'
);
select is(
  (select count(*)::int from public.gamification_household_outcome_events
   where household_id = :'household_id'::uuid),
  0,
  'private Meal Logs erzeugen keine Household Outcome Events'
);
select is(
  (select count(*)::int from public.gamification_household_progress_weeks
   where household_id = :'household_id'::uuid),
  0,
  'private Meal Logs veraendern keinen Household Progress'
);
select is(
  (select count(*)::int from public.gamification_household_challenge_inputs
   where household_id = :'household_id'::uuid),
  0,
  'private Meal Logs veraendern keine Household Challenges'
);

select * from finish();
rollback;
