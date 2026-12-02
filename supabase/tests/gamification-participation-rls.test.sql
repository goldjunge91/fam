-- fam-2j83 Task 8.3 (Property 16): Participation and Evidence RLS evidence.
-- Own surface only: relations declared in
--   supabase/schemas/31_gamification_commands.sql
--   supabase/schemas/32_gamification_participation.sql
-- Not executed / open: fam-huka definitions, fam-vuj5 progress/XP/streaks,
-- fam-7n4e challenges/household progress, fam-4w37 private-meal-log RLS,
-- fam-fzdc source_outcomes registry, household-pull concretization,
-- integrator cross-cutting gate.

begin;
\ir helpers.sql

select plan(89);
select tests.as_postgres();

-- Fixture users
select tests.create_user('a2000000-0000-4000-8000-000000000001', 'gamification-2j83-alice@example.invalid');
select tests.create_user('a2000000-0000-4000-8000-000000000002', 'gamification-2j83-bob@example.invalid');
select tests.create_user('a2000000-0000-4000-8000-000000000003', 'gamification-2j83-carol@example.invalid');
select tests.create_user('a2000000-0000-4000-8000-000000000004', 'gamification-2j83-dave@example.invalid');
select tests.create_user('a2000000-0000-4000-8000-000000000005', 'gamification-2j83-erin@example.invalid');
select tests.create_user('a2000000-0000-4000-8000-000000000006', 'gamification-2j83-frank@example.invalid');
select tests.create_user('a2000000-0000-4000-8000-000000000007', 'gamification-2j83-grace@example.invalid');

-- Household fixture
insert into public.households (id, name, created_by)
values ('c2000000-0000-4000-8000-000000000001', 'Gamification 2J83 RLS Household', 'a2000000-0000-4000-8000-000000000001');
insert into public.household_members (household_id, user_id, role)
values
  ('c2000000-0000-4000-8000-000000000001', 'a2000000-0000-4000-8000-000000000001', 'admin'),
  ('c2000000-0000-4000-8000-000000000001', 'a2000000-0000-4000-8000-000000000003', 'admin'),
  ('c2000000-0000-4000-8000-000000000001', 'a2000000-0000-4000-8000-000000000004', 'member'),
  ('c2000000-0000-4000-8000-000000000001', 'a2000000-0000-4000-8000-000000000005', 'member'),
  ('c2000000-0000-4000-8000-000000000001', 'a2000000-0000-4000-8000-000000000007', 'member');

-- Household participation states
insert into public.gamification_household_participation (
  owner_account_id, household_id, state, participation_revision
)
values
  ('a2000000-0000-4000-8000-000000000001', 'c2000000-0000-4000-8000-000000000001', 'enabled', 1),
  ('a2000000-0000-4000-8000-000000000003', 'c2000000-0000-4000-8000-000000000001', 'enabled', 1),
  ('a2000000-0000-4000-8000-000000000004', 'c2000000-0000-4000-8000-000000000001', 'enabled', 1),
  ('a2000000-0000-4000-8000-000000000007', 'c2000000-0000-4000-8000-000000000001', 'disabled', 2);

-- Household timezone version (for household timezone read tests)
insert into public.gamification_household_timezone_versions (
  household_id, timezone_name, effective_at, timezone_revision
)
values ('c2000000-0000-4000-8000-000000000001', 'Europe/Berlin', '2026-11-26T00:00:00+00:00', 1);

-- Alice personal participation via the controlled server path (command RPC).
select tests.authenticate_as('a2000000-0000-4000-8000-000000000001');
select public.set_gamification_timezone('account', 'a2000000-0000-4000-8000-000000000001', 'Europe/Berlin');
select public.apply_gamification_command(
  'b2000000-0000-4000-8000-000000000001',
  '{"kind":"personal_participation.enable"}'::jsonb
);
select tests.as_postgres();

-- Alice household interval fixture (server-side, mirrors participation.enable)
insert into public.gamification_household_intervals (
  owner_account_id, household_id, start_revision, started_at, timezone_revision
)
values (
  'a2000000-0000-4000-8000-000000000001',
  'c2000000-0000-4000-8000-000000000001',
  1,
  '2026-11-26T00:00:00+00:00',
  1
);

-- Alice private and household evidence rows (server-side fixtures)
insert into public.gamification_private_evidence (
  owner_account_id, source_completion_id, operation_id, action, occurred_at, domain_day, payload, projection_state, source_revision
)
values (
  'a2000000-0000-4000-8000-000000000001',
  'd2000000-0000-4000-8000-000000000001',
  'b2000000-0000-4000-8000-000000000001',
  'complete',
  '2026-11-26T08:00:00+00:00',
  '2026-11-26',
  '{"kcal": 500}'::jsonb,
  'projection_pending',
  1
);

insert into public.gamification_household_evidence (
  household_id, actor_account_id, source_type, source_definition_version, source_completion_id, operation_id, action, occurred_at, domain_day, payload, projection_state, source_revision, timezone_revision
)
values (
  'c2000000-0000-4000-8000-000000000001',
  'a2000000-0000-4000-8000-000000000001',
  'cooking_session_completed',
  1,
  'd2000000-0000-4000-8000-000000000002',
  'b2000000-0000-4000-8000-000000000002',
  'complete',
  '2026-11-26T08:00:00+00:00',
  '2026-11-26',
  '{"servings": 4}'::jsonb,
  'projection_pending',
  1,
  1
);

-- 1. RLS enabled on all owned relations
select ok(
  (select relrowsecurity from pg_catalog.pg_class where oid = 'public.gamification_command_results'::regclass),
  'gamification_command_results verwendet RLS'
);
select ok(
  (select relrowsecurity from pg_catalog.pg_class where oid = 'public.gamification_source_operations'::regclass),
  'gamification_source_operations verwendet RLS'
);
select ok(
  (select relrowsecurity from pg_catalog.pg_class where oid = 'public.gamification_household_evidence'::regclass),
  'gamification_household_evidence verwendet RLS'
);
select ok(
  (select relrowsecurity from pg_catalog.pg_class where oid = 'public.gamification_private_evidence'::regclass),
  'gamification_private_evidence verwendet RLS'
);
select ok(
  (select relrowsecurity from pg_catalog.pg_class where oid = 'public.gamification_personal_participation'::regclass),
  'gamification_personal_participation verwendet RLS'
);
select ok(
  (select relrowsecurity from pg_catalog.pg_class where oid = 'public.gamification_household_participation'::regclass),
  'gamification_household_participation verwendet RLS'
);
select ok(
  (select relrowsecurity from pg_catalog.pg_class where oid = 'public.gamification_personal_intervals'::regclass),
  'gamification_personal_intervals verwendet RLS'
);
select ok(
  (select relrowsecurity from pg_catalog.pg_class where oid = 'public.gamification_household_intervals'::regclass),
  'gamification_household_intervals verwendet RLS'
);
select ok(
  (select relrowsecurity from pg_catalog.pg_class where oid = 'public.gamification_account_timezone_versions'::regclass),
  'gamification_account_timezone_versions verwendet RLS'
);
select ok(
  (select relrowsecurity from pg_catalog.pg_class where oid = 'public.gamification_household_timezone_versions'::regclass),
  'gamification_household_timezone_versions verwendet RLS'
);

-- 2. Client role reads only the own ledger rows; writes stay server-side
select ok(
  has_table_privilege('authenticated', 'public.gamification_command_results', 'select'),
  'authenticated liest sein eigenes Command-Ledger (Owner-Pull)'
);
select ok(
  exists (
    select 1
    from pg_catalog.pg_policies
    where schemaname = 'public'
      and tablename = 'gamification_command_results'
      and policyname = 'gamification_command_results_own_read'
      and qual like '%actor_account_id%'
  ),
  'gamification_command_results begrenzt den Lesezugriff auf den Owner'
);
select ok(
  not has_table_privilege('authenticated', 'public.gamification_command_results', 'insert,update,delete'),
  'authenticated hat kein INSERT/UPDATE/DELETE auf gamification_command_results'
);
select ok(
  has_table_privilege('authenticated', 'public.gamification_source_operations', 'select'),
  'authenticated liest seine eigenen Source Operations (Owner-Pull)'
);
select ok(
  exists (
    select 1
    from pg_catalog.pg_policies
    where schemaname = 'public'
      and tablename = 'gamification_source_operations'
      and policyname = 'gamification_source_operations_own_read'
      and qual like '%actor_account_id%'
  ),
  'gamification_source_operations begrenzt den Lesezugriff auf den Owner'
);
select ok(
  not has_table_privilege('authenticated', 'public.gamification_source_operations', 'insert,update,delete'),
  'authenticated hat kein INSERT/UPDATE/DELETE auf gamification_source_operations'
);
select ok(
  not has_table_privilege('authenticated', 'public.gamification_household_evidence', 'select'),
  'authenticated hat kein SELECT auf gamification_household_evidence'
);
select ok(
  not has_table_privilege('authenticated', 'public.gamification_household_evidence', 'insert,update,delete'),
  'authenticated hat kein INSERT/UPDATE/DELETE auf gamification_household_evidence'
);
select ok(
  not has_table_privilege('authenticated', 'public.gamification_private_evidence', 'select'),
  'authenticated hat kein SELECT auf gamification_private_evidence'
);
select ok(
  not has_table_privilege('authenticated', 'public.gamification_private_evidence', 'insert,update,delete'),
  'authenticated hat kein INSERT/UPDATE/DELETE auf gamification_private_evidence'
);

-- 3. Own account reads own participation, intervals, timezone
select tests.authenticate_as('a2000000-0000-4000-8000-000000000001');
select is(
  (select count(*)::integer from public.gamification_personal_participation where owner_account_id = 'a2000000-0000-4000-8000-000000000001'),
  1,
  'eigener Account liest die eigene personal participation'
);
select is(
  (select count(*)::integer from public.gamification_personal_intervals where owner_account_id = 'a2000000-0000-4000-8000-000000000001'),
  1,
  'eigener Account liest die eigenen personal intervals'
);
select is(
  (select count(*)::integer from public.gamification_account_timezone_versions where owner_account_id = 'a2000000-0000-4000-8000-000000000001'),
  1,
  'eigener Account liest die eigenen account timezone versions'
);
select is(
  (select count(*)::integer from public.gamification_household_participation where owner_account_id = 'a2000000-0000-4000-8000-000000000001'),
  1,
  'eigener Account liest die eigene household participation'
);
select is(
  (select count(*)::integer from public.gamification_household_intervals where owner_account_id = 'a2000000-0000-4000-8000-000000000001'),
  1,
  'eigener Account liest die eigenen household intervals'
);

-- 4. Foreign account denied private participation rows
select tests.authenticate_as('a2000000-0000-4000-8000-000000000002');
select is(
  (select count(*)::integer from public.gamification_personal_participation where owner_account_id = 'a2000000-0000-4000-8000-000000000001'),
  0,
  'fremder Account sieht keine fremde personal participation'
);
select is(
  (select count(*)::integer from public.gamification_personal_intervals where owner_account_id = 'a2000000-0000-4000-8000-000000000001'),
  0,
  'fremder Account sieht keine fremden personal intervals'
);
select is(
  (select count(*)::integer from public.gamification_account_timezone_versions where owner_account_id = 'a2000000-0000-4000-8000-000000000001'),
  0,
  'fremder Account sieht keine fremden account timezone versions'
);
select is(
  (select count(*)::integer from public.gamification_household_participation where owner_account_id = 'a2000000-0000-4000-8000-000000000001'),
  0,
  'fremder Account sieht keine fremde household participation'
);
select is(
  (select count(*)::integer from public.gamification_household_intervals where owner_account_id = 'a2000000-0000-4000-8000-000000000001'),
  0,
  'fremder Account sieht keine fremden household intervals'
);

-- 5. Household member with active participation reads household timezone
select tests.authenticate_as('a2000000-0000-4000-8000-000000000004');
select is(
  (select count(*)::integer from public.gamification_household_timezone_versions where household_id = 'c2000000-0000-4000-8000-000000000001'),
  1,
  'Member mit aktiver Participation liest household timezone versions'
);

-- 6. Household admin with active participation: no widening of private data
select tests.authenticate_as('a2000000-0000-4000-8000-000000000003');
select is(
  (select count(*)::integer from public.gamification_household_timezone_versions where household_id = 'c2000000-0000-4000-8000-000000000001'),
  1,
  'Admin mit aktiver Participation liest household timezone versions'
);
select is(
  (select count(*)::integer from public.gamification_personal_participation where owner_account_id = 'a2000000-0000-4000-8000-000000000001'),
  0,
  'Admin-Rechte erweitern private Accountdaten nicht'
);
select is(
  (select count(*)::integer from public.gamification_personal_intervals where owner_account_id = 'a2000000-0000-4000-8000-000000000001'),
  0,
  'Admin-Rechte erweitern fremde personal intervals nicht'
);

-- 7. Member without participation: no household timezone read
select tests.authenticate_as('a2000000-0000-4000-8000-000000000005');
select is(
  (select count(*)::integer from public.gamification_household_timezone_versions where household_id = 'c2000000-0000-4000-8000-000000000001'),
  0,
  'Mitglied ohne Participation liest keine household timezone versions'
);

-- 8. Former member after membership loss
select tests.as_postgres();
delete from public.household_members
where household_id = 'c2000000-0000-4000-8000-000000000001'
  and user_id = 'a2000000-0000-4000-8000-000000000006';
select tests.authenticate_as('a2000000-0000-4000-8000-000000000006');
select is(
  (select count(*)::integer from public.gamification_household_timezone_versions where household_id = 'c2000000-0000-4000-8000-000000000001'),
  0,
  'ehemaliges Mitglied liest keine household timezone versions'
);
select is(
  (select count(*)::integer from public.gamification_personal_participation where owner_account_id = 'a2000000-0000-4000-8000-000000000001'),
  0,
  'ehemaliges Mitglied sieht keine fremden private Accountdaten'
);

-- 9. Household opt-out with retained history
select tests.authenticate_as('a2000000-0000-4000-8000-000000000007');
select is(
  (select count(*)::integer from public.gamification_household_participation where owner_account_id = 'a2000000-0000-4000-8000-000000000007' and household_id = 'c2000000-0000-4000-8000-000000000001'),
  1,
  'Opt-out-Mitglied liest die eigene household participation'
);
select is(
  (select count(*)::integer from public.gamification_household_timezone_versions where household_id = 'c2000000-0000-4000-8000-000000000001'),
  0,
  'Opt-out-Mitglied liest keine household timezone versions (disabled)'
);
select tests.as_postgres();
select ok(
  (select count(*) from public.gamification_household_participation
   where owner_account_id = 'a2000000-0000-4000-8000-000000000007'
     and household_id = 'c2000000-0000-4000-8000-000000000001'
     and state = 'disabled'
     and participation_revision > 0) = 1,
  'Opt-out behaelt die Household-Historie als deaktivierte Participation'
);

-- 10. Anonymous client denied
select tests.authenticate_as_anon();
select throws_ok(
  $$ select count(*) from public.gamification_personal_participation $$,
  '42501', null,
  'anon darf keine personal participation lesen'
);
select throws_ok(
  $$ select count(*) from public.gamification_household_participation $$,
  '42501', null,
  'anon darf keine household participation lesen'
);
select throws_ok(
  $$ select count(*) from public.gamification_personal_intervals $$,
  '42501', null,
  'anon darf keine personal intervals lesen'
);
select throws_ok(
  $$ select count(*) from public.gamification_account_timezone_versions $$,
  '42501', null,
  'anon darf keine account timezone versions lesen'
);
select throws_ok(
  $$ select count(*) from public.gamification_command_results $$,
  '42501', null,
  'anon darf keine command results lesen'
);

-- 11. Direct write-denials per owned relation (client roles)
select tests.authenticate_as('a2000000-0000-4000-8000-000000000001');
select throws_ok(
  $$ insert into public.gamification_command_results (actor_account_id, operation_id, command_kind, payload_digest)
     values ('a2000000-0000-4000-8000-000000000001', 'b2000000-0000-4000-8000-000000000010', 'x', 'x') $$,
  '42501', null,
  'Clients koennen keine command results direkt einfuegen'
);
select throws_ok(
  $$ update public.gamification_command_results set result_code = 'accepted' where id = 'b2000000-0000-4000-8000-000000000001' $$,
  '42501', null,
  'Clients koennen keine command results direkt aendern'
);
select throws_ok(
  $$ delete from public.gamification_command_results where id = 'b2000000-0000-4000-8000-000000000001' $$,
  '42501', null,
  'Clients koennen keine command results direkt loeschen'
);
select throws_ok(
  $$ insert into public.gamification_source_operations (actor_account_id, operation_id, scope_type, scope_id, source_type, source_definition_version, source_completion_id, action, occurred_at, domain_day, payload_digest, source_revision, result_state)
     values ('a2000000-0000-4000-8000-000000000001', 'b2000000-0000-4000-8000-000000000011', 'account', 'a2000000-0000-4000-8000-000000000001', 'private_meal_log_saved', 1, 'd2000000-0000-4000-8000-000000000011', 'complete', now(), '2026-11-26', 'x', 1, 'active') $$,
  '42501', null,
  'Clients koennen keine source operations direkt einfuegen'
);
select throws_ok(
  $$ update public.gamification_source_operations set result_state = 'reversed' where id = 'b2000000-0000-4000-8000-000000000011' $$,
  '42501', null,
  'Clients koennen keine source operations direkt aendern'
);
select throws_ok(
  $$ delete from public.gamification_source_operations where id = 'b2000000-0000-4000-8000-000000000011' $$,
  '42501', null,
  'Clients koennen keine source operations direkt loeschen'
);
select throws_ok(
  $$ insert into public.gamification_household_evidence (household_id, actor_account_id, source_type, source_completion_id, operation_id, action, occurred_at, domain_day, timezone_revision)
     values ('c2000000-0000-4000-8000-000000000001', 'a2000000-0000-4000-8000-000000000001', 'cooking_session_completed', 'd2000000-0000-4000-8000-000000000012', 'b2000000-0000-4000-8000-000000000012', 'complete', now(), '2026-11-26', 1) $$,
  '42501', null,
  'Clients koennen keine household evidence direkt einfuegen'
);
select throws_ok(
  $$ update public.gamification_household_evidence set projection_state = 'projection_confirmed' where id = 'b2000000-0000-4000-8000-000000000012' $$,
  '42501', null,
  'Clients koennen keine household evidence direkt aendern'
);
select throws_ok(
  $$ delete from public.gamification_household_evidence where id = 'b2000000-0000-4000-8000-000000000012' $$,
  '42501', null,
  'Clients koennen keine household evidence direkt loeschen'
);
select throws_ok(
  $$ insert into public.gamification_private_evidence (owner_account_id, source_completion_id, operation_id, action, occurred_at, domain_day)
     values ('a2000000-0000-4000-8000-000000000001', 'd2000000-0000-4000-8000-000000000013', 'b2000000-0000-4000-8000-000000000013', 'complete', now(), '2026-11-26') $$,
  '42501', null,
  'Clients koennen keine private evidence direkt einfuegen'
);
select throws_ok(
  $$ update public.gamification_private_evidence set projection_state = 'projection_confirmed' where id = 'b2000000-0000-4000-8000-000000000013' $$,
  '42501', null,
  'Clients koennen keine private evidence direkt aendern'
);
select throws_ok(
  $$ delete from public.gamification_private_evidence where id = 'b2000000-0000-4000-8000-000000000013' $$,
  '42501', null,
  'Clients koennen keine private evidence direkt loeschen'
);
select throws_ok(
  $$ insert into public.gamification_personal_participation (owner_account_id, state, participation_revision)
     values ('a2000000-0000-4000-8000-000000000001', 'enabled', 1) $$,
  '42501', null,
  'Clients koennen keine personal participation direkt einfuegen'
);
select throws_ok(
  $$ update public.gamification_personal_participation set state = 'disabled' where owner_account_id = 'a2000000-0000-4000-8000-000000000001' $$,
  '42501', null,
  'Clients koennen keine personal participation direkt aendern'
);
select throws_ok(
  $$ delete from public.gamification_personal_participation where owner_account_id = 'a2000000-0000-4000-8000-000000000001' $$,
  '42501', null,
  'Clients koennen keine personal participation direkt loeschen'
);
select throws_ok(
  $$ insert into public.gamification_household_participation (owner_account_id, household_id, state, participation_revision)
     values ('a2000000-0000-4000-8000-000000000001', 'c2000000-0000-4000-8000-000000000001', 'enabled', 1) $$,
  '42501', null,
  'Clients koennen keine household participation direkt einfuegen'
);
select throws_ok(
  $$ update public.gamification_household_participation set state = 'disabled' where owner_account_id = 'a2000000-0000-4000-8000-000000000001' and household_id = 'c2000000-0000-4000-8000-000000000001' $$,
  '42501', null,
  'Clients koennen keine household participation direkt aendern'
);
select throws_ok(
  $$ delete from public.gamification_household_participation where owner_account_id = 'a2000000-0000-4000-8000-000000000001' and household_id = 'c2000000-0000-4000-8000-000000000001' $$,
  '42501', null,
  'Clients koennen keine household participation direkt loeschen'
);
select throws_ok(
  $$ insert into public.gamification_personal_intervals (owner_account_id, start_revision, started_at, timezone_revision)
     values ('a2000000-0000-4000-8000-000000000001', 1, now(), 1) $$,
  '42501', null,
  'Clients koennen keine personal intervals direkt einfuegen'
);
select throws_ok(
  $$ update public.gamification_personal_intervals set ended_at = now() where owner_account_id = 'a2000000-0000-4000-8000-000000000001' $$,
  '42501', null,
  'Clients koennen keine personal intervals direkt aendern'
);
select throws_ok(
  $$ delete from public.gamification_personal_intervals where owner_account_id = 'a2000000-0000-4000-8000-000000000001' $$,
  '42501', null,
  'Clients koennen keine personal intervals direkt loeschen'
);
select throws_ok(
  $$ insert into public.gamification_household_intervals (owner_account_id, household_id, start_revision, started_at, timezone_revision)
     values ('a2000000-0000-4000-8000-000000000001', 'c2000000-0000-4000-8000-000000000001', 1, now(), 1) $$,
  '42501', null,
  'Clients koennen keine household intervals direkt einfuegen'
);
select throws_ok(
  $$ update public.gamification_household_intervals set ended_at = now() where owner_account_id = 'a2000000-0000-4000-8000-000000000001' and household_id = 'c2000000-0000-4000-8000-000000000001' $$,
  '42501', null,
  'Clients koennen keine household intervals direkt aendern'
);
select throws_ok(
  $$ delete from public.gamification_household_intervals where owner_account_id = 'a2000000-0000-4000-8000-000000000001' and household_id = 'c2000000-0000-4000-8000-000000000001' $$,
  '42501', null,
  'Clients koennen keine household intervals direkt loeschen'
);
select throws_ok(
  $$ insert into public.gamification_account_timezone_versions (owner_account_id, timezone_name, effective_at, timezone_revision)
     values ('a2000000-0000-4000-8000-000000000001', 'UTC', now(), 2) $$,
  '42501', null,
  'Clients koennen keine account timezone versions direkt einfuegen'
);
select throws_ok(
  $$ update public.gamification_account_timezone_versions set timezone_name = 'UTC' where owner_account_id = 'a2000000-0000-4000-8000-000000000001' $$,
  '42501', null,
  'Clients koennen keine account timezone versions direkt aendern'
);
select throws_ok(
  $$ delete from public.gamification_account_timezone_versions where owner_account_id = 'a2000000-0000-4000-8000-000000000001' $$,
  '42501', null,
  'Clients koennen keine account timezone versions direkt loeschen'
);
select throws_ok(
  $$ insert into public.gamification_household_timezone_versions (household_id, timezone_name, effective_at, timezone_revision)
     values ('c2000000-0000-4000-8000-000000000001', 'UTC', now(), 2) $$,
  '42501', null,
  'Clients koennen keine household timezone versions direkt einfuegen'
);
select throws_ok(
  $$ update public.gamification_household_timezone_versions set timezone_name = 'UTC' where household_id = 'c2000000-0000-4000-8000-000000000001' $$,
  '42501', null,
  'Clients koennen keine household timezone versions direkt aendern'
);
select throws_ok(
  $$ delete from public.gamification_household_timezone_versions where household_id = 'c2000000-0000-4000-8000-000000000001' $$,
  '42501', null,
  'Clients koennen keine household timezone versions direkt loeschen'
);

-- 12. Controlled server path: service_role privileges
select tests.as_postgres();
select ok(
  has_table_privilege('service_role', 'public.gamification_personal_participation', 'select'),
  'service_role darf personal participation lesen'
);
select ok(
  has_table_privilege('service_role', 'public.gamification_personal_participation', 'insert'),
  'service_role darf personal participation einfuegen'
);
select ok(
  has_table_privilege('service_role', 'public.gamification_personal_participation', 'update'),
  'service_role darf personal participation aendern'
);
select ok(
  has_table_privilege('service_role', 'public.gamification_household_participation', 'select'),
  'service_role darf household participation lesen'
);
select ok(
  has_table_privilege('service_role', 'public.gamification_household_participation', 'insert'),
  'service_role darf household participation einfuegen'
);
select ok(
  has_table_privilege('service_role', 'public.gamification_household_participation', 'update'),
  'service_role darf household participation aendern'
);
select ok(
  has_table_privilege('service_role', 'public.gamification_personal_intervals', 'insert'),
  'service_role darf personal intervals einfuegen'
);
select ok(
  has_table_privilege('service_role', 'public.gamification_personal_intervals', 'select'),
  'service_role darf personal intervals lesen'
);
select ok(
  has_table_privilege('service_role', 'public.gamification_household_intervals', 'insert'),
  'service_role darf household intervals einfuegen'
);
select ok(
  has_table_privilege('service_role', 'public.gamification_household_intervals', 'select'),
  'service_role darf household intervals lesen'
);
select ok(
  has_table_privilege('service_role', 'public.gamification_account_timezone_versions', 'insert'),
  'service_role darf account timezone versions einfuegen'
);
select ok(
  has_table_privilege('service_role', 'public.gamification_account_timezone_versions', 'select'),
  'service_role darf account timezone versions lesen'
);
select ok(
  has_table_privilege('service_role', 'public.gamification_household_timezone_versions', 'insert'),
  'service_role darf household timezone versions einfuegen'
);
select ok(
  has_table_privilege('service_role', 'public.gamification_household_timezone_versions', 'select'),
  'service_role darf household timezone versions lesen'
);

select * from finish();
rollback;
