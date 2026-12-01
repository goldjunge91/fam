-- fam-sbfx: Stufen ruhig/aktiv/motor, Monatswechsel genau einmal, fehlende Historie ruhig.
\ir helpers.sql

begin;
select no_plan();
select tests.as_postgres();

select tests.create_user(
  'a8f00000-0000-4000-8000-000000000001',
  'tier-admin@example.invalid'
);
select tests.create_user(
  'a8f00000-0000-4000-8000-000000000002',
  'tier-reader@example.invalid'
);
select tests.create_user(
  'a8f00000-0000-4000-8000-000000000003',
  'tier-stranger@example.invalid'
);
select tests.create_user(
  'a8f00000-0000-4000-8000-000000000004',
  'tier-disabled@example.invalid'
);

insert into public.households (id, name, created_by)
values
  ('c8f00000-0000-4000-8000-000000000001', 'Tier Bands', 'a8f00000-0000-4000-8000-000000000001'),
  ('c8f00000-0000-4000-8000-000000000002', 'Tier Missing', 'a8f00000-0000-4000-8000-000000000001'),
  ('c8f00000-0000-4000-8000-000000000003', 'Tier Partial', 'a8f00000-0000-4000-8000-000000000001'),
  ('c8f00000-0000-4000-8000-000000000004', 'Tier Month', 'a8f00000-0000-4000-8000-000000000001'),
  ('c8f00000-0000-4000-8000-000000000005', 'Tier Los Angeles', 'a8f00000-0000-4000-8000-000000000001'),
  ('c8f00000-0000-4000-8000-000000000006', 'Tier No Timezone', 'a8f00000-0000-4000-8000-000000000001'),
  ('c8f00000-0000-4000-8000-000000000007', 'Tier Silent', 'a8f00000-0000-4000-8000-000000000001');

insert into public.household_members (household_id, user_id, role)
values
  ('c8f00000-0000-4000-8000-000000000001', 'a8f00000-0000-4000-8000-000000000001', 'admin'),
  ('c8f00000-0000-4000-8000-000000000001', 'a8f00000-0000-4000-8000-000000000002', 'member'),
  ('c8f00000-0000-4000-8000-000000000001', 'a8f00000-0000-4000-8000-000000000004', 'member'),
  ('c8f00000-0000-4000-8000-000000000002', 'a8f00000-0000-4000-8000-000000000001', 'admin'),
  ('c8f00000-0000-4000-8000-000000000003', 'a8f00000-0000-4000-8000-000000000001', 'admin'),
  ('c8f00000-0000-4000-8000-000000000004', 'a8f00000-0000-4000-8000-000000000001', 'admin'),
  ('c8f00000-0000-4000-8000-000000000005', 'a8f00000-0000-4000-8000-000000000001', 'admin'),
  ('c8f00000-0000-4000-8000-000000000006', 'a8f00000-0000-4000-8000-000000000001', 'admin'),
  ('c8f00000-0000-4000-8000-000000000007', 'a8f00000-0000-4000-8000-000000000001', 'admin');

insert into public.gamification_household_participation (
  owner_account_id, household_id, state, participation_revision
)
values
  ('a8f00000-0000-4000-8000-000000000002', 'c8f00000-0000-4000-8000-000000000001', 'enabled', 1),
  ('a8f00000-0000-4000-8000-000000000004', 'c8f00000-0000-4000-8000-000000000001', 'disabled', 1);

insert into public.gamification_household_timezone_versions (
  household_id, timezone_name, effective_at, timezone_revision
)
values
  ('c8f00000-0000-4000-8000-000000000001', 'UTC', '2025-01-01 00:00:00+00', 1),
  ('c8f00000-0000-4000-8000-000000000002', 'UTC', '2025-01-01 00:00:00+00', 1),
  ('c8f00000-0000-4000-8000-000000000003', 'UTC', '2025-01-01 00:00:00+00', 1),
  ('c8f00000-0000-4000-8000-000000000004', 'UTC', '2025-01-01 00:00:00+00', 1),
  ('c8f00000-0000-4000-8000-000000000005', 'America/Los_Angeles', '2025-01-01 00:00:00+00', 1),
  ('c8f00000-0000-4000-8000-000000000007', 'UTC', '2025-01-01 00:00:00+00', 1);

-- 2026-01-15 ist Donnerstag. Die laufende Woche startet am 2026-01-12.
-- Abgeschlossen sind 2026-01-05, 2025-12-29, 2025-12-22 und 2025-12-15.
-- Schnitte: Kochen 3, Einkauf 4, Plan 8, Verbrauch 3.5, Rezept 7.5.
-- Die laufende Woche mit 100 darf den Schnitt nicht verschieben.
insert into public.gamification_household_progress_weeks (
  household_id, week_start,
  cooking_session_count, shopping_run_count, meal_plan_count,
  inventory_consume_count, recipe_contribution_count
)
values
  ('c8f00000-0000-4000-8000-000000000001', '2025-12-15', 3, 4, 8, 4, 8),
  ('c8f00000-0000-4000-8000-000000000001', '2025-12-22', 3, 4, 8, 4, 8),
  ('c8f00000-0000-4000-8000-000000000001', '2025-12-29', 3, 4, 8, 4, 8),
  ('c8f00000-0000-4000-8000-000000000001', '2026-01-05', 3, 4, 8, 2, 6),
  ('c8f00000-0000-4000-8000-000000000001', '2026-01-12', 100, 100, 100, 100, 100),
  ('c8f00000-0000-4000-8000-000000000003', '2025-12-15', 20, 20, 20, 20, 20),
  ('c8f00000-0000-4000-8000-000000000003', '2025-12-22', 20, 20, 20, 20, 20),
  ('c8f00000-0000-4000-8000-000000000007', '2025-12-08', 1, 1, 1, 1, 1),
  ('c8f00000-0000-4000-8000-000000000007', '2025-12-15', 8, 8, 8, 8, 8),
  ('c8f00000-0000-4000-8000-000000000007', '2025-12-22', 8, 8, 8, 8, 8),
  ('c8f00000-0000-4000-8000-000000000007', '2026-01-05', 8, 8, 8, 8, 8);

select ok(
  (
    select tier = 'ruhig' and target = 3 and weekly_average = 3
      and valid_month = '2026-01-01'::date
    from private.read_gamification_household_activity_tiers(
      'c8f00000-0000-4000-8000-000000000001',
      '2026-01-15 12:00:00+00'
    )
    where source_type = 'cooking_session_completed'
  ),
  'Schnitt 3 ist ruhig mit Ziel 3'
);
select ok(
  (
    select tier = 'aktiv' and target = 5 and weekly_average = 4
    from private.read_gamification_household_activity_tiers(
      'c8f00000-0000-4000-8000-000000000001',
      '2026-01-20 12:00:00+00'
    )
    where source_type = 'shopping_run_completed'
  ),
  'Schnitt 4 ist aktiv mit Ziel 5'
);
select ok(
  (
    select tier = 'motor' and target = 8 and weekly_average = 8
    from private.read_gamification_household_activity_tiers(
      'c8f00000-0000-4000-8000-000000000001',
      '2026-01-20 12:00:00+00'
    )
    where source_type = 'meal_plan_completed'
  ),
  'Schnitt 8 ist Motor mit Ziel 8'
);
select ok(
  (
    select tier = 'ruhig' and target = 3 and weekly_average = 3.5
    from private.read_gamification_household_activity_tiers(
      'c8f00000-0000-4000-8000-000000000001',
      '2026-01-20 12:00:00+00'
    )
    where source_type = 'inventory_consumed'
  ),
  'Schnitt 3.5 hat die Aktiv-Schwelle nicht erreicht und bleibt ruhig'
);
select ok(
  (
    select tier = 'aktiv' and target = 5 and weekly_average = 7.5
    from private.read_gamification_household_activity_tiers(
      'c8f00000-0000-4000-8000-000000000001',
      '2026-01-20 12:00:00+00'
    )
    where source_type = 'recipe_contributed'
  ),
  'Schnitt 7.5 hat die Motor-Schwelle nicht erreicht und bleibt aktiv'
);
select is(
  (
    select count(*)::integer
    from public.gamification_household_activity_tiers
    where household_id = 'c8f00000-0000-4000-8000-000000000001'
      and valid_month = '2026-01-01'
  ),
  5,
  'ein Januar-Lauf schreibt genau eine Zeile je Quelle'
);

select ok(
  (
    select count(*) = 5
      and bool_and(tier = 'ruhig' and target = 3 and weekly_average = 0)
    from private.read_gamification_household_activity_tiers(
      'c8f00000-0000-4000-8000-000000000002',
      '2026-01-15 12:00:00+00'
    )
  ),
  'fehlende Historie ist ruhig mit Ziel 3'
);
select ok(
  (
    select count(*) = 5
      and bool_and(tier = 'ruhig' and target = 3 and weekly_average = 0)
    from private.read_gamification_household_activity_tiers(
      'c8f00000-0000-4000-8000-000000000003',
      '2026-01-15 12:00:00+00'
    )
  ),
  'zwei volle Wochen sind keine Historie und bleiben ruhig'
);
-- Anker am 2025-12-08, Luecke am 2025-12-29, sonst je 8. Schnitt (8+8+0+8)/4 = 6.
select ok(
  (
    select count(*) = 5
      and bool_and(tier = 'aktiv' and target = 5 and weekly_average = 6)
    from private.read_gamification_household_activity_tiers(
      'c8f00000-0000-4000-8000-000000000007',
      '2026-01-15 12:00:00+00'
    )
  ),
  'eine stille Woche zaehlt als 0, sobald eine aeltere Woche existiert'
);
select ok(
  (
    select count(*) = 5
      and bool_and(tier = 'ruhig' and target = 3 and weekly_average = 0)
    from private.read_gamification_household_activity_tiers(
      'c8f00000-0000-4000-8000-000000000006',
      '2026-01-15 12:00:00+00'
    )
  ),
  'ein Haushalt ohne Zeitzone und ohne Wochen ist ruhig'
);

-- Februar-Fenster: 2026-02-15 ist Sonntag, Wochenstart 2026-02-09.
-- Abgeschlossen: 2026-02-02, 2026-01-26, 2026-01-19, 2026-01-12.
insert into public.gamification_household_progress_weeks (
  household_id, week_start,
  cooking_session_count, shopping_run_count, meal_plan_count,
  inventory_consume_count, recipe_contribution_count
)
values
  ('c8f00000-0000-4000-8000-000000000004', '2025-12-15', 8, 8, 8, 8, 8),
  ('c8f00000-0000-4000-8000-000000000004', '2025-12-22', 8, 8, 8, 8, 8),
  ('c8f00000-0000-4000-8000-000000000004', '2025-12-29', 8, 8, 8, 8, 8),
  ('c8f00000-0000-4000-8000-000000000004', '2026-01-05', 8, 8, 8, 8, 8),
  ('c8f00000-0000-4000-8000-000000000004', '2026-01-12', 1, 1, 1, 1, 1),
  ('c8f00000-0000-4000-8000-000000000004', '2026-01-19', 1, 1, 1, 1, 1),
  ('c8f00000-0000-4000-8000-000000000004', '2026-01-26', 1, 1, 1, 1, 1),
  ('c8f00000-0000-4000-8000-000000000004', '2026-02-02', 1, 1, 1, 1, 1);

select ok(
  (
    select tier = 'motor' and target = 8 and weekly_average = 8
      and valid_month = '2026-01-01'::date
    from private.read_gamification_household_activity_tiers(
      'c8f00000-0000-4000-8000-000000000004',
      '2026-01-15 12:00:00+00'
    )
    where source_type = 'cooking_session_completed'
  ),
  'der Januar stuft Kochen als Motor ein'
);

update public.gamification_household_progress_weeks
set cooking_session_count = 1,
    shopping_run_count = 1,
    meal_plan_count = 1,
    inventory_consume_count = 1,
    recipe_contribution_count = 1
where household_id = 'c8f00000-0000-4000-8000-000000000004'
  and week_start < '2026-01-12';

select ok(
  (
    select tier = 'motor' and target = 8 and weekly_average = 8
      and valid_month = '2026-01-01'::date
    from private.read_gamification_household_activity_tiers(
      'c8f00000-0000-4000-8000-000000000004',
      '2026-01-28 12:00:00+00'
    )
    where source_type = 'cooking_session_completed'
  ),
  'ein zweiter Januar-Lauf behaelt die erste Einstufung'
);
select is(
  (
    select count(*)::integer
    from public.gamification_household_activity_tiers
    where household_id = 'c8f00000-0000-4000-8000-000000000004'
      and valid_month = '2026-01-01'
  ),
  5,
  'der Januar schreibt auch beim zweiten Lauf keine weitere Zeile'
);

select ok(
  (
    select count(*) = 5
      and bool_and(
        tier = 'ruhig' and target = 3 and weekly_average = 1
        and valid_month = '2026-02-01'::date
      )
    from private.read_gamification_household_activity_tiers(
      'c8f00000-0000-4000-8000-000000000004',
      '2026-02-15 12:00:00+00'
    )
  ),
  'der Monatswechsel stuft einmal neu ein'
);

update public.gamification_household_progress_weeks
set cooking_session_count = 9,
    shopping_run_count = 9,
    meal_plan_count = 9,
    inventory_consume_count = 9,
    recipe_contribution_count = 9
where household_id = 'c8f00000-0000-4000-8000-000000000004'
  and week_start >= '2026-01-12'
  and week_start < '2026-02-09';

select ok(
  (
    select count(*) = 5
      and bool_and(tier = 'ruhig' and target = 3 and weekly_average = 1)
    from private.read_gamification_household_activity_tiers(
      'c8f00000-0000-4000-8000-000000000004',
      '2026-02-20 12:00:00+00'
    )
  ),
  'ein zweiter Februar-Lauf aendert die neue Einstufung nicht'
);
select is(
  (
    select count(*)::integer
    from public.gamification_household_activity_tiers
    where household_id = 'c8f00000-0000-4000-8000-000000000004'
  ),
  10,
  'zwei Monate ergeben genau zwei Einstufungen je Quelle'
);
select ok(
  (
    select tier = 'motor' and weekly_average = 8
    from public.gamification_household_activity_tiers
    where household_id = 'c8f00000-0000-4000-8000-000000000004'
      and valid_month = '2026-01-01'
      and source_type = 'cooking_session_completed'
  ),
  'der Februar-Lauf laesst die Januar-Einstufung stehen'
);

select is(
  (
    select valid_month
    from private.read_gamification_household_activity_tiers(
      'c8f00000-0000-4000-8000-000000000005',
      '2026-02-01 00:30:00+00'
    )
    where source_type = 'cooking_session_completed'
  ),
  '2026-01-01'::date,
  'die Monatsgrenze folgt der Haushalts-Zeitzone'
);
select is(
  (
    select valid_month
    from private.read_gamification_household_activity_tiers(
      'c8f00000-0000-4000-8000-000000000002',
      '2026-02-01 00:30:00+00'
    )
    where source_type = 'cooking_session_completed'
  ),
  '2026-02-01'::date,
  'dieselbe Uhrzeit in UTC liegt schon im Februar'
);

select ok(
  not has_function_privilege(
    'authenticated',
    'private.read_gamification_household_activity_tiers(uuid, timestamptz)',
    'execute'
  ),
  'authenticated darf die Einstufung nicht direkt ausfuehren'
);
select ok(
  not has_function_privilege(
    'anon',
    'private.read_gamification_household_activity_tiers(uuid, timestamptz)',
    'execute'
  ),
  'anon darf die Einstufung nicht ausfuehren'
);
select ok(
  not has_table_privilege(
    'anon',
    'public.gamification_household_activity_tiers_v',
    'select'
  ),
  'anon liest die Einstufungs-View nicht'
);
select ok(
  has_table_privilege(
    'authenticated',
    'public.gamification_household_activity_tiers_v',
    'select'
  ),
  'authenticated darf die Einstufungs-View lesen'
);
select ok(
  not has_table_privilege(
    'authenticated',
    'public.gamification_household_activity_tiers',
    'insert'
  ),
  'authenticated schreibt die Einstufung nicht'
);
select ok(
  (
    select 'security_invoker=true' = any (coalesce(relation.reloptions, array[]::text[]))
    from pg_catalog.pg_class as relation
    where relation.oid = 'public.gamification_household_activity_tiers_v'::regclass
  ),
  'die Einstufungs-View nutzt security_invoker'
);

select tests.authenticate_as('a8f00000-0000-4000-8000-000000000002');
select is(
  (
    select count(*)::integer
    from public.gamification_household_activity_tiers_v
  ),
  5,
  'ein Teilnehmer mit Teilnahme liest nur die fuenf Zeilen seines Haushalts'
);

select tests.authenticate_as('a8f00000-0000-4000-8000-000000000003');
select is(
  (
    select count(*)::integer
    from public.gamification_household_activity_tiers_v
  ),
  0,
  'ein fremder Account sieht keine Einstufung'
);

select tests.authenticate_as('a8f00000-0000-4000-8000-000000000004');
select is(
  (
    select count(*)::integer
    from public.gamification_household_activity_tiers_v
  ),
  0,
  'ohne aktive Teilnahme sieht ein Mitglied keine Einstufung'
);

select * from finish();
rollback;
