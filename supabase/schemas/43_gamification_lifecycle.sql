-- Task 17.1 owns the Gamification lifecycle boundaries: Household deletion
-- in its fixed order, the Gamification pre-stage of account deletion and
-- the Personal Progress Reset (Design 17, Requirements 8.13-8.30 und 18).

-- Die Legacy-Snapshot-Spalten duerfen nach einem Reset leer sein — die
-- Decision bleibt erhalten, der Snapshot nicht (Design 17.3).
alter table public.gamification_legacy_migrations
  drop constraint if exists gamification_legacy_migrations_snapshot_check;
alter table public.gamification_legacy_migrations
  add constraint gamification_legacy_migrations_snapshot_check
  check (
    (decision = 'restart' and legacy_count is null and legacy_best is null and legacy_last_date is null)
    or (decision = 'import' and legacy_count is null and legacy_best is null and legacy_last_date is null)
    or (decision = 'import' and legacy_count is not null and legacy_best is not null
        and legacy_count <= legacy_best
        and (legacy_count > 0) = (legacy_last_date is not null))
  );

-- Personal Progress Reset (Design 17.3): sperrt den Account, erhoeht die
-- Reset-Revision, beendet den offenen Intervallzustand als disabled und
-- loescht private Outcomes und Projektionen — niemals private Meal Logs,
-- Food Entries, die Migration Decision oder die Participation-Historie.
create or replace function private.apply_gamification_personal_reset_command(
  p_actor_account_id uuid,
  p_operation_id uuid
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_effective_at timestamptz := clock_timestamp();
  v_reset_revision bigint;
  v_participation_revision bigint;
  v_response jsonb;
begin
  perform pg_catalog.pg_advisory_xact_lock(
    pg_catalog.hashtextextended('gamification:reset:' || p_actor_account_id::text, 701)
  );
  -- Delete-Bypass haerten (Grok-Review #12): ein fremd gesetztes Flag gilt
  -- nicht; nur die eigenen Loeschungen oeffnen die Guards.
  perform pg_catalog.set_config('fam.gamification_allow_evidence_delete', '0', true);

  insert into public.gamification_personal_participation (
    owner_account_id, state, participation_revision, effective_at
  ) values (p_actor_account_id, 'disabled', 0, v_effective_at)
  on conflict (owner_account_id) do nothing;

  update public.gamification_personal_participation as participation
  set personal_reset_revision = participation.personal_reset_revision + 1,
      participation_revision = participation.participation_revision + 1,
      state = 'disabled',
      last_operation_id = p_operation_id,
      effective_at = v_effective_at
  where participation.owner_account_id = p_actor_account_id
  returning participation.personal_reset_revision,
            participation.participation_revision
       into v_reset_revision, v_participation_revision;

  -- Der offene Intervall endet an der verbindlichen Reset-Grenze; Historie
  -- und Migration Decision bleiben erhalten.
  update public.gamification_personal_intervals as interval_row
  set ended_at = v_effective_at
  where interval_row.owner_account_id = p_actor_account_id
    and interval_row.ended_at is null;

  delete from public.gamification_private_challenge_inputs
  where owner_account_id = p_actor_account_id;
  delete from public.gamification_private_challenge_instances
  where owner_account_id = p_actor_account_id;
  delete from public.gamification_xp_grants
  where owner_account_id = p_actor_account_id;
  delete from public.gamification_achievement_states
  where owner_account_id = p_actor_account_id;
  delete from public.gamification_personal_contributions
  where owner_account_id = p_actor_account_id;
  delete from public.gamification_personal_active_days
  where owner_account_id = p_actor_account_id;
  delete from public.gamification_protection_days
  where owner_account_id = p_actor_account_id;
  delete from public.gamification_protection_grants
  where owner_account_id = p_actor_account_id;
  delete from public.gamification_personal_streaks
  where owner_account_id = p_actor_account_id;

  -- Nur der Legacy Snapshot wird geloescht; die Decision bleibt.
  update public.gamification_legacy_migrations as migration
  set legacy_count = null,
      legacy_best = null,
      legacy_last_date = null
  where migration.owner_account_id = p_actor_account_id;

  -- Private Source Outcomes und ihre Evidence fallen weg; Operations und
  -- Command Results bleiben als append-only Historie erhalten.
  perform pg_catalog.set_config('fam.gamification_allow_evidence_delete', '1', true);
  delete from public.gamification_private_evidence
  where owner_account_id = p_actor_account_id;
  delete from public.gamification_source_outcomes
  where scope_type = 'account' and scope_id = p_actor_account_id;

  -- Der Tages-Fold schreibt den geleerten Stand deterministisch nach.
  perform private.fold_gamification_personal_streak(p_actor_account_id);

  v_response := jsonb_build_object(
    'kind', 'personal_progress.reset',
    'personalResetRevision', v_reset_revision,
    'participationRevision', v_participation_revision,
    'effectiveAt', v_effective_at
  );
  perform pg_catalog.set_config('fam.gamification_allow_evidence_delete', '0', true);
  return jsonb_build_object('resultCode', 'accepted', 'response', v_response);
end;
$$;

revoke all on function private.apply_gamification_personal_reset_command(uuid, uuid)
  from public, anon, authenticated, service_role;

-- Gamification-Vorstufe der Account-Loeschung (Design 17.2): private
-- Contributor-Verknuepfungen zuerst, danach alle Account-owned
-- Gamification-Daten. Household-owned Outcomes bleiben ohne sichtbaren
-- Actor bestehen.
create or replace function private.gamification_prepare_account_deletion(
  p_account_id uuid
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  -- Delete-Bypass haerten (Grok-Review #12): ein fremd gesetztes Flag gilt
  -- nicht; nur die eigenen Loeschungen oeffnen die Guards.
  perform pg_catalog.set_config('fam.gamification_allow_evidence_delete', '0', true);
  -- Append-only-Sperren der Historie-Tabellen (Evidence, Intervalle,
  -- Zeitversionen, Command Results) transaktionslokal oeffnen — einzig die
  -- Lifecycle-Folds duerfen loeschen (31/32 Guards).
  perform pg_catalog.set_config('fam.gamification_allow_evidence_delete', '1', true);

  -- Verknuepfte XP Grants neutralisieren, dann die privaten Links loeschen.
  update public.gamification_xp_grants as grant_row
  set state = 'neutralized',
      projection_revision = grant_row.projection_revision + 1,
      updated_at = now()
  where grant_row.owner_account_id = p_account_id
    and grant_row.state = 'active';

  delete from public.gamification_personal_contributions
  where owner_account_id = p_account_id;

  delete from public.gamification_private_challenge_inputs
  where owner_account_id = p_account_id;
  delete from public.gamification_private_challenge_instances
  where owner_account_id = p_account_id;
  delete from public.gamification_xp_grants
  where owner_account_id = p_account_id;
  delete from public.gamification_achievement_states
  where owner_account_id = p_account_id;
  delete from public.gamification_personal_active_days
  where owner_account_id = p_account_id;
  delete from public.gamification_protection_days
  where owner_account_id = p_account_id;
  delete from public.gamification_protection_grants
  where owner_account_id = p_account_id;
  delete from public.gamification_personal_streaks
  where owner_account_id = p_account_id;
  delete from public.gamification_legacy_migrations
  where owner_account_id = p_account_id;

  delete from public.gamification_personal_intervals
  where owner_account_id = p_account_id;
  delete from public.gamification_personal_participation
  where owner_account_id = p_account_id;
  delete from public.gamification_household_intervals
  where owner_account_id = p_account_id;
  delete from public.gamification_household_participation
  where owner_account_id = p_account_id;
  delete from public.gamification_account_timezone_versions
  where owner_account_id = p_account_id;

  delete from public.gamification_private_evidence
  where owner_account_id = p_account_id;
  delete from public.gamification_source_outcomes
  where scope_type = 'account' and scope_id = p_account_id;
  delete from public.gamification_source_operations
  where actor_account_id = p_account_id;
  delete from public.gamification_command_results
  where actor_account_id = p_account_id;

  -- Private Meal Logs und Food Entries folgen den Account-Loeschregeln.
  delete from public.food_entries where user_id = p_account_id;
  delete from public.private_meal_logs where owner_account_id = p_account_id;
  perform pg_catalog.set_config('fam.gamification_allow_evidence_delete', '0', true);
end;
$$;

revoke all on function private.gamification_prepare_account_deletion(uuid)
  from public, anon, authenticated, service_role;

-- Household-Loeschung in der festgelegten Reihenfolge (Design 17.1):
-- Contributions reversieren und verknuepfte Grants neutralisieren, pro
-- betroffenem Account nachfalten, dann Household-Gamification- und
-- Source-Domain-Daten vor Memberships und Household loeschen.
-- Gemeinsame Gamification-Loeschung einer Haushaltsauflösung (43 und 03
-- delete_orphaned_household): Contributions werden reversiert und verknuepfte
-- Grants neutralisiert, betroffene Accounts neu gefaltet, alle Household-
-- Projektionen, Historie und Source-Domain-Daten entfernt. Der Aufrufer
-- oeffnet und schliesst das Delete-Flag selbst (31/32 Guards).
create or replace function private.delete_household_gamification_data(
  p_household_id uuid
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_affected_accounts uuid[] := '{}';
  v_account uuid;
begin
  select array_agg(distinct contribution.owner_account_id)
    into v_affected_accounts
  from public.gamification_personal_contributions as contribution
  where contribution.household_id = p_household_id;
  v_affected_accounts := coalesce(v_affected_accounts, '{}');

  update public.gamification_personal_contributions as contribution
  set state = 'reversed',
      projection_revision = contribution.projection_revision + 1,
      updated_at = now()
  where contribution.household_id = p_household_id
    and contribution.state = 'active';

  update public.gamification_xp_grants as grant_row
  set state = 'neutralized',
      projection_revision = grant_row.projection_revision + 1,
      updated_at = now()
  from public.gamification_personal_contributions as contribution
  where grant_row.contribution_id = contribution.id
    and contribution.household_id = p_household_id
    and grant_row.state = 'active';

  -- Verknuepfungen entfernen; verbliebene neutralisierte Grants folgen der
  -- Contribution-Kaskade, die Projektionen werden ohnehin neu gefaltet.
  delete from public.gamification_personal_contributions
  where household_id = p_household_id;

  -- Betroffene Accounts neu falten; Frozen Snapshots bleiben unveraendert.
  foreach v_account in array v_affected_accounts
  loop
    perform private.fold_gamification_private_challenges(v_account);
    perform private.fold_gamification_personal_streak(v_account);
  end loop;

  delete from public.gamification_household_challenge_inputs
  where household_id = p_household_id;
  delete from public.gamification_household_challenge_instances
  where household_id = p_household_id;
  delete from public.gamification_household_progress_weeks
  where household_id = p_household_id;
  delete from public.gamification_household_activity_tiers
  where household_id = p_household_id;
  delete from public.gamification_household_outcome_events
  where household_id = p_household_id;
  delete from public.gamification_household_evidence
  where household_id = p_household_id;
  delete from public.gamification_source_outcomes
  where scope_type = 'household' and scope_id = p_household_id;
  delete from public.gamification_household_intervals
  where household_id = p_household_id;
  delete from public.gamification_household_participation
  where household_id = p_household_id;
  delete from public.gamification_household_timezone_versions
  where household_id = p_household_id;

  -- Source-Domain-Household-Daten vor dem Household selbst.
  delete from public.cooking_sessions where household_id = p_household_id;
  delete from public.recipe_publications where household_id = p_household_id;
  delete from public.shopping_runs where household_id = p_household_id;
end;
$$;

create or replace function public.delete_household_with_gamification(
  p_household_id uuid
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_actor uuid := (select auth.uid());
begin
  if v_actor is null then
    raise exception using errcode = '42501', message = 'gamification_auth_required';
  end if;
  if not private.is_household_admin(p_household_id) then
    raise exception using errcode = '42501', message = 'gamification_household_admin_required';
  end if;

  perform pg_catalog.pg_advisory_xact_lock(
    pg_catalog.hashtextextended('gamification:household:delete:' || p_household_id::text, 701)
  );
  -- Delete-Bypass haerten (Grok-Review #12): ein fremd gesetztes Flag gilt
  -- nicht; nur die eigenen Loeschungen oeffnen die Guards.
  perform pg_catalog.set_config('fam.gamification_allow_evidence_delete', '0', true);
  -- Append-only-Sperren der Historie-Tabellen transaktionslokal oeffnen
  -- (31/32 Guards erlauben nur den Lifecycle-Folds das Loeschen).
  perform pg_catalog.set_config('fam.gamification_allow_evidence_delete', '1', true);

  perform private.delete_household_gamification_data(p_household_id);

  -- Guard-konforme Reihenfolge (03 household_members_guard_last_admin):
  -- zuerst Nicht-Admins, danach die Admins als letzte verbleibende Mitglieder.
  delete from public.household_members
  where household_id = p_household_id and role <> 'admin';
  delete from public.household_members
  where household_id = p_household_id;
  delete from public.households where id = p_household_id;
  perform pg_catalog.set_config('fam.gamification_allow_evidence_delete', '0', true);
end;
$$;

revoke execute on function public.delete_household_with_gamification(uuid)
  from public, anon;
grant execute on function public.delete_household_with_gamification(uuid)
  to authenticated, service_role;

-- Minimierte Pull-Flaeche fuer private Source Outcomes (Design 12.2.1):
-- nur der eigene Account-Scope, security_invoker wertet die RLS der
-- Basistabelle mit den Rechten des Aufrufers aus.
create or replace view public.gamification_private_source_outcomes_v
with (security_invoker = true)
as
  select
    id,
    scope_type,
    scope_id,
    source_type,
    source_definition_version,
    source_completion_id,
    logical_source_key,
    occurred_at,
    domain_day,
    timezone_revision,
    state,
    source_revision,
    sync_revision,
    created_at,
    updated_at
  from public.gamification_source_outcomes as outcome
  where outcome.scope_type = 'account'
    and outcome.scope_id = (select auth.uid());

revoke all on public.gamification_private_source_outcomes_v
  from public, anon, authenticated, service_role;
grant select on public.gamification_private_source_outcomes_v
  to authenticated, service_role;
