-- Whole-Log-Save, Gegenwege und Scope-Grenzen fuer private Meal Logs.

begin;
\ir helpers.sql

select plan(112);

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

select is(:'saved_state'::text, 'active'::text, 'ein vollstaendiger Save aktiviert das Meal Log');
select is(:'saved_command_kind'::text, 'complete'::text, 'der erste Save ist ein Complete');
select is(:'saved_source_type'::text, 'private_meal_log_saved'::text, 'der Save nutzt den privaten Source Type');
select is(:'saved_source_state'::text, 'active'::text, 'der vollstaendige Save erzeugt eine aktive Source');
select is(
  :'saved_logical_source_key'::text,
  'account:11111111-1111-1111-1111-111111111111:private_meal_log_saved:20000000-0000-4000-8000-000000000001'::text,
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
-- Das Operations-Ledger und die Evidence sind serverintern: nur postgres liest sie.
select tests.as_postgres();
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
select tests.authenticate_as('11111111-1111-1111-1111-111111111111');
select is(
  (select evidence_id::text from public.private_meal_logs
   where id = '20000000-0000-4000-8000-000000000001'::uuid),
  :'saved_operation_id'::text,
  'das Aggregate speichert die Evidence-ID des vollstaendigen Saves'
);

-- Der vollstaendige Save aktiviert genau einen dauerhaften Outcome (7.7, 7.20).
select tests.as_postgres();
select is(
  (select count(*)::int from public.gamification_source_outcomes
   where scope_type = 'account'
     and scope_id = '11111111-1111-1111-1111-111111111111'::uuid
     and source_type = 'private_meal_log_saved'
     and source_completion_id = '20000000-0000-4000-8000-000000000001'::uuid),
  1,
  'ein vollstaendiger Save aktiviert genau einen Source Outcome'
);
select is(
  (select state from public.gamification_source_outcomes
   where scope_type = 'account'
     and scope_id = '11111111-1111-1111-1111-111111111111'::uuid
     and source_completion_id = '20000000-0000-4000-8000-000000000001'::uuid),
  'active',
  'der Source Outcome des vollstaendigen Saves ist aktiv'
);
select is(
  (select source_revision::int from public.gamification_source_outcomes
   where scope_type = 'account'
     and scope_id = '11111111-1111-1111-1111-111111111111'::uuid
     and source_completion_id = '20000000-0000-4000-8000-000000000001'::uuid),
  1,
  'der Source Outcome startet mit Source Revision 1'
);
select is(
  (select count(*)::int from public.gamification_source_operations
   where actor_account_id = '11111111-1111-1111-1111-111111111111'::uuid
     and source_completion_id = '20000000-0000-4000-8000-000000000001'::uuid
     and action = 'complete'),
  1,
  'ein vollstaendiger Save schreibt genau eine Complete-Source-Operation'
);
select is(
  (select result_code from public.gamification_command_results
   where actor_account_id = '11111111-1111-1111-1111-111111111111'::uuid
     and operation_id = '10000000-0000-4000-8000-000000000001'::uuid),
  'accepted',
  'der Gamification-Command akzeptiert den vollstaendigen Save'
);
-- Persoenliche Projektionen duerfen wachsen (7.20): Die private Evidence wird
-- dem Projektions-Fold uebergeben. Der Fold selbst gehoert fam-vuj5.
select is(
  (select projection_state from public.gamification_private_evidence
   where id = '10000000-0000-4000-8000-000000000001'::uuid),
  'projection_confirmed',
  'die private Evidence wird der persoenlichen Projektion uebergeben'
);
select is(
  (select count(*)::int from public.gamification_projection_jobs
   where private_evidence_id = '10000000-0000-4000-8000-000000000001'::uuid
     and status = 'completed'),
  1,
  'der Projektions-Job des Whole-Log-Saves ist abgeschlossen'
);
-- Keine Household-Projektion (7.21): Es entsteht kein Household-Outcome.
select is(
  (select count(*)::int from public.gamification_source_outcomes
   where scope_type = 'household'),
  0,
  'private Meal Logs erzeugen keinen Household Source Outcome'
);
select is(
  (select count(*)::int from public.gamification_source_operations
   where scope_type = 'household'),
  0,
  'private Meal Logs erzeugen keine Household Source Operation'
);
select tests.authenticate_as('11111111-1111-1111-1111-111111111111');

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
select tests.as_postgres();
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
select tests.authenticate_as('11111111-1111-1111-1111-111111111111');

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
select tests.as_postgres();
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
select tests.authenticate_as('11111111-1111-1111-1111-111111111111');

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
-- Leere Logs, Drafts und Child-Logs erzeugen auch keinen Source Outcome (7.11, 7.12).
select tests.as_postgres();
select is(
  (select count(*)::int from public.gamification_source_outcomes
   where source_completion_id in (
     '20000000-0000-4000-8000-000000000010'::uuid,
     '20000000-0000-4000-8000-000000000011'::uuid,
     '20000000-0000-4000-8000-000000000012'::uuid
   )),
  0,
  'abgelehnte Logs erzeugen keinen Source Outcome'
);
select tests.authenticate_as('11111111-1111-1111-1111-111111111111');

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

-- Kind-Tracking ueber den direkten Food-Entry-Pfad bleibt fachlich moeglich,
-- erzeugt aber keine Gamification-Projektion (21.4, 21.5).
select tests.authenticate_as('22222222-2222-2222-2222-222222222222');
select lives_ok(
  $$ insert into public.food_entries (
       id, user_id, child_profile_id, logged_on, meal_type, quantity, unit, name, kcal
     ) values
       ('30000000-0000-4000-8000-0000000000c1'::uuid,
        '22222222-2222-2222-2222-222222222222'::uuid,
        'cccccccc-cccc-4ccc-8ccc-cccccccccccc'::uuid,
        '2026-09-08'::date, 'lunch', 1, 'portion', 'Kindmahlzeit Eins', 450),
       ('30000000-0000-4000-8000-0000000000c2'::uuid,
        '22222222-2222-2222-2222-222222222222'::uuid,
        'cccccccc-cccc-4ccc-8ccc-cccccccccccc'::uuid,
        '2026-09-08'::date, 'snack', 1, 'piece', 'Kindmahlzeit Zwei', 120) $$,
  'Kind-Eintraege ohne Meal Log bleiben speicherbar'
);
select tests.as_postgres();
select is(
  (select count(*)::int from public.gamification_private_evidence
   where owner_account_id = '22222222-2222-2222-2222-222222222222'::uuid),
  0,
  'Kind-Tracking erzeugt keine private Source Evidence'
);
select is(
  (select count(*)::int from public.gamification_source_outcomes
   where scope_type = 'account'
     and scope_id = '22222222-2222-2222-2222-222222222222'::uuid),
  0,
  'Kind-Tracking erzeugt keinen Source Outcome'
);
select is(
  (select count(*)::int from public.gamification_source_operations
   where actor_account_id = '22222222-2222-2222-2222-222222222222'::uuid),
  0,
  'Kind-Tracking erzeugt keine Source Operation'
);
select tests.authenticate_as('11111111-1111-1111-1111-111111111111');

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
select is(:'retry_operation_id'::text, :'saved_operation_id'::text, 'ein Retry verwendet dieselbe Operation-ID');
select is(:'retry_save_revision'::text, '1'::text, 'ein Retry erzeugt keine neue Revision');
select tests.as_postgres();
select is(
  (select count(*)::int from public.private_meal_log_operations
   where meal_log_id = '20000000-0000-4000-8000-000000000001'::uuid),
  1,
  'ein Retry dupliziert keine Operation'
);
select tests.authenticate_as('11111111-1111-1111-1111-111111111111');

-- Ein zweites Geraet sendet denselben Whole-Log-Save mit eigener Operation-ID (7.16).
select * from public.save_private_meal_log(
  '10000000-0000-4000-8000-000000000006'::uuid,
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
) \gset deviceb_
select is(:'deviceb_command_kind'::text, 'edit'::text, 'das zweite Geraet bleibt ein Edit desselben Meal Logs');
select is(
  :'deviceb_logical_source_key'::text,
  :'saved_logical_source_key'::text,
  'das zweite Geraet behaelt denselben Logical Source Key'
);
select is(:'deviceb_save_revision'::text, '2'::text, 'das zweite Geraet erhoeht nur die Meal-Log-Revision');
select tests.as_postgres();
select is(
  (select count(*)::int from public.gamification_source_outcomes
   where scope_type = 'account'
     and scope_id = '11111111-1111-1111-1111-111111111111'::uuid
     and source_completion_id = '20000000-0000-4000-8000-000000000001'::uuid),
  1,
  'zwei Geraete behalten genau einen Source Outcome'
);
select is(
  (select count(*)::int from public.gamification_private_evidence
   where owner_account_id = '11111111-1111-1111-1111-111111111111'::uuid
     and source_completion_id = '20000000-0000-4000-8000-000000000001'::uuid),
  1,
  'das zweite Geraet erzeugt keine zweite Source Evidence'
);
select tests.authenticate_as('11111111-1111-1111-1111-111111111111');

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
select is(:'edit_command_kind'::text, 'edit'::text, 'ein Einzel-Entry-Edit bleibt ein Edit des Meal Logs');
select is(:'edit_logical_source_key'::text, :'saved_logical_source_key'::text, 'ein Edit behaelt den Logical Source Key');
select is(:'edit_save_revision'::text, '3'::text, 'ein Edit erhoeht die Meal-Log-Revision einmal');
select tests.as_postgres();
select is(
  (select count(*)::int from public.private_meal_log_operations
   where meal_log_id = '20000000-0000-4000-8000-000000000001'::uuid),
  3,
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
  :'saved_operation_id'::text,
  'ein Einzel-Entry-Edit behaelt die Evidence-ID des Whole-Log-Saves'
);
-- Ein Edit vergibt nichts erneut: Der Source Outcome bleibt unveraendert (7.18).
select is(
  (select source_revision::int from public.gamification_source_outcomes
   where scope_type = 'account'
     and scope_id = '11111111-1111-1111-1111-111111111111'::uuid
     and source_completion_id = '20000000-0000-4000-8000-000000000001'::uuid),
  1,
  'ein Einzel-Entry-Edit laesst die Source Revision des Outcome unveraendert'
);
select is(
  (select count(*)::int from public.gamification_source_operations
   where actor_account_id = '11111111-1111-1111-1111-111111111111'::uuid
     and source_completion_id = '20000000-0000-4000-8000-000000000001'::uuid),
  1,
  'ein Einzel-Entry-Edit erzeugt keine neue Source Operation'
);

update public.food_entries
set name = 'Direkt editiert'
where id = '30000000-0000-4000-8000-000000000001'::uuid;
select is(
  (select count(*)::int from public.private_meal_log_operations
   where meal_log_id = '20000000-0000-4000-8000-000000000001'::uuid),
  3,
  'ein direkter Einzel-Entry-Edit erzeugt keine Meal-Log-Operation'
);
select is(
  (select count(*)::int from public.gamification_private_evidence
   where owner_account_id = '11111111-1111-1111-1111-111111111111'::uuid
     and source_completion_id = '20000000-0000-4000-8000-000000000001'::uuid),
  1,
  'ein direkter Einzel-Entry-Edit erzeugt keine Source Evidence'
);
select tests.authenticate_as('11111111-1111-1111-1111-111111111111');

-- Delete reversiert und Restore reaktiviert dieselbe Quelle.
select * from public.save_private_meal_log(
  '10000000-0000-4000-8000-000000000003'::uuid,
  '20000000-0000-4000-8000-000000000001'::uuid,
  'delete',
  '2026-09-08T12:00:00Z'::timestamptz,
  '2026-09-08'::date,
  1, null, '[]'::jsonb
) \gset deleted_
select is(:'deleted_state'::text, 'deleted'::text, 'Delete loescht den Meal-Log-Zustand');
select is(:'deleted_source_state'::text, 'reversed'::text, 'Delete reversiert dieselbe Source');
select is(:'deleted_command_kind'::text, 'reverse'::text, 'Delete schreibt den Gegenweg');
select is(:'deleted_save_revision'::text, '4'::text, 'Delete erzeugt die vierte Revision');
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
  :'deleted_operation_id'::text,
  'Delete speichert die Evidence-ID des Gegenwegs'
);
-- Delete reversiert denselben Source Outcome (7.13).
select tests.as_postgres();
select is(
  (select state from public.gamification_source_outcomes
   where scope_type = 'account'
     and scope_id = '11111111-1111-1111-1111-111111111111'::uuid
     and source_completion_id = '20000000-0000-4000-8000-000000000001'::uuid),
  'reversed',
  'Delete setzt denselben Source Outcome auf reversed'
);
select is(
  (select source_revision::int from public.gamification_source_outcomes
   where scope_type = 'account'
     and scope_id = '11111111-1111-1111-1111-111111111111'::uuid
     and source_completion_id = '20000000-0000-4000-8000-000000000001'::uuid),
  2,
  'Delete erhoeht die Source Revision desselben Outcome'
);
select is(
  (select count(*)::int from public.gamification_source_operations
   where actor_account_id = '11111111-1111-1111-1111-111111111111'::uuid
     and source_completion_id = '20000000-0000-4000-8000-000000000001'::uuid),
  2,
  'Delete schreibt genau eine weitere Source Operation'
);
select tests.authenticate_as('11111111-1111-1111-1111-111111111111');

-- Ein Delete-Retry verwendet dieselbe Operation-ID und aendert nichts erneut (7.15).
select * from public.save_private_meal_log(
  '10000000-0000-4000-8000-000000000003'::uuid,
  '20000000-0000-4000-8000-000000000001'::uuid,
  'delete',
  '2026-09-08T12:00:00Z'::timestamptz,
  '2026-09-08'::date,
  1, null, '[]'::jsonb
) \gset deleted_retry_
select is(
  :'deleted_retry_save_revision'::text,
  :'deleted_save_revision'::text,
  'ein Delete-Retry liefert die gespeicherte Revision'
);
select is(
  :'deleted_retry_logical_source_key'::text,
  :'saved_logical_source_key'::text,
  'ein Delete-Retry behaelt den Logical Source Key'
);
select tests.as_postgres();
select is(
  (select count(*)::int from public.private_meal_log_operations
   where meal_log_id = '20000000-0000-4000-8000-000000000001'::uuid),
  4,
  'ein Delete-Retry dupliziert keine Operation'
);
select is(
  (select count(*)::int from public.gamification_source_operations
   where actor_account_id = '11111111-1111-1111-1111-111111111111'::uuid
     and source_completion_id = '20000000-0000-4000-8000-000000000001'::uuid),
  2,
  'ein Delete-Retry dupliziert keine Source Operation'
);
select tests.authenticate_as('11111111-1111-1111-1111-111111111111');

-- Ein Save auf ein geloeschtes Meal Log bleibt verboten.
select throws_ok(
  $$ select * from public.save_private_meal_log(
    '10000000-0000-4000-8000-000000000007'::uuid,
    '20000000-0000-4000-8000-000000000001'::uuid,
    'save', '2026-09-08T12:30:00Z'::timestamptz, '2026-09-08'::date,
    1, '2026-09-08'::date,
    jsonb_build_array(jsonb_build_object(
      'id', '30000000-0000-4000-8000-000000000007'::uuid,
      'logged_on', '2026-09-08', 'logged_at', '2026-09-08T12:30:00Z',
      'meal_type', 'lunch', 'name', 'Nachtraeglicher Edit', 'quantity', 1,
      'unit', 'portion', 'kcal', 100, 'child_profile_id', null
    ))
  ) $$,
  '55000',
  'Ein gelöschtes Meal Log muss zuerst restauriert werden',
  'ein geloeschtes Meal Log akzeptiert keinen Save'
);
select tests.as_postgres();
select is(
  (select count(*)::int from public.private_meal_log_operations
   where operation_id = '10000000-0000-4000-8000-000000000007'::uuid),
  0,
  'ein Save auf ein geloeschtes Meal Log schreibt keine Operation'
);
select tests.authenticate_as('11111111-1111-1111-1111-111111111111');

select * from public.save_private_meal_log(
  '10000000-0000-4000-8000-000000000004'::uuid,
  '20000000-0000-4000-8000-000000000001'::uuid,
  'restore',
  '2026-09-08T13:00:00Z'::timestamptz,
  '2026-09-08'::date,
  1, null, '[]'::jsonb
) \gset restored_
select is(:'restored_state'::text, 'active'::text, 'Restore aktiviert den Meal-Log-Zustand');
select is(:'restored_source_state'::text, 'active'::text, 'Restore reaktiviert dieselbe Source');
select is(:'restored_command_kind'::text, 'restore'::text, 'Restore schreibt den Gegenweg');
select is(:'restored_save_revision'::text, '5'::text, 'Restore erzeugt die fuenfte Revision');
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
  :'restored_operation_id'::text,
  'Restore speichert die Evidence-ID des Gegenwegs'
);
select tests.as_postgres();
select is(
  (select count(*)::int from public.gamification_private_evidence
   where owner_account_id = '11111111-1111-1111-1111-111111111111'::uuid
     and source_completion_id = '20000000-0000-4000-8000-000000000001'::uuid),
  3,
  'Delete und Restore schreiben Gegenwege fuer dieselbe Source-ID'
);
-- Restore reaktiviert denselben Source Outcome (7.14).
select is(
  (select count(*)::int from public.gamification_source_outcomes
   where scope_type = 'account'
     and scope_id = '11111111-1111-1111-1111-111111111111'::uuid
     and source_completion_id = '20000000-0000-4000-8000-000000000001'::uuid),
  1,
  'Delete und Restore behalten genau einen Source Outcome'
);
select is(
  (select state from public.gamification_source_outcomes
   where scope_type = 'account'
     and scope_id = '11111111-1111-1111-1111-111111111111'::uuid
     and source_completion_id = '20000000-0000-4000-8000-000000000001'::uuid),
  'active',
  'Restore setzt denselben Source Outcome zurueck auf active'
);
select is(
  (select count(*)::int from public.gamification_source_operations
   where actor_account_id = '11111111-1111-1111-1111-111111111111'::uuid
     and source_completion_id = '20000000-0000-4000-8000-000000000001'::uuid
     and action = 'restore'),
  1,
  'Restore schreibt genau eine Restore-Source-Operation'
);
select tests.authenticate_as('11111111-1111-1111-1111-111111111111');

-- Die Zustandsmaschine kennt nur aktive und geloeschte Logs.
select throws_ok(
  $$ select * from public.save_private_meal_log(
    '10000000-0000-4000-8000-000000000008'::uuid,
    '20000000-0000-4000-8000-000000000099'::uuid,
    'delete', '2026-09-08T14:00:00Z'::timestamptz, '2026-09-08'::date,
    1, null, '[]'::jsonb
  ) $$,
  '55000',
  'Nur ein aktives Meal Log kann gelöscht werden',
  'ein nie gespeichertes Meal Log kann nicht geloescht werden'
);
select throws_ok(
  $$ select * from public.save_private_meal_log(
    '10000000-0000-4000-8000-000000000009'::uuid,
    '20000000-0000-4000-8000-000000000001'::uuid,
    'restore', '2026-09-08T14:01:00Z'::timestamptz, '2026-09-08'::date,
    1, null, '[]'::jsonb
  ) $$,
  '55000',
  'Nur ein gelöschtes Meal Log kann restauriert werden',
  'ein aktives Meal Log kann nicht restauriert werden'
);
select throws_ok(
  $$ select * from public.save_private_meal_log(
    '10000000-0000-4000-8000-000000000010'::uuid,
    '20000000-0000-4000-8000-000000000001'::uuid,
    'delete', '2026-09-08T14:02:00Z'::timestamptz, '2026-09-08'::date,
    1, null,
    jsonb_build_array(jsonb_build_object(
      'id', '30000000-0000-4000-8000-000000000010'::uuid,
      'logged_on', '2026-09-08', 'meal_type', 'lunch',
      'name', 'Einzelposition', 'quantity', 1, 'child_profile_id', null
    ))
  ) $$,
  '22023',
  'Delete und Restore benötigen keine Einzel-Entry-Aktion',
  'Delete akzeptiert keine Einzel-Entry-Payload'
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
  :'second_meal_logical_source_key'::text <> :'saved_logical_source_key'::text,
  'ein spaeteres distinctes Meal Log erhaelt eine neue Source-ID'
);
select is(
  (select count(*)::int from public.private_meal_logs),
  2,
  'zwei distincte Mahlzeiten bleiben zwei Aggregate'
);
select tests.as_postgres();
select is(
  (select count(*)::int from public.private_meal_log_operations),
  6,
  'Retry und Einzel-Edits erhoehen die fachlichen Quellen nicht doppelt'
);

-- Ungueltige Payloads scheitern vor jeder fachlichen Wirkung.
select tests.authenticate_as('11111111-1111-1111-1111-111111111111');
select throws_ok(
  $$ select * from public.save_private_meal_log(
    '10000000-0000-4000-8000-000000000011'::uuid,
    '20000000-0000-4000-8000-000000000003'::uuid,
    'save', '2026-09-09T11:00:00Z'::timestamptz, '2026-09-09'::date,
    1, '2026-09-09'::date,
    jsonb_build_array(jsonb_build_object(
      'id', '30000000-0000-4000-8000-000000000003'::uuid,
      'logged_on', '2026-09-09', 'logged_at', '2026-09-09T10:00:00Z',
      'meal_type', 'breakfast', 'name', 'Gestohlenes Fruehstueck', 'quantity', 1,
      'unit', 'portion', 'kcal', 250, 'child_profile_id', null
    ))
  ) $$,
  '22023',
  'Food Entry gehört zu einem anderen Meal Log',
  'ein fremder Food Entry kann kein neues Meal Log begruenden'
);
select throws_ok(
  $$ select * from public.save_private_meal_log(
    '10000000-0000-4000-8000-000000000012'::uuid,
    '20000000-0000-4000-8000-000000000004'::uuid,
    'save', '2026-09-09T12:00:00Z'::timestamptz, '2026-09-09'::date,
    1, '2026-09-09'::date,
    jsonb_build_array(
      jsonb_build_object(
        'id', '30000000-0000-4000-8000-000000000012'::uuid,
        'logged_on', '2026-09-09', 'meal_type', 'dinner',
        'name', 'Doppelt', 'quantity', 1, 'child_profile_id', null
      ),
      jsonb_build_object(
        'id', '30000000-0000-4000-8000-000000000012'::uuid,
        'logged_on', '2026-09-09', 'meal_type', 'dinner',
        'name', 'Doppelt', 'quantity', 1, 'child_profile_id', null
      )
    )
  ) $$,
  '22023',
  'Ein Meal Log darf keine Food-Entry-ID doppelt enthalten',
  'doppelte Food-Entry-IDs werden abgelehnt'
);
-- Kein Household-Bezug in privaten Meal Logs (7.19): Der Payload verwirft ihn.
select throws_ok(
  $$ select * from public.save_private_meal_log(
    '10000000-0000-4000-8000-000000000013'::uuid,
    '20000000-0000-4000-8000-000000000005'::uuid,
    'save', '2026-09-09T13:00:00Z'::timestamptz, '2026-09-09'::date,
    1, '2026-09-09'::date,
    jsonb_build_array(jsonb_build_object(
      'id', '30000000-0000-4000-8000-000000000013'::uuid,
      'logged_on', '2026-09-09', 'meal_type', 'dinner',
      'name', 'Haushaltsschmuggel', 'quantity', 1,
      'household_id', null, 'child_profile_id', null
    ))
  ) $$,
  '22023',
  'Whole-Log-Save enthält eine ungültige oder ausgeschlossene Position',
  'eine Position mit Household-Schluessel wird abgelehnt'
);
-- Dieselbe Operation-ID mit abweichender Payload schlaegt dauerhaft fehl.
select throws_ok(
  $$ select * from public.save_private_meal_log(
    '10000000-0000-4000-8000-000000000001'::uuid,
    '20000000-0000-4000-8000-000000000001'::uuid,
    'save', '2026-09-08T10:30:00Z'::timestamptz, '2026-09-08'::date,
    1, '2026-09-08'::date,
    jsonb_build_array(jsonb_build_object(
      'id', '30000000-0000-4000-8000-000000000001'::uuid,
      'logged_on', '2026-09-08', 'logged_at', '2026-09-08T10:00:00Z',
      'meal_type', 'lunch', 'name', 'Veraenderter Retry', 'quantity', 1,
      'unit', 'portion', 'kcal', 320, 'child_profile_id', null
    ))
  ) $$,
  '22023',
  'Private-Meal-Log-Operation passt nicht zum vorhandenen Ergebnis',
  'eine abweichende Payload mit derselben Operation-ID schlaegt fehl'
);
select tests.as_postgres();
select is(
  (select count(*)::int from public.private_meal_log_operations
   where operation_id in (
     '10000000-0000-4000-8000-000000000011'::uuid,
     '10000000-0000-4000-8000-000000000012'::uuid,
     '10000000-0000-4000-8000-000000000013'::uuid
   )),
  0,
  'abgelehnte Payloads schreiben keine Operation'
);
select tests.authenticate_as('11111111-1111-1111-1111-111111111111');

-- Ein direkter Food Entry ohne Meal Log bleibt Tracking, kein Outcome (7.10, 21.9).
select lives_ok(
  $$ insert into public.food_entries (
       id, user_id, logged_on, meal_type, quantity, unit, name, kcal
     ) values (
       '30000000-0000-4000-8000-000000000020'::uuid,
       '11111111-1111-1111-1111-111111111111'::uuid,
       '2026-09-08'::date, 'snack', 1, 'piece', 'Apfel', 95
     ) $$,
  'ein einzelner Food Entry ohne Meal Log bleibt speicherbar'
);
select tests.as_postgres();
select is(
  (select count(*)::int from public.gamification_private_evidence
   where owner_account_id = '11111111-1111-1111-1111-111111111111'::uuid),
  4,
  'ein einzelner Food Entry erzeugt keine zusaetzliche Source Evidence'
);
select is(
  (select count(*)::int from public.gamification_source_outcomes
   where scope_type = 'account'
     and scope_id = '11111111-1111-1111-1111-111111111111'::uuid),
  2,
  'ein einzelner Food Entry erzeugt keinen zusaetzlichen Source Outcome'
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
-- Die Household-Projektionsflaechen (gamification_household_outcome_events,
-- gamification_household_progress_weeks, gamification_household_challenge_inputs)
-- gehoeren fam-7n4e und existieren noch nicht. Der Ausschluss von Household
-- Progress und Household Challenges wird hier strukturell belegt: Das Aggregat
-- traegt keine Household-ID, die Evidence liegt ausschliesslich account-eigen
-- in gamification_private_evidence, und gamification_household_evidence bleibt
-- fuer jede Meal-Log-Aktion leer. Die Zero-Count-Abnahme der spaeteren
-- Household-Views erfolgt in der fam-7n4e-Testsuite.
select is(
  (select count(*)::int from public.gamification_household_evidence),
  0,
  'private Meal Logs schreiben keine Household Evidence'
);

select * from finish();
rollback;
