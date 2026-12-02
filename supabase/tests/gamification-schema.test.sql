-- Fam-huka Task 8.1: general definitions, immutable seeds, and safe pulls.
-- Source, command, participation, projection, challenge-instance, lifecycle,
-- and sync tables are owned by later tasks and are not tested here.

begin;
\ir helpers.sql

select plan(22);
select tests.as_postgres();

select is(
  (
    select count(*)::integer
    from (values
      ('gamification_source_definitions'::name),
      ('gamification_xp_rules'::name),
      ('gamification_achievement_definitions'::name),
      ('gamification_private_challenge_definitions'::name),
      ('gamification_household_challenge_definitions'::name)
    ) as expected(name)
    where to_regclass(format('public.%s', expected.name)) is not null
  ),
  5,
  'alle fuenf allgemeinen Definitionstabellen existieren'
);

select is(
  (
    select count(*)::integer
    from pg_catalog.pg_class as relation
    join pg_catalog.pg_namespace as namespace
      on namespace.oid = relation.relnamespace
    where namespace.nspname = 'public'
      and relation.relkind = 'r'
      and relation.relname = any (array[
        'gamification_source_definitions',
        'gamification_xp_rules',
        'gamification_achievement_definitions',
        'gamification_private_challenge_definitions',
        'gamification_household_challenge_definitions'
      ]::name[])
      and relation.relrowsecurity
  ),
  5,
  'jede allgemeine Definitionstabelle aktiviert RLS'
);

select is(
  (
    select count(*)::integer
    from pg_catalog.pg_class as relation
    join pg_catalog.pg_namespace as namespace
      on namespace.oid = relation.relnamespace
    where namespace.nspname = 'public'
      and relation.relkind = 'v'
      and relation.relname = any (array[
        'gamification_source_definitions_v',
        'gamification_xp_rules_v',
        'gamification_achievement_definitions_v',
        'gamification_private_challenge_definitions_v',
        'gamification_household_challenge_definitions_v'
      ]::name[])
  ),
  5,
  'jede allgemeine Definition besitzt eine Safe-Pull-View'
);

select is(
  (
    select count(*)::integer
    from pg_catalog.pg_class as relation
    join pg_catalog.pg_namespace as namespace
      on namespace.oid = relation.relnamespace
    where namespace.nspname = 'public'
      and relation.relkind = 'v'
      and relation.relname = any (array[
        'gamification_source_definitions_v',
        'gamification_xp_rules_v',
        'gamification_achievement_definitions_v',
        'gamification_private_challenge_definitions_v',
        'gamification_household_challenge_definitions_v'
      ]::name[])
      and array_to_string(coalesce(relation.reloptions, array[]::text[]), ',')
        like '%security_invoker=true%'
  ),
  5,
  'jede Safe-Pull-View verwendet security_invoker'
);

select set_eq(
  $$
    select column_name
    from information_schema.columns
    where table_schema = 'public'
      and table_name = 'gamification_source_definitions_v'
  $$,
  $$ values
    ('id'), ('source_type'), ('scope_type'), ('version'),
    ('completion_id_kind'), ('effective_at'), ('sync_revision') $$,
  'Source Safe-Pull enthaelt nur globale Vertragsfelder'
);
select set_eq(
  $$
    select column_name
    from information_schema.columns
    where table_schema = 'public'
      and table_name = 'gamification_xp_rules_v'
  $$,
  $$ values
    ('id'), ('rule_id'), ('rule_version'), ('awarded_xp'),
    ('allowed_source_types'), ('effective_at'), ('sync_revision') $$,
  'XP Safe-Pull enthaelt nur globale Regel-Felder'
);
select set_eq(
  $$
    select column_name
    from information_schema.columns
    where table_schema = 'public'
      and table_name = 'gamification_achievement_definitions_v'
  $$,
  $$ values
    ('id'), ('definition_id'), ('definition_version'), ('threshold'),
    ('unit'), ('allowed_source_types'), ('effective_at'), ('sync_revision') $$,
  'Achievement Safe-Pull enthaelt nur globale Regel-Felder'
);
select set_eq(
  $$
    select column_name
    from information_schema.columns
    where table_schema = 'public'
      and table_name = 'gamification_private_challenge_definitions_v'
  $$,
  $$ values
    ('id'), ('definition_id'), ('definition_version'), ('allowed_source_types'),
    ('target'), ('unit'), ('start_at'), ('end_at'), ('timezone_basis'),
    ('rule_payload'), ('effective_at'), ('sync_revision') $$,
  'Private-Challenge-Pull enthaelt keine Account- oder Evidence-Felder'
);
select set_eq(
  $$
    select column_name
    from information_schema.columns
    where table_schema = 'public'
      and table_name = 'gamification_household_challenge_definitions_v'
  $$,
  $$ values
    ('id'), ('definition_id'), ('definition_version'), ('allowed_source_types'),
    ('target'), ('unit'), ('start_at'), ('end_at'), ('timezone_basis'),
    ('rule_payload'), ('effective_at'), ('sync_revision') $$,
  'Household-Challenge-Pull enthaelt keine Account- oder Evidence-Felder'
);

select is(
  (select count(*)::integer from public.gamification_source_definitions),
  7,
  'der Seed enthaelt genau sieben erlaubte Source-Vertraege'
);
select set_eq(
  $$ select source_type || '|' || scope_type || '|' || version::text || '|' || completion_id_kind
     from public.gamification_source_definitions $$,
  $$ values
    ('cooking_session_completed|household|1|client_uuid'),
    ('shopping_run_completed|household|1|client_uuid'),
    ('meal_plan_completed|household|1|server_uuid'),
    ('inventory_consumed|household|1|client_uuid'),
    ('inventory_wasted|household|1|client_uuid'),
    ('recipe_contributed|household|1|client_uuid'),
    ('private_meal_log_saved|account|1|client_uuid') $$,
  'Source-Seed entspricht der freigegebenen Scope-Matrix'
);
select is(
  (select count(*)::integer from public.gamification_xp_rules),
  1,
  'der Seed enthaelt genau eine XP-Regel'
);
select is(
  (select awarded_xp from public.gamification_xp_rules
   where rule_id = 'source-outcome-xp' and rule_version = 1),
  10,
  'source-outcome-xp v1 vergibt zehn XP'
);
select is(
  (select cardinality(allowed_source_types)
   from public.gamification_xp_rules
   where rule_id = 'source-outcome-xp' and rule_version = 1),
  6,
  'source-outcome-xp v1 erlaubt alle sechs Sources'
);
select is(
  (select count(*)::integer from public.gamification_achievement_definitions),
  7,
  'der Seed enthaelt genau sieben Achievement-Definitionen'
);
select set_eq(
  $$ select definition_id || '|' || definition_version::text || '|' || threshold::text || '|' || unit
     from public.gamification_achievement_definitions $$,
  $$ values
    ('first-outcome|1|1|active_outcomes'),
    ('household-helper-10|1|10|active_personal_contributions'),
    ('household-helper-25|1|25|active_personal_contributions'),
    ('household-helper-50|1|50|active_personal_contributions'),
    ('meal-logger-7|1|7|active_meal_logs'),
    ('meal-logger-14|1|14|active_meal_logs'),
    ('meal-logger-30|1|30|active_meal_logs') $$,
  'die sieben Achievement-Definitionen entsprechen dem Vertrag'
);
select is(
  (select count(*)::integer from public.gamification_private_challenge_definitions),
  0,
  'keine nicht freigegebene Private-Challenge-Definition ist geseedet'
);
select is(
  (select count(*)::integer from public.gamification_household_challenge_definitions),
  9,
  'der Seed enthaelt neun Household-Challenge-Definitionen'
);

select is(
  (
    select count(*)::integer
    from pg_catalog.pg_constraint
    where conname = any (array[
      'gamification_source_definitions_scope_contract',
      'gamification_source_definitions_source_version_unique',
      'gamification_xp_rules_source_types_check',
      'gamification_xp_rules_rule_version_unique',
      'gamification_achievement_definitions_source_types_check',
      'gamification_achievement_definitions_version_unique',
      'gamification_private_challenge_definitions_source_types_check',
      'gamification_private_challenge_definitions_window_check',
      'gamification_private_challenge_definitions_version_unique',
      'gamification_household_challenge_definitions_source_types_check',
      'gamification_household_challenge_definitions_window_check',
      'gamification_household_challenge_definitions_version_unique'
    ]::name[])
  ),
  12,
  'Scope-, Versions-, Source- und Zeit-Constraints sind vorhanden'
);
select is(
  (
    select count(*)::integer
    from pg_catalog.pg_trigger
    where not tgisinternal
      and tgname = any (array[
        'gamification_source_definitions_immutable',
        'gamification_xp_rules_immutable',
        'gamification_achievement_definitions_immutable',
        'gamification_private_challenge_definitions_immutable',
        'gamification_household_challenge_definitions_immutable'
      ]::name[])
  ),
  5,
  'alle Definitionen besitzen Unveraenderlichkeitstrigger'
);

select tests.as_postgres();
insert into public.gamification_source_definitions (
  id, source_type, scope_type, version, completion_id_kind
) values (
  '90000000-0000-4000-8000-000000000001'::uuid,
  'cooking_session_completed', 'household', 900, 'client_uuid'
);
select throws_ok(
  $$ update public.gamification_source_definitions
     set effective_at = '2026-02-01T00:00:00Z'::timestamptz
     where id = '90000000-0000-4000-8000-000000000001'::uuid $$,
  '55000', null,
  'Definitionen koennen nicht geaendert werden'
);
select throws_ok(
  $$ delete from public.gamification_source_definitions
     where id = '90000000-0000-4000-8000-000000000001'::uuid $$,
  '55000', null,
  'Definitionen koennen nicht geloescht werden'
);

select * from finish();
rollback;
