-- Fam-huka Task 8.1: RLS, Safe-Pull access, and direct-write denial.
-- Task 8.3 (Property 16, fam-huka slice): role matrix with full fixtures.
-- Account and Household projection RLS belongs to the owning later tasks
-- (fam-2j83, fam-vuj5, fam-7n4e, fam-4w37) and stays not-executed here.

begin;
\ir helpers.sql

-- Task 8.1 block: 30 tests. Task 8.3 role matrix: 32 tests. Slice-Vertiefung 2026-11-26: 15 tests.
select plan(77);
select tests.as_postgres();

select tests.create_user(
  'a1000000-0000-4000-8000-000000000001',
  'gamification-definitions-alice@example.invalid'
);
select tests.authenticate_as('a1000000-0000-4000-8000-000000000001');

select ok(
  (select relrowsecurity from pg_catalog.pg_class
   where oid = 'public.gamification_source_definitions'::regclass),
  'Source-Definitionen verwenden RLS'
);
select ok(
  (select relrowsecurity from pg_catalog.pg_class
   where oid = 'public.gamification_xp_rules'::regclass),
  'XP-Regeln verwenden RLS'
);
select ok(
  has_table_privilege('authenticated', 'public.gamification_source_definitions_v', 'select'),
  'authenticated darf den Source Safe-Pull lesen'
);
select ok(
  has_table_privilege('authenticated', 'public.gamification_xp_rules_v', 'select'),
  'authenticated darf den XP Safe-Pull lesen'
);
select ok(
  has_table_privilege('authenticated', 'public.gamification_achievement_definitions_v', 'select'),
  'authenticated darf den Achievement Safe-Pull lesen'
);
select ok(
  has_table_privilege('authenticated', 'public.gamification_private_challenge_definitions_v', 'select'),
  'authenticated darf den privaten Regel-Pull lesen'
);
select ok(
  has_table_privilege('authenticated', 'public.gamification_household_challenge_definitions_v', 'select'),
  'authenticated darf den Household-Regel-Pull lesen'
);
select ok(
  not has_table_privilege('anon', 'public.gamification_source_definitions_v', 'select'),
  'anon darf keinen Safe-Pull lesen'
);
select ok(
  has_column_privilege('authenticated', 'public.gamification_source_definitions', 'source_type', 'select'),
  'authenticated besitzt nur benoetigte Source-Spaltenrechte'
);
select ok(
  not has_column_privilege('authenticated', 'public.gamification_source_definitions', 'created_at', 'select'),
  'Audit-Zeitstempel bleiben fuer Clients verborgen'
);
select ok(
  has_table_privilege('service_role', 'public.gamification_source_definitions', 'insert'),
  'service_role darf neue Definitionsversionen einfuegen'
);
select ok(
  not has_table_privilege('service_role', 'public.gamification_source_definitions', 'update'),
  'service_role besitzt kein UPDATE-Recht auf immutable Definitionen'
);
select ok(
  not has_table_privilege('service_role', 'public.gamification_source_definitions', 'delete'),
  'service_role besitzt kein DELETE-Recht auf immutable Definitionen'
);

select is(
  (select count(*)::integer from public.gamification_source_definitions_v),
  7,
  'authenticated sieht die sieben Source-Vertraege'
);
select is(
  (select count(*)::integer from public.gamification_xp_rules_v),
  1,
  'authenticated sieht die XP-Regel'
);
select is(
  (select count(*)::integer from public.gamification_achievement_definitions_v),
  7,
  'authenticated sieht alle sieben Achievement-Definitionen'
);

select throws_ok(
  $$ insert into public.gamification_source_definitions
     (source_type, scope_type, version, completion_id_kind)
     values ('cooking_session_completed', 'household', 901, 'client_uuid') $$,
  '42501', null,
  'Clients koennen Source-Definitionen nicht direkt schreiben'
);
select throws_ok(
  $$ insert into public.gamification_xp_rules
     (rule_id, rule_version, awarded_xp, allowed_source_types)
     values ('client-write', 901, 1, array['cooking_session_completed']::text[]) $$,
  '42501', null,
  'Clients koennen XP-Regeln nicht direkt schreiben'
);
select throws_ok(
  $$ insert into public.gamification_achievement_definitions
     (definition_id, definition_version, threshold, unit, allowed_source_types)
     values ('client-write', 901, 1, 'active_outcomes', array['cooking_session_completed']::text[]) $$,
  '42501', null,
  'Clients koennen Achievement-Definitionen nicht direkt schreiben'
);
select throws_ok(
  $$ insert into public.gamification_private_challenge_definitions
     (definition_id, definition_version, allowed_source_types, target, unit)
     values ('client-write', 901, array['cooking_session_completed']::text[], 1, 'active_outcomes') $$,
  '42501', null,
  'Clients koennen private Challenge-Definitionen nicht direkt schreiben'
);
select throws_ok(
  $$ insert into public.gamification_household_challenge_definitions
     (definition_id, definition_version, allowed_source_types, target, unit)
     values ('client-write', 901, array['cooking_session_completed']::text[], 1, 'active_outcomes') $$,
  '42501', null,
  'Clients koennen Household-Challenge-Definitionen nicht direkt schreiben'
);
select throws_ok(
  $$ update public.gamification_source_definitions
     set effective_at = now()
     where source_type = 'cooking_session_completed' and version = 1 $$,
  '42501', null,
  'Clients koennen Source-Definitionen nicht direkt aendern'
);
select throws_ok(
  $$ delete from public.gamification_xp_rules
     where rule_id = 'source-outcome-xp' and rule_version = 1 $$,
  '42501', null,
  'Clients koennen XP-Regeln nicht direkt loeschen'
);

select tests.authenticate_as_anon();
select throws_ok(
  $$ select count(*) from public.gamification_source_definitions_v $$,
  '42501', null,
  'anon darf den Source Safe-Pull nicht lesen'
);
select throws_ok(
  $$ select count(*) from public.gamification_xp_rules_v $$,
  '42501', null,
  'anon darf den XP Safe-Pull nicht lesen'
);

select tests.as_postgres();
select ok(
  not has_table_privilege('authenticated', 'public.gamification_source_definitions', 'insert,update,delete'),
  'authenticated besitzt keine direkten Source-Schreibrechte'
);
select ok(
  not has_table_privilege('authenticated', 'public.gamification_xp_rules', 'insert,update,delete'),
  'authenticated besitzt keine direkten XP-Schreibrechte'
);
select ok(
  not has_table_privilege('authenticated', 'public.gamification_achievement_definitions', 'insert,update,delete'),
  'authenticated besitzt keine direkten Achievement-Schreibrechte'
);
select ok(
  not has_table_privilege('authenticated', 'public.gamification_private_challenge_definitions', 'insert,update,delete'),
  'authenticated besitzt keine direkten Private-Challenge-Schreibrechte'
);
select ok(
  not has_table_privilege('authenticated', 'public.gamification_household_challenge_definitions', 'insert,update,delete'),
  'authenticated besitzt keine direkten Household-Challenge-Schreibrechte'
);

-- ---------------------------------------------------------------- Task 8.3
-- Property-16-Rollenmatrix fuer die fam-huka-Flaeche. Fixtures: eigener
-- Account mit privater Zeile, fremder Account, Household-Member und -Admin
-- mit aktiver Participation, Mitglied ohne Participation, ehemaliges
-- Mitglied, Opt-out-Mitglied, anonymer Client, kontrollierter Serverpfad.
-- Die fam-huka-Flaeche kennt keine account- oder household-scoped Zeilen:
-- alle fuenf Definitionstabellen sind global und read-only fuer Clients.
-- Darum muss jede Rolle exakt denselben globalen Stand lesen, und kein
-- Haus- oder Admin-Status darf private Accountdaten erweitern.

select tests.create_user('a1000000-0000-4000-8000-000000000010', 'gamification-rls-bob@example.invalid');
select tests.create_user('a1000000-0000-4000-8000-000000000011', 'gamification-rls-carol@example.invalid');
select tests.create_user('a1000000-0000-4000-8000-000000000012', 'gamification-rls-dave@example.invalid');
select tests.create_user('a1000000-0000-4000-8000-000000000013', 'gamification-rls-erin@example.invalid');
select tests.create_user('a1000000-0000-4000-8000-000000000014', 'gamification-rls-frank@example.invalid');
select tests.create_user('a1000000-0000-4000-8000-000000000015', 'gamification-rls-grace@example.invalid');

-- Private Zeile des eigenen Accounts (fam-4w37-Flaeche, nur Fixture-Kontext).
insert into public.private_meal_logs (
  owner_account_id, occurred_at, domain_day
)
values (
  'a1000000-0000-4000-8000-000000000001',
  '2026-11-26T08:00:00+00:00',
  '2026-11-26'
);

-- Gemeinsamer Haushalt mit sechs Mitgliedschafts- und Participation-Stadien.
insert into public.households (id, name, created_by)
values (
  'c1000000-0000-4000-8000-000000000001',
  'Gamification RLS Fixture Household',
  'a1000000-0000-4000-8000-000000000001'
);
insert into public.household_members (household_id, user_id, role)
values
  ('c1000000-0000-4000-8000-000000000001', 'a1000000-0000-4000-8000-000000000001', 'admin'),
  ('c1000000-0000-4000-8000-000000000001', 'a1000000-0000-4000-8000-000000000011', 'admin'),
  ('c1000000-0000-4000-8000-000000000001', 'a1000000-0000-4000-8000-000000000012', 'member'),
  ('c1000000-0000-4000-8000-000000000001', 'a1000000-0000-4000-8000-000000000013', 'member'),
  ('c1000000-0000-4000-8000-000000000001', 'a1000000-0000-4000-8000-000000000015', 'member');

-- Participation-Stadien (fam-2j83-Flaeche, nur Fixture-Kontext):
-- Alice Admin aktiv, Carol Admin aktiv, Dave Member aktiv,
-- Erin Member ohne Participation, Frank ehemaliges Mitglied ohne Zeile,
-- Grace Member mit Household-Opt-out und erhaltener Historie (participation_revision > 0).
insert into public.gamification_household_participation (
  owner_account_id, household_id, state, participation_revision
)
values
  ('a1000000-0000-4000-8000-000000000001', 'c1000000-0000-4000-8000-000000000001', 'enabled', 1),
  ('a1000000-0000-4000-8000-000000000011', 'c1000000-0000-4000-8000-000000000001', 'enabled', 1),
  ('a1000000-0000-4000-8000-000000000012', 'c1000000-0000-4000-8000-000000000001', 'enabled', 1),
  ('a1000000-0000-4000-8000-000000000015', 'c1000000-0000-4000-8000-000000000001', 'disabled', 2);

-- 1. Eigener Account: Alice liest ihre eigene private Zeile.
select tests.authenticate_as('a1000000-0000-4000-8000-000000000001');
select is(
  (select count(*)::integer from public.private_meal_logs
   where owner_account_id = 'a1000000-0000-4000-8000-000000000001'),
  1,
  'eigener Account liest die eigene private Zeile'
);
select is(
  (select count(*)::integer from public.gamification_source_definitions_v),
  7,
  'eigener Account liest den globalen Source Safe-Pull unveraendert'
);

-- 2. Fremder Account: Bob sieht Alices private Zeile nicht, aber dieselben
-- allgemeinen Definitionen. Die fam-huka-Flaeche enthaelt keine privaten
-- Accountdaten; private Projektionen gehoeren fam-vuj5 (not-executed).
select tests.authenticate_as('a1000000-0000-4000-8000-000000000010');
select is(
  (select count(*)::integer from public.private_meal_logs
   where owner_account_id = 'a1000000-0000-4000-8000-000000000001'),
  0,
  'fremder Account sieht die private Zeile nicht'
);
select is(
  (select count(*)::integer from public.gamification_source_definitions_v),
  7,
  'fremder Account liest denselben globalen Source Safe-Pull'
);

-- 3. Household-Member mit aktiver Participation: globale Definitionen.
select tests.authenticate_as('a1000000-0000-4000-8000-000000000012');
select is(
  (select count(*)::integer from public.gamification_household_challenge_definitions_v),
  9,
  'Member mit aktiver Participation liest alle neun Household-Regeln'
);
select is(
  (select count(*)::integer from public.gamification_xp_rules_v),
  1,
  'Member mit aktiver Participation liest den XP Safe-Pull'
);

-- 4. Household-Admin mit aktiver Participation: Admin-Rechte erweitern
-- weder die privaten Accountdaten noch den Definitionsbestand.
select tests.authenticate_as('a1000000-0000-4000-8000-000000000011');
select is(
  (select count(*)::integer from public.gamification_private_challenge_definitions_v),
  0,
  'Admin mit aktiver Participation liest denselben privaten Regel-Pull'
);
select is(
  (select count(*)::integer from public.gamification_achievement_definitions_v),
  7,
  'Admin mit aktiver Participation liest dieselben sieben Achievement-Definitionen'
);
select is(
  (select count(*)::integer from public.private_meal_logs
   where owner_account_id = 'a1000000-0000-4000-8000-000000000001'),
  0,
  'Admin-Rechte erweitern private Accountdaten nicht'
);

-- 5. Mitglied ohne Participation: dieselben allgemeinen Definitionen.
select tests.authenticate_as('a1000000-0000-4000-8000-000000000013');
select is(
  (select count(*)::integer from public.gamification_source_definitions_v),
  7,
  'Mitglied ohne Participation liest denselben Source Safe-Pull'
);
select is(
  (select count(*)::integer from public.gamification_xp_rules_v),
  1,
  'Mitglied ohne Participation liest dieselbe XP-Regel'
);

-- 6. Ehemaliges Mitglied nach Membership-Verlust (fam-2j83-Fixture):
-- allgemeine Definitionen bleiben lesbar, private Accountdaten anderer nicht.
select tests.as_postgres();
delete from public.household_members
where household_id = 'c1000000-0000-4000-8000-000000000001'
  and user_id = 'a1000000-0000-4000-8000-000000000014';
select tests.authenticate_as('a1000000-0000-4000-8000-000000000014');
select is(
  (select count(*)::integer from public.gamification_source_definitions_v),
  7,
  'ehemaliges Mitglied liest allgemeine Definitionen weiter'
);
select is(
  (select count(*)::integer from public.private_meal_logs
   where owner_account_id = 'a1000000-0000-4000-8000-000000000001'),
  0,
  'ehemaliges Mitglied verliert keinen Zugriff auf fremde private Daten, weil es nie einen hatte'
);

-- 7. Household-Opt-out mit erhaltener Household-Historie: die
-- Participation-Zeile bleibt (participation_revision 2, state disabled),
-- die allgemeinen Definitionen bleiben unveraendert lesbar.
select tests.authenticate_as('a1000000-0000-4000-8000-000000000015');
select is(
  (select count(*)::integer from public.gamification_source_definitions_v),
  7,
  'Opt-out-Mitglied liest denselben Source Safe-Pull'
);
select is(
  (select count(*)::integer from public.gamification_achievement_definitions_v),
  7,
  'Opt-out-Mitglied liest dieselben sieben Achievement-Definitionen'
);
select tests.as_postgres();
select ok(
  (select count(*) from public.gamification_household_participation
   where owner_account_id = 'a1000000-0000-4000-8000-000000000015'
     and household_id = 'c1000000-0000-4000-8000-000000000001'
     and state = 'disabled'
     and participation_revision > 0) = 1,
  'Opt-out behaelt die Household-Historie als deaktivierte Participation'
);

-- 8. Anonymer Client: kein Safe-Pull, keine direkte Tabelle, keine Schreibrechte.
select tests.authenticate_as_anon();
select throws_ok(
  $$ select count(*) from public.gamification_private_challenge_definitions_v $$,
  '42501', null,
  'anon darf den privaten Regel-Pull nicht lesen'
);
select throws_ok(
  $$ select count(*) from public.gamification_household_challenge_definitions_v $$,
  '42501', null,
  'anon darf den Household-Regel-Pull nicht lesen'
);
select throws_ok(
  $$ select count(*) from public.gamification_achievement_definitions_v $$,
  '42501', null,
  'anon darf den Achievement Safe-Pull nicht lesen'
);
select throws_ok(
  $$ select count(*) from public.gamification_source_definitions $$,
  '42501', null,
  'anon darf keine Definitionstabelle direkt lesen'
);
select throws_ok(
  $$ insert into public.gamification_source_definitions
     (source_type, scope_type, version, completion_id_kind)
     values ('recipe_contributed', 'household', 902, 'client_uuid') $$,
  '42501', null,
  'anon kann keine Source-Definitionen schreiben'
);

-- 9. Kontrollierter Serverpfad: service_role umgeht RLS und besitzt INSERT
-- als erlaubte Serveroperation (Versionierung), aber weder UPDATE noch DELETE.
select tests.as_postgres();
select ok(
  has_table_privilege('service_role', 'public.gamification_xp_rules', 'insert'),
  'kontrollierter Serverpfad darf neue XP-Regelversionen einfuegen'
);
select ok(
  not has_table_privilege('service_role', 'public.gamification_xp_rules', 'update'),
  'kontrollierter Serverpfad besitzt kein UPDATE auf XP-Regeln'
);
select ok(
  not has_table_privilege('service_role', 'public.gamification_xp_rules', 'delete'),
  'kontrollierter Serverpfad besitzt kein DELETE auf XP-Regeln'
);

-- 10. Relationgenaue Write-Denials der Task-8.3-Matrix (fam-huka-Relationen).
-- Fehlende UPDATE/DELETE-Denials aus dem Task-8.1-Block, ergaenzt um die
-- vollstaendige Matrix. Erlaubte Serveroperation je Relation: versionierter
-- INSERT ueber service_role (Seeds und kontrollierte Veroeffentlichung).
select tests.authenticate_as('a1000000-0000-4000-8000-000000000001');
select throws_ok(
  $$ update public.gamification_xp_rules set awarded_xp = 999
     where rule_id = 'source-outcome-xp' and rule_version = 1 $$,
  '42501', null,
  'Clients koennen XP-Regeln nicht direkt aendern'
);
select throws_ok(
  $$ delete from public.gamification_source_definitions
     where source_type = 'recipe_contributed' and version = 1 $$,
  '42501', null,
  'Clients koennen Source-Definitionen nicht direkt loeschen'
);
select throws_ok(
  $$ update public.gamification_achievement_definitions set threshold = 999
     where definition_id = 'first-outcome' and definition_version = 1 $$,
  '42501', null,
  'Clients koennen Achievement-Definitionen nicht direkt aendern'
);
select throws_ok(
  $$ delete from public.gamification_achievement_definitions
     where definition_id = 'first-outcome' and definition_version = 1 $$,
  '42501', null,
  'Clients koennen Achievement-Definitionen nicht direkt loeschen'
);
select throws_ok(
  $$ update public.gamification_private_challenge_definitions set target = 999
     where definition_id = 'client-write' and definition_version = 901 $$,
  '42501', null,
  'Clients koennen private Challenge-Definitionen nicht direkt aendern'
);
select throws_ok(
  $$ delete from public.gamification_private_challenge_definitions
     where definition_id = 'client-write' and definition_version = 901 $$,
  '42501', null,
  'Clients koennen private Challenge-Definitionen nicht direkt loeschen'
);
select throws_ok(
  $$ update public.gamification_household_challenge_definitions set target = 999
     where definition_id = 'client-write' and definition_version = 901 $$,
  '42501', null,
  'Clients koennen Household-Challenge-Definitionen nicht direkt aendern'
);
select throws_ok(
  $$ delete from public.gamification_household_challenge_definitions
     where definition_id = 'client-write' and definition_version = 901 $$,
  '42501', null,
  'Clients koennen Household-Challenge-Definitionen nicht direkt loeschen'
);


-- Task-8.3-Vertiefung (Solo-Slice 2026-11-26, Variante A):
-- projection_jobs ist komplett serverseitig. source_outcomes erlaubt nur die
-- minimierte eigene private Zeile; Household Outcomes bleiben server-only.

select tests.as_postgres();

insert into public.gamification_source_outcomes (
  scope_type, scope_id, actor_account_id, source_type, source_definition_version,
  source_completion_id, occurred_at, domain_day, timezone_revision, state,
  source_revision, last_operation_id
)
values
  ('account', 'a1000000-0000-4000-8000-000000000001', 'a1000000-0000-4000-8000-000000000001',
   'private_meal_log_saved', 1, 'd1000000-0000-4000-8000-000000000001',
   '2026-11-26T08:05:00+00:00', '2026-11-26', 1, 'active', 1,
   'd1000000-0000-4000-8000-000000000002'),
  ('account', 'a1000000-0000-4000-8000-000000000010', 'a1000000-0000-4000-8000-000000000010',
   'private_meal_log_saved', 1, 'd1000000-0000-4000-8000-000000000003',
   '2026-11-26T08:06:00+00:00', '2026-11-26', 1, 'active', 1,
   'd1000000-0000-4000-8000-000000000004'),
  ('household', 'c1000000-0000-4000-8000-000000000001', null,
   'cooking_session_completed', 1, 'd1000000-0000-4000-8000-000000000005',
   '2026-11-26T08:07:00+00:00', '2026-11-26', 1, 'active', 1,
   'd1000000-0000-4000-8000-000000000006');

select ok(
  (select relrowsecurity from pg_catalog.pg_class
   where oid = 'public.gamification_projection_jobs'::regclass),
  'Projection Jobs verwenden RLS'
);
select ok(
  not has_table_privilege('authenticated', 'public.gamification_projection_jobs', 'select'),
  'authenticated besitzt kein Leserecht auf Projection Jobs'
);
select ok(
  not has_table_privilege('authenticated', 'public.gamification_projection_jobs', 'insert'),
  'authenticated besitzt kein Schreibrecht auf Projection Jobs'
);

select tests.authenticate_as('a1000000-0000-4000-8000-000000000001');
select throws_ok(
  $$ select * from public.gamification_projection_jobs $$,
  '42501', null,
  'Client kann Projection Jobs nicht lesen'
);
select throws_ok(
  $$ insert into public.gamification_projection_jobs (status) values ('pending') $$,
  '42501', null,
  'Client kann keine Projection Jobs schreiben'
);
select is(
  (select count(*)::integer from public.gamification_source_outcomes),
  1,
  'Alice sieht nur ihre eigene private Outcome-Zeile'
);
select is(
  (select scope_id::text from public.gamification_source_outcomes),
  'a1000000-0000-4000-8000-000000000001',
  'Die sichtbare Outcome-Zeile gehoert Alice'
);
select tests.authenticate_as('a1000000-0000-4000-8000-000000000010');
select is(
  (select count(*)::integer from public.gamification_source_outcomes),
  1,
  'Bob sieht nur seine eigene private Outcome-Zeile, nicht Alices'
);
select tests.authenticate_as('a1000000-0000-4000-8000-000000000012');
select is(
  (select count(*)::integer from public.gamification_source_outcomes),
  0,
  'Household-Mitglied sieht keine Outcomes, Household-Bereich bleibt server-only'
);
select throws_ok(
  $$ insert into public.gamification_source_outcomes (scope_type, scope_id, source_type,
       source_definition_version, source_completion_id, occurred_at, domain_day,
       timezone_revision, state, source_revision, last_operation_id)
     values ('account', 'a1000000-0000-4000-8000-000000000012', 'private_meal_log_saved', 1,
       'd1000000-0000-4000-8000-000000000007', '2026-11-26T08:08:00+00:00', '2026-11-26',
       1, 'active', 1, 'd1000000-0000-4000-8000-000000000008') $$,
  '42501', null,
  'Client kann keine Source Outcomes schreiben'
);
select throws_ok(
  $$ update public.gamification_source_outcomes set state = 'reversed' $$,
  '42501', null,
  'Client kann Source Outcomes nicht aendern'
);
select ok(
  not has_column_privilege('authenticated', 'public.gamification_source_outcomes', 'actor_account_id', 'select'),
  'Actor Account ID bleibt fuer Clients verborgen'
);
select ok(
  not has_column_privilege('authenticated', 'public.gamification_source_outcomes', 'last_operation_id', 'select'),
  'Letzte Operation ID bleibt fuer Clients verborgen'
);
select ok(
  not has_column_privilege('authenticated', 'public.gamification_source_outcomes', 'evidence_id', 'select'),
  'Evidence ID bleibt fuer Clients verborgen'
);
select ok(
  has_column_privilege('authenticated', 'public.gamification_source_outcomes', 'source_revision', 'select'),
  'Source Revision bleibt fuer Clients lesbar als Positive Control'
);
select * from finish();
rollback;
