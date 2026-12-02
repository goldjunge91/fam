-- Task 8.3 (Property 16): RLS-Rollenmatrix der drei Source-Tabellen.
-- Flaeche: cooking_sessions (fam-hrci), recipe_publications (fam-evls),
-- shopping_runs (fam-mxzm). Der fruehere 8.3-Beleg nannte die Sources im
-- Zwanzig-Tabellen-Umfang, pruefte sie aber nur ueber RPC-Vertraege. Diese
-- Datei schliesst die Luecke mit der vollen Rollenmatrix.
-- Zusammen mit gamification-rls.test.sql (sieben Tabellen) und
-- gamification-participation-rls.test.sql (zehn Tabellen) ist Property 16
-- damit fuer alle zwanzig existierenden Gamification-Tabellen belegt.
-- not-applicable: XP-, Achievement-, Challenge-Progress-, Streak-,
-- Protection- und Household-Progress-Tabellen entstehen erst in den Tasks
-- 13 bis 17. Ihre RLS-Belege liefern 13.2 und 15.2 bis 15.5 sowie der
-- finale Re-Run dieser Property am Release-Gate (Task 19).
-- Vertrag der Source-Tabellen: mitgliedsbasierte Sync-Leseflaeche. Das
-- Participation-Gate gilt fuer die spaeteren minimierten Household-
-- Projektions-Pulls, nicht fuer die rohen Source-Zeilen. Darum lesen
-- Mitglied ohne Participation und Opt-out-Mitglied hier weiter.

begin;
\ir helpers.sql

-- 18 Struktur- und Privileg-Checks, 24 Rollen-Reads, 3 anon-Denials,
-- 9 Write-Denials, 1 Opt-out-Historien-Check.
select plan(55);
select tests.as_postgres();

-- Rollen: Alice Admin aktiv, Bob fremder Account (eigenes Household H2),
-- Carol Admin aktiv, Dave Member aktiv, Erin Member ohne Participation,
-- Frank Mitglied vor und nach Membership-Verlust, Grace Member mit Opt-out.
select tests.create_user('a3000000-0000-4000-8000-000000000001', 'source-rls-alice@example.invalid');
select tests.create_user('a3000000-0000-4000-8000-000000000002', 'source-rls-bob@example.invalid');
select tests.create_user('a3000000-0000-4000-8000-000000000003', 'source-rls-carol@example.invalid');
select tests.create_user('a3000000-0000-4000-8000-000000000004', 'source-rls-dave@example.invalid');
select tests.create_user('a3000000-0000-4000-8000-000000000005', 'source-rls-erin@example.invalid');
select tests.create_user('a3000000-0000-4000-8000-000000000006', 'source-rls-frank@example.invalid');
select tests.create_user('a3000000-0000-4000-8000-000000000007', 'source-rls-grace@example.invalid');

insert into public.households (id, name, created_by)
values
  ('c3000000-0000-4000-8000-000000000001', 'Source RLS Household Eins', 'a3000000-0000-4000-8000-000000000001'),
  ('c3000000-0000-4000-8000-000000000002', 'Source RLS Household Zwei', 'a3000000-0000-4000-8000-000000000002');

insert into public.household_members (household_id, user_id, role)
values
  ('c3000000-0000-4000-8000-000000000001', 'a3000000-0000-4000-8000-000000000001', 'admin'),
  ('c3000000-0000-4000-8000-000000000001', 'a3000000-0000-4000-8000-000000000003', 'admin'),
  ('c3000000-0000-4000-8000-000000000001', 'a3000000-0000-4000-8000-000000000004', 'member'),
  ('c3000000-0000-4000-8000-000000000001', 'a3000000-0000-4000-8000-000000000005', 'member'),
  ('c3000000-0000-4000-8000-000000000001', 'a3000000-0000-4000-8000-000000000006', 'member'),
  ('c3000000-0000-4000-8000-000000000001', 'a3000000-0000-4000-8000-000000000007', 'member'),
  ('c3000000-0000-4000-8000-000000000002', 'a3000000-0000-4000-8000-000000000002', 'admin');

insert into public.gamification_household_participation (
  owner_account_id, household_id, state, participation_revision
)
values
  ('a3000000-0000-4000-8000-000000000001', 'c3000000-0000-4000-8000-000000000001', 'enabled', 1),
  ('a3000000-0000-4000-8000-000000000003', 'c3000000-0000-4000-8000-000000000001', 'enabled', 1),
  ('a3000000-0000-4000-8000-000000000004', 'c3000000-0000-4000-8000-000000000001', 'enabled', 1),
  ('a3000000-0000-4000-8000-000000000007', 'c3000000-0000-4000-8000-000000000001', 'disabled', 2);

insert into public.recipes (id, household_id, title, created_by)
values
  ('e3000000-0000-4000-8000-000000000001', 'c3000000-0000-4000-8000-000000000001', 'Source RLS Recipe Eins', 'a3000000-0000-4000-8000-000000000001'),
  ('e3000000-0000-4000-8000-000000000002', 'c3000000-0000-4000-8000-000000000002', 'Source RLS Recipe Zwei', 'a3000000-0000-4000-8000-000000000002');

-- Eine Source-Zeile je Tabelle und je Household.
insert into public.cooking_sessions (
  id, household_id, recipe_id, actor_account_id, state,
  started_at, completed_at, domain_day
)
values
  ('d3000000-0000-4000-8000-000000000001', 'c3000000-0000-4000-8000-000000000001',
   'e3000000-0000-4000-8000-000000000001', 'a3000000-0000-4000-8000-000000000001', 'completed',
   '2026-11-26T08:00:00+00:00', '2026-11-26T08:30:00+00:00', '2026-11-26'),
  ('d3000000-0000-4000-8000-000000000011', 'c3000000-0000-4000-8000-000000000002',
   'e3000000-0000-4000-8000-000000000002', 'a3000000-0000-4000-8000-000000000002', 'completed',
   '2026-11-26T08:00:00+00:00', '2026-11-26T08:30:00+00:00', '2026-11-26');

insert into public.recipe_publications (
  id, recipe_id, household_id, actor_account_id,
  completion_operation_id, last_operation_id, state,
  snapshot, payload_digest, occurred_at, domain_day
)
values
  ('d3000000-0000-4000-8000-000000000002', 'e3000000-0000-4000-8000-000000000001',
   'c3000000-0000-4000-8000-000000000001', 'a3000000-0000-4000-8000-000000000001',
   'd3000000-0000-4000-8000-000000000003', 'd3000000-0000-4000-8000-000000000003', 'active',
   '{"title": "Source RLS Recipe Eins"}'::jsonb,
   'sha256:' || repeat('a', 64), '2026-11-26T09:00:00+00:00', '2026-11-26'),
  ('d3000000-0000-4000-8000-000000000012', 'e3000000-0000-4000-8000-000000000002',
   'c3000000-0000-4000-8000-000000000002', 'a3000000-0000-4000-8000-000000000002',
   'd3000000-0000-4000-8000-000000000013', 'd3000000-0000-4000-8000-000000000013', 'active',
   '{"title": "Source RLS Recipe Zwei"}'::jsonb,
   'sha256:' || repeat('b', 64), '2026-11-26T09:00:00+00:00', '2026-11-26');

insert into public.shopping_runs (
  id, household_id, actor_account_id,
  completion_operation_id, last_operation_id, state,
  transfer_leg_ids, inventory_item_ids,
  transfer_leg_count, inventory_item_count, occurred_at, domain_day
)
values
  ('d3000000-0000-4000-8000-000000000004', 'c3000000-0000-4000-8000-000000000001',
   'a3000000-0000-4000-8000-000000000001',
   'd3000000-0000-4000-8000-000000000005', 'd3000000-0000-4000-8000-000000000005', 'active',
   array['d3000000-0000-4000-8000-000000000006']::uuid[],
   array['d3000000-0000-4000-8000-000000000007']::uuid[],
   1, 1, '2026-11-26T10:00:00+00:00', '2026-11-26'),
  ('d3000000-0000-4000-8000-000000000014', 'c3000000-0000-4000-8000-000000000002',
   'a3000000-0000-4000-8000-000000000002',
   'd3000000-0000-4000-8000-000000000015', 'd3000000-0000-4000-8000-000000000015', 'active',
   array['d3000000-0000-4000-8000-000000000016']::uuid[],
   array['d3000000-0000-4000-8000-000000000017']::uuid[],
   1, 1, '2026-11-26T10:00:00+00:00', '2026-11-26');

-- 1. Struktur und Privilegien je Source-Tabelle.
select ok(
  (select relrowsecurity from pg_catalog.pg_class
   where oid = 'public.cooking_sessions'::regclass),
  'cooking_sessions verwendet RLS'
);
select ok(
  has_table_privilege('authenticated', 'public.cooking_sessions', 'select'),
  'authenticated besitzt SELECT auf cooking_sessions'
);
select ok(
  not has_table_privilege('authenticated', 'public.cooking_sessions', 'insert,update,delete'),
  'authenticated besitzt keine Schreibrechte auf cooking_sessions'
);
select ok(
  not has_table_privilege('anon', 'public.cooking_sessions', 'select'),
  'anon besitzt kein Leserecht auf cooking_sessions'
);
select ok(
  has_table_privilege('service_role', 'public.cooking_sessions', 'select'),
  'service_role besitzt SELECT auf cooking_sessions'
);
select ok(
  has_function_privilege(
    'authenticated',
    'public.complete_cooking_session(uuid,uuid,uuid,uuid,text,uuid,timestamptz,timestamptz,date,bigint,jsonb)',
    'execute'
  ),
  'authenticated darf den Cooking Source RPC aufrufen'
);
select ok(
  (select relrowsecurity from pg_catalog.pg_class
   where oid = 'public.recipe_publications'::regclass),
  'recipe_publications verwendet RLS'
);
select ok(
  has_table_privilege('authenticated', 'public.recipe_publications', 'select'),
  'authenticated besitzt SELECT auf recipe_publications'
);
select ok(
  not has_table_privilege('authenticated', 'public.recipe_publications', 'insert,update,delete'),
  'authenticated besitzt keine Schreibrechte auf recipe_publications'
);
select ok(
  not has_table_privilege('anon', 'public.recipe_publications', 'select'),
  'anon besitzt kein Leserecht auf recipe_publications'
);
select ok(
  has_table_privilege('service_role', 'public.recipe_publications', 'select'),
  'service_role besitzt SELECT auf recipe_publications'
);
select ok(
  has_function_privilege(
    'authenticated',
    'public.publish_recipe(uuid,uuid,uuid,uuid,text,timestamptz,date,bigint,jsonb)',
    'execute'
  ),
  'authenticated darf den Recipe Source RPC aufrufen'
);
select ok(
  (select relrowsecurity from pg_catalog.pg_class
   where oid = 'public.shopping_runs'::regclass),
  'shopping_runs verwendet RLS'
);
select ok(
  has_table_privilege('authenticated', 'public.shopping_runs', 'select'),
  'authenticated besitzt SELECT auf shopping_runs'
);
select ok(
  not has_table_privilege('authenticated', 'public.shopping_runs', 'insert,update,delete'),
  'authenticated besitzt keine Schreibrechte auf shopping_runs'
);
select ok(
  not has_table_privilege('anon', 'public.shopping_runs', 'select'),
  'anon besitzt kein Leserecht auf shopping_runs'
);
select ok(
  has_table_privilege('service_role', 'public.shopping_runs', 'select'),
  'service_role besitzt SELECT auf shopping_runs'
);
select ok(
  has_function_privilege(
    'authenticated',
    'public.apply_shopping_run(uuid,uuid,uuid,text,timestamptz,date,bigint,uuid[],uuid[],jsonb)',
    'execute'
  ),
  'authenticated darf den Shopping Source RPC aufrufen'
);

-- 2. Member mit aktiver Participation: liest nur die eigene Household-Zeile.
select tests.authenticate_as('a3000000-0000-4000-8000-000000000004');
select is(
  (select count(*)::integer from public.cooking_sessions),
  1,
  'Member mit aktiver Participation liest die eigene Cooking-Zeile'
);
select is(
  (select count(*)::integer from public.recipe_publications),
  1,
  'Member mit aktiver Participation liest die eigene Publication-Zeile'
);
select is(
  (select count(*)::integer from public.shopping_runs),
  1,
  'Member mit aktiver Participation liest die eigene Run-Zeile'
);

-- 3. Admin mit aktiver Participation: Admin-Rechte erweitern die
-- Household-Grenze nicht; die fremde Household-Zeile bleibt verborgen.
select tests.authenticate_as('a3000000-0000-4000-8000-000000000003');
select is(
  (select count(*)::integer from public.cooking_sessions),
  1,
  'Admin liest nur die eigene Cooking-Zeile, nicht die fremde'
);
select is(
  (select count(*)::integer from public.recipe_publications),
  1,
  'Admin liest nur die eigene Publication-Zeile, nicht die fremde'
);
select is(
  (select count(*)::integer from public.shopping_runs),
  1,
  'Admin liest nur die eigene Run-Zeile, nicht die fremde'
);

-- 4. Mitglied ohne Participation: die rohe Source-Sync-Flaeche ist
-- mitgliedsbasiert. Das Participation-Gate gehoert den spaeteren minimierten
-- Household-Projektions-Pulls (not-applicable, Tasks 13 bis 17).
select tests.authenticate_as('a3000000-0000-4000-8000-000000000005');
select is(
  (select count(*)::integer from public.cooking_sessions),
  1,
  'Mitglied ohne Participation liest die rohe Cooking-Sync-Zeile'
);
select is(
  (select count(*)::integer from public.recipe_publications),
  1,
  'Mitglied ohne Participation liest die rohe Publication-Sync-Zeile'
);
select is(
  (select count(*)::integer from public.shopping_runs),
  1,
  'Mitglied ohne Participation liest die rohe Run-Sync-Zeile'
);

-- 5. Opt-out-Mitglied mit erhaltener Historie: die Rohzeile bleibt lesbar,
-- die Projektions-Grenze folgt mit den spaeteren Pulls.
select tests.authenticate_as('a3000000-0000-4000-8000-000000000007');
select is(
  (select count(*)::integer from public.cooking_sessions),
  1,
  'Opt-out-Mitglied liest die rohe Cooking-Sync-Zeile weiter'
);
select is(
  (select count(*)::integer from public.recipe_publications),
  1,
  'Opt-out-Mitglied liest die rohe Publication-Sync-Zeile weiter'
);
select is(
  (select count(*)::integer from public.shopping_runs),
  1,
  'Opt-out-Mitglied liest die rohe Run-Sync-Zeile weiter'
);
select tests.as_postgres();
select ok(
  (select count(*) from public.gamification_household_participation
   where owner_account_id = 'a3000000-0000-4000-8000-000000000007'
     and household_id = 'c3000000-0000-4000-8000-000000000001'
     and state = 'disabled'
     and participation_revision > 0) = 1,
  'Opt-out behaelt die Household-Historie als deaktivierte Participation'
);

-- 6. Membership-Verlust: vorher lesbar, nach dem Austritt sofort entzogen.
select tests.authenticate_as('a3000000-0000-4000-8000-000000000006');
select is(
  (select count(*)::integer from public.cooking_sessions),
  1,
  'Mitglied liest die Cooking-Zeile vor dem Membership-Verlust'
);
select is(
  (select count(*)::integer from public.recipe_publications),
  1,
  'Mitglied liest die Publication-Zeile vor dem Membership-Verlust'
);
select is(
  (select count(*)::integer from public.shopping_runs),
  1,
  'Mitglied liest die Run-Zeile vor dem Membership-Verlust'
);
select tests.as_postgres();
delete from public.household_members
where household_id = 'c3000000-0000-4000-8000-000000000001'
  and user_id = 'a3000000-0000-4000-8000-000000000006';
select tests.authenticate_as('a3000000-0000-4000-8000-000000000006');
select is(
  (select count(*)::integer from public.cooking_sessions),
  0,
  'Membership-Verlust entzieht die Cooking-Leseflaeche sofort'
);
select is(
  (select count(*)::integer from public.recipe_publications),
  0,
  'Membership-Verlust entzieht die Publication-Leseflaeche sofort'
);
select is(
  (select count(*)::integer from public.shopping_runs),
  0,
  'Membership-Verlust entzieht die Run-Leseflaeche sofort'
);

-- 7. Fremder Account: sieht nur das eigene Household, nie das fremde.
select tests.authenticate_as('a3000000-0000-4000-8000-000000000002');
select is(
  (select count(*)::integer from public.cooking_sessions),
  1,
  'fremder Account sieht nur die eigene Household-Cooking-Zeile'
);
select is(
  (select count(*)::integer from public.cooking_sessions
   where household_id = 'c3000000-0000-4000-8000-000000000001'),
  0,
  'fremder Account sieht die fremde Household-Cooking-Zeile nicht'
);
select is(
  (select count(*)::integer from public.recipe_publications),
  1,
  'fremder Account sieht nur die eigene Household-Publication-Zeile'
);
select is(
  (select count(*)::integer from public.recipe_publications
   where household_id = 'c3000000-0000-4000-8000-000000000001'),
  0,
  'fremder Account sieht die fremde Household-Publication-Zeile nicht'
);
select is(
  (select count(*)::integer from public.shopping_runs),
  1,
  'fremder Account sieht nur die eigene Household-Run-Zeile'
);
select is(
  (select count(*)::integer from public.shopping_runs
   where household_id = 'c3000000-0000-4000-8000-000000000001'),
  0,
  'fremder Account sieht die fremde Household-Run-Zeile nicht'
);

-- 8. Anonymer Client: kein Lesezugriff auf die Source-Tabellen.
select tests.authenticate_as_anon();
select throws_ok(
  $$ select count(*) from public.cooking_sessions $$,
  '42501', null,
  'anon darf cooking_sessions nicht lesen'
);
select throws_ok(
  $$ select count(*) from public.recipe_publications $$,
  '42501', null,
  'anon darf recipe_publications nicht lesen'
);
select throws_ok(
  $$ select count(*) from public.shopping_runs $$,
  '42501', null,
  'anon darf shopping_runs nicht lesen'
);

-- 9. Direkte Client-Writes auf alle drei Source-Tabellen werden verweigert.
-- Schreibzugriffe laufen ausschliesslich ueber die Source RPCs.
select tests.authenticate_as('a3000000-0000-4000-8000-000000000001');
select throws_ok(
  $$ insert into public.cooking_sessions
     (id, household_id, recipe_id, state, started_at, completed_at, domain_day)
     values ('d3000000-0000-4000-8000-000000000021',
       'c3000000-0000-4000-8000-000000000001',
       'e3000000-0000-4000-8000-000000000001', 'completed',
       '2026-11-26T11:00:00+00:00', '2026-11-26T11:30:00+00:00', '2026-11-26') $$,
  '42501', null,
  'Clients koennen cooking_sessions nicht direkt einfuegen'
);
select throws_ok(
  $$ update public.cooking_sessions set state = 'reopened'
     where id = 'd3000000-0000-4000-8000-000000000001' $$,
  '42501', null,
  'Clients koennen cooking_sessions nicht direkt aendern'
);
select throws_ok(
  $$ delete from public.cooking_sessions
     where id = 'd3000000-0000-4000-8000-000000000001' $$,
  '42501', null,
  'Clients koennen cooking_sessions nicht direkt loeschen'
);
select throws_ok(
  $$ insert into public.recipe_publications
     (id, recipe_id, household_id, completion_operation_id, last_operation_id,
      state, snapshot, payload_digest, occurred_at, domain_day)
     values ('d3000000-0000-4000-8000-000000000022',
       'e3000000-0000-4000-8000-000000000001',
       'c3000000-0000-4000-8000-000000000001',
       'd3000000-0000-4000-8000-000000000023', 'd3000000-0000-4000-8000-000000000023',
       'active', '{}'::jsonb,
       'sha256:aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa',
       '2026-11-26T11:00:00+00:00', '2026-11-26') $$,
  '42501', null,
  'Clients koennen recipe_publications nicht direkt einfuegen'
);
select throws_ok(
  $$ update public.recipe_publications set state = 'reversed'
     where id = 'd3000000-0000-4000-8000-000000000002' $$,
  '42501', null,
  'Clients koennen recipe_publications nicht direkt aendern'
);
select throws_ok(
  $$ delete from public.recipe_publications
     where id = 'd3000000-0000-4000-8000-000000000002' $$,
  '42501', null,
  'Clients koennen recipe_publications nicht direkt loeschen'
);
select throws_ok(
  $$ insert into public.shopping_runs
     (id, household_id, completion_operation_id, last_operation_id, state,
      transfer_leg_ids, inventory_item_ids, transfer_leg_count,
      inventory_item_count, occurred_at, domain_day)
     values ('d3000000-0000-4000-8000-000000000024',
       'c3000000-0000-4000-8000-000000000001',
       'd3000000-0000-4000-8000-000000000025', 'd3000000-0000-4000-8000-000000000025',
       'active',
       array['d3000000-0000-4000-8000-000000000026']::uuid[],
       array['d3000000-0000-4000-8000-000000000027']::uuid[],
       1, 1, '2026-11-26T11:00:00+00:00', '2026-11-26') $$,
  '42501', null,
  'Clients koennen shopping_runs nicht direkt einfuegen'
);
select throws_ok(
  $$ update public.shopping_runs set state = 'reversed'
     where id = 'd3000000-0000-4000-8000-000000000004' $$,
  '42501', null,
  'Clients koennen shopping_runs nicht direkt aendern'
);
select throws_ok(
  $$ delete from public.shopping_runs
     where id = 'd3000000-0000-4000-8000-000000000004' $$,
  '42501', null,
  'Clients koennen shopping_runs nicht direkt loeschen'
);

select * from finish();
rollback;
