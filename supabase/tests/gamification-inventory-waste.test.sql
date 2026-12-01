-- fam-htg7: Waste-Fold inventory_wasted zaehlt und wird reversed.
\ir helpers.sql

begin;
select no_plan();
select tests.as_postgres();

select tests.create_user(
  'a7e00000-0000-4000-8000-000000000001',
  'waste-fold-member@example.invalid'
);
select tests.create_user(
  'a7e00000-0000-4000-8000-000000000002',
  'waste-fold-stranger@example.invalid'
);

insert into public.households (id, name, created_by)
values (
  'c7e00000-0000-4000-8000-000000000001',
  'Waste Fold Household',
  'a7e00000-0000-4000-8000-000000000001'
);
insert into public.household_members (household_id, user_id, role)
values (
  'c7e00000-0000-4000-8000-000000000001',
  'a7e00000-0000-4000-8000-000000000001',
  'admin'
);
insert into public.gamification_household_participation (
  owner_account_id, household_id, state, participation_revision
) values (
  'a7e00000-0000-4000-8000-000000000001',
  'c7e00000-0000-4000-8000-000000000001',
  'enabled',
  1
);
insert into public.gamification_household_timezone_versions (
  household_id, timezone_name, effective_at, timezone_revision
) values (
  'c7e00000-0000-4000-8000-000000000001',
  'UTC',
  '2026-01-01 00:00:00+00',
  1
);

select is(
  (
    select scope_type || '|' || completion_id_kind
    from public.gamification_source_definitions
    where source_type = 'inventory_wasted' and version = 1
  ),
  'household|client_uuid',
  'inventory_wasted ist ein Household-Source-Vertrag'
);

select ok(
  not has_function_privilege(
    'authenticated',
    'private.fold_inventory_waste_sources(uuid)',
    'execute'
  ),
  'authenticated darf den Waste-Fold nicht ausfuehren'
);
select ok(
  not has_function_privilege(
    'anon',
    'private.fold_inventory_waste_sources(uuid)',
    'execute'
  ),
  'anon darf den Waste-Fold nicht ausfuehren'
);
select ok(
  not has_table_privilege(
    'authenticated',
    'private.inventory_waste_projection_jobs',
    'select'
  ),
  'authenticated liest den Waste-Projektionsjob nicht'
);
select ok(
  (
    select count(*) = 0
    from information_schema.columns
    where table_schema = 'public'
      and table_name = 'gamification_household_outcome_events_v'
      and column_name in ('actor_account_id', 'source_completion_id')
  ),
  'die Event-Safe-View zeigt weder Actor noch Completion ID'
);

select is(
  (select active_count from private.fold_inventory_waste_sources('c7e00000-0000-4000-8000-000000000001')),
  0,
  'ein Haushalt ohne Waste hat null aktive Quellen'
);
select is(
  (select reversed_count from private.fold_inventory_waste_sources('c7e00000-0000-4000-8000-000000000001')),
  0,
  'ein Haushalt ohne Waste hat null reversed Quellen'
);

insert into public.transactions (id, household_id, actor, type, quantity, reason, created_at)
values
  (
    'd7e00000-0000-4000-8000-000000000001',
    'c7e00000-0000-4000-8000-000000000001',
    'a7e00000-0000-4000-8000-000000000001',
    'waste',
    1000,
    'expired',
    '2026-11-24 12:00:00.123987+00'
  ),
  (
    'd7e00000-0000-4000-8000-000000000002',
    'c7e00000-0000-4000-8000-000000000001',
    'a7e00000-0000-4000-8000-000000000001',
    'waste',
    1000,
    'spoiled',
    '2026-11-24 13:00:00+00'
  ),
  (
    'd7e00000-0000-4000-8000-000000000003',
    'c7e00000-0000-4000-8000-000000000001',
    'a7e00000-0000-4000-8000-000000000001',
    'waste',
    1000,
    'other',
    '2026-11-24 14:00:00+00'
  ),
  (
    'd7e00000-0000-4000-8000-000000000004',
    'c7e00000-0000-4000-8000-000000000001',
    'a7e00000-0000-4000-8000-000000000001',
    'out',
    1000,
    'delete',
    '2026-11-24 15:00:00+00'
  );

select is(
  (select active_count from private.fold_inventory_waste_sources('c7e00000-0000-4000-8000-000000000001')),
  3,
  'expired, spoiled und other zaehlen, delete nicht'
);
select is(
  (select reversed_count from private.fold_inventory_waste_sources('c7e00000-0000-4000-8000-000000000001')),
  0,
  'frische Waste-Quellen sind nicht reversed'
);
select is(
  (
    select occurred_at
    from public.gamification_source_outcomes
    where source_completion_id = 'd7e00000-0000-4000-8000-000000000001'
      and source_type = 'inventory_wasted'
  ),
  '2026-11-24 12:00:00.123+00'::timestamptz,
  'occurred_at ist auf Millisekunden gekuerzt'
);
select is(
  (
    select domain_day
    from public.gamification_source_outcomes
    where source_completion_id = 'd7e00000-0000-4000-8000-000000000001'
      and source_type = 'inventory_wasted'
  ),
  '2026-11-24'::date,
  'domain_day folgt dem auf Millisekunden gekuerzten Zeitpunkt'
);

create temp table waste_fold_before as
select source_completion_id, source_revision, sync_revision
from public.gamification_source_outcomes
where scope_id = 'c7e00000-0000-4000-8000-000000000001'
  and source_type = 'inventory_wasted';

do $$
begin
  perform private.fold_inventory_waste_sources('c7e00000-0000-4000-8000-000000000001');
end $$;

select results_eq(
  $$ select source_completion_id::text, source_revision::integer, sync_revision::integer
     from public.gamification_source_outcomes
     where scope_id = 'c7e00000-0000-4000-8000-000000000001'
       and source_type = 'inventory_wasted'
     order by source_completion_id $$,
  $$ select source_completion_id::text, source_revision::integer, sync_revision::integer
     from waste_fold_before
     order by source_completion_id $$,
  'ein zweiter Fold ohne Aenderung behaelt Revision und Sync-Cursor'
);

insert into public.transactions (
  id, household_id, actor, type, quantity, reversal_of, created_at
) values (
  'd7e00000-0000-4000-8000-000000000005',
  'c7e00000-0000-4000-8000-000000000001',
  'a7e00000-0000-4000-8000-000000000001',
  'in',
  1000,
  'd7e00000-0000-4000-8000-000000000002',
  '2026-11-24 16:00:00+00'
);
update public.transactions
set undone = true
where id = 'd7e00000-0000-4000-8000-000000000003';

select is(
  (select active_count from private.fold_inventory_waste_sources('c7e00000-0000-4000-8000-000000000001')),
  1,
  'nach Gegenbuchung und undone bleibt eine aktive Waste-Quelle'
);
select is(
  (select reversed_count from private.fold_inventory_waste_sources('c7e00000-0000-4000-8000-000000000001')),
  2,
  'Gegenbuchung und undone werden reversed und zaehlen nicht aktiv'
);
select is(
  (
    select source_revision::integer
    from public.gamification_source_outcomes
    where source_completion_id = 'd7e00000-0000-4000-8000-000000000002'
  ),
  2,
  'der Wechsel nach reversed erhoeht die Source-Revision'
);
select is(
  (
    select state
    from public.gamification_source_outcomes
    where source_completion_id = 'd7e00000-0000-4000-8000-000000000001'
  ),
  'active',
  'die nicht umgekehrte Waste-Quelle bleibt active'
);
select is(
  (
    select count(*)::integer
    from public.gamification_household_outcome_events as event
    where event.household_id = 'c7e00000-0000-4000-8000-000000000001'
      and event.source_type = 'inventory_wasted'
      and event.state = 'active'
  ),
  1,
  'genau ein Waste-Event bleibt aktiv'
);
select is(
  (
    select week.active_days
    from public.gamification_household_progress_weeks as week
    where week.household_id = 'c7e00000-0000-4000-8000-000000000001'
      and week.week_start = (
        select (event.domain_day - (extract(isodow from event.domain_day)::integer - 1))::date
        from public.gamification_household_outcome_events as event
        where event.household_id = 'c7e00000-0000-4000-8000-000000000001'
          and event.source_type = 'inventory_wasted'
          and event.state = 'active'
      )
  ),
  0,
  'ein Tag nur mit Waste erhoeht active_days nicht'
);

insert into public.households (id, name, created_by)
values (
  'c7e00000-0000-4000-8000-000000000002',
  'Waste Timezone Household',
  'a7e00000-0000-4000-8000-000000000001'
);
insert into public.household_members (household_id, user_id, role)
values (
  'c7e00000-0000-4000-8000-000000000002',
  'a7e00000-0000-4000-8000-000000000001',
  'admin'
);
insert into public.transactions (id, household_id, actor, type, quantity, reason, created_at)
values (
  'd7e00000-0000-4000-8000-000000000020',
  'c7e00000-0000-4000-8000-000000000002',
  'a7e00000-0000-4000-8000-000000000001',
  'waste',
  1000,
  'expired',
  '2026-11-24 23:30:00+00'
);
select is(
  (
    select count(*)::integer
    from public.gamification_source_outcomes
    where scope_id = 'c7e00000-0000-4000-8000-000000000002'
      and source_type = 'inventory_wasted'
  ),
  0,
  'ohne Zeitzonenversion entsteht kein Waste-Outcome'
);

insert into public.gamification_household_timezone_versions (
  household_id, timezone_name, effective_at, timezone_revision
) values (
  'c7e00000-0000-4000-8000-000000000002',
  'Europe/Berlin',
  '2026-11-01 00:00:00+00',
  1
);
select is(
  (
    select domain_day
    from public.gamification_source_outcomes
    where source_completion_id = 'd7e00000-0000-4000-8000-000000000020'
  ),
  '2026-11-25'::date,
  'domain_day nutzt die zum Zeitpunkt gueltige Zone'
);
select is(
  (
    select timezone_revision::integer
    from public.gamification_source_outcomes
    where source_completion_id = 'd7e00000-0000-4000-8000-000000000020'
  ),
  1,
  'die erste gueltige Zeitzonenversion steht am Outcome'
);
select is(
  (
    select domain_day
    from public.gamification_household_outcome_events
    where household_id = 'c7e00000-0000-4000-8000-000000000002'
      and source_type = 'inventory_wasted'
  ),
  '2026-11-25'::date,
  'der Event-Spiegel uebernimmt den Domain-Day'
);

insert into public.gamification_household_timezone_versions (
  household_id, timezone_name, effective_at, timezone_revision
) values (
  'c7e00000-0000-4000-8000-000000000002',
  'America/Los_Angeles',
  '2026-11-20 00:00:00+00',
  2
);
select is(
  (
    select domain_day::text || '|' || timezone_revision::text || '|' || source_revision::text
    from public.gamification_source_outcomes
    where source_completion_id = 'd7e00000-0000-4000-8000-000000000020'
  ),
  '2026-11-24|2|2',
  'eine spaetere gueltige Version korrigiert Tag und Revision'
);
select is(
  (
    select domain_day
    from public.gamification_household_outcome_events
    where household_id = 'c7e00000-0000-4000-8000-000000000002'
      and source_type = 'inventory_wasted'
  ),
  '2026-11-24'::date,
  'der Event-Spiegel zieht den korrigierten Tag nach'
);

create temp table waste_timezone_before as
select source_revision, domain_day, timezone_revision
from public.gamification_source_outcomes
where source_completion_id = 'd7e00000-0000-4000-8000-000000000020';

insert into public.gamification_household_timezone_versions (
  household_id, timezone_name, effective_at, timezone_revision
) values (
  'c7e00000-0000-4000-8000-000000000002',
  'UTC',
  '2026-11-30 00:00:00+00',
  3
);
select results_eq(
  $$ select source_revision::integer, domain_day::text, timezone_revision::integer
     from public.gamification_source_outcomes
     where source_completion_id = 'd7e00000-0000-4000-8000-000000000020' $$,
  $$ select source_revision::integer, domain_day::text, timezone_revision::integer
     from waste_timezone_before $$,
  'eine spaetere Version nach dem Waste stempelt den alten Tag nicht um'
);

select tests.authenticate_as('a7e00000-0000-4000-8000-000000000001');
select is(
  (
    select scope_type
    from public.gamification_source_definitions_v
    where source_type = 'inventory_wasted'
  ),
  'household',
  'die Definition-Safe-View liefert inventory_wasted'
);
select is(
  (
    select count(*)::integer
    from public.gamification_household_outcome_events_v
    where source_type = 'inventory_wasted'
  ),
  3,
  'ein teilnehmendes Mitglied sieht die Waste-Events ohne Rohdaten'
);
select is(
  (
    select count(*)::integer
    from public.gamification_source_outcomes
    where source_type = 'inventory_wasted'
  ),
  0,
  'Household-Waste-Outcomes bleiben fuer den Client unsichtbar'
);

select tests.authenticate_as('a7e00000-0000-4000-8000-000000000002');
select is(
  (
    select count(*)::integer
    from public.gamification_household_outcome_events_v
    where source_type = 'inventory_wasted'
  ),
  0,
  'ein fremder Account sieht keine Waste-Events'
);

select tests.as_postgres();

create sequence pg_temp.waste_fold_calls;
create or replace function private.fold_inventory_waste_sources(p_household_id uuid)
returns table (active_count integer, reversed_count integer)
language plpgsql
security definer
set search_path = ''
as $$
begin
  perform pg_catalog.nextval('pg_temp.waste_fold_calls');
  raise exception using errcode = 'P0001', message = 'fold_boom';
end;
$$;

insert into public.transactions (id, household_id, actor, type, quantity, reason, created_at)
values (
  'd7e00000-0000-4000-8000-000000000030',
  'c7e00000-0000-4000-8000-000000000001',
  'a7e00000-0000-4000-8000-000000000001',
  'waste',
  1000,
  'expired',
  '2026-11-24 19:00:00+00'
);
select is(
  (
    select count(*)::integer
    from public.transactions
    where id = 'd7e00000-0000-4000-8000-000000000030'
  ),
  1,
  'ein Fold-Fehler laesst die Waste-Buchung stehen'
);
select is(
  (
    select status || '|' || last_error || '|' || attempts::text
    from private.inventory_waste_projection_jobs
    where household_id = 'c7e00000-0000-4000-8000-000000000001'
  ),
  'pending|fold_boom|1',
  'der Projektionsfehler bleibt im Job stehen'
);
select is(
  (select last_value from pg_temp.waste_fold_calls),
  1::bigint,
  'der Waste-Insert stoest genau einen Fold an'
);

insert into public.transactions (
  id, household_id, actor, type, quantity, reversal_of, created_at
) values (
  'd7e00000-0000-4000-8000-000000000031',
  'c7e00000-0000-4000-8000-000000000001',
  'a7e00000-0000-4000-8000-000000000001',
  'in',
  1000,
  'd7e00000-0000-4000-8000-000000000030',
  '2026-11-24 19:05:00+00'
);
select is(
  (
    select count(*)::integer
    from public.transactions
    where id = 'd7e00000-0000-4000-8000-000000000031'
  ),
  1,
  'ein Fold-Fehler laesst die Waste-Gegenbuchung stehen'
);
select is(
  (select attempts from private.inventory_waste_projection_jobs
   where household_id = 'c7e00000-0000-4000-8000-000000000001'),
  2,
  'die Waste-Gegenbuchung stoest den Fold erneut an'
);

insert into public.transactions (
  id, operation_id, consume_operation_id, consume_action,
  household_id, actor, type, quantity, reason, created_at
) values (
  'd7e00000-0000-4000-8000-000000000040',
  'd7e00000-0000-4000-8000-000000000041',
  'd7e00000-0000-4000-8000-000000000042',
  'consume',
  'c7e00000-0000-4000-8000-000000000001',
  'a7e00000-0000-4000-8000-000000000001',
  'out',
  1000,
  'consume',
  '2026-11-24 19:10:00+00'
);
insert into public.transactions (
  id, operation_id, reversal_of, consume_operation_id, consume_action,
  household_id, actor, type, quantity, created_at
) values (
  'd7e00000-0000-4000-8000-000000000043',
  'd7e00000-0000-4000-8000-000000000044',
  'd7e00000-0000-4000-8000-000000000040',
  'd7e00000-0000-4000-8000-000000000042',
  'undo',
  'c7e00000-0000-4000-8000-000000000001',
  'a7e00000-0000-4000-8000-000000000001',
  'in',
  1000,
  '2026-11-24 19:15:00+00'
);
update public.transactions
set undone = true
where id = 'd7e00000-0000-4000-8000-000000000040';
select is(
  (select last_value from pg_temp.waste_fold_calls),
  2::bigint,
  'Consume-Undo und fremdes undone loesen keinen Waste-Fold aus'
);
select is(
  (
    select count(*)::integer
    from public.transactions
    where id in (
      'd7e00000-0000-4000-8000-000000000040',
      'd7e00000-0000-4000-8000-000000000043'
    )
  ),
  2,
  'Consume und Consume-Undo bleiben trotz Waste-Projektion stehen'
);

select * from finish();
rollback;
